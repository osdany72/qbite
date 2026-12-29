import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  candidatePayloads,
  createAllPaysCheckoutLink,
  getAllPaysEntries,
  getAllPaysPayoutAddress,
  getAllPaysWebhookBaseUrl,
  getPaymentCheckoutUrl,
  getPaymentId,
  hmacCandidates,
  isDynamicCheckoutEnabled,
  signatureMode,
  verifyAllPaysSignature,
} from '@/lib/allpays';

const SECRET = 'secreto-de-prueba';
const PAYLOAD = 'payment_id=pay_1&status=paid&amount=25.00';

describe('verifyAllPaysSignature (HMAC-SHA256)', () => {
  const hex = createHmac('sha256', SECRET).update(PAYLOAD).digest('hex');
  const b64 = createHmac('sha256', SECRET).update(PAYLOAD).digest('base64');

  it('acepta hex en minúsculas', () => {
    expect(verifyAllPaysSignature({ secret: SECRET, signature: hex, payloads: [PAYLOAD] })).toBe(true);
  });

  it('acepta hex en mayúsculas', () => {
    expect(verifyAllPaysSignature({ secret: SECRET, signature: hex.toUpperCase(), payloads: [PAYLOAD] })).toBe(true);
  });

  it('acepta base64', () => {
    expect(verifyAllPaysSignature({ secret: SECRET, signature: b64, payloads: [PAYLOAD] })).toBe(true);
  });

  it('acepta el prefijo sha256=', () => {
    expect(verifyAllPaysSignature({ secret: SECRET, signature: `sha256=${hex}`, payloads: [PAYLOAD] })).toBe(true);
    expect(verifyAllPaysSignature({ secret: SECRET, signature: `SHA256=${b64}`, payloads: [PAYLOAD] })).toBe(true);
  });

  it('rechaza firma de otro secreto, payload alterado o firma vacía', () => {
    const other = createHmac('sha256', 'otro-secreto').update(PAYLOAD).digest('hex');
    expect(verifyAllPaysSignature({ secret: SECRET, signature: other, payloads: [PAYLOAD] })).toBe(false);
    expect(verifyAllPaysSignature({ secret: SECRET, signature: hex, payloads: [`${PAYLOAD}&extra=1`] })).toBe(false);
    expect(verifyAllPaysSignature({ secret: SECRET, signature: '', payloads: [PAYLOAD] })).toBe(false);
    expect(verifyAllPaysSignature({ secret: SECRET, signature: null, payloads: [PAYLOAD] })).toBe(false);
    expect(verifyAllPaysSignature({ secret: '', signature: hex, payloads: [PAYLOAD] })).toBe(false);
  });

  it('prueba todos los payloads candidatos (query, body, combinaciones)', () => {
    const body = '{"status":"paid"}';
    const sigBody = createHmac('sha256', SECRET).update(body).digest('hex');
    expect(verifyAllPaysSignature({ secret: SECRET, signature: sigBody, payloads: [PAYLOAD, body] })).toBe(true);
    const combo = `${body}&${PAYLOAD}`;
    const sigCombo = createHmac('sha256', SECRET).update(combo).digest('hex');
    expect(verifyAllPaysSignature({ secret: SECRET, signature: sigCombo, payloads: [PAYLOAD, body, combo] })).toBe(true);
  });

  it('hmacCandidates devuelve hex, HEX y base64 equivalentes', () => {
    const list = hmacCandidates(SECRET, PAYLOAD);
    expect(list).toHaveLength(3);
    expect(list).toContain(hex);
    expect(list).toContain(hex.toUpperCase());
    expect(list).toContain(b64);
  });
});

describe('candidatePayloads y modos de firma', () => {
  const params = new URLSearchParams('a=1&b=2');
  const query = params.toString();
  const body = '{"a":1}';

  it('query solo devuelve la query normalizada', () => {
    expect(candidatePayloads(body, params, 'query')).toEqual([query]);
  });

  it('raw_body solo devuelve el cuerpo', () => {
    expect(candidatePayloads(body, params, 'raw_body')).toEqual([body]);
  });

  it('raw_body+query y query+raw_body', () => {
    expect(candidatePayloads(body, params, 'raw_body+query')).toEqual([`${body}&${query}`]);
    expect(candidatePayloads(body, params, 'query+raw_body')).toEqual([`${query}${body}`]);
  });

  it('auto incluye query, body y combinaciones sin duplicados', () => {
    const list = candidatePayloads(body, params, 'auto');
    expect(list).toContain(query);
    expect(list).toContain(body);
    expect(list).toContain(`${body}&${query}`);
    expect(list).toContain(`${query}${body}`);
    expect(new Set(list).size).toBe(list.length);
  });

  it('auto sin body no duplica la query', () => {
    const list = candidatePayloads('', params, 'auto');
    expect(list).toEqual([query, '']);
  });

  afterEach(() => {
    process.env.ALLPAYS_SIGNATURE_PAYLOAD = 'auto';
  });

  it('signatureMode lee ALLPAYS_SIGNATURE_PAYLOAD y cae en auto si es inválido', () => {
    process.env.ALLPAYS_SIGNATURE_PAYLOAD = 'raw_body';
    expect(signatureMode()).toBe('raw_body');
    process.env.ALLPAYS_SIGNATURE_PAYLOAD = 'query';
    expect(signatureMode()).toBe('query');
    process.env.ALLPAYS_SIGNATURE_PAYLOAD = 'cualquier-cosa';
    expect(signatureMode()).toBe('auto');
    delete process.env.ALLPAYS_SIGNATURE_PAYLOAD;
    expect(signatureMode()).toBe('auto');
  });
});

