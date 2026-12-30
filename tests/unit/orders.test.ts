import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildWhatsAppMessage,
  computeTotals,
  couponDiscount,
  nextStatus,
  priceLines,
  validateCoupon,
} from '@/lib/orders';
import { createOrderFromPublic } from '@/lib/orders-server';
import { getStore } from '@/lib/data';
import { getBusinessBySlugHelper, makeProduct } from './helpers';
import type { Coupon, Product } from '@/lib/types';
import { isOpenNow, round2, waLink } from '@/lib/utils';
import { DEMO_OWNER_ID } from '@/lib/demo-config';

const burger: Product = makeProduct({
  id: 'p-burger',
  name: 'Hamburguesa clásica',
  price: 5.5,
  stock: 30,
  variants: [
    { name: 'Sencilla', price: 5.5 },
    { name: 'Doble', price: 8 },
  ],
  options: [
    {
      name: 'Término de la carne',
      required: true,
      choices: [
        { name: 'Bien cocida', price: 0 },
        { name: 'Al punto', price: 0 },
        { name: 'Tres cuartos', price: 0.5 },
      ],
    },
    {
      name: 'Salsas extra',
      required: false,
      choices: [
        { name: 'BBQ', price: 0.75 },
        { name: 'Picante', price: 0 },
      ],
    },
  ],
  extras: [
    { name: 'Queso extra', price: 1 },
    { name: 'Bacon', price: 1.5 },
  ],
});

const soda: Product = makeProduct({ id: 'p-soda', name: 'Refresco', price: 1.5, stock: null });
const soldOut: Product = makeProduct({ id: 'p-out', name: 'Agotado', price: 4, available: true, stock: 0 });
const hidden: Product = makeProduct({ id: 'p-hidden', name: 'Oculto', price: 4, available: false });
const catalog = [burger, soda, soldOut, hidden];

describe('priceLines (precios y opciones validados en el servidor)', () => {
  it('calcula variante + opción obligatoria + extras y multiplica por cantidad', () => {
    const res = priceLines(catalog, [
      {
        productId: 'p-burger',
        quantity: 2,
        variant: 'Doble',
        options: [
          { group: 'Término de la carne', choice: 'Al punto' },
          { group: 'Salsas extra', choice: 'BBQ' },
        ],
        extras: ['Queso extra', 'Bacon', 'Queso extra'], // duplicado se ignora
        notes: '  sin cebolla  ',
      },
    ]);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const line = res.lines[0];
    // 8 (Doble) + 0 + 0.75 (BBQ) + 1 (Queso) + 1.5 (Bacon) = 11.25
    expect(line.unit_price).toBe(11.25);
    expect(line.subtotal).toBe(22.5);
    expect(line.label).toBe('Hamburguesa clásica (Doble)');
    expect(line.notes).toBe('sin cebolla');
    expect(line.options).toEqual([
      { name: 'Término de la carne: Al punto', price: 0 },
      { name: 'Salsas extra: BBQ', price: 0.75 },
    ]);
    expect(line.extras).toEqual([
      { name: 'Queso extra', price: 1 },
      { name: 'Bacon', price: 1.5 },
    ]);
    expect(res.subtotal).toBe(22.5);
  });

  it('ignora cualquier precio enviado por el cliente (solo usa el catálogo)', () => {
    const input = { productId: 'p-soda', quantity: 3, unitPrice: 0.01, price: 0.01 } as unknown as Parameters<
      typeof priceLines
    >[1][number];
    const res = priceLines(catalog, [input]);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.lines[0].unit_price).toBe(1.5);
      expect(res.subtotal).toBe(4.5);
    }
  });

  it('exige una opción obligatoria', () => {
    const res = priceLines(catalog, [{ productId: 'p-burger', quantity: 1, variant: 'Sencilla' }]);
    expect(res).toEqual({ ok: false, error: 'Elige "Término de la carne" para "Hamburguesa clásica".' });
  });

  it('rechaza variante ausente o inválida cuando el producto tiene variantes', () => {
    expect(priceLines(catalog, [{ productId: 'p-burger', quantity: 1 }]).ok).toBe(false);
    const res = priceLines(catalog, [
      { productId: 'p-burger', quantity: 1, variant: 'Gigante', options: [{ group: 'Término de la carne', choice: 'Al punto' }] },
    ]);
    expect(res.ok).toBe(false);
  });

  it('rechaza opciones y extras que no existen', () => {
    expect(
      priceLines(catalog, [
        { productId: 'p-burger', quantity: 1, variant: 'Sencilla', options: [{ group: 'Término de la carne', choice: 'Cruda' }] },
      ]).ok
    ).toBe(false);
    expect(
      priceLines(catalog, [
        {
          productId: 'p-burger',
          quantity: 1,
          variant: 'Sencilla',
          options: [{ group: 'Término de la carne', choice: 'Al punto' }],
          extras: ['Caviar'],
        },
      ]).ok
    ).toBe(false);
  });

  it('rechaza productos inexistentes, ocultos, agotados o cantidad inválida', () => {
    expect(priceLines(catalog, [{ productId: 'nope', quantity: 1 }]).ok).toBe(false);
    expect(priceLines(catalog, [{ productId: 'p-hidden', quantity: 1 }]).ok).toBe(false);
    expect(priceLines(catalog, [{ productId: 'p-out', quantity: 1 }]).ok).toBe(false);
    expect(priceLines(catalog, [{ productId: 'p-soda', quantity: 0 }]).ok).toBe(false);
    expect(priceLines(catalog, [{ productId: 'p-soda', quantity: 51 }]).ok).toBe(false);
    expect(priceLines(catalog, []).ok).toBe(false);
  });

  it('valida stock disponible', () => {
    const res = priceLines(catalog, [{ productId: 'p-burger', quantity: 31, variant: 'Sencilla', options: [{ group: 'Término de la carne', choice: 'Al punto' }] }]);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain('Solo quedan 30');
  });

  it('un producto sin variantes usa su precio base', () => {
    const res = priceLines(catalog, [{ productId: 'p-soda', quantity: 2 }]);
    expect(res.ok && res.subtotal).toBe(3);
    if (res.ok) expect(res.lines[0].variant).toBeNull();
  });
});

