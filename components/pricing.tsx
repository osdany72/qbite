'use client';

import * as React from 'react';
import Link from 'next/link';
import { Check, Minus } from 'lucide-react';
import { PLAN_PRICE, billingLabel } from '@/lib/plans';
import type { Billing, Plan } from '@/lib/types';
import { cn } from '@/lib/utils';

const PLAN_FEATURES: Record<Plan, Array<{ text: string; included: boolean }>> = {
  free: [
    { text: '1 menú', included: true },
    { text: 'Hasta 10 productos', included: true },
    { text: 'Link público y pedidos por WhatsApp', included: true },
    { text: 'QR básico para compartir', included: true },
    { text: 'Marca de agua de Qbite en el menú', included: true },
    { text: 'Sin panel de pedidos', included: false },
    { text: 'Sin cupones ni horarios', included: false },
  ],
  normal: [
    { text: '1 menú con hasta 60 productos', included: true },
    { text: 'Sin marca de agua', included: true },
    { text: 'Panel de pedidos completo (90 días de historial)', included: true },
    { text: 'Exportar pedidos a CSV', included: true },
    { text: 'QR en PNG para imprimir', included: true },
    { text: '1 cupón de descuento', included: true },
    { text: 'Horario de apertura y cierre', included: true },
  ],
  premium: [
    { text: 'Hasta 3 menús (sucursales)', included: true },
    { text: 'Hasta 200 productos', included: true },
    { text: 'Todo lo del plan Normal', included: true },
    { text: 'Analíticas de visitas, pedidos e ingresos', included: true },
    { text: 'Zonas de envío con costos y mínimos', included: true },
    { text: 'Cupones ilimitados', included: true },
    { text: '3 cuentas de equipo', included: true },
    { text: 'Impresión térmica de tickets', included: true },
    { text: 'Pedidos programados', included: true },
    { text: 'Avisos con sonido y notificaciones push', included: true },
    { text: 'Logo y color de marca propios, dominio personalizado', included: true },
    { text: 'Informes en PDF e historial ilimitado', included: true },
  ],
};

const BILLINGS: Billing[] = ['monthly', 'annual', 'once'];

