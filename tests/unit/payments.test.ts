import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { canonicalQueryString, processAllPaysWebhook } from '@/lib/payments';
import { localStore, resetLocalDb } from '@/lib/data/local';
import { PLAN_PRICE } from '@/lib/plans';
import type { Billing, Plan } from '@/lib/types';
import { addMonthsIso, addYearsIso } from './helpers';

const NOW = new Date('2026-06-10T12:00:00.000Z');

type PaidPlan = Exclude<Plan, 'free'>;
type Prefix = 'NORMAL_MONTHLY' | 'NORMAL_ANNUAL' | 'NORMAL_LIFETIME' | 'PREMIUM_MONTHLY' | 'PREMIUM_ANNUAL' | 'PREMIUM_LIFETIME';

const ENTRIES: Record<Prefix, { plan: PaidPlan; billing: Billing; paymentId: string; secret: string }> = {
  NORMAL_MONTHLY: { plan: 'normal', billing: 'monthly', paymentId: 'pay_normal_monthly', secret: 'sec_normal_monthly' },
  NORMAL_ANNUAL: { plan: 'normal', billing: 'annual', paymentId: 'pay_normal_annual', secret: 'sec_normal_annual' },
  NORMAL_LIFETIME: { plan: 'normal', billing: 'once', paymentId: 'pay_normal_lifetime', secret: 'sec_normal_lifetime' },
  PREMIUM_MONTHLY: { plan: 'premium', billing: 'monthly', paymentId: 'pay_premium_monthly', secret: 'sec_premium_monthly' },
  PREMIUM_ANNUAL: { plan: 'premium', billing: 'annual', paymentId: 'pay_premium_annual', secret: 'sec_premium_annual' },
  PREMIUM_LIFETIME: { plan: 'premium', billing: 'once', paymentId: 'pay_premium_lifetime', secret: 'sec_premium_lifetime' },
};

const PREFIX_OF: Record<string, Prefix> = {
  'normal:monthly': 'NORMAL_MONTHLY',
  'normal:annual': 'NORMAL_ANNUAL',
  'normal:once': 'NORMAL_LIFETIME',
  'premium:monthly': 'PREMIUM_MONTHLY',
  'premium:annual': 'PREMIUM_ANNUAL',
  'premium:once': 'PREMIUM_LIFETIME',
};

function setAllPaysEnv() {
  for (const [prefix, e] of Object.entries(ENTRIES) as Array<[Prefix, (typeof ENTRIES)[Prefix]]>) {
    process.env[`ALLPAYS_PAYMENT_ID_${prefix}`] = e.paymentId;
    process.env[`ALLPAYS_PAYMENT_SECRET_${prefix}`] = e.secret;
  }
}

async function createBusiness(slug = 'pago-test') {
  return localStore.createBusiness({ owner_id: `owner-${slug}`, name: 'Pago Test', slug, plan: 'free' });
}

async function createRequest(plan: PaidPlan, billing: Billing, businessId: string, extra?: { created_at?: string; pay_request_hash?: string | null }) {
  const prefix = PREFIX_OF[`${plan}:${billing}`];
  const entry = ENTRIES[prefix];
  return localStore.createPaymentRequest({
    business_id: businessId,
    plan,
    billing,
    amount: PLAN_PRICE[plan][billing],
    currency: 'USD',
    provider: 'allpays',
    provider_payment_id: entry.paymentId,
    pay_request_hash: extra?.pay_request_hash ?? null,
    hosted_payment_url: `https://allpays.co/pay?payment_id=${entry.paymentId}`,
    status: 'pending',
    created_at: extra?.created_at,
  });
}

async function sendWebhook(
  prefix: Prefix,
  params: Record<string, string>,
  opts: {
    now?: Date;
    signature?: string | null;
    secret?: string;
    payloadMode?: 'query' | 'raw_body';
    rawBody?: string;
  } = {}
) {
  const entry = ENTRIES[prefix];
  const sp = new URLSearchParams(params);
  const rawQuery = sp.toString();
  let signature: string | null;
  if (opts.signature !== undefined) {
    signature = opts.signature;
  } else {
    const secret = opts.secret ?? entry.secret;
    const payload = opts.payloadMode === 'raw_body' ? (opts.rawBody ?? '') : rawQuery;
    signature = createHmac('sha256', secret).update(payload).digest('hex');
  }
  return processAllPaysWebhook(localStore, {
    params: sp,
    rawQuery,
    rawBody: opts.rawBody ?? '',
    signature,
    now: opts.now ?? NOW,
    log: () => {},
  });
}

beforeEach(() => {
  resetLocalDb();
  setAllPaysEnv();
  process.env.ALLPAYS_SIGNATURE_PAYLOAD = 'auto';
  process.env.ALLPAYS_VERIFY_AMOUNT = 'false';
});

afterEach(() => {
  process.env.ALLPAYS_SIGNATURE_PAYLOAD = 'auto';
  process.env.ALLPAYS_VERIFY_AMOUNT = 'false';
});