describe('cupones', () => {
  const base = (over: Partial<Coupon>): Coupon => ({
    id: 'c1',
    business_id: 'b1',
    code: 'BIENVENIDO',
    type: 'percentage',
    value: 10,
    max_uses: null,
    used_count: 0,
    expires_at: null,
    active: true,
    created_at: '2026-01-01T00:00:00.000Z',
    ...over,
  });
  const now = new Date('2026-06-10T12:00:00.000Z');

  it('porcentaje y monto fijo con tope en el subtotal', () => {
    expect(couponDiscount(base({}), 19)).toBe(1.9);
    expect(couponDiscount(base({ type: 'fixed', value: 5 }), 19)).toBe(5);
    expect(couponDiscount(base({ type: 'fixed', value: 50 }), 19)).toBe(19);
  });

  it('rechaza cupón inexistente, inactivo, vencido o agotado', () => {
    expect(validateCoupon(null, 20, now).ok).toBe(false);
    expect(validateCoupon(base({ active: false }), 20, now).ok).toBe(false);
    expect(validateCoupon(base({ expires_at: '2026-06-09T23:59:59.000Z' }), 20, now).ok).toBe(false);
    expect(validateCoupon(base({ max_uses: 3, used_count: 3 }), 20, now).ok).toBe(false);
    expect(validateCoupon(base({ max_uses: 3, used_count: 2 }), 20, now)).toEqual({ ok: true, discount: 2 });
    expect(validateCoupon(base({ expires_at: '2026-06-11T00:00:00.000Z' }), 20, now)).toEqual({ ok: true, discount: 2 });
  });
});

