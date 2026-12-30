import { NextRequest, NextResponse } from 'next/server';
import { getStore } from '@/lib/data';
import { couponDiscount, validateCoupon } from '@/lib/orders';
import { can, effectivePlan } from '@/lib/plans';
import { verifyOrigin } from '@/lib/csrf';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const rateMap = new Map<string, { count: number; reset: number }>();
function checkRate(ip: string, limit = 20): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.reset) {
    rateMap.set(ip, { count: 1, reset: now + 60_000 });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count++;
  return true;
}

/** Valida un cupón desde el menú público (sin exponer la lista de cupones). */
export async function POST(req: NextRequest) {
  if (!verifyOrigin(req)) return NextResponse.json({ ok: false, error: 'Origen no permitido.' }, { status: 403 });
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!checkRate(ip)) return NextResponse.json({ ok: false, error: 'Demasiadas solicitudes. Espera un momento.' }, { status: 429 });
  const body = (await req.json().catch(() => null)) as { slug?: string; code?: string; subtotal?: number } | null;
  const slug = String(body?.slug ?? '').trim().toLowerCase();
  const code = String(body?.code ?? '').trim().toUpperCase().slice(0, 40);
  const subtotal = Number(body?.subtotal);
  if (!slug || !code) return NextResponse.json({ ok: false, error: 'Escribe un código de cupón.' }, { status: 400 });
  if (!Number.isFinite(subtotal) || subtotal <= 0) {
    return NextResponse.json({ ok: false, error: 'Agrega productos a tu pedido antes de aplicar el cupón.' }, { status: 400 });
  }

  const store = getStore();
  const business = await store.getBusinessBySlug(slug);
  if (!business || !business.published) {
    return NextResponse.json({ ok: false, error: 'Este menú no está disponible.' }, { status: 404 });
  }
  const plan = effectivePlan(business);
  if (!can('coupons', plan)) {
    return NextResponse.json({ ok: false, error: 'Este negocio no tiene cupones activos.' }, { status: 400 });
  }
  const coupon = await store.getCouponByCode(business.id, code);
  const check = validateCoupon(coupon, subtotal);
  if (!check.ok || !coupon) return NextResponse.json({ ok: false, error: check.ok ? 'Cupón no válido.' : check.error }, { status: 400 });
  return NextResponse.json({
    ok: true,
    code: coupon.code,
    type: coupon.type,
    value: Number(coupon.value),
    discount: Math.min(check.discount, couponDiscount(coupon, subtotal)),
    description: coupon.type === 'percentage' ? `${coupon.value}% de descuento` : `$${Number(coupon.value).toFixed(2)} de descuento`,
  });
}
