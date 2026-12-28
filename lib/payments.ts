import 'server-only';
import {
  candidatePayloads,
  findEntryByPaymentId,
  findSecretByPaymentId,
  signatureMode,
  verifyAllPaysSignature,
  type SignatureMode,
} from './allpays';
import type { DataStore } from './store';
import type { PaymentRequest, PaymentTransaction, Plan, Billing } from './types';
import { computeNewExpiry } from './plans';

export function canonicalQueryString(params: URLSearchParams): string {
  const entries = [...params.entries()]
    .map(([key, value]) => [encodeURIComponent(key), encodeURIComponent(value)] as [string, string])
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return entries.map(([key, value]) => `${key}=${value}`).join('&');
}

const PAYMENT_ID_KEYS = ['payment_id', 'paymentId'];
const HASH_KEYS = ['pay_request_hash', 'payRequestHash', 'request_hash', 'hash'];
const TXID_KEYS = ['txid', 'transaction_id', 'transactionId', 'provider_txid', 'id_transaccion', 'transaccion'];
const STATUS_KEYS = ['status', 'state', 'payment_status', 'paymentStatus', 'result', 'status_pay', 'estado'];
const REF_KEYS = [
  'ref',
  'payment_request_id',
  'purchase_id',
  'external_reference',
  'reference',
  'order_id',
  'client_reference',
  'external_id',
  'custom',
];
const AMOUNT_KEYS = ['amount', 'amount_usd', 'total', 'total_amount', 'importe', 'monto'];

const PAID_RE = /(^|[^a-z])(paid|payed|success|successful|approved|complete|completed|captured|succeeded|confirmed|pagado|aprobado|completado)([^a-z]|$)/;
const FAILED_RE = /(^|[^a-z])(failed|failure|declined|error|cancelled|canceled|refunded|rejected|expired|voided|rechazado|fallido|cancelado|reembolsado)([^a-z]|$)/;

export function firstParam(params: URLSearchParams, keys: string[]): string | null {
  for (const key of keys) {
    const value = params.get(key);
    if (value !== null && value.trim() !== '') return value.trim();
  }
  return null;
}

export function detectStatus(rawStatus: string | null): 'paid' | 'failed' | null {
  if (!rawStatus) return null;
  const value = rawStatus.toLowerCase().trim();
  if (PAID_RE.test(value)) return 'paid';
  if (FAILED_RE.test(value)) return 'failed';
  return null;
}

function payloadsForMode(mode: SignatureMode, rawBody: string, params: URLSearchParams, rawQuery: string) {
  const normalized = params.toString();
  if (mode === 'auto') {
    const list = candidatePayloads(rawBody, params, 'auto');
    if (rawQuery) {
      list.push(rawQuery);
      if (rawBody) list.push(`${rawBody}&${rawQuery}`, `${rawRawQueryDecoded(rawQuery)}`);
    }
    return Array.from(new Set(list));
  }
  if (mode === 'query') return Array.from(new Set([rawQuery, normalized].filter(Boolean)));
  return candidatePayloads(rawBody, params, mode);
}

function rawRawQueryDecoded(rawQuery: string) {
  try {
    return decodeURIComponent(rawQuery);
  } catch {
    return rawQuery;
  }
}