describe('computeTotals', () => {
  const business = { delivery_cost: 2, delivery_min: 10 };

  it('recogida en el local no cobra envío', () => {
    const r = computeTotals({ subtotal: 20, discount: 2, fulfillment: 'pickup', business });
    expect(r).toEqual({ ok: true, subtotal: 20, discount: 2, delivery_cost: 0, total: 18, payment_discount: 0, tip_amount: 0 });
  });

  it('delivery sin zonas usa costo general y exige mínimo', () => {
    expect(computeTotals({ subtotal: 20, discount: 0, fulfillment: 'delivery', business })).toEqual({
      ok: true,
      subtotal: 20,
      discount: 0,
      delivery_cost: 2,
      total: 22,
      payment_discount: 0,
      tip_amount: 0,
    });
    const low = computeTotals({ subtotal: 9.99, discount: 0, fulfillment: 'delivery', business });
    expect(low.ok).toBe(false);
  });

  it('delivery con zona usa el costo y mínimo de la zona (aunque el negocio tenga otros)', () => {
    const zone = { cost: 3.5, min_order: 15, is_active: true };
    const r = computeTotals({ subtotal: 18, discount: 1.8, fulfillment: 'delivery', business, zone });
    expect(r).toEqual({ ok: true, subtotal: 18, discount: 1.8, delivery_cost: 3.5, total: 19.7, payment_discount: 0, tip_amount: 0 });
    expect(computeTotals({ subtotal: 14.99, discount: 0, fulfillment: 'delivery', business, zone }).ok).toBe(false);
    expect(
      computeTotals({ subtotal: 18, discount: 0, fulfillment: 'delivery', business, zone: { ...zone, is_active: false } }).ok
    ).toBe(false);
  });

  it('el descuento nunca hace el total negativo', () => {
    const r = computeTotals({ subtotal: 5, discount: 8, fulfillment: 'pickup', business });
    expect(r.ok && r.total).toBe(0);
  });
});

describe('buildWhatsAppMessage', () => {
  it('genera un mensaje estructurado con todos los datos del pedido', () => {
    const msg = buildWhatsAppMessage({
      orderId: 'a1b2c3d4-0000-0000-0000-000000000000',
      businessName: 'Sabor Criollo',
      customerName: 'Ana López',
      customerPhone: '+53 5555 1234',
      address: 'Calle 8 #45',
      fulfillment: 'delivery',
      zoneName: 'Zona norte',
      scheduledFor: '2026-06-10T18:30:00.000Z',
      lines: [
        {
          label: 'Hamburguesa clásica (Doble)',
          quantity: 2,
          unit_price: 9,
          subtotal: 18,
          options: [{ name: 'Término de la carne: Al punto', price: 0 }],
          extras: [{ name: 'Queso extra', price: 1 }],
          notes: 'sin cebolla',
        },
      ],
      subtotal: 18,
      discount: 1.8,
      couponCode: 'BIENVENIDO',
      deliveryCost: 3.5,
      total: 19.7,
      currency: 'USD',
      notes: 'Llamar al llegar',
    });
    expect(msg).toContain('*Nuevo pedido #A1B2C3 — Sabor Criollo*');
    expect(msg).toContain('*Cliente:* Ana López');
    expect(msg).toContain('*Teléfono:* +53 5555 1234');
    expect(msg).toContain('*Entrega:* Delivery');
    expect(msg).toContain('*Zona:* Zona norte');
    expect(msg).toContain('*Dirección:* Calle 8 #45');
    expect(msg).toContain('*Programado para:*');
    expect(msg).toContain('• 2x Hamburguesa clásica (Doble) — $18.00');
    expect(msg).toContain('· Término de la carne: Al punto');
    expect(msg).toContain('· Extra: Queso extra (+$1.00)');
    expect(msg).toContain('· Nota: sin cebolla');
    expect(msg).toContain('Subtotal: $18.00');
    expect(msg).toContain('Descuento (BIENVENIDO): -$1.80');
    expect(msg).toContain('Envío: $3.50');
    expect(msg).toContain('*Total: $19.70*');
    expect(msg).toContain('*Nota del cliente:* Llamar al llegar');
    expect(msg).toContain('Pedido #A1B2C3');
  });

  it('recogida sin cupón ni envío', () => {
    const msg = buildWhatsAppMessage({
      orderId: 'fffeee111',
      businessName: 'Mi Local',
      customerName: 'Luis',
      customerPhone: '12345',
      fulfillment: 'pickup',
      lines: [{ label: 'Refresco', quantity: 1, unit_price: 1.5, subtotal: 1.5, options: [], extras: [] }],
      subtotal: 1.5,
      discount: 0,
      deliveryCost: 0,
      total: 1.5,
      currency: 'USD',
    });
    expect(msg).toContain('*Entrega:* Recoger en el local');
    expect(msg).not.toContain('Envío:');
    expect(msg).not.toContain('Descuento');
    expect(msg).toContain('*Total: $1.50*');
  });
});