describe('registro de links de pago AllPays', () => {
  const prefixes = ['NORMAL_MONTHLY', 'NORMAL_ANNUAL', 'NORMAL_LIFETIME', 'PREMIUM_MONTHLY', 'PREMIUM_ANNUAL', 'PREMIUM_LIFETIME'];

  beforeEach(() => {
    process.env.ALLPAYS_PAYMENT_ID_NORMAL_MONTHLY = 'pay_nm';
    process.env.ALLPAYS_PAYMENT_SECRET_NORMAL_MONTHLY = 'sec_nm';
    process.env.ALLPAYS_PAYMENT_ID_PREMIUM_ANNUAL = 'pay_pa';
    process.env.ALLPAYS_PAYMENT_SECRET_PREMIUM_ANNUAL = 'sec_pa';
    process.env.ALLPAYS_PAYMENT_ID_PREMIUM_LIFETIME = 'pay_pl';
  });

  afterEach(() => {
    for (const p of prefixes) {
      delete process.env[`ALLPAYS_PAYMENT_ID_${p}`];
      delete process.env[`ALLPAYS_PAYMENT_SECRET_${p}`];
    }
  });

  it('construye la URL de checkout canónica con el payment_id público', () => {
    expect(getPaymentCheckoutUrl('normal', 'monthly')).toBe('https://allpays.co/pay/pay_nm');
    expect(getPaymentCheckoutUrl('premium', 'annual')).toBe('https://allpays.co/pay/pay_pa');
    expect(getPaymentCheckoutUrl('premium', 'once')).toBe('https://allpays.co/pay/pay_pl');
    expect(getPaymentCheckoutUrl('free', 'monthly')).toBeNull();
    expect(getPaymentCheckoutUrl('normal', 'annual')).toBeNull();
    expect(getPaymentId('normal', 'monthly')).toBe('pay_nm');
    expect(getPaymentId('premium', 'monthly')).toBeNull();
  });

  it('solo lista entradas con payment_id y secret completos', () => {
    const entries = getAllPaysEntries();
    expect(entries.map((e) => `${e.plan}:${e.billing}`).sort()).toEqual(['normal:monthly', 'premium:annual']);
    expect(entries.every((e) => e.secret.startsWith('sec_'))).toBe(true);
  });
});

