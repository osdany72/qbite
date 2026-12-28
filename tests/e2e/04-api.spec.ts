import { expect, test } from '@playwright/test';

test.describe('APIs: control de acceso y validaciones del servidor', () => {
  test('pedidos: GET requiere sesión y POST ignora los precios enviados por el cliente', async ({ request }) => {
    const noAuth = await request.get('/api/orders');
    expect(noAuth.status()).toBe(401);
    expect((await noAuth.json()).error).toBe('unauthorized');

    // Aunque el cliente manipule unitPrice/price/total, el servidor usa el precio del catálogo.
    const res = await request.post('/api/orders', {
      data: {
        slug: 'demo',
        customer: { name: 'Cliente API', phone: '5551112222' },
        items: [{ productId: 'prod-refresco', quantity: 2, unitPrice: 0.01, price: 0.01, subtotal: 0.02 }],
        total: 0.01,
        fulfillment: 'pickup',
      },
    });
    expect(res.status()).toBe(201);
    const body = (await res.json()) as { ok: boolean; total: number; orderId: string; whatsappUrl: string };
    expect(body.ok).toBe(true);
    expect(body.total).toBe(3); // 2 × $1.50
    expect(body.whatsappUrl).toContain('https://wa.me/5355123456?text=');
    expect(body.orderId).toBeTruthy();
  });

  test('POST /api/orders rechaza pedidos inválidos (producto, cupón, slug, delivery sin dirección)', async ({ request }) => {
    const base = { slug: 'demo', customer: { name: 'Ana', phone: '5551112222' } };

    const badProduct = await request.post('/api/orders', { data: { ...base, items: [{ productId: 'no-existe', quantity: 1 }] } });
    expect(badProduct.status()).toBe(400);

    const empty = await request.post('/api/orders', { data: { ...base, items: [] } });
    expect(empty.status()).toBe(400);

    const badCoupon = await request.post('/api/orders', {
      data: { ...base, items: [{ productId: 'prod-refresco', quantity: 2 }], couponCode: 'NOEXISTE' },
    });
    expect(badCoupon.status()).toBe(400);

    const badSlug = await request.post('/api/orders', {
      data: { ...base, slug: 'no-existe-e2e', items: [{ productId: 'prod-refresco', quantity: 1 }] },
    });
    expect(badSlug.status()).toBe(404);

    const noAddress = await request.post('/api/orders', {
      data: { ...base, items: [{ productId: 'prod-refresco', quantity: 10 }], fulfillment: 'delivery' },
    });
    expect(noAddress.status()).toBe(400);
    expect((await noAddress.json()).error).toContain('dirección');

    // Zona norte: mínimo $15; 2 refrescos ($3) no alcanzan.
    const belowMin = await request.post('/api/orders', {
      data: {
        ...base,
        customer: { name: 'Ana', phone: '5551112222', address: 'Calle 1 #2' },
        items: [{ productId: 'prod-refresco', quantity: 2 }],
        fulfillment: 'delivery',
        zoneId: 'zone-norte',
      },
    });
    expect(belowMin.status()).toBe(400);
    expect((await belowMin.json()).error).toContain('15.00');
  });

  test('cupones: valida código, vigencia y descuento', async ({ request }) => {
    const ok = await request.post('/api/coupons/validate', { data: { slug: 'demo', code: 'bienvenido', subtotal: 20 } });
    expect(ok.status()).toBe(200);
    expect(await ok.json()).toMatchObject({ ok: true, code: 'BIENVENIDO', type: 'percentage', value: 10, discount: 2 });

    const bad = await request.post('/api/coupons/validate', { data: { slug: 'demo', code: 'NOPE', subtotal: 20 } });
    expect(bad.status()).toBe(400);
    expect((await bad.json()).ok).toBe(false);

    const zero = await request.post('/api/coupons/validate', { data: { slug: 'demo', code: 'BIENVENIDO', subtotal: 0 } });
    expect(zero.status()).toBe(400);

    const noSlug = await request.post('/api/coupons/validate', { data: { slug: 'no-existe-e2e', code: 'BIENVENIDO', subtotal: 20 } });
    expect(noSlug.status()).toBe(404);
  });

  test('webhook AllPays: 400 sin payment_id y 401 con payment_id desconocido o firma inválida', async ({ request }) => {
    const missing = await request.get('/api/payments/allpays/webhook?status=paid');
    expect(missing.status()).toBe(400);
    expect((await missing.json()).error).toBe('missing_payment_id');

    const unknown = await request.get('/api/payments/allpays/webhook?payment_id=pay_desconocido&status=paid&pay_request_hash=h', {
      headers: { 'X-AllPays-Signature': 'deadbeef' },
    });
    expect(unknown.status()).toBe(401);

    const missingPost = await request.post('/api/payments/allpays/webhook', { data: { status: 'paid' } });
    expect(missingPost.status()).toBe(400);
  });

  test('pagos, subida y analíticas: requieren sesión o son inofensivos sin datos', async ({ request }) => {
    const pay = await request.post('/api/payments/create', { data: { plan: 'premium', billing: 'monthly' } });
    expect(pay.status()).toBe(401);

    const upload = await request.post('/api/upload');
    expect(upload.status()).toBe(401);

    const csv = await request.get('/api/orders/export');
    expect(csv.status()).toBe(401);

    const analytics = await request.post('/api/analytics', { data: { slug: 'demo', event: 'menu_view' } });
    expect(analytics.status()).toBe(204);

    const analyticsBad = await request.post('/api/analytics', { data: { slug: 'demo', event: 'order_created' } });
    expect(analyticsBad.status()).toBe(204);
  });

  test('cron de recordatorios: en modo local sin CRON_SECRET responde ok sin negocios pendientes', async ({ request }) => {
    const r = await request.get('/api/cron/plan-reminders');
    expect(r.status()).toBe(200);
    const body = (await r.json()) as { ok: boolean; scanned: number; outcomes: unknown[] };
    expect(body.ok).toBe(true);
    expect(typeof body.scanned).toBe('number');
    expect(Array.isArray(body.outcomes)).toBe(true);
    // El negocio demo es Premium lifetime: nunca debe recibir avisos ni ser degradado.
    expect(body.scanned).toBe(0);
  });
});
