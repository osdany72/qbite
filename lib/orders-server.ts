import 'server-only';
import type { DataStore } from './store';
import { makeId } from './store';
import type { CreateOrderInput, OrderWithItems } from './types';
import {
  buildWhatsAppMessage,
  computeTotals,
  priceLines,
  validateCoupon,
  type PricedLine,
} from './orders';
import { getDemoPaymentMethods, getDemoTipSettings, isDemoBusiness } from './demo-config';
import { can, effectivePlan } from './plans';
import { isOpenNow, normalizePhone, round2, waLink } from './utils';

export type CreateOrderResult =
  | { ok: true; order: OrderWithItems; whatsappUrl: string | null }
  | { ok: false; status: number; error: string };

export async function createOrderFromPublic(
  store: DataStore,
  rawInput: CreateOrderInput,
  now = new Date()
): Promise<CreateOrderResult> {
  const input = sanitizeOrderInput(rawInput);
  if (!input) return { ok: false, status: 400, error: 'Revisa los datos de tu pedido.' };

  const business = await store.getBusinessBySlug(input.slug);
  if (!business || !business.published) {
    return { ok: false, status: 404, error: 'Este menú no está disponible.' };
  }

  const plan = effectivePlan(business, now);
  const hoursActive = can('hours', plan) && business.hours_enabled;
  if (!isOpenNow({ ...business, hours_enabled: hoursActive }, now)) {
    return { ok: false, status: 409, error: 'El negocio está cerrado en este momento. Vuelve en horario de atención.' };
  }

  const [menus, allProducts, zones] = await Promise.all([
    store.listMenus(business.id),
    store.listProducts(business.id),
    store.listZones(business.id),
  ]);

  const activeMenu = menus.find((m) => m.is_active) ?? menus[0];
  if (!activeMenu) return { ok: false, status: 404, error: 'Este menú aún no tiene productos.' };
  const menuProducts = allProducts.filter((p) => p.menu_id === activeMenu.id);

  const priced = priceLines(menuProducts, input.items);
  if (!priced.ok) return { ok: false, status: 400, error: priced.error };

  // Cupón (función desde Normal)
  let discount = 0;
  let couponId: string | null = null;
  const couponCode = input.couponCode?.trim().toUpperCase() || null;
  if (couponCode) {
    if (!can('coupons', plan)) {
      return { ok: false, status: 400, error: 'Este negocio no tiene cupones activos.' };
    }
    const coupon = await store.getCouponByCode(business.id, couponCode);
    const check = validateCoupon(coupon, priced.subtotal, now);
    if (!check.ok) return { ok: false, status: 400, error: check.error };
    discount = check.discount;
    couponId = coupon?.id ?? null;
  }

  // Método de pago y descuento por método (los demos usan métodos de ejemplo)
  const isDemo = isDemoBusiness(business);
  let paymentMethod = input.paymentMethod ?? null;
  let paymentDiscount = 0;
  if (paymentMethod) {
    try {
      const methods = isDemo
        ? getDemoPaymentMethods(business.id, business.slug)
        : await store.listPaymentMethods(business.id);
      const pm = methods.find((m) => m.method_type === paymentMethod && m.enabled);
      if (!pm) {
        paymentMethod = null;
      } else if (pm.discount_percent > 0) {
        paymentDiscount = round2((priced.subtotal * pm.discount_percent) / 100);
      }
    } catch {
      // si falla, sin método ni descuento por pago
      paymentMethod = null;
    }
  }

  // Propina (los demos tienen propina de ejemplo activada)
  const tipPercent = input.tipPercent ?? 0;
  const tipSettings = isDemo
    ? getDemoTipSettings(business.id)
    : await store.getTipSettings(business.id).catch(() => null);
  let tipAmount = 0;
  if (tipSettings?.enabled && tipPercent > 0) {
    tipAmount = round2((priced.subtotal * tipPercent) / 100);
  }

  // Entrega
  const fulfillment = input.fulfillment === 'delivery' ? 'delivery' : 'pickup';
  let zone = null;
  if (fulfillment === 'delivery' && input.zoneId && can('shipping_zones', plan)) {
    zone = zones.find((z) => z.id === input.zoneId) ?? null;
  }
  if (fulfillment === 'delivery' && (!input.customer.address || input.customer.address.length < 5)) {
    return { ok: false, status: 400, error: 'Escribe la dirección de entrega.' };
  }

  const totals = computeTotals({
    subtotal: priced.subtotal,
    discount,
    fulfillment,
    business,
    zone,
    paymentDiscount,
    tipAmount,
  });
  if (!totals.ok) return { ok: false, status: 400, error: totals.error };

  // Pedido programado (solo Premium y plan vigente)
  let scheduledFor: string | null = null;
  if (input.scheduledFor) {
    if (!can('scheduled_orders', plan)) {
      return { ok: false, status: 400, error: 'Programar pedidos está disponible en el plan Premium.' };
    }
    const when = new Date(input.scheduledFor);
    if (Number.isNaN(when.getTime()) || when.getTime() < now.getTime() + 10 * 60 * 1000) {
      return { ok: false, status: 400, error: 'Elige una hora de entrega con al menos 10 minutos de margen.' };
    }
    if (when.getTime() > now.getTime() + 30 * 24 * 60 * 60 * 1000) {
      return { ok: false, status: 400, error: 'Solo puedes programar pedidos hasta 30 días antes.' };
    }
    scheduledFor = when.toISOString();
  }

  const orderId = makeId();
  const lineForMessage = (l: PricedLine) => ({
    label: l.label,
    quantity: l.quantity,
    unit_price: l.unit_price,
    subtotal: l.subtotal,
    options: l.options,
    extras: l.extras,
    notes: l.notes,
  });

  const whatsappMessage = buildWhatsAppMessage({
    orderId,
    businessName: business.name,
    customerName: input.customer.name!,
    customerPhone: input.customer.phone!,
    address: input.customer.address,
    fulfillment,
    zoneName: zone?.name ?? null,
    scheduledFor,
    lines: priced.lines.map(lineForMessage),
    subtotal: totals.subtotal,
    discount: totals.discount,
    couponCode: discount > 0 ? couponCode : null,
    deliveryCost: totals.delivery_cost,
    total: totals.total,
    currency: business.primary_currency,
    notes: input.notes,
  });

  const order = await store.createOrder(
    {
      id: orderId,
      business_id: business.id,
      menu_id: activeMenu.id,
      customer_name: input.customer.name!,
      customer_phone: input.customer.phone!,
      customer_address: input.customer.address ?? null,
      status: 'pending',
      subtotal: totals.subtotal,
      discount: totals.discount,
      delivery_cost: totals.delivery_cost,
      total: totals.total,
      currency: business.primary_currency,
      notes: input.notes ?? null,
      scheduled_for: scheduledFor,
      whatsapp_message: whatsappMessage,
      payment_method: paymentMethod,
      payment_discount: totals.payment_discount,
      tip_amount: totals.tip_amount,
      tip_percent: tipPercent,
    },
    priced.lines.map((l) => ({
      product_id: l.product.id,
      product_name: l.product.name,
      unit_price: l.unit_price,
      quantity: l.quantity,
      notes: l.notes,
      options: l.options,
      extras: l.extras,
      subtotal: l.subtotal,
    }))
  );

  // Efectos secundarios best-effort (no bloquean la respuesta si fallan)
  try {
    for (const l of priced.lines) {
      if (l.product.stock !== null && l.product.stock !== undefined) {
        await store.decrementStock(l.product.id, l.quantity);
      }
    }
    if (couponId) await store.incrementCouponUse(couponId);
    await store.trackEvent(business.id, 'order_created', { orderId, total: totals.total });
  } catch (err) {
    console.error('[orders] post-create side effects failed', err);
  }

  const digits = normalizePhone(business.whatsapp ?? '');
  const whatsappUrl = digits.length >= 8 ? waLink(digits, whatsappMessage) : null;

  return { ok: true, order, whatsappUrl };
}