describe('links dinámicos de AllPays (POST /v1/payments)', () => {
  const PAYOUT = '0xb310B8536D83AeAE4533186C3eE3661B63D6C0f5';

  afterEach(() => {
    delete process.env.ALLPAYS_POLYGON_ADDRESS;
    delete process.env.ALLPAYS_WEBHOOK_BASE_URL;
    delete process.env.ALLPAYS_DYNAMIC_CHECKOUTS;
  });

  it('valida billetera Polygon, URL pública del webhook y flag de activación', () => {
    delete process.env.ALLPAYS_POLYGON_ADDRESS;
    delete process.env.ALLPAYS_WEBHOOK_BASE_URL;
    delete process.env.ALLPAYS_DYNAMIC_CHECKOUTS;
    expect(getAllPaysPayoutAddress()).toBeNull();
    expect(getAllPaysWebhookBaseUrl()).toBe('https://qbite.test/api/payments/allpays/webhook');
    expect(isDynamicCheckoutEnabled()).toBe(false);

    process.env.ALLPAYS_POLYGON_ADDRESS = 'no-es-wallet';
    process.env.ALLPAYS_DYNAMIC_CHECKOUTS = 'true';
    expect(getAllPaysPayoutAddress()).toBeNull();
    expect(isDynamicCheckoutEnabled()).toBe(false);

    process.env.ALLPAYS_POLYGON_ADDRESS = PAYOUT;
    process.env.ALLPAYS_WEBHOOK_BASE_URL = 'http://localhost:4173/api/payments/allpays/webhook';
    expect(getAllPaysWebhookBaseUrl()).toBeNull();
    expect(isDynamicCheckoutEnabled()).toBe(false);

    process.env.ALLPAYS_WEBHOOK_BASE_URL = 'https://qbite.qbitehq.workers.dev/api/payments/allpays/webhook';
    expect(isDynamicCheckoutEnabled()).toBe(true);
    expect(getAllPaysPayoutAddress()).toBe(PAYOUT);
  });

  it('crea el link con importe fijo, fee_payer customer y callback_url?ref=<solicitud>', async () => {
    let capturedUrl = '';
    let capturedInit: RequestInit | undefined;
    const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
      capturedUrl = String(url);
      capturedInit = init;
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            payment_id: 'pay_dinamico_1',
            hosted_payment_url: 'https://allpays.co/pay/pay_dinamico_1',
            payment_secret: 'sec_dinamico_1',
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }) as typeof fetch;

    const link = await createAllPaysCheckoutLink({
      plan: 'premium',
      billing: 'annual',
      ref: 'req-123',
      payoutAddress: PAYOUT,
      webhookBaseUrl: 'https://qbite.qbitehq.workers.dev/api/payments/allpays/webhook?existing=1',
      fetchImpl,
    });

    expect(link).toEqual({
      paymentId: 'pay_dinamico_1',
      hostedPaymentUrl: 'https://allpays.co/pay/pay_dinamico_1',
      secret: 'sec_dinamico_1',
    });
    expect(capturedUrl).toBe('https://api.allpays.co/v1/payments');
    expect(capturedInit?.method).toBe('POST');
    const sent = JSON.parse(String(capturedInit?.body));
    expect(sent).toEqual({
      polygon_address: PAYOUT,
      currency: 'USD',
      amount: 225,
      amount_editable: false,
      fee_payer: 'customer',
      callback_url: 'https://qbite.qbitehq.workers.dev/api/payments/allpays/webhook?existing=1&ref=req-123',
    });
  });

  it('rechaza respuestas inválidas, errores HTTP y configuración incompleta', async () => {
    const badStatus = (async () => new Response('nope', { status: 502 })) as unknown as typeof fetch;
    await expect(
      createAllPaysCheckoutLink({
        plan: 'normal',
        billing: 'monthly',
        ref: 'r1',
        payoutAddress: PAYOUT,
        webhookBaseUrl: 'https://qbite.test/webhook',
        fetchImpl: badStatus,
      })
    ).rejects.toThrow(/allpays_create_failed:502/);

    const missingSecret = (async () =>
      new Response(
        JSON.stringify({ success: true, data: { payment_id: 'pay_x', hosted_payment_url: 'https://allpays.co/pay/pay_x' } }),
        { status: 200 }
      )) as unknown as typeof fetch;
    await expect(
      createAllPaysCheckoutLink({
        plan: 'normal',
        billing: 'monthly',
        ref: 'r2',
        payoutAddress: PAYOUT,
        webhookBaseUrl: 'https://qbite.test/webhook',
        fetchImpl: missingSecret,
      })
    ).rejects.toThrow(/allpays_create_invalid_response/);

    const foreignHost = (async () =>
      new Response(
        JSON.stringify({
          success: true,
          data: {
            payment_id: 'pay_x',
            hosted_payment_url: 'https://evil.example/pay/pay_x',
            payment_secret: 's',
          },
        }),
        { status: 200 }
      )) as unknown as typeof fetch;
    await expect(
      createAllPaysCheckoutLink({
        plan: 'normal',
        billing: 'monthly',
        ref: 'r3',
        payoutAddress: PAYOUT,
        webhookBaseUrl: 'https://qbite.test/webhook',
        fetchImpl: foreignHost,
      })
    ).rejects.toThrow(/allpays_create_invalid_hosted_url/);

    await expect(
      createAllPaysCheckoutLink({
        plan: 'free',
        billing: 'monthly',
        ref: 'r4',
        payoutAddress: PAYOUT,
        webhookBaseUrl: 'https://qbite.test/webhook',
      })
    ).rejects.toThrow(/invalid_plan/);
    await expect(
      createAllPaysCheckoutLink({
        plan: 'normal',
        billing: 'monthly',
        ref: 'r5',
        payoutAddress: null,
        webhookBaseUrl: 'https://qbite.test/webhook',
      })
    ).rejects.toThrow(/missing_payout_address/);
    await expect(
      createAllPaysCheckoutLink({
        plan: 'normal',
        billing: 'monthly',
        ref: 'r6',
        payoutAddress: PAYOUT,
        webhookBaseUrl: 'http://localhost/webhook',
      })
    ).rejects.toThrow(/missing_webhook_url/);
  });
});