describe('utilidades de pedidos', () => {
  it('nextStatus avanza Nuevo → En preparación → Listo y se detiene', () => {
    expect(nextStatus('pending')).toBe('preparing');
    expect(nextStatus('preparing')).toBe('ready');
    expect(nextStatus('ready')).toBe('ready');
    expect(nextStatus('cancelled')).toBe('cancelled');
    expect(nextStatus('paid')).toBe('paid');
  });

  it('isOpenNow respeta horario diurno y horario que cruza medianoche', () => {
    const day = { hours_enabled: true, open_time: '09:00', close_time: '22:00', timezone: 'UTC' };
    expect(isOpenNow({ ...day, hours_enabled: false }, new Date('2026-06-10T03:00:00Z'))).toBe(true);
    expect(isOpenNow(day, new Date('2026-06-10T10:00:00Z'))).toBe(true);
    expect(isOpenNow(day, new Date('2026-06-10T09:00:00Z'))).toBe(true);
    expect(isOpenNow(day, new Date('2026-06-10T22:00:00Z'))).toBe(false);
    expect(isOpenNow(day, new Date('2026-06-10T03:00:00Z'))).toBe(false);

    const night = { hours_enabled: true, open_time: '18:00', close_time: '02:00', timezone: 'UTC' };
    expect(isOpenNow(night, new Date('2026-06-10T01:30:00Z'))).toBe(true);
    expect(isOpenNow(night, new Date('2026-06-10T20:00:00Z'))).toBe(true);
    expect(isOpenNow(night, new Date('2026-06-10T03:00:00Z'))).toBe(false);
    expect(isOpenNow(night, new Date('2026-06-10T12:00:00Z'))).toBe(false);
  });

  it('waLink codifica el mensaje y limpia el teléfono', () => {
    const url = waLink('+53 5512-3456', 'Hola & adiós');
    expect(url).toBe('https://wa.me/5355123456?text=Hola%20%26%20adi%C3%B3s');
  });

  it('round2 evita errores de coma flotante', () => {
    expect(round2(0.1 + 0.2)).toBe(0.3);
    expect(round2(1.005)).toBe(1.01);
  });
});