async function resolveRequest(
  store: DataStore,
  opts: {
    ref: string | null;
    hash: string | null;
    paymentId: string;
    entry: { plan: string; billing: string };
    log: (msg: string, data?: unknown) => void;
  }
): Promise<PaymentRequest | null> {
  const { ref, hash, paymentId, entry, log } = opts;
  if (ref) {
    const byRef = await store.getPaymentRequest(ref);
    if (byRef) {
      // El ref debe corresponder al mismo link de pago: evita que un pago de un plan
      // barato acredite una solicitud de otro plan manipulando el parámetro ref.
      const sameLink =
        byRef.provider_payment_id === paymentId && byRef.plan === entry.plan && byRef.billing === entry.billing;
      if (sameLink) return byRef;
      log('[allpays] WARNING: ref no corresponde al payment_id/plan recibido; se ignora el ref', {
        ref,
        paymentId,
        requestPlan: `${byRef.plan}:${byRef.billing}`,
        entryPlan: `${entry.plan}:${entry.billing}`,
      });
    } else {
      log('[allpays] ref no encontrado, continúo con otras pistas', { ref });
    }
  }
  if (hash) {
    const byHash = await store.findPaymentRequestByHash(hash);
    if (byHash) return byHash;
  }
  const pending = await store.listOpenRequestsByProviderPaymentId(paymentId, ['pending']);
  if (pending.length === 1) return pending[0];
  if (pending.length > 1) {
    log('[allpays] WARNING: varios pagos pendientes para el mismo link; se toma el más reciente', {
      paymentId,
      pending: pending.map((p) => p.id),
    });
    return pending[0];
  }
  // Si el único intento anterior quedó como fallido (p. ej. el cliente reintentó el cobro en AllPays
  // y el webhook llega sin ref ni hash conocido), se asocia al intento fallido más reciente del link.
  const failed = await store.listOpenRequestsByProviderPaymentId(paymentId, ['failed']);
  if (failed.length > 0) {
    log('[allpays] WARNING: sin pendientes; se asocia al intento fallido más reciente del link', {
      paymentId,
      failed: failed.map((p) => p.id),
    });
    return failed[0];
  }
  return null;
}

export interface WebhookProcessInput {
  params: URLSearchParams;
  rawQuery?: string;
  rawBody?: string;
  signature: string | null;
  /** Cabecera X-AllPays-Timestamp (documentada por AllPays) para verificar la firma. */
  timestamp?: string | null;
  now?: Date;
  log?: (msg: string, data?: unknown) => void;
}

export interface WebhookProcessResult {
  status: number;
  body: Record<string, unknown>;
}

/**
 * Procesa el webhook de AllPays (GET con query, o POST).
 * - 401 si payment_id desconocido o firma inválida.
 * - 200 rápido e idempotente en el resto de casos.
 * - En pago exitoso: registra payment_transactions (paid), marca payment_requests (paid)
 *   y actualiza businesses.plan / plan_billing / plan_expires_at / lifetime + resetea recordatorios.
 */
