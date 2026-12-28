import { describe, expect, it } from 'vitest';
import {
  PLAN_LIMITS,
  PLAN_PRICE,
  can,
  computeNewExpiry,
  daysBetween,
  effectivePlan,
  historyDays,
  planExpiryInfo,
  planLimits,
  planPrice,
  requiredPlanLabel,
} from '@/lib/plans';

const addMonths = (d: Date, months: number) => {
  const x = new Date(d);
  x.setMonth(x.getMonth() + months);
  return x.toISOString();
};
const addYears = (d: Date, years: number) => {
  const x = new Date(d);
  x.setFullYear(x.getFullYear() + years);
  return x.toISOString();
};

describe('precios y límites de planes', () => {
  it('precios oficiales', () => {
    expect(PLAN_PRICE.free).toEqual({ monthly: 0, annual: 0, once: 0 });
    expect(PLAN_PRICE.normal).toEqual({ monthly: 10, annual: 90, once: 149 });
    expect(PLAN_PRICE.premium).toEqual({ monthly: 25, annual: 225, once: 399 });
    expect(planPrice('premium', 'once')).toBe(399);
  });

  it('límites de menús y productos', () => {
    expect(planLimits('free')).toEqual({ menus: 1, products: 10 });
    expect(planLimits('normal')).toEqual({ menus: 1, products: 60 });
    expect(planLimits('premium')).toEqual({ menus: 3, products: 200 });
    expect(PLAN_LIMITS.free.products).toBe(10);
  });

  it('historial de pedidos: Free 0, Normal 90 días, Premium ilimitado', () => {
    expect(historyDays('free')).toBe(0);
    expect(historyDays('normal')).toBe(90);
    expect(historyDays('premium')).toBeNull();
  });

  it('can(): Normal incluye panel, CSV, QR PNG, cupones y horario; Premium añade el resto', () => {
    for (const f of ['orders_panel', 'csv_export', 'qr_png', 'coupons', 'hours'] as const) {
      expect(can(f, 'free')).toBe(false);
      expect(can(f, 'normal')).toBe(true);
      expect(can(f, 'premium')).toBe(true);
    }
    for (const f of [
      'analytics',
      'shipping_zones',
      'staff',
      'thermal_print',
      'scheduled_orders',
      'push_sound',
      'brand_custom',
      'custom_domain',
      'pdf_reports',
      'unlimited_history',
    ] as const) {
      expect(can(f, 'free')).toBe(false);
      expect(can(f, 'normal')).toBe(false);
      expect(can(f, 'premium')).toBe(true);
    }
    expect(requiredPlanLabel('coupons')).toBe('Normal');
    expect(requiredPlanLabel('analytics')).toBe('Premium');
  });
});

describe('effectivePlan y planExpiryInfo', () => {
  const now = new Date('2026-06-10T12:00:00.000Z');

  it('Free siempre es free y activo', () => {
    expect(effectivePlan({ plan: 'free', lifetime: false, plan_expires_at: null }, now)).toBe('free');
    expect(planExpiryInfo({ plan: 'free', lifetime: false, plan_expires_at: null }, now).active).toBe(true);
  });

  it('lifetime siempre está activo aunque no tenga fecha', () => {
    const b = { plan: 'premium' as const, lifetime: true, plan_expires_at: null };
    expect(effectivePlan(b, now)).toBe('premium');
    expect(planExpiryInfo(b, now)).toMatchObject({ active: true, daysLeft: null, expired: false });
  });

  it('plan de pago con fecha futura está activo y reporta días restantes', () => {
    const b = { plan: 'normal' as const, lifetime: false, plan_expires_at: '2026-06-13T12:00:00.000Z' };
    expect(effectivePlan(b, now)).toBe('normal');
    expect(planExpiryInfo(b, now)).toEqual({ active: true, daysLeft: 3, expired: false });
  });

  it('plan vencido se trata como free inmediatamente (aunque el cron no haya pasado)', () => {
    const b = { plan: 'premium' as const, lifetime: false, plan_expires_at: '2026-06-09T12:00:00.000Z' };
    expect(effectivePlan(b, now)).toBe('free');
    expect(planExpiryInfo(b, now).expired).toBe(true);
    expect(planExpiryInfo(b, now).active).toBe(false);
  });

  it('en el instante exacto del vencimiento ya no está activo', () => {
    const b = { plan: 'normal' as const, lifetime: false, plan_expires_at: now.toISOString() };
    expect(effectivePlan(b, now)).toBe('free');
  });

  it('plan de pago sin fecha o con fecha inválida se trata como vencido', () => {
    expect(effectivePlan({ plan: 'normal', lifetime: false, plan_expires_at: null }, now)).toBe('free');
    expect(effectivePlan({ plan: 'normal', lifetime: false, plan_expires_at: 'no-es-fecha' }, now)).toBe('free');
  });

  it('daysBetween redondea hacia arriba', () => {
    expect(daysBetween(new Date('2026-06-10T12:00:00Z'), new Date('2026-06-11T13:00:00Z'))).toBe(2);
    expect(daysBetween(new Date('2026-06-10T12:00:00Z'), new Date('2026-06-10T13:00:00Z'))).toBe(1);
  });
});