describe('createOrderFromPublic con el store local (flujo completo)', () => {
  const now = new Date('2026-06-10T15:00:00.000Z');
  const store = getStore();

  beforeEach(() => {
    // Base local limpia con el negocio demo (Sabor Criollo, premium lifetime, sin horario).
    getBusinessBySlugHelper.reset();
  });

  it('guarda el pedido con precios del catálogo, cupón, stock y URL de WhatsApp', async () => {
    const res = await createOrderFromPublic(
      store,
      {
        slug: 'demo',
        customer: { name: 'Ana López', phone: '+53 5555 1234' },
        items: [
          {
            productId: 'prod-clasica',
            quantity: 2,
            variant: 'Doble',
            options: [{ group: 'Término de la carne', choice: 'Al punto' }],
            extras: ['Queso extra'],
            notes: 'sin cebolla',
          },
        ],
        couponCode: 'bienvenido',
        fulfillment: 'pickup',
      },
      now
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    // 8 + 1 = 9 unitario; 18 subtotal; 10% cupón = 1.80; total 16.20
    expect(res.order.subtotal).toBe(18);
    expect(res.order.discount).toBe(1.8);
    expect(res.order.delivery_cost).toBe(0);
    expect(res.order.total).toBe(16.2);
    expect(res.order.status).toBe('pending');
    expect(res.order.currency).toBe('USD');
    expect(res.order.items).toHaveLength(1);
    expect(res.order.items[0].unit_price).toBe(9);
    expect(res.order.items[0].subtotal).toBe(18);

    expect(res.whatsappUrl).toBeTruthy();
    const url = new URL(res.whatsappUrl!);
    expect(url.origin + url.pathname).toBe('https://wa.me/5355123456');
    const text = url.searchParams.get('text') ?? '';
    expect(text).toContain('Nuevo pedido');
    expect(text).toContain('Hamburguesa clásica (Doble)');
    expect(text).toContain('BIENVENIDO');
    expect(text).toContain('$16.20');
    expect(text).toContain('Ana López');

    // Persistido y visible en el panel
    const orders = await store.listOrders('biz-demo');
    const saved = orders.find((o) => o.id === res.order.id);
    expect(saved).toBeTruthy();
    expect(saved!.items[0].product_name).toBe('Hamburguesa clásica');
    expect(saved!.whatsapp_message).toContain('Nuevo pedido');

    // Stock descontado (30 → 28) y cupón incrementado
    const products = await store.listProducts('biz-demo');
    expect(products.find((p) => p.id === 'prod-clasica')!.stock).toBe(28);
    const coupon = await store.getCouponByCode('biz-demo', 'BIENVENIDO');
    expect(coupon!.used_count).toBe(1);
  });

  it('delivery con zona Premium: aplica costo y mínimo de la zona', async () => {
    const ok = await createOrderFromPublic(
      store,
      {
        slug: 'demo',
        customer: { name: 'Luis', phone: '5550001111', address: 'Calle 8 #45' },
        items: [
          {
            productId: 'prod-clasica',
            quantity: 2,
            variant: 'Doble',
            options: [{ group: 'Término de la carne', choice: 'Al punto' }],
            extras: ['Queso extra'],
          },
        ],
        couponCode: 'BIENVENIDO',
        fulfillment: 'delivery',
        zoneId: 'zone-norte',
      },
      now
    );
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.order.delivery_cost).toBe(3.5);
      expect(ok.order.total).toBe(19.7);
      const text = (new URL(ok.whatsappUrl!).searchParams.get('text') ?? '').replace(/\*/g, '');
      expect(text).toContain('Zona: Zona norte');
      expect(text).toContain('Dirección: Calle 8 #45');
    }

    const low = await createOrderFromPublic(
      store,
      {
        slug: 'demo',
        customer: { name: 'Luis', phone: '5550001111', address: 'Calle 8 #45' },
        items: [{ productId: 'prod-refresco', quantity: 2 }],
        fulfillment: 'delivery',
        zoneId: 'zone-norte',
      },
      now
    );
    expect(low.ok).toBe(false);
    if (!low.ok) {
      expect(low.status).toBe(400);
      expect(low.error).toContain('15.00');
    }
  });

  it('delivery exige dirección', async () => {
    const res = await createOrderFromPublic(
      store,
      {
        slug: 'demo',
        customer: { name: 'Luis', phone: '5550001111' },
        items: [{ productId: 'prod-refresco', quantity: 10 }],
        fulfillment: 'delivery',
      },
      now
    );
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain('dirección');
  });

  it('cupón inexistente o inválido no crea el pedido', async () => {
    const res = await createOrderFromPublic(
      store,
      {
        slug: 'demo',
        customer: { name: 'Luis', phone: '5550001111' },
        items: [{ productId: 'prod-refresco', quantity: 2 }],
        couponCode: 'NOEXISTE',
      },
      now
    );
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toBe('Cupón no encontrado.');
  });

  it('programar pedido: exige al menos 10 minutos y máximo 30 días', async () => {
    const base = {
      slug: 'demo',
      customer: { name: 'Luis', phone: '5550001111' },
      items: [{ productId: 'prod-refresco', quantity: 1 }],
    };
    const soon = await createOrderFromPublic(store, { ...base, scheduledFor: new Date(now.getTime() + 5 * 60000).toISOString() }, now);
    expect(soon.ok).toBe(false);
    const far = await createOrderFromPublic(store, { ...base, scheduledFor: new Date(now.getTime() + 31 * 86400000).toISOString() }, now);
    expect(far.ok).toBe(false);
    const when = new Date(now.getTime() + 45 * 60000).toISOString();
    const ok = await createOrderFromPublic(store, { ...base, scheduledFor: when }, now);
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.order.scheduled_for).toBe(when);
      expect(new URL(ok.whatsappUrl!).searchParams.get('text')).toContain('Programado para:');
    }
  });

  it('rechaza slugs inexistentes y pedidos vacíos', async () => {
    const noSlug = await createOrderFromPublic(
      store,
      { slug: 'no-existe', customer: { name: 'Ana', phone: '1234567' }, items: [{ productId: 'prod-refresco', quantity: 1 }] },
      now
    );
    expect(noSlug.ok).toBe(false);
    if (!noSlug.ok) expect(noSlug.status).toBe(404);
    const empty = await createOrderFromPublic(store, { slug: 'demo', customer: { name: 'Ana', phone: '1234567' }, items: [] }, now);
    expect(empty.ok).toBe(false);
  });

  it('rechaza pedidos si el negocio está cerrado por horario', async () => {
    await store.updateBusiness('biz-demo', { hours_enabled: true, open_time: '09:00', close_time: '17:00', timezone: 'UTC' });
    const closed = await createOrderFromPublic(
      store,
      { slug: 'demo', customer: { name: 'Ana', phone: '1234567' }, items: [{ productId: 'prod-refresco', quantity: 1 }] },
      new Date('2026-06-10T20:00:00Z')
    );
    expect(closed.ok).toBe(false);
    if (!closed.ok) {
      expect(closed.status).toBe(409);
      expect(closed.error).toContain('cerrado');
    }
    const open = await createOrderFromPublic(
      store,
      { slug: 'demo', customer: { name: 'Ana', phone: '1234567' }, items: [{ productId: 'prod-refresco', quantity: 1 }] },
      new Date('2026-06-10T15:00:00Z')
    );
    expect(open.ok).toBe(true);
  });

  it('menú demo: aplica descuento del método demo y propina, y lo guarda en el pedido', async () => {
    // El negocio demo de producción tiene owner_id = DEMO_OWNER_ID; aquí lo simulamos
    // sobre el store local para probar la misma lógica del servidor.
    const demoStore = new Proxy(store, {
      get(target, prop, receiver) {
        if (prop === 'getBusinessBySlug') {
          return async (slug: string) => {
            const b = await target.getBusinessBySlug(slug);
            return b ? { ...b, owner_id: DEMO_OWNER_ID } : b;
          };
        }
        const value = Reflect.get(target, prop, receiver);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
    const res = await createOrderFromPublic(
      demoStore,
      {
        slug: 'demo',
        customer: { name: 'Ana López', phone: '+53 5555 1234' },
        items: [
          {
            productId: 'prod-clasica',
            quantity: 2,
            variant: 'Doble',
            options: [{ group: 'Término de la carne', choice: 'Al punto' }],
            extras: ['Queso extra'],
          },
        ],
        fulfillment: 'pickup',
        paymentMethod: 'transfermovil',
        tipPercent: 10,
      },
      now
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    // Subtotal 18; Transfermóvil demo -3% = 0.54; propina 10% = 1.80; total = 19.26
    expect(res.order.subtotal).toBe(18);
    expect(res.order.payment_method).toBe('transfermovil');
    expect(res.order.payment_discount).toBe(0.54);
    expect(res.order.tip_amount).toBe(1.8);
    expect(res.order.tip_percent).toBe(10);
    expect(res.order.total).toBe(19.26);

    // Un método que no está entre los del demo se ignora (no se guarda)
    const unknown = await createOrderFromPublic(
      demoStore,
      {
        slug: 'demo',
        customer: { name: 'Luis', phone: '5550001111' },
        items: [{ productId: 'prod-refresco', quantity: 1 }],
        paymentMethod: 'stripe',
      },
      now
    );
    expect(unknown.ok).toBe(true);
    if (unknown.ok) {
      expect(unknown.order.payment_method).toBeNull();
      expect(unknown.order.payment_discount).toBe(0);
    }
  });
});