export async function processAllPaysWebhook(
  store: DataStore,
  input: WebhookProcessInput
): Promise<WebhookProcessResult> {
  const log = input.log ?? ((msg: string, data?: unknown) => console.info(msg, data ?? ''));
  const params = input.params;
  const now = input.now ?? new Date();
  const rawBody = input.rawBody ?? '';
  const rawQuery = input.rawQuery ?? params.toString();
  const timestamp = input.timestamp ?? null;

  const paymentId = firstParam(params, PAYMENT_ID_KEYS);
  if (!paymentId) return { status: 400, body: { ok: false, error: 'missing_payment_id' } };

  const secret = findSecretByPaymentId(paymentId);
  const entry = findEntryByPaymentId(paymentId);
  if (!secret || !entry) {
    log('[allpays] payment_id desconocido o sin secret configurado', { paymentId });
    return { status: 401, body: { ok: false, error: 'invalid_payment_id' } };
  }

  const payloads = payloadsForMode(signatureMode(), rawBody, params, rawQuery);
  if (timestamp) {
    // Firma documentada por AllPays: timestamp + "\\n" + query canónica (parámetros ordenados y codificados).
    payloads.push(`${timestamp}\\n${canonicalQueryString(params)}`);
  }
  if (!verifyAllPaysSignature({ secret, signature: input.signature, payloads })) {
    log('[allpays] firma inválida', { paymentId });
    return { status: 401, body: { ok: false, error: 'invalid_signature' } };
  }

  const rawStatus = firstParam(params, STATUS_KEYS);
  const status = detectStatus(rawStatus);
  if (!status) {
    log('[allpays] estado desconocido; no se modifica nada', { paymentId, status: rawStatus });
    return { status: 200, body: { ok: true, received: true, ignored: 'unknown_status' } };
  }

  const hash = firstParam(params, HASH_KEYS);
  const txid = firstParam(params, TXID_KEYS);
  const ref = firstParam(params, REF_KEYS);

  const request = await resolveRequest(store, { ref, hash, paymentId, entry, log });
  if (!request) {
    log('[allpays] no se encontró payment_request para el webhook', { paymentId, ref, hash, status });
    return { status: 200, body: { ok: false, received: true, error: 'payment_request_not_found' } };
  }

  // Verificación opcional de importe (activar con ALLPAYS_VERIFY_AMOUNT=true cuando se conozca el formato).
  const amountRaw = firstParam(params, AMOUNT_KEYS);
  if (amountRaw !== null) {
    const paidAmount = Number(amountRaw.replace(',', '.'));
    const expected = Number(request.amount);
    if (Number.isFinite(paidAmount) && Math.abs(paidAmount - expected) > 0.01) {
      log('[allpays] importe no coincide con la solicitud', { paymentId, paidAmount, expected });
      if (process.env.ALLPAYS_VERIFY_AMOUNT === 'true') {
        return { status: 200, body: { ok: false, received: true, error: 'amount_mismatch' } };
      }
    }
  }

  const plan = request.plan as Plan;
  const billing = request.billing as Billing;

  // Idempotencia: mismo intento de pago (hash) o misma transacción (txid) ya registrados.
  let existing: PaymentTransaction | null = null;
  if (hash) existing = await store.findTransactionByHash(hash);
  if (!existing && txid) existing = await store.findTransactionByTxId(txid);

  if (existing) {
    if (existing.status === 'paid') {
      // Si un proceso anterior registró el pago pero falló antes de aplicar el plan, se reanuda.
      if (status === 'paid') {
        const fresh = await store.getPaymentRequest(request.id);
        if (fresh && fresh.status !== 'paid') {
          const applied = await applyPaidPlan(store, request, plan, billing, now, hash);
          if (applied) return { status: 200, body: { ok: true, received: true, status: 'paid', updated: true } };
        }
      }
      return { status: 200, body: { ok: true, received: true, duplicate: true, status: 'paid' } };
    }
    // La transacción existe pero aún no está pagada (p. ej. intento fallido).
    if (status !== 'paid') {
      return { status: 200, body: { ok: true, received: true, duplicate: true, status: existing.status } };
    }
    // failed → paid: transición atómica; solo un webhook puede reclamarla.
    let claimed = false;
    try {
      claimed = await store.claimPaymentTransactionPaid(existing.id, {
        paid_at: now.toISOString(),
        provider_txid: txid ?? existing.provider_txid,
        provider_pay_request_hash: hash ?? existing.provider_pay_request_hash,
      });
    } catch (err) {
      // Otro intento con el mismo hash/txid ya ocupó el índice único: se trata como duplicado.
      const message = err instanceof Error ? err.message : String(err);
      log('[allpays] no se pudo marcar la transacción como pagada; posible duplicado concurrente', { message });
    }
    if (!claimed) {
      // Otro webhook idéntico lo reclamó primero; si la solicitud sigue sin pagar, reanudamos (idempotente).
      const fresh = await store.getPaymentRequest(request.id);
      if (fresh && fresh.status !== 'paid') {
        const applied = await applyPaidPlan(store, request, plan, billing, now, hash);
        if (applied) return { status: 200, body: { ok: true, received: true, status: 'paid', updated: true } };
      }
      return { status: 200, body: { ok: true, received: true, duplicate: true, status: 'paid' } };
    }
    const applied = await applyPaidPlan(store, request, plan, billing, now, hash);
    return {
      status: 200,
      body: applied
        ? { ok: true, received: true, status: 'paid', updated: true }
        : { ok: true, received: true, duplicate: true, status: 'paid' },
    };
  }

  if (request.status === 'paid' && status === 'paid') {
    log('[allpays] WARNING: pago adicional sobre una solicitud ya pagada; no se modifica el plan', {
      paymentId,
      requestId: request.id,
    });
    return { status: 200, body: { ok: true, received: true, duplicate: true, status: 'paid' } };
  }

  let tx: PaymentTransaction;
  try {
    tx = await store.insertPaymentTransaction({
      business_id: request.business_id,
      plan,
      billing,
      amount: Number(request.amount),
      currency: request.currency,
      provider: 'allpays',
      provider_payment_id: paymentId,
      provider_pay_request_hash: hash,
      provider_txid: txid,
      status,
      paid_at: status === 'paid' ? now.toISOString() : null,
    });
  } catch (err) {
    // Carrera con otro webhook idéntico: el índice único rechazó el insert.
    const message = err instanceof Error ? err.message : String(err);
    log('[allpays] insert de transacción falló; posible duplicado concurrente', { message });
    const raced = (hash && (await store.findTransactionByHash(hash))) || (txid && (await store.findTransactionByTxId(txid)));
    if (raced) {
      if (raced.status === 'paid' && status === 'paid') {
        const fresh = await store.getPaymentRequest(request.id);
        if (fresh && fresh.status !== 'paid') {
          const applied = await applyPaidPlan(store, request, plan, billing, now, hash);
          if (applied) return { status: 200, body: { ok: true, received: true, status: 'paid', updated: true } };
        }
      }
      return { status: 200, body: { ok: true, received: true, duplicate: true, status: raced.status } };
    }
    return { status: 500, body: { ok: false, error: 'transaction_insert_failed' } };
  }

  if (status === 'paid') {
    const applied = await applyPaidPlan(store, request, plan, billing, now, hash);
    return {
      status: 200,
      body: applied
        ? { ok: true, received: true, status: 'paid', transactionId: tx.id }
        : { ok: true, received: true, duplicate: true, status: 'paid', transactionId: tx.id },
    };
  }

  await store.updatePaymentRequest(request.id, {
    status: 'failed',
    provider_payment_id: paymentId,
    pay_request_hash: hash ?? request.pay_request_hash,
  });
  return { status: 200, body: { ok: true, received: true, status: 'failed', transactionId: tx.id } };
}