describe('computeNewExpiry (renovaciones y cambios de plan)', () => {
  const now = new Date('2026-06-10T12:00:00.000Z');

  it('mensual desde free: vence en 1 mes', () => {
    const r = computeNewExpiry({ plan: 'free', lifetime: false, plan_expires_at: null }, 'normal', 'monthly', now);
    expect(r).toEqual({ plan: 'normal', lifetime: false, plan_expires_at: addMonths(now, 1), plan_billing: 'monthly' });
  });

  it('anual desde free: vence en 1 año', () => {
    const r = computeNewExpiry({ plan: 'free', lifetime: false, plan_expires_at: null }, 'premium', 'annual', now);
    expect(r.plan).toBe('premium');
    expect(r.plan_billing).toBe('annual');
    expect(r.plan_expires_at).toBe(addYears(now, 1));
  });

  it('pago único: lifetime sin vencimiento', () => {
    const r = computeNewExpiry({ plan: 'free', lifetime: false, plan_expires_at: null }, 'premium', 'once', now);
    expect(r).toEqual({ plan: 'premium', lifetime: true, plan_expires_at: null, plan_billing: 'once' });
  });

  it('renovar el mismo plan vigente extiende desde el vencimiento actual (mensual)', () => {
    const current = { plan: 'normal' as const, lifetime: false, plan_expires_at: '2026-06-25T12:00:00.000Z' };
    const r = computeNewExpiry(current, 'normal', 'monthly', now);
    const base = new Date(current.plan_expires_at);
    expect(r.plan).toBe('normal');
    expect(r.plan_expires_at).toBe(addMonths(base, 1));
    expect(r.lifetime).toBe(false);
  });

  it('renovar el mismo plan vigente extiende desde el vencimiento actual (anual)', () => {
    const current = { plan: 'premium' as const, lifetime: false, plan_expires_at: '2026-09-01T00:00:00.000Z' };
    const r = computeNewExpiry(current, 'premium', 'annual', now);
    expect(r.plan_expires_at).toBe(addYears(new Date(current.plan_expires_at), 1));
    expect(r.plan_billing).toBe('annual');
  });

  it('cambiar de plan (Normal vigente → Premium) empieza a contar desde ahora', () => {
    const current = { plan: 'normal' as const, lifetime: false, plan_expires_at: '2026-08-20T12:00:00.000Z' };
    const r = computeNewExpiry(current, 'premium', 'monthly', now);
    expect(r.plan).toBe('premium');
    expect(r.plan_expires_at).toBe(addMonths(now, 1));
  });

  it('renovar un plan vencido empieza a contar desde ahora', () => {
    const current = { plan: 'normal' as const, lifetime: false, plan_expires_at: '2026-05-01T12:00:00.000Z' };
    const r = computeNewExpiry(current, 'normal', 'monthly', now);
    expect(r.plan_expires_at).toBe(addMonths(now, 1));
    expect(r.plan).toBe('normal');
  });

  it('pasar a pago único desde un plan vigente activa lifetime', () => {
    const current = { plan: 'normal' as const, lifetime: false, plan_expires_at: '2026-08-20T12:00:00.000Z' };
    const r = computeNewExpiry(current, 'premium', 'once', now);
    expect(r).toEqual({ plan: 'premium', lifetime: true, plan_expires_at: null, plan_billing: 'once' });
  });
});
