import type { Billing, Business, Plan } from './types';

export const PLAN_PRICE: Record<Plan, Record<Billing, number>> = {
  free: { monthly: 0, annual: 0, once: 0 },
  normal: { monthly: 10, annual: 90, once: 149 },
  premium: { monthly: 25, annual: 225, once: 399 },
};

export const PLAN_LABEL: Record<Plan, string> = {
  free: 'Free',
  normal: 'Normal',
  premium: 'Premium',
};

export const BILLING_LABEL: Record<Billing, string> = {
  monthly: 'mensual',
  annual: 'anual',
  once: 'pago único',
};

export const PLAN_RANK: Record<Plan, number> = { free: 0, normal: 1, premium: 2 };

export interface PlanLimits {
  menus: number;
  products: number;
}

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  free: { menus: 1, products: 10 },
  normal: { menus: 1, products: 60 },
  premium: { menus: 3, products: 200 },
};

export type Feature =
  | 'orders_panel'
  | 'csv_export'
  | 'qr_png'
  | 'coupons'
  | 'hours'
  | 'analytics'
  | 'shipping_zones'
  | 'staff'
  | 'thermal_print'
  | 'scheduled_orders'
  | 'push_sound'
  | 'brand_custom'
  | 'custom_domain'
  | 'pdf_reports'
  | 'unlimited_history';

const FEATURE_MIN_PLAN: Record<Feature, Plan> = {
  orders_panel: 'normal',
  csv_export: 'normal',
  qr_png: 'normal',
  coupons: 'normal',
  hours: 'normal',
  analytics: 'premium',
  shipping_zones: 'premium',
  staff: 'premium',
  thermal_print: 'premium',
  scheduled_orders: 'premium',
  push_sound: 'premium',
  brand_custom: 'premium',
  custom_domain: 'premium',
  pdf_reports: 'premium',
  unlimited_history: 'premium',
};

export function planPrice(plan: Plan, billing: Billing) {
  return PLAN_PRICE[plan]?.[billing] ?? 0;
}

export function billingLabel(billing: Billing) {
  return BILLING_LABEL[billing] ?? billing;
}

export function planLabel(plan: Plan) {
  return PLAN_LABEL[plan] ?? plan;
}

export function daysBetween(from: Date, to: Date) {
  return Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
}

export function planExpiryInfo(
  business: Pick<Business, 'plan' | 'lifetime' | 'plan_expires_at'>,
  now = new Date()
) {
  if (business.plan === 'free') return { active: true, daysLeft: null as number | null, expired: false };
  if (business.lifetime) return { active: true, daysLeft: null as number | null, expired: false };
  if (!business.plan_expires_at) return { active: false, daysLeft: null as number | null, expired: true };
  const expiresAt = new Date(business.plan_expires_at);
  if (Number.isNaN(expiresAt.getTime())) return { active: false, daysLeft: null as number | null, expired: true };
  const daysLeft = daysBetween(now, expiresAt);
  return { active: daysLeft > 0, daysLeft, expired: daysLeft <= 0 };
}

/** Plan realmente aplicable: si el pago venció (o el cron aún no pasó), se degrada a free. */
export function effectivePlan(
  business: Pick<Business, 'plan' | 'lifetime' | 'plan_expires_at'>,
  now = new Date()
): Plan {
  const info = planExpiryInfo(business, now);
  return info.active ? business.plan : 'free';
}

export function planLimits(plan: Plan): PlanLimits {
  return PLAN_LIMITS[plan] ?? PLAN_LIMITS.free;
}

export function can(feature: Feature, plan: Plan): boolean {
  return PLAN_RANK[plan] >= PLAN_RANK[FEATURE_MIN_PLAN[feature]];
}

export function requiredPlanLabel(feature: Feature): string {
  return PLAN_LABEL[FEATURE_MIN_PLAN[feature]];
}

/**
 * Calcula la nueva fecha de vencimiento tras un pago confirmado.
 * - 'once' => lifetime, sin vencimiento.
 * - Renovación del mismo plan aún vigente => extiende desde el vencimiento actual.
 * - Cambio de plan o plan vencido => cuenta desde ahora.
 */
export function computeNewExpiry(
  current: Pick<Business, 'plan' | 'lifetime' | 'plan_expires_at'>,
  purchasedPlan: Plan,
  billing: Billing,
  now = new Date()
): { plan: Plan; lifetime: boolean; plan_expires_at: string | null; plan_billing: Billing } {
  if (billing === 'once') {
    return { plan: purchasedPlan, lifetime: true, plan_expires_at: null, plan_billing: 'once' };
  }
  const info = planExpiryInfo(current, now);
  let base = now;
  if (info.active && !current.lifetime && current.plan === purchasedPlan && current.plan_expires_at) {
    const existing = new Date(current.plan_expires_at);
    if (existing.getTime() > now.getTime()) base = existing;
  }
  const next = addUtcMonths(base, billing === 'monthly' ? 1 : 12);
  return { plan: purchasedPlan, lifetime: false, plan_expires_at: next.toISOString(), plan_billing: billing };
}

/**
 * Suma meses en UTC ajustando al último día del mes cuando hace falta
 * (31 ene + 1 mes = 28/29 feb, no 3 mar) para no regalar días de más.
 */
function addUtcMonths(date: Date, months: number) {
  const totalMonths = date.getUTCMonth() + months;
  const year = date.getUTCFullYear() + Math.floor(totalMonths / 12);
  const month = ((totalMonths % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(
    Date.UTC(
      year,
      month,
      Math.min(date.getUTCDate(), lastDay),
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds(),
      date.getUTCMilliseconds()
    )
  );
}

/** Días de historial de pedidos visibles según el plan. */
export function historyDays(plan: Plan): number | null {
  if (plan === 'premium') return null; // ilimitado
  if (plan === 'normal') return 90;
  return 0;
}
