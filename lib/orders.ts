import type {
  Business,
  CartLineInput,
  Coupon,
  OptionChoice,
  Product,
  ShippingZone,
} from './types';
import { round2 } from './utils';

export interface PricedLine {
  product: Product;
  quantity: number;
  variant: string | null;
  /** Precio unitario final: base (o variante) + opciones + extras. */
  unit_price: number;
  options: OptionChoice[];
  extras: OptionChoice[];
  notes: string | null;
  subtotal: number;
  /** Texto legible: "Hamburguesa clásica (Grande)" */
  label: string;
}

export type PriceLinesResult =
  | { ok: true; lines: PricedLine[]; subtotal: number }
  | { ok: false; error: string };

/**
 * Valida y tarifa las líneas del carrito usando SIEMPRE los precios del catálogo
 * (nunca los que manda el cliente).
 */
export function priceLines(products: Product[], inputs: CartLineInput[]): PriceLinesResult {
  if (!Array.isArray(inputs) || inputs.length === 0) return { ok: false, error: 'Tu pedido está vacío.' };
  if (inputs.length > 60) return { ok: false, error: 'Demasiados productos en un solo pedido.' };

  const byId = new Map(products.map((p) => [p.id, p]));
  const lines: PricedLine[] = [];

  for (const input of inputs) {
    const product = byId.get(input.productId);
    if (!product) return { ok: false, error: 'Un producto de tu pedido ya no está disponible.' };
    if (!product.available) return { ok: false, error: `"${product.name}" no está disponible ahora.` };

    const quantity = Math.floor(Number(input.quantity));
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > 50) {
      return { ok: false, error: `Cantidad inválida para "${product.name}".` };
    }
    if (product.stock !== null && product.stock !== undefined) {
      if (product.stock <= 0) return { ok: false, error: `"${product.name}" está agotado.` };
      if (quantity > product.stock) {
        return { ok: false, error: `Solo quedan ${product.stock} de "${product.name}".` };
      }
    }

    // Variante (tamaño, sabor…). Si el producto tiene variantes, debe elegirse una válida.
    let basePrice = Number(product.price);
    let variantName: string | null = null;
    const variants = Array.isArray(product.variants) ? product.variants : [];
    if (variants.length > 0) {
      const chosen = input.variant ? variants.find((v) => v.name === input.variant) : variants.length === 1 ? variants[0] : null;
      if (!chosen) return { ok: false, error: `Elige una opción válida para "${product.name}".` };
      variantName = chosen.name;
      basePrice = Number(chosen.price);
    }

    // Grupos de opciones (obligatorias u opcionales, una elección por grupo).
    const options: OptionChoice[] = [];
    const chosenByGroup = new Map<string, string>();
    for (const sel of input.options ?? []) {
      if (!chosenByGroup.has(sel.group)) chosenByGroup.set(sel.group, sel.choice);
    }
    for (const group of Array.isArray(product.options) ? product.options : []) {
      const chosenName = chosenByGroup.get(group.name);
      if (!chosenName) {
        if (group.required) return { ok: false, error: `Elige "${group.name}" para "${product.name}".` };
        continue;
      }
      const choice = group.choices.find((c) => c.name === chosenName);
      if (!choice) return { ok: false, error: `Opción inválida en "${group.name}" para "${product.name}".` };
      options.push({ name: `${group.name}: ${choice.name}`, price: Number(choice.price) || 0 });
    }

    // Extras (varias permitidas).
    const extras: OptionChoice[] = [];
    const seenExtras = new Set<string>();
    for (const extraName of input.extras ?? []) {
      if (seenExtras.has(extraName)) continue;
      seenExtras.add(extraName);
      const extra = (Array.isArray(product.extras) ? product.extras : []).find((e) => e.name === extraName);
      if (!extra) return { ok: false, error: `Extra inválido para "${product.name}".` };
      extras.push({ name: extra.name, price: Number(extra.price) || 0 });
    }

    const unitPrice = round2(
      basePrice + options.reduce((s, o) => s + o.price, 0) + extras.reduce((s, e) => s + e.price, 0)
    );
    const notes = (input.notes ?? '').toString().trim().slice(0, 240) || null;

    lines.push({
      product,
      quantity,
      variant: variantName,
      unit_price: unitPrice,
      options,
      extras,
      notes,
      subtotal: round2(unitPrice * quantity),
      label: variantName ? `${product.name} (${variantName})` : product.name,
    });
  }

  const subtotal = round2(lines.reduce((s, l) => s + l.subtotal, 0));
  return { ok: true, lines, subtotal };
}

export function couponDiscount(coupon: Coupon, subtotal: number): number {
  if (coupon.type === 'percentage') return round2(Math.min(subtotal, (subtotal * Number(coupon.value)) / 100));
  return round2(Math.min(subtotal, Number(coupon.value)));
}

export function validateCoupon(
  coupon: Coupon | null | undefined,
  subtotal: number,
  now = new Date()
): { ok: true; discount: number } | { ok: false; error: string } {
  if (!coupon) return { ok: false, error: 'Cupón no encontrado.' };
  if (!coupon.active) return { ok: false, error: 'Este cupón no está activo.' };
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() <= now.getTime()) {
    return { ok: false, error: 'Este cupón ya venció.' };
  }
  if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
    return { ok: false, error: 'Este cupón ya alcanzó su límite de usos.' };
  }
  if (subtotal <= 0) return { ok: false, error: 'Tu pedido está vacío.' };
  const discount = couponDiscount(coupon, subtotal);
  if (discount <= 0) return { ok: false, error: 'Este cupón no aplica a tu pedido.' };
  return { ok: true, discount };
}