function sanitizeOrderInput(raw: CreateOrderInput): CreateOrderInput | null {
  if (!raw || typeof raw !== 'object') return null;
  const slug = String(raw.slug ?? '').trim().toLowerCase();
  const name = String(raw.customer?.name ?? '').trim().slice(0, 80);
  const phone = String(raw.customer?.phone ?? '').trim().slice(0, 30);
  const address = raw.customer?.address ? String(raw.customer.address).trim().slice(0, 240) : null;
  const notes = raw.notes ? String(raw.notes).trim().slice(0, 500) : null;
  const paymentMethod = raw.paymentMethod ? String(raw.paymentMethod).trim().slice(0, 30) : null;
  const tipPercent = raw.tipPercent ? Math.max(0, Math.min(100, Number(raw.tipPercent))) : 0;
  if (!slug || name.length < 2 || phone.replace(/\D/g, '').length < 5) return null;
  if (!Array.isArray(raw.items) || raw.items.length === 0) return null;
  return {
    slug,
    customer: { name, phone, address },
    items: raw.items,
    couponCode: raw.couponCode ? String(raw.couponCode).trim().slice(0, 40) : null,
    fulfillment: raw.fulfillment === 'delivery' ? 'delivery' : 'pickup',
    zoneId: raw.zoneId ? String(raw.zoneId) : null,
    notes,
    scheduledFor: raw.scheduledFor ? String(raw.scheduledFor) : null,
    paymentMethod: paymentMethod as CreateOrderInput['paymentMethod'],
    tipPercent,
  };
}