describe('webhook AllPays: validaciones de entrada y firma', () => {
  it('400 si falta payment_id', async () => {
    const res = await sendWebhook('NORMAL_MONTHLY', { status: 'paid' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('missing_payment_id');
  });

  it('401 con payment_id desconocido', async () => {
    const sp = new URLSearchParams({ payment_id: 'pay_otro', status: 'paid' });
    const sig = createHmac('sha256', 'x').update(sp.toString()).digest('hex');
    const res = await processAllPaysWebhook(localStore, { params: sp, rawQuery: sp.toString(), signature: sig, now: NOW, log: () => {} });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('invalid_payment_id');
  });

  it('401 si la firma es invÃ¡lida o falta, sin modificar nada', async () => {
    const biz = await createBusiness();
    const req = await createRequest('normal', 'monthly', biz.id);
    const params = { payment_id: ENTRIES.NORMAL_MONTHLY.paymentId, status: 'paid', ref: req.id };

    const bad = await sendWebhook('NORMAL_MONTHLY', params, { secret: 'secreto-equivocado' });
    expect(bad.status).toBe(401);
    expect(bad.body.error).toBe('invalid_signature');

    const missing = await sendWebhook('NORMAL_MONTHLY', params, { signature: null });
    expect(missing.status).toBe(401);

    const tampered = await sendWebhook('NORMAL_MONTHLY', { ...params, amount: '999' }, {
      signature: createHmac('sha256', ENTRIES.NORMAL_MONTHLY.secret)
        .update(new URLSearchParams(params).toString())
        .digest('hex'),
    });
    expect(tampered.status).toBe(401);

    const b = await localStore.getBusinessById(biz.id);
    expect(b!.plan).toBe('free');
    expect(b!.plan_expires_at).toBeNull();
    expect((await localStore.getPaymentRequest(req.id))!.status).toBe('pending');
  });

  it('acepta firma en base64 y con prefijo sha256=', async () => {
    const biz = await createBusiness('b64-test');
    const req = await createRequest('normal', 'monthly', biz.id);
    const sp = new URLSearchParams({ payment_id: ENTRIES.NORMAL_MONTHLY.paymentId, status: 'paid', ref: req.id });
    const b64 = createHmac('sha256', ENTRIES.NORMAL_MONTHLY.secret).update(sp.toString()).digest('base64');
    const res = await processAllPaysWebhook(localStore, {
      params: sp,
      rawQuery: sp.toString(),
      signature: `sha256=${b64}`,
      now: NOW,
      log: () => {},
    });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('paid');
    expect((await localStore.getBusinessById(biz.id))!.plan).toBe('normal');
  });

  it('modo raw_body (POST): verifica la firma sobre el cuerpo crudo', async () => {
    process.env.ALLPAYS_SIGNATURE_PAYLOAD = 'raw_body';
    const biz = await createBusiness('raw-test');
    const req = await createRequest('normal', 'monthly', biz.id);
    const rawBody = JSON.stringify({ payment_id: ENTRIES.NORMAL_MONTHLY.paymentId, status: 'paid', ref: req.id });
    const params = {
      payment_id: ENTRIES.NORMAL_MONTHLY.paymentId,
      status: 'paid',
      ref: req.id,
    };
    // Firma invÃ¡lida sobre la query no debe servir en modo raw_body.
    const wrong = await sendWebhook('NORMAL_MONTHLY', params, { rawBody, payloadMode: 'query' });
    expect(wrong.status).toBe(401);
    const ok = await sendWebhook('NORMAL_MONTHLY', params, { rawBody, payloadMode: 'raw_body' });
    expect(ok.status).toBe(200);
    expect((await localStore.getBusinessById(biz.id))!.plan).toBe('normal');
  });

  it('estado desconocido: responde 200 y no modifica nada', async () => {
    const biz = await createBusiness('unknown-test');
    const req = await createRequest('normal', 'monthly', biz.id);
    const res = await sendWebhook('NORMAL_MONTHLY', {
      payment_id: ENTRIES.NORMAL_MONTHLY.paymentId,
      status: 'pending',
      ref: req.id,
      pay_request_hash: 'hash-pending',
    });
    expect(res.status).toBe(200);
    expect(res.body.ignored).toBe('unknown_status');
    expect((await localStore.getBusinessById(biz.id))!.plan).toBe('free');
    expect(await localStore.findTransactionByHash('hash-pending')).toBeNull();
    expect((await localStore.getPaymentRequest(req.id))!.status).toBe('pending');
  });
});

describe('webhook AllPays: pago exitoso y activaciÃ³n de plan', () => {
  it('Normal mensual: activa plan, registra transacciÃ³n pagada y marca la solicitud', async () => {
    const biz = await createBusiness();
    const req = await createRequest('normal', 'monthly', biz.id);
    const res = await sendWebhook('NORMAL_MONTHLY', {
      payment_id: ENTRIES.NORMAL_MONTHLY.paymentId,
      status: 'paid',
      ref: req.id,
      pay_request_hash: 'hash-nm-1',
      txid: 'TX-NM-1',
      amount: '10.00',
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true, received: true, status: 'paid' });

    const b = (await localStore.getBusinessById(biz.id))!;
    expect(b.plan).toBe('normal');
    expect(b.plan_billing).toBe('monthly');
    expect(b.lifetime).toBe(false);
    expect(b.plan_expires_at).toBe(addMonthsIso(NOW, 1));

    const r = (await localStore.getPaymentRequest(req.id))!;
    expect(r.status).toBe('paid');
    expect(r.paid_at).toBe(NOW.toISOString());
    expect(r.pay_request_hash).toBe('hash-nm-1');

    const tx = (await localStore.findTransactionByHash('hash-nm-1'))!;
    expect(tx).toMatchObject({
      business_id: biz.id,
      plan: 'normal',
      billing: 'monthly',
      amount: 10,
      currency: 'USD',
      provider: 'allpays',
      provider_payment_id: ENTRIES.NORMAL_MONTHLY.paymentId,
      provider_pay_request_hash: 'hash-nm-1',
      provider_txid: 'TX-NM-1',
      status: 'paid',
    });
    expect(tx.paid_at).toBe(NOW.toISOString());
  });

  it('es idempotente: el mismo webhook repetido no vuelve a extender el plan', async () => {
    const biz = await createBusiness();
    const req = await createRequest('premium', 'monthly', biz.id);
    const params = {
      payment_id: ENTRIES.PREMIUM_MONTHLY.paymentId,
      status: 'paid',
      ref: req.id,
      pay_request_hash: 'hash-dup-1',
      txid: 'TX-DUP-1',
    };
    const first = await sendWebhook('PREMIUM_MONTHLY', params);
    expect(first.status).toBe(200);
    const afterFirst = (await localStore.getBusinessById(biz.id))!;
    expect(afterFirst.plan).toBe('premium');
    const expiry1 = afterFirst.plan_expires_at;

    const later = new Date(NOW.getTime() + 3 * 86400000);
    const second = await sendWebhook('PREMIUM_MONTHLY', params, { now: later });
    expect(second.status).toBe(200);
    expect(second.body).toMatchObject({ duplicate: true, status: 'paid' });

    const afterSecond = (await localStore.getBusinessById(biz.id))!;
    expect(afterSecond.plan_expires_at).toBe(expiry1);
    expect((await localStore.getPaymentRequest(req.id))!.status).toBe('paid');
  });

  it('tambiÃ©n es idempotente si el reintento llega solo con el mismo txid (sin hash)', async () => {
    const biz = await createBusiness('dup-tx');
    const req = await createRequest('normal', 'annual', biz.id);
    const base = {
      payment_id: ENTRIES.NORMAL_ANNUAL.paymentId,
      status: 'paid',
      ref: req.id,
      txid: 'TX-SOLO-1',
    };
    await sendWebhook('NORMAL_ANNUAL', { ...base, pay_request_hash: 'hash-x' });
    const expiry1 = (await localStore.getBusinessById(biz.id))!.plan_expires_at;
    const again = await sendWebhook('NORMAL_ANNUAL', base, { now: new Date(NOW.getTime() + 86400000) });
    expect(again.body).toMatchObject({ duplicate: true });
    expect((await localStore.getBusinessById(biz.id))!.plan_expires_at).toBe(expiry1);
  });

  it('Normal anual: vence en 1 aÃ±o', async () => {
    const biz = await createBusiness('annual');
    const req = await createRequest('normal', 'annual', biz.id);
    const res = await sendWebhook('NORMAL_ANNUAL', {
      payment_id: ENTRIES.NORMAL_ANNUAL.paymentId,
      status: 'paid',
      ref: req.id,
      pay_request_hash: 'hash-na-1',
    });
    expect(res.status).toBe(200);
    const b = (await localStore.getBusinessById(biz.id))!;
    expect(b.plan).toBe('normal');
    expect(b.plan_billing).toBe('annual');
    expect(b.plan_expires_at).toBe(addYearsIso(NOW, 1));
  });

  it('renovaciÃ³n del mismo plan vigente: suma el tiempo desde el vencimiento actual', async () => {
    const biz = await createBusiness('renew');
    const r1 = await createRequest('normal', 'monthly', biz.id);
    await sendWebhook('NORMAL_MONTHLY', {
      payment_id: ENTRIES.NORMAL_MONTHLY.paymentId,
      status: 'paid',
      ref: r1.id,
      pay_request_hash: 'hash-renew-1',
    });
    const mid = (await localStore.getBusinessById(biz.id))!;
    expect(mid.plan_expires_at).toBe(addMonthsIso(NOW, 1));

    const renewAt = new Date(NOW.getTime() + 10 * 86400000); // 10 dÃ­as despuÃ©s, aÃºn vigente
    const r2 = await createRequest('normal', 'annual', biz.id, { created_at: renewAt.toISOString() });
    const res = await sendWebhook(
      'NORMAL_ANNUAL',
      {
        payment_id: ENTRIES.NORMAL_ANNUAL.paymentId,
        status: 'paid',
        ref: r2.id,
        pay_request_hash: 'hash-renew-2',
      },
      { now: renewAt }
    );
    expect(res.status).toBe(200);
    const b = (await localStore.getBusinessById(biz.id))!;
    expect(b.plan).toBe('normal');
    expect(b.plan_billing).toBe('annual');
    // Extiende 1 aÃ±o desde el vencimiento anterior (NOW + 1 mes), no desde renewAt.
    expect(b.plan_expires_at).toBe(addYearsIso(new Date(addMonthsIso(NOW, 1)), 1));
  });

  it('cambio de plan Normal â†’ Premium: el nuevo tiempo cuenta desde ahora', async () => {
    const biz = await createBusiness('upgrade');
    const r1 = await createRequest('normal', 'annual', biz.id);
    await sendWebhook('NORMAL_ANNUAL', {
      payment_id: ENTRIES.NORMAL_ANNUAL.paymentId,
      status: 'paid',
      ref: r1.id,
      pay_request_hash: 'hash-up-1',
    });
    const switchAt = new Date(NOW.getTime() + 30 * 86400000);
    const r2 = await createRequest('premium', 'monthly', biz.id, { created_at: switchAt.toISOString() });
    const res = await sendWebhook(
      'PREMIUM_MONTHLY',
      {
        payment_id: ENTRIES.PREMIUM_MONTHLY.paymentId,
        status: 'paid',
        ref: r2.id,
        pay_request_hash: 'hash-up-2',
      },
      { now: switchAt }
    );
    expect(res.status).toBe(200);
    const b = (await localStore.getBusinessById(biz.id))!;
    expect(b.plan).toBe('premium');
    expect(b.plan_billing).toBe('monthly');
    expect(b.plan_expires_at).toBe(addMonthsIso(switchAt, 1));
  });

  it('plan vencido: al pagar de nuevo el tiempo cuenta desde ahora y se limpian los recordatorios', async () => {
    const biz = await createBusiness('expired');
    await localStore.updateBusiness(biz.id, {
      plan: 'normal',
      plan_billing: 'monthly',
      lifetime: false,
      plan_expires_at: '2026-05-01T00:00:00.000Z',
      reminder_7d_sent: true,
      reminder_3d_sent: true,
      reminder_1d_sent: true,
    });
    const req = await createRequest('normal', 'monthly', biz.id);
    const res = await sendWebhook('NORMAL_MONTHLY', {
      payment_id: ENTRIES.NORMAL_MONTHLY.paymentId,
      status: 'paid',
      ref: req.id,
      pay_request_hash: 'hash-exp-1',
    });
    expect(res.status).toBe(200);
    const b = (await localStore.getBusinessById(biz.id))!;
    expect(b.plan).toBe('normal');
    expect(b.plan_expires_at).toBe(addMonthsIso(NOW, 1));
    expect(b.reminder_7d_sent).toBe(false);
    expect(b.reminder_3d_sent).toBe(false);
    expect(b.reminder_1d_sent).toBe(false);
  });

  it('pago Ãºnico (lifetime): plan sin vencimiento', async () => {
    const biz = await createBusiness('lifetime');
    const req = await createRequest('premium', 'once', biz.id);
    const res = await sendWebhook('PREMIUM_LIFETIME', {
      payment_id: ENTRIES.PREMIUM_LIFETIME.paymentId,
      status: 'paid',
      ref: req.id,
      pay_request_hash: 'hash-life-1',
    });
    expect(res.status).toBe(200);
    const b = (await localStore.getBusinessById(biz.id))!;
    expect(b.plan).toBe('premium');
    expect(b.plan_billing).toBe('once');
    expect(b.lifetime).toBe(true);
    expect(b.plan_expires_at).toBeNull();
    const tx = (await localStore.findTransactionByHash('hash-life-1'))!;
    expect(tx.amount).toBe(399);
    expect(tx.billing).toBe('once');
  });

  it('resuelve la solicitud por payment_request_id, por hash o por Ãºnica pendiente', async () => {
    // 1) ref explÃ­cito entre dos pendientes del mismo link
    const biz = await createBusiness('ref');
    const oldReq = await createRequest('normal', 'monthly', biz.id, { created_at: '2026-06-10T10:00:00.000Z' });
    const newReq = await createRequest('normal', 'monthly', biz.id, { created_at: '2026-06-10T11:00:00.000Z' });
    const res = await sendWebhook('NORMAL_MONTHLY', {
      payment_id: ENTRIES.NORMAL_MONTHLY.paymentId,
      status: 'paid',
      ref: oldReq.id,
      pay_request_hash: 'hash-ref-1',
    });
    expect(res.status).toBe(200);
    expect((await localStore.getPaymentRequest(oldReq.id))!.status).toBe('paid');
    expect((await localStore.getPaymentRequest(newReq.id))!.status).toBe('pending');
  });

  it('sin ref elige la solicitud pendiente mÃ¡s reciente del link', async () => {
    const biz = await createBusiness('latest');
    const oldReq = await createRequest('normal', 'monthly', biz.id, { created_at: '2026-06-10T10:00:00.000Z' });
    const newReq = await createRequest('normal', 'monthly', biz.id, { created_at: '2026-06-10T11:00:00.000Z' });
    const res = await sendWebhook('NORMAL_MONTHLY', {
      payment_id: ENTRIES.NORMAL_MONTHLY.paymentId,
      status: 'paid',
      pay_request_hash: 'hash-latest-1',
    });
    expect(res.status).toBe(200);
    expect((await localStore.getPaymentRequest(newReq.id))!.status).toBe('paid');
    expect((await localStore.getPaymentRequest(oldReq.id))!.status).toBe('pending');
  });

  it('sin ref ni pendientes, encuentra la solicitud por pay_request_hash', async () => {
    const biz = await createBusiness('byhash');
    const req = await createRequest('normal', 'monthly', biz.id, { pay_request_hash: 'hash-preasignado' });
    const res = await sendWebhook('NORMAL_MONTHLY', {
      payment_id: ENTRIES.NORMAL_MONTHLY.paymentId,
      status: 'paid',
      pay_request_hash: 'hash-preasignado',
    });
    expect(res.status).toBe(200);
    expect((await localStore.getPaymentRequest(req.id))!.status).toBe('paid');
    expect((await localStore.getBusinessById(biz.id))!.plan).toBe('normal');
  });

  it('sin solicitud asociada: 200 y no acredita nada', async () => {
    const res = await sendWebhook('NORMAL_MONTHLY', {
      payment_id: ENTRIES.NORMAL_MONTHLY.paymentId,
      status: 'paid',
      pay_request_hash: 'hash-huerfano',
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: false, error: 'payment_request_not_found' });
    expect(await localStore.findTransactionByHash('hash-huerfano')).toBeNull();
  });

  it('un pago de un link no puede acreditar una solicitud de otro plan aunque el ref lo seÃ±ale', async () => {
    const biz = await createBusiness('cross');
    const req = await createRequest('premium', 'once', biz.id);
    // Llega un webhook vÃ¡lido del link Normal mensual ($10) con el ref de una solicitud Premium lifetime ($399).
    const res = await sendWebhook('NORMAL_MONTHLY', {
      payment_id: ENTRIES.NORMAL_MONTHLY.paymentId,
      status: 'paid',
      ref: req.id,
      pay_request_hash: 'hash-cross-1',
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: false, received: true, error: 'payment_request_not_found' });
    const b = (await localStore.getBusinessById(biz.id))!;
    expect(b.plan).toBe('free');
    expect(b.lifetime).toBe(false);
    expect((await localStore.getPaymentRequest(req.id))!.status).toBe('pending');
    expect(await localStore.findTransactionByHash('hash-cross-1')).toBeNull();
  });
});

describe('webhook AllPays: pagos fallidos y verificaciÃ³n de importe', () => {
  it('estado fallido: registra la transacciÃ³n y marca la solicitud como failed sin tocar el plan', async () => {
    const biz = await createBusiness('failed');
    const req = await createRequest('normal', 'monthly', biz.id);
    const res = await sendWebhook('NORMAL_MONTHLY', {
      payment_id: ENTRIES.NORMAL_MONTHLY.paymentId,
      status: 'declined',
      ref: req.id,
      pay_request_hash: 'hash-fail-1',
      txid: 'TX-FAIL-1',
      amount: '10.00',
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true, received: true, status: 'failed' });

    const tx = (await localStore.findTransactionByHash('hash-fail-1'))!;
    expect(tx.status).toBe('failed');
    expect(tx.paid_at).toBeNull();
    expect((await localStore.getPaymentRequest(req.id))!.status).toBe('failed');
    const b = (await localStore.getBusinessById(biz.id))!;
    expect(b.plan).toBe('free');
    expect(b.plan_expires_at).toBeNull();
  });

  it('un intento que fallÃ³ y luego se cobra: actualiza la transacciÃ³n y activa el plan', async () => {
    const biz = await createBusiness('retry');
    const req = await createRequest('premium', 'monthly', biz.id);
    await sendWebhook('PREMIUM_MONTHLY', {
      payment_id: ENTRIES.PREMIUM_MONTHLY.paymentId,
      status: 'failed',
      ref: req.id,
      pay_request_hash: 'hash-retry-1',
    });
    expect((await localStore.getBusinessById(biz.id))!.plan).toBe('free');

    const res = await sendWebhook('PREMIUM_MONTHLY', {
      payment_id: ENTRIES.PREMIUM_MONTHLY.paymentId,
      status: 'paid',
      ref: req.id,
      pay_request_hash: 'hash-retry-1',
      txid: 'TX-RETRY-1',
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true, status: 'paid', updated: true });

    const tx = (await localStore.findTransactionByHash('hash-retry-1'))!;
    expect(tx.status).toBe('paid');
    expect(tx.paid_at).toBe(NOW.toISOString());
    expect(tx.provider_txid).toBe('TX-RETRY-1');
    expect((await localStore.getBusinessById(biz.id))!.plan).toBe('premium');
    expect((await localStore.getPaymentRequest(req.id))!.status).toBe('paid');
  });

  it('un fallo posterior a un pago confirmado no degrada el plan', async () => {
    const biz = await createBusiness('paid-then-fail');
    const req = await createRequest('normal', 'monthly', biz.id);
    await sendWebhook('NORMAL_MONTHLY', {
      payment_id: ENTRIES.NORMAL_MONTHLY.paymentId,
      status: 'paid',
      ref: req.id,
      pay_request_hash: 'hash-pf-1',
    });
    const res = await sendWebhook('NORMAL_MONTHLY', {
      payment_id: ENTRIES.NORMAL_MONTHLY.paymentId,
      status: 'failed',
      ref: req.id,
      pay_request_hash: 'hash-pf-1',
    });
    expect(res.body).toMatchObject({ duplicate: true, status: 'paid' });
    expect((await localStore.getBusinessById(biz.id))!.plan).toBe('normal');
  });

  it('importe distinto: avisa y no acredita si ALLPAYS_VERIFY_AMOUNT=true', async () => {
    process.env.ALLPAYS_VERIFY_AMOUNT = 'true';
    const biz = await createBusiness('amount');
    const req = await createRequest('premium', 'annual', biz.id);
    const res = await sendWebhook('PREMIUM_ANNUAL', {
      payment_id: ENTRIES.PREMIUM_ANNUAL.paymentId,
      status: 'paid',
      ref: req.id,
      pay_request_hash: 'hash-amt-1',
      amount: '25.00',
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: false, error: 'amount_mismatch' });
    expect((await localStore.getBusinessById(biz.id))!.plan).toBe('free');
    expect(await localStore.findTransactionByHash('hash-amt-1')).toBeNull();
  });

  it('importe distinto con ALLPAYS_VERIFY_AMOUNT=false: procesa el pago (solo registra aviso)', async () => {
    const biz = await createBusiness('amount2');
    const req = await createRequest('premium', 'annual', biz.id);
    const res = await sendWebhook('PREMIUM_ANNUAL', {
      payment_id: ENTRIES.PREMIUM_ANNUAL.paymentId,
      status: 'paid',
      ref: req.id,
      pay_request_hash: 'hash-amt-2',
      amount: '25.00',
    });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('paid');
    expect((await localStore.getBusinessById(biz.id))!.plan).toBe('premium');
  });
});

describe('webhook AllPays: idempotencia bajo concurrencia y reintentos', () => {
  it('dos webhooks pagados idÃ©nticos a la vez: el plan se aplica una sola vez', async () => {
    const biz = await createBusiness('concurrent');
    const req = await createRequest('normal', 'monthly', biz.id);
    const params = {
      payment_id: ENTRIES.NORMAL_MONTHLY.paymentId,
      status: 'paid',
      ref: req.id,
      pay_request_hash: 'hash-conc-1',
      txid: 'TX-CONC-1',
    };
    const [a, b] = await Promise.all([sendWebhook('NORMAL_MONTHLY', params), sendWebhook('NORMAL_MONTHLY', params)]);
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    const applied = [a.body, b.body].filter((body) => !body.duplicate);
    expect(applied).toHaveLength(1);
    const after = (await localStore.getBusinessById(biz.id))!;
    expect(after.plan).toBe('normal');
    // Solo se sumÃ³ un mes (no dos) aunque llegaran dos notificaciones.
    expect(after.plan_expires_at).toBe(addMonthsIso(NOW, 1));
    expect((await localStore.getPaymentRequest(req.id))!.status).toBe('paid');
  });

  it('reintento pagado sin ref ni hash conocido se asocia al intento fallido mÃ¡s reciente del link', async () => {
    const biz = await createBusiness('retry-sin-ref');
    const req = await createRequest('premium', 'monthly', biz.id);
    const failed = await sendWebhook('PREMIUM_MONTHLY', {
      payment_id: ENTRIES.PREMIUM_MONTHLY.paymentId,
      status: 'failed',
      ref: req.id,
      pay_request_hash: 'hash-rf-1',
    });
    expect(failed.body).toMatchObject({ status: 'failed' });
    expect((await localStore.getPaymentRequest(req.id))!.status).toBe('failed');

    // El cliente reintenta el cobro en AllPays: nuevo hash, sin ref (si AllPays no lo reenvÃ­a).
    const paid = await sendWebhook('PREMIUM_MONTHLY', {
      payment_id: ENTRIES.PREMIUM_MONTHLY.paymentId,
      status: 'approved',
      pay_request_hash: 'hash-rf-2',
      txid: 'TX-RF-2',
    });
    expect(paid.status).toBe(200);
    expect(paid.body).toMatchObject({ ok: true, status: 'paid' });
    const after = (await localStore.getBusinessById(biz.id))!;
    expect(after.plan).toBe('premium');
    expect(after.plan_expires_at).toBe(addMonthsIso(NOW, 1));
    expect((await localStore.getPaymentRequest(req.id))!.status).toBe('paid');
    expect((await localStore.findTransactionByHash('hash-rf-1'))!.status).toBe('failed');
    expect((await localStore.findTransactionByHash('hash-rf-2'))!.status).toBe('paid');
  });

  it('una transacciÃ³n con el mismo hash no se puede insertar dos veces', async () => {
    const biz = await createBusiness('unique-hash');
    const base = {
      business_id: biz.id,
      plan: 'normal' as const,
      billing: 'monthly' as const,
      amount: 10,
      currency: 'USD',
      provider: 'allpays',
      provider_payment_id: ENTRIES.NORMAL_MONTHLY.paymentId,
      provider_pay_request_hash: 'hash-unico',
      provider_txid: null,
      status: 'failed' as const,
      paid_at: null,
    };
    await localStore.insertPaymentTransaction(base);
    await expect(localStore.insertPaymentTransaction({ ...base, provider_pay_request_hash: 'hash-unico' })).rejects.toThrow(/unique/);
  });
});

describe('webhook AllPays: links dinÃ¡micos y callback documentado', () => {
  let seq = 0;

  async function createDynamicRequest(plan: PaidPlan, billing: Billing, businessId: string) {
    seq += 1;
    const paymentId = `pay_dinamico_${seq}`;
    const secret = `sec_dinamico_${seq}`;
    await localStore.savePaymentLinkSecret(paymentId, secret);
    const req = await localStore.createPaymentRequest({
      business_id: businessId,
      plan,
      billing,
      amount: PLAN_PRICE[plan][billing],
      currency: 'USD',
      provider: 'allpays',
      provider_payment_id: paymentId,
      pay_request_hash: null,
      hosted_payment_url: `https://allpays.co/pay/${paymentId}`,
      status: 'pending',
    });
    return { req, paymentId, secret };
  }

  /** Firma como AllPays: timestamp + "\n" + query canÃ³nica (claves ordenadas). */
  async function sendDocumented(
    params: Record<string, string>,
    secret: string,
    opts: { timestamp?: string; now?: Date; rawQueryOverride?: string } = {}
  ) {
    const sp = new URLSearchParams(params);
    const timestamp = opts.timestamp ?? '1781000000';
    const canonical = canonicalQueryString(sp);
    const signature = createHmac('sha256', secret).update(`${timestamp}\n${canonical}`).digest('hex');
    return processAllPaysWebhook(localStore, {
      params: sp,
      rawQuery: opts.rawQueryOverride ?? sp.toString(),
      rawBody: '',
      signature,
      timestamp,
      now: opts.now ?? NOW,
      log: () => {},
    });
  }

  it('callback real sin `status` (solo evidencia de cobro) + timestamp/canonical: acredita el plan', async () => {
    const biz = await createBusiness('dyn-doc');
    const { req, paymentId, secret } = await createDynamicRequest('normal', 'monthly', biz.id);
    // Orden no alfabÃ©tico a propÃ³sito: la firma usa la query canÃ³nica ordenada.
    const res = await sendDocumented(
      {
        ref: req.id,
        value_coin: '10.24',
        payment_id: paymentId,
        pay_request_hash: 'dyn-hash-1',
        address_in: '0xabc',
        coin: 'polygon_usdc',
        txid_in: '0xin-1',
        txid_out: '0xout-1',
        amount_match_checkout: 'exact',
        amount_match_merchant: 'exact',
        fee_payer: 'customer',
        received_amount: '10.00',
        received_currency: 'USD',
        expected_received_amount: '10.00',
        expected_checkout_amount: '10.24',
        expected_merchant_amount: '10.00',
        coin_fiat_rate: '1',
      },
      secret,
      { rawQueryOverride: `ref=${encodeURIComponent(req.id)}&payment_id=${paymentId}&pay_request_hash=dyn-hash-1` }
    );

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true, received: true, status: 'paid' });
    const b = (await localStore.getBusinessById(biz.id))!;
    expect(b.plan).toBe('normal');
    expect(b.plan_expires_at).toBe(addMonthsIso(NOW, 1));
    const saved = (await localStore.getPaymentRequest(req.id))!;
    expect(saved.status).toBe('paid');
    expect(saved.pay_request_hash).toBe('dyn-hash-1');
    const tx = (await localStore.findTransactionByHash('dyn-hash-1'))!;
    expect(tx.status).toBe('paid');
    expect(tx.provider_payment_id).toBe(paymentId);
    expect(tx.provider_txid).toBe('0xout-1');
    expect(tx.amount).toBe(10);
  });

  it('varios pendientes del mismo plan: cada link dinÃ¡mico acredita solo a su negocio aunque no llegue ref', async () => {
    const bizA = await createBusiness('dyn-a');
    const bizB = await createBusiness('dyn-b');
    const a = await createDynamicRequest('premium', 'monthly', bizA.id);
    const b = await createDynamicRequest('premium', 'monthly', bizB.id);

    const res = await sendDocumented(
      {
        payment_id: b.paymentId,
        pay_request_hash: 'dyn-hash-b',
        txid_out: '0xout-b',
        amount_match_checkout: 'exact',
        amount_match_merchant: 'exact',
      },
      b.secret
    );
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('paid');
    expect((await localStore.getBusinessById(bizB.id))!.plan).toBe('premium');
    expect((await localStore.getBusinessById(bizA.id))!.plan).toBe('free');
    expect((await localStore.getPaymentRequest(a.req.id))!.status).toBe('pending');
    expect((await localStore.getPaymentRequest(b.req.id))!.status).toBe('paid');
  });

  it('rechaza con 401 una firma hecha con el secreto de otro link o con timestamp alterado', async () => {
    const biz = await createBusiness('dyn-bad-sig');
    const { req, paymentId, secret } = await createDynamicRequest('normal', 'monthly', biz.id);
    const params = {
      ref: req.id,
      payment_id: paymentId,
      pay_request_hash: 'dyn-hash-bad',
      txid_out: '0xout-bad',
      amount_match_checkout: 'exact',
    };
    const wrongSecret = await sendDocumented(params, 'secreto-de-otro-link');
    expect(wrongSecret.status).toBe(401);

    const sp = new URLSearchParams(params);
    const timestamp = '1781000000';
    const signature = createHmac('sha256', secret)
      .update(`${timestamp}\n${canonicalQueryString(sp)}`)
      .digest('hex');
    const wrongTimestamp = await processAllPaysWebhook(localStore, {
      params: sp,
      rawQuery: sp.toString(),
      signature,
      timestamp: '1781000001',
      now: NOW,
      log: () => {},
    });
    expect(wrongTimestamp.status).toBe(401);
    expect((await localStore.getBusinessById(biz.id))!.plan).toBe('free');
    expect(await localStore.findTransactionByHash('dyn-hash-bad')).toBeNull();
  });

  it('underpaid: aunque el intento estÃ© completado, no acredita plan ni registra transacciÃ³n', async () => {
    const biz = await createBusiness('dyn-underpaid');
    const { req, paymentId, secret } = await createDynamicRequest('premium', 'annual', biz.id);
    for (const checkout of ['underpaid', 'exact']) {
      const res = await sendDocumented(
        {
          ref: req.id,
          payment_id: paymentId,
          pay_request_hash: `dyn-hash-under-${checkout}`,
          txid_out: `0xout-under-${checkout}`,
          status: 'completed',
          amount_match_checkout: checkout === 'underpaid' ? 'underpaid' : 'exact',
          amount_match_merchant: 'underpaid',
        },
        secret
      );
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ ok: false, ignored: 'amount_mismatch', error: 'amount_mismatch' });
    }
    expect((await localStore.getBusinessById(biz.id))!.plan).toBe('free');
    expect((await localStore.getPaymentRequest(req.id))!.status).toBe('pending');
    expect(await localStore.findTransactionByHash('dyn-hash-under-underpaid')).toBeNull();
    expect(await localStore.findTransactionByHash('dyn-hash-under-exact')).toBeNull();
  });

  it('overpaid se acepta y un duplicado posterior no vuelve a extender el plan', async () => {
    const biz = await createBusiness('dyn-overpaid');
    const { req, paymentId, secret } = await createDynamicRequest('normal', 'annual', biz.id);
    const params = {
      ref: req.id,
      payment_id: paymentId,
      pay_request_hash: 'dyn-hash-over',
      txid_out: '0xout-over',
      amount_match_checkout: 'overpaid',
      amount_match_merchant: 'exact',
    };
    const first = await sendDocumented(params, secret);
    expect(first.status).toBe(200);
    expect(first.body.status).toBe('paid');
    const expiry = (await localStore.getBusinessById(biz.id))!.plan_expires_at;
    expect(expiry).toBe(addYearsIso(NOW, 1));

    const again = await sendDocumented(params, secret, { now: new Date(NOW.getTime() + 3 * 86400000) });
    expect(again.status).toBe(200);
    expect(again.body).toMatchObject({ duplicate: true, status: 'paid' });
    expect((await localStore.getBusinessById(biz.id))!.plan_expires_at).toBe(expiry);
  });

  it('un payment_id con secreto guardado pero sin solicitud asociada devuelve 401', async () => {
    await localStore.savePaymentLinkSecret('pay_huerfano_din', 'sec_huerfano_din');
    const res = await sendDocumented(
      { payment_id: 'pay_huerfano_din', pay_request_hash: 'h', txid_out: 't', amount_match_checkout: 'exact' },
      'sec_huerfano_din'
    );
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('invalid_payment_id');
  });
});