export type TotalsResult =
  | { ok: true; subtotal: number; discount: number; delivery_cost: number; total: number; payment_discount: number; tip_amount: number }
  | { ok: false; error: string };

export function computeTotals(args: {
  subtotal: number;
  discount: number;
  fulfillment: 'pickup' | 'delivery';
  business: Pick<Business, 'delivery_cost' | 'delivery_min'>;
  zone?: Pick<ShippingZone, 'cost' | 'min_order' | 'is_active'> | null;
  paymentDiscount?: number;
  tipAmount?: number;
}): TotalsResult {
  const { subtotal, discount, fulfillment, business, zone, paymentDiscount = 0, tipAmount = 0 } = args;
  let deliveryCost = 0;
  if (fulfillment === 'delivery') {
    if (zone) {
      if (!zone.is_active) return { ok: false, error: 'Esta zona de envío no está disponible.' };
      if (subtotal < Number(zone.min_order)) {
        return { ok: false, error: `El pedido mínimo para esta zona es de $${Number(zone.min_order).toFixed(2)}.` };
      }
      deliveryCost = Number(zone.cost) || 0;
    } else {
      const min = Number(business.delivery_min) || 0;
      if (subtotal < min) {
        return { ok: false, error: `El pedido mínimo para delivery es de $${min.toFixed(2)}.` };
      }
      deliveryCost = Number(business.delivery_cost) || 0;
    }
  }
  const total = Math.max(0, round2(subtotal - discount - paymentDiscount + deliveryCost + tipAmount));
  return { ok: true, subtotal: round2(subtotal), discount: round2(discount), delivery_cost: round2(deliveryCost), total, payment_discount: round2(paymentDiscount), tip_amount: round2(tipAmount) };
}

export const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: 'Nuevo',
  paid: 'Pagado',
  preparing: 'En preparación',
  ready: 'Listo',
  cancelled: 'Cancelado',
};

export interface WhatsAppPayload {
  orderId: string;
  businessName: string;
  customerName: string;
  customerPhone: string;
  address?: string | null;
  fulfillment: 'pickup' | 'delivery';
  zoneName?: string | null;
  scheduledFor?: string | null;
  lines: Array<{
    label: string;
    quantity: number;
    unit_price: number;
    subtotal: number;
    options: OptionChoice[];
    extras: OptionChoice[];
    notes?: string | null;
  }>;
  subtotal: number;
  discount: number;
  couponCode?: string | null;
  deliveryCost: number;
  total: number;
  currency: string;
  notes?: string | null;
}

const f = (n: number) => `$${Number(n).toFixed(2)}`;

export function buildWhatsAppMessage(p: WhatsAppPayload): string {
  const shortId = p.orderId.replace(/-/g, '').slice(0, 6).toUpperCase();
  const out: string[] = [];
  out.push(`*Nuevo pedido #${shortId} — ${p.businessName}*`);
  out.push('');
  out.push(`*Cliente:* ${p.customerName}`);
  out.push(`*Teléfono:* ${p.customerPhone}`);
  out.push(`*Entrega:* ${p.fulfillment === 'delivery' ? 'Delivery' : 'Recoger en el local'}`);
  if (p.fulfillment === 'delivery') {
    if (p.zoneName) out.push(`*Zona:* ${p.zoneName}`);
    if (p.address) out.push(`*Dirección:* ${p.address}`);
  }
  if (p.scheduledFor) {
    const d = new Date(p.scheduledFor);
    if (!Number.isNaN(d.getTime())) {
      out.push(`*Programado para:* ${new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' }).format(d)}`);
    }
  }
  out.push('');
  out.push('*Productos:*');
  for (const line of p.lines) {
    out.push(`• ${line.quantity}x ${line.label} — ${f(line.subtotal)}`);
    for (const o of line.options) out.push(`   · ${o.name}${o.price ? ` (+${f(o.price)})` : ''}`);
    for (const e of line.extras) out.push(`   · Extra: ${e.name}${e.price ? ` (+${f(e.price)})` : ''}`);
    if (line.notes) out.push(`   · Nota: ${line.notes}`);
  }
  out.push('');
  out.push(`Subtotal: ${f(p.subtotal)}`);
  if (p.discount > 0) out.push(`Descuento${p.couponCode ? ` (${p.couponCode})` : ''}: -${f(p.discount)}`);
  if (p.fulfillment === 'delivery') out.push(`Envío: ${f(p.deliveryCost)}`);
  out.push(`*Total: ${f(p.total)}*`);
  if (p.notes) {
    out.push('');
    out.push(`*Nota del cliente:* ${p.notes}`);
  }
  out.push('');
  out.push(`Pedido #${shortId}`);
  return out.join('\n');
}

/** Siguiente valor de un estado al avanzar en el flujo del pedido. */
export function nextStatus(status: string): string {
  if (status === 'pending') return 'preparing';
  if (status === 'preparing') return 'ready';
  return status;
}