/**
 * Aplica el plan comprado UNA sola vez por solicitud de pago.
 * La solicitud se reclama con una transición atómica a `paid`; si dos webhooks del mismo pago
 * llegan a la vez, solo el que gana la reclamación actualiza el negocio y extiende la vigencia.
 */
async function applyPaidPlan(
  store: DataStore,
  request: PaymentRequest,
  plan: Plan,
  billing: Billing,
  now: Date,
  hash: string | null
): Promise<boolean> {
  const claimed = await store.claimPaymentRequestPaid(request.id, {
    paid_at: now.toISOString(),
    pay_request_hash: hash ?? request.pay_request_hash,
  });
  if (!claimed) return false;
  try {
    const business = await store.getBusinessById(request.business_id);
    if (!business) throw new Error('business_not_found_for_payment');
    const next = computeNewExpiry(business, plan, billing, now);
    await store.updateBusiness(business.id, {
      plan: next.plan,
      plan_billing: next.plan_billing,
      lifetime: next.lifetime,
      plan_expires_at: next.plan_expires_at,
      reminder_7d_sent: false,
      reminder_3d_sent: false,
      reminder_1d_sent: false,
    });
    return true;
  } catch (err) {
    // Si falla la actualización del negocio, devolvemos la solicitud a su estado anterior
    // para que el reintento de AllPays pueda aplicar el plan (el pago ya está registrado).
    try {
      await store.updatePaymentRequest(request.id, {
        status: request.status,
        paid_at: request.paid_at,
        pay_request_hash: request.pay_request_hash,
      });
    } catch (rollbackErr) {
      console.error('[allpays] no se pudo revertir el estado de la solicitud', rollbackErr);
    }
    throw err;
  }
}
