import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  candidatePayloads,
  getAllPaysEntries,
  getPaymentCheckoutUrl,
  getPaymentId,
  hmacCandidates,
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

  it('construye la URL de checkout con el payment_id público', () => {
    expect(getPaymentCheckoutUrl('normal', 'monthly')).toBe('https://allpays.co/pay?payment_id=pay_nm');
    expect(getPaymentCheckoutUrl('premium', 'annual')).toBe('https://allpays.co/pay?payment_id=pay_pa');
    expect(getPaymentCheckoutUrl('premium', 'once')).toBe('https://allpays.co/pay?payment_id=pay_pl');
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
