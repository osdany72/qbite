import { createHmac, timingSafeEqual } from 'node:crypto';
import { appUrl } from './env';
import { planPrice } from './plans';
import type { Billing, Plan } from './types';

export type { Billing, Plan };

export const ALLPAYS_API_BASE = 'https://api.allpays.co';
export const ALLPAYS_FEE_PAYER = 'customer' as const;

export type AllPaysEntry = {
  plan: Plan;
  billing: Billing;
  paymentId: string;
  secret: string;
};

const env = (name: string) => process.env[name] ?? '';

const REGISTRY: Array<{ plan: Plan; billing: Billing; prefix: string }> = [
  { plan: 'normal', billing: 'monthly', prefix: 'NORMAL_MONTHLY' },
  { plan: 'normal', billing: 'annual', prefix: 'NORMAL_ANNUAL' },
  { plan: 'normal', billing: 'once', prefix: 'NORMAL_LIFETIME' },
  { plan: 'premium', billing: 'monthly', prefix: 'PREMIUM_MONTHLY' },
  { plan: 'premium', billing: 'annual', prefix: 'PREMIUM_ANNUAL' },
  { plan: 'premium', billing: 'once', prefix: 'PREMIUM_LIFETIME' },
];

export function getAllPaysEntries(): AllPaysEntry[] {
  const out: AllPaysEntry[] = [];
  for (const item of REGISTRY) {
    const paymentId = env(`ALLPAYS_PAYMENT_ID_${item.prefix}`);
    const secret = env(`ALLPAYS_PAYMENT_SECRET_${item.prefix}`);
    if (paymentId && secret) out.push({ ...item, paymentId, secret });
  }
  return out;
}

/** Busca la entrada de un payment_id aunque el secret no esté configurado (útil para checkout). */
export function findEntryByPaymentId(paymentId: string): { plan: Plan; billing: Billing; prefix: string } | null {
  const reg = REGISTRY.find((item) => env(`ALLPAYS_PAYMENT_ID_${item.prefix}`) === paymentId);
  return reg ?? null;
}

/**
 * URL de pago AllPays. Solo necesita el payment_id público; el secret se usa
 * únicamente en el servidor para verificar el webhook.
 */
export function getPaymentCheckoutUrl(plan: Plan, billing: Billing): string | null {
  if (plan === 'free') return null;
  const reg = REGISTRY.find((item) => item.plan === plan && item.billing === billing);
  if (!reg) return null;
  const paymentId = env(`ALLPAYS_PAYMENT_ID_${reg.prefix}`);
  if (!paymentId) return null;
  // Formato canónico devuelto por la API en hosted_payment_url.
  return `https://allpays.co/pay/${encodeURIComponent(paymentId)}`;
}

/** Billetera Polygon donde AllPays liquida los pagos (USDC). */
export function getAllPaysPayoutAddress(): string | null {
  const address = env('ALLPAYS_POLYGON_ADDRESS').trim();
  return /^0x[a-fA-F0-9]{40}$/.test(address) ? address : null;
}

function normalizePublicWebhookUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    const local = ['localhost', '127.0.0.1', '0.0.0.0', '::1'].includes(url.hostname);
    if (url.protocol !== 'https:' || local) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** URL pública del webhook; AllPays conserva sus query params (p. ej. ?ref=...). */
export function getAllPaysWebhookBaseUrl(): string | null {
  const raw = env('ALLPAYS_WEBHOOK_BASE_URL') || `${appUrl()}/api/payments/allpays/webhook`;
  return normalizePublicWebhookUrl(raw);
}

/**
 * Con checkout dinámico cada compra crea un link AllPays único con
 * callback_url?ref=<payment_request_id>. Así el webhook queda firmado con el
 * secreto de ese link y atribuido sin ambigüedad, aunque el cliente tenga
 * varias compras pendientes.
 *
 * Se activa explícitamente con ALLPAYS_DYNAMIC_CHECKOUTS=true; si falla, la
 * ruta de checkout usa el link estático como respaldo.
 */
export function isDynamicCheckoutEnabled(): boolean {
  return (
    env('ALLPAYS_DYNAMIC_CHECKOUTS').toLowerCase() === 'true' &&
    Boolean(getAllPaysPayoutAddress()) &&
    Boolean(getAllPaysWebhookBaseUrl())
  );
}

export interface AllPaysCreatedLink {
  paymentId: string;
  hostedPaymentUrl: string;
  secret: string;
}

/**
 * Crea un link de pago AllPays por checkout (POST /v1/payments) con el importe
 * fijo del plan y callback_url apuntando al webhook con ?ref=<solicitud>.
 */