export function PricingCards({
  loginNextBase = '/login',
  currentPlan,
  compact = false,
}: {
  loginNextBase?: string;
  currentPlan?: Plan;
  compact?: boolean;
}) {
  const [billing, setBilling] = React.useState<Billing>('monthly');
  const [showAll, setShowAll] = React.useState(false);
  const plans: Plan[] = ['free', 'normal', 'premium'];

  return (
    <div>
      <div className="flex justify-center">
        <div className="inline-flex flex-wrap justify-center gap-1 rounded-full border border-line bg-card p-1" role="tablist" aria-label="Facturación">
          {BILLINGS.map((b) => (
            <button
              key={b}
              type="button"
              role="tab"
              aria-selected={billing === b}
              onClick={() => setBilling(b)}
              className={cn(
                'min-h-[42px] rounded-full px-4 text-[13px] font-bold capitalize transition-colors',
                billing === b ? 'bg-ink text-paper' : 'text-muted hover:text-ink'
              )}
            >
              {b === 'monthly' ? 'Mensual' : b === 'annual' ? 'Anual' : 'Pago único'}
              {b === 'annual' && (
                <span className={cn('ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold', billing === 'annual' ? 'bg-paper/20' : 'bg-green-soft text-green-dark')}>
                  2 meses gratis
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-3 text-center text-sm text-muted">
        {billing === 'monthly'
          ? 'Pago mensual. Sin cargos automáticos: renuevas tú cuando quieras.'
          : billing === 'annual'
            ? 'Pagas 10 meses y usas 12. Sin cargos automáticos.'
            : 'Un solo pago, para siempre. Sin renovaciones.'}
      </p>

      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {plans.map((plan) => {
          const price = PLAN_PRICE[plan][billing];
          const featured = plan === 'normal';
          const isCurrent = currentPlan === plan;
          const features = compact && !showAll ? PLAN_FEATURES[plan].slice(0, plan === 'premium' ? 6 : 5) : PLAN_FEATURES[plan];
          const next = `${loginNextBase}${loginNextBase.includes('?') ? '&' : '?'}next=${encodeURIComponent(`/dashboard/plan?plan=${plan}&billing=${billing}`)}`;
          const period =
            plan === 'free'
              ? 'para siempre'
              : billing === 'monthly'
                ? 'por mes'
                : billing === 'annual'
                  ? 'por año'
                  : 'pago único';
          const perMonth =
            plan !== 'free' && billing === 'annual' ? `equivale a $${(price / 12).toFixed(2)} al mes` : null;

          return (
            <div
              key={plan}
              className={cn(
                'relative flex flex-col rounded-[26px] border p-6 transition-all duration-300',
                plan === 'premium'
                  ? 'border-gold bg-gradient-to-b from-[#1f1810] to-[#0f0b06] text-paper shadow-[0_20px_60px_-12px_rgba(201,160,60,0.35)] ring-1 ring-gold/40'
                  : featured
                    ? 'border-brand bg-card shadow-soft'
                    : 'border-line bg-card'
              )}
              data-testid={`plan-card-${plan}`}
            >
              {plan === 'premium' && (
                <span aria-hidden className="pointer-events-none absolute -inset-px rounded-[26px] bg-gradient-to-br from-gold/20 via-transparent to-transparent opacity-60" />
              )}
              {featured && (
                <span className="absolute -top-3 left-6 rounded-full bg-brand px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-brand-fg">
                  Recomendado
                </span>
              )}
              {plan === 'premium' && (
                <span className="absolute -top-3 right-6 rounded-full bg-gradient-to-r from-gold to-[#c9a03c] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-[#1f1810] shadow-lg">
                  Premium
                </span>
              )}
              <div className="flex items-center justify-between gap-2">
                <h3 className={cn('font-display text-2xl', plan === 'premium' ? 'text-paper' : 'text-ink')}>{plan === 'free' ? 'Free' : plan === 'normal' ? 'Normal' : 'Premium'}</h3>
                {isCurrent && <span className="chip bg-green-soft text-green-dark">Tu plan</span>}
              </div>
              <p className={cn('mt-1 min-h-[42px] text-sm leading-relaxed', plan === 'premium' ? 'text-paper/70' : 'text-muted')}>
                {plan === 'free'
                  ? 'Para probar y publicar tu primera carta.'
                  : plan === 'normal'
                    ? 'Para negocios que ya venden por WhatsApp todos los días.'
                    : 'Para negocios con varias sucursales y más pedidos.'}
              </p>
              <div className="mt-5 flex items-baseline gap-2">
                <span className={cn('font-display text-[44px] leading-none tracking-tight', plan === 'premium' ? 'text-paper' : 'text-ink')} data-testid={`price-${plan}`}>
                  ${price}
                </span>
                <span className={cn('text-sm font-semibold', plan === 'premium' ? 'text-paper/70' : 'text-muted')}>{period}</span>
              </div>
              <p className={cn('mt-1 h-5 text-xs font-semibold', plan === 'premium' ? 'text-gold' : 'text-green-dark')}>{perMonth ?? ''}</p>

              <ul className="mt-5 flex-1 space-y-2.5 text-sm">
                {features.map((f) => (
                  <li key={f.text} className={cn('flex gap-2.5', plan === 'premium' ? (f.included ? 'text-paper/85' : 'text-paper/40') : (f.included ? 'text-ink-2' : 'text-muted'))}>
                    {f.included ? (
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-dark" aria-hidden />
                    ) : (
                      <Minus className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
                    )}
                    <span>{f.text}</span>
                  </li>
                ))}
              </ul>

              {plan === 'free' ? (
                <Link href="/login" className="mt-7 flex w-full items-center justify-center btn-secondary">
                  {isCurrent ? 'Ir a mi panel' : 'Empezar gratis'}
                </Link>
              ) : (
                <Link href={isCurrent && plan === 'premium' ? '/dashboard/plan' : next} className={cn('mt-7 w-full btn', plan === 'premium' ? 'bg-gradient-to-r from-gold to-[#c9a03c] text-[#1f1810] hover:brightness-110 shadow-lg shadow-gold/20' : featured ? 'btn-primary' : 'btn-secondary')}>
                  {isCurrent ? 'Renovar o cambiar' : `Elegir ${plan === 'normal' ? 'Normal' : 'Premium'}`}
                </Link>
              )}
              {plan !== 'free' && (
                <p className="mt-2 text-center text-[11px] text-muted">Pago seguro con AllPays · {billingLabel(billing)}</p>
              )}
            </div>
          );
        })}
      </div>

      {compact && (
        <div className="mt-6 text-center">
          <button type="button" onClick={() => setShowAll((v) => !v)} className="btn-ghost btn-sm">
            {showAll ? 'Ver menos detalles' : 'Ver todo lo que incluye cada plan'}
          </button>
        </div>
      )}
    </div>
  );
}