export async function createAllPaysCheckoutLink(opts: {
  plan: Plan;
  billing: Billing;
  ref: string;
  payoutAddress?: string | null;
  webhookBaseUrl?: string | null;
  fetchImpl?: typeof fetch;
}): Promise<AllPaysCreatedLink> {
  if (opts.plan === 'free') throw new Error('invalid_plan');
  const payout = opts.payoutAddress ?? getAllPaysPayoutAddress();
  if (!payout) throw new Error('missing_payout_address');
  const webhookBase =
    opts.webhookBaseUrl != null ? normalizePublicWebhookUrl(opts.webhookBaseUrl) : getAllPaysWebhookBaseUrl();
  if (!webhookBase) throw new Error('missing_webhook_url');
  if (!opts.ref) throw new Error('missing_ref');

  const callback = new URL(webhookBase);
  callback.searchParams.set('ref', opts.ref);

  const amount = planPrice(opts.plan, opts.billing);
  const doFetch = opts.fetchImpl ?? fetch;
  const res = await doFetch(`${ALLPAYS_API_BASE}/v1/payments`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      polygon_address: payout,
      currency: 'USD',
      amount,
      amount_editable: false,
      fee_payer: ALLPAYS_FEE_PAYER,
      callback_url: callback.toString(),
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const json = (await res.json().catch(() => null)) as
    | {
        success?: boolean;
        data?: { payment_id?: unknown; hosted_payment_url?: unknown; payment_secret?: unknown };
        error?: unknown;
      }
    | null;
  if (!res.ok || !json?.success || !json.data) {
    throw new Error(`allpays_create_failed:${res.status}`);
  }
  const { payment_id: paymentId, hosted_payment_url: hosted, payment_secret: secret } = json.data;
  if (typeof paymentId !== 'string' || typeof secret !== 'string' || typeof hosted !== 'string') {
    throw new Error('allpays_create_invalid_response');
  }
  const hostedUrl = new URL(hosted);
  if (hostedUrl.protocol !== 'https:' || hostedUrl.hostname !== 'allpays.co') {
    throw new Error('allpays_create_invalid_hosted_url');
  }
  return { paymentId, hostedPaymentUrl: hostedUrl.toString(), secret };
}

export function getPaymentId(plan: Plan, billing: Billing): string | null {
  const reg = REGISTRY.find((item) => item.plan === plan && item.billing === billing);
  if (!reg) return null;
  return env(`ALLPAYS_PAYMENT_ID_${reg.prefix}`) || null;
}

export function findSecretByPaymentId(paymentId: string): string | null {
  const reg = findEntryByPaymentId(paymentId);
  if (!reg) return null;
  const secret = env(`ALLPAYS_PAYMENT_SECRET_${reg.prefix}`);
  return secret || null;
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

function normalizeSignature(signature: string) {
  return signature.trim().replace(/^sha256=/i, '');
}

export function hmacCandidates(secret: string, payload: string): string[] {
  const hmac = createHmac('sha256', secret);
  hmac.update(payload);
  const digest = hmac.digest();
  return [digest.toString('hex'), digest.toString('hex').toUpperCase(), digest.toString('base64')];
}

export type SignatureMode = 'auto' | 'query' | 'raw_body' | 'raw_body+query' | 'query+raw_body';

export function candidatePayloads(rawBody: string, searchParams: URLSearchParams, mode: SignatureMode = 'auto') {
  const query = searchParams.toString();
  switch (mode) {
    case 'query':
      return [query];
    case 'raw_body':
      return [rawBody];
    case 'raw_body+query':
      return [rawBody && query ? `${rawBody}&${query}` : rawBody || query];
    case 'query+raw_body':
      return [`${query}${rawBody}`];
    case 'auto':
    default:
      return Array.from(
        new Set([
          query,
          rawBody,
          rawBody && query ? `${rawBody}&${query}` : rawBody || query,
          `${query}${rawBody}`,
        ])
      );
  }
}

/**
 * Verifica la firma `X-AllPays-Signature`.
 *
 * Se soporta HMAC-SHA256 (hex mayúsculas/minúsculas o base64) sobre:
 *  - la query string tal como llega (modo por defecto en GET),
 *  - el raw body (modo por defecto en POST),
 *  - o ambos.
 *
 * El modo se controla con ALLPAYS_SIGNATURE_PAYLOAD ('auto' por defecto).
 * Cualquier variante exige conocer el payment_secret, así que probar varias
 * canonicalizaciones en 'auto' no debilita la verificación.
 */
export function verifyAllPaysSignature(opts: {
  secret: string;
  signature: string | null | undefined;
  payloads: string[];
}): boolean {
  const signature = opts.signature ? normalizeSignature(opts.signature) : '';
  if (!signature) return false;
  if (!opts.secret) return false;

  let valid = false;
  for (const payload of opts.payloads) {
    for (const candidate of hmacCandidates(opts.secret, payload)) {
      // Sin early-exit: se evalúan todos los candidatos.
      if (safeEqual(candidate, signature)) valid = true;
    }
  }
  return valid;
}

export function signatureMode(): SignatureMode {
  const raw = (process.env.ALLPAYS_SIGNATURE_PAYLOAD ?? 'auto').toLowerCase();
  if (raw === 'query' || raw === 'raw_body' || raw === 'raw_body+query' || raw === 'query+raw_body') return raw;
  return 'auto';
}
