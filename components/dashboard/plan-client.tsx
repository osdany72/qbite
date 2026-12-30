'use client';

import * as React from 'react';
import { Check, CreditCard, ExternalLink, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PLAN_PRICE, billingLabel, planLabel } from '@/lib/plans';
import type { Billing, Plan } from '@/lib/types';
import { cn, money } from '@/lib/utils';

type PaidBilling = Exclude<Billing, never>;
type PaidPlan = Exclude<Plan, 'free'>;

const PLANS: PaidPlan[] = ['normal', 'premium'];
const BILLINGS: PaidBilling[] = ['monthly', 'annual', 'once'];

const BENEFITS: Record<PaidPlan, string[]> = {
  normal: [
    '1 menú con hasta 60 productos',
    'Sin marca de agua en tu menú',
    'Panel de pedidos completo (90 días)',
    'Exportar pedidos a CSV',
    'QR en PNG de alta resolución',
    '1 cupón de descuento',
    'Horario de apertura y cierre',
  ],
  premium: [
    'Hasta 3 menús (sucursales) y 200 productos',
    'Todo lo del plan Normal, sin límite de historial',
    'Analíticas de visitas, pedidos e ingresos',
    'Zonas de envío con costos y pedidos mínimos',
    'Cupones ilimitados',
    'Hasta 3 cuentas de equipo',
    'Impresión térmica de tickets',
    'Pedidos programados',
    'Avisos con sonido y notificaciones',
    'Logo, color de marca y dominio personalizado',
    'Informes en PDF',
  ],
};

const BILLING_HINT: Record<PaidBilling, string> = {
  monthly: 'Renuevas cada mes. Sin cargos automáticos.',
  annual: 'Pagas 10 meses y usas 12. Sin cargos automáticos.',
  once: 'Un solo pago. Tu plan no vence nunca.',
};

export function PlanCheckout({
  currentPlan,
  currentBilling,
  initialPlan,
  initialBilling,
  configured,
}: {
  currentPlan: Plan;
  currentBilling: Billing;
  initialPlan: PaidPlan;
  initialBilling: PaidBilling;
  configured: Record<PaidPlan, Record<PaidBilling, boolean>>;
}) {
  const [plan, setPlan] = React.useState<PaidPlan>(initialPlan);
  const [billing, setBilling] = React.useState<PaidBilling>(initialBilling);
  const [loading, setLoading] = React.useState(false);

  const available = configured[plan][billing];
  const price = PLAN_PRICE[plan][billing];
  const isCurrent = currentPlan === plan;
  const isLifetime = isCurrent && currentBilling === 'once';
  const period = billing === 'monthly' ? 'por mes' : billing === 'annual' ? 'por año' : 'pago único';

  async function checkout() {
    setLoading(true);
    try {
      const res = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, billing }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; url?: string; error?: string } | null;
      if (!res.ok || !data?.ok || !data.url) {
        const messages: Record<string, string> = {
          payment_not_configured: 'Este método de pago aún no está disponible. Escríbenos para ayudarte a activarlo.',
          invalid_plan: 'Plan inválido.',
          invalid_billing: 'Modalidad de pago inválida.',
          request_failed: 'No se pudo iniciar el pago. Inténtalo de nuevo en un momento.',
        };
        toast.error(messages[data?.error ?? ''] ?? 'No se pudo iniciar el pago. Inténtalo de nuevo.');
        setLoading(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      toast.error('Error de conexión al iniciar el pago.');
      setLoading(false);
    }
  }

  return (
    <div className="rounded-[28px] border border-line bg-card p-5 sm:p-7">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="section-label">Mejorar o renovar</p>
          <h2 className="mt-1 font-display text-3xl tracking-tight text-ink">Elige tu plan</h2>
          <p className="mt-1 max-w-xl text-sm text-muted">Pago único o renovación manual. Nunca guardamos tu tarjeta ni hacemos cargos automáticos.</p>
        </div>
        <div className="flex flex-wrap gap-1 rounded-full border border-line bg-paper p-1" role="tablist" aria-label="Tipo de cobro">
          {BILLINGS.map((b) => (
            <button
              key={b}
              type="button"
              role="tab"
              aria-selected={billing === b}
              onClick={() => setBilling(b)}
              className={cn(
                'min-h-[42px] rounded-full px-4 text-[13px] font-bold transition-colors',
                billing === b ? 'bg-ink text-paper' : 'text-muted hover:text-ink'
              )}
              data-testid={`billing-${b}`}
            >
              {b === 'monthly' ? 'Mensual' : b === 'annual' ? 'Anual' : 'De por vida'}
              {b === 'annual' && (
                <span className={cn('ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold', billing === b ? 'bg-paper/20 text-paper' : 'bg-green-soft text-green-dark')}>
                  2 meses gratis
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-3 text-sm text-muted">{BILLING_HINT[billing]}</p>

      <div className="mt-6 grid gap-4 lg:grid-cols-[.8fr_1.2fr]">
        {/* Selector de plan */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {PLANS.map((p) => {
            const selected = plan === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setPlan(p)}
                aria-pressed={selected}
                className={cn(
                  'rounded-2xl border p-4 text-left transition-colors',
                  selected ? 'border-brand bg-accent-soft/40 ring-2 ring-brand/20' : 'border-line bg-paper hover:bg-sand/60'
                )}
                data-testid={`select-${p}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-2xl text-ink">{planLabel(p)}</span>
                  {currentPlan === p && <Badge variant="green">Tu plan</Badge>}
                </div>
                <p className="mt-1 text-2xl font-black tracking-tight text-ink">
                  {money(PLAN_PRICE[p][billing])}
                  <span className="ml-1 text-xs font-semibold text-muted">{billing === 'annual' ? '/año' : billing === 'once' ? 'único' : '/mes'}</span>
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {p === 'normal' ? 'Para vender por WhatsApp todos los días.' : 'Para varios menús, equipo y analíticas.'}
                </p>
                {p === 'premium' && billing === 'annual' && (
                  <p className="mt-1 text-[11px] font-bold text-green-dark">Equivale a {money(PLAN_PRICE.premium.annual / 12)} al mes</p>
                )}
              </button>
            );
          })}
        </div>

        {/* Resumen */}
        <div className="flex flex-col rounded-2xl border border-line bg-paper p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-muted">Tu selección</p>
              <p className="mt-0.5 font-display text-2xl text-ink">
                {planLabel(plan)} · {billingLabel(billing)}
              </p>
            </div>
            <p className="font-display text-4xl tracking-tight text-ink" data-testid="checkout-price">
              {money(price)}
            </p>
          </div>
          <p className="mt-0.5 text-right text-xs text-muted">{period} · USD</p>

          <ul className="mt-4 grid flex-1 gap-2 text-sm text-ink-2 sm:grid-cols-2">
            {BENEFITS[plan].map((b) => (
              <li key={b} className="flex gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-dark" aria-hidden />
                <span>{b}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 rounded-xl border border-line bg-card px-3.5 py-3 text-xs leading-relaxed text-muted">
            {isLifetime
              ? 'Ya tienes este plan de por vida. No necesitas renovarlo.'
              : isCurrent && billing !== 'once'
                ? 'Renovar el mismo plan extiende tu fecha de vencimiento actual: no pierdes los días que te quedan.'
                : billing === 'once'
                  ? 'Al confirmarse el pago, tu plan queda activo para siempre.'
                  : 'Al confirmarse el pago, tu plan se activa de inmediato. Si vienes de otro plan, el tiempo empieza a contar desde ese momento.'}
          </div>

          {available ? (
            <Button size="lg" onClick={checkout} disabled={loading} className="mt-4 w-full" data-testid="checkout-button">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <CreditCard className="h-4 w-4" aria-hidden />}
              {isLifetime ? 'Ya tienes este plan' : isCurrent ? `Renovar ${planLabel(plan)} · ${money(price)}` : `Pagar ${money(price)} con AllPays`}
            </Button>
          ) : (
            <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100" data-testid="payment-not-configured">
              <strong>Pago no configurado en este entorno.</strong> Agrega las variables de AllPays en el servidor para habilitar el botón de pago de {planLabel(plan)} ({billingLabel(billing)}).
            </div>
          )}
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-muted">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
            Serás redirigido a AllPays para completar el pago de forma segura.
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <ExternalLink className="h-3.5 w-3.5" aria-hidden /> allpays.co
        </span>
        <span>Moneda: USD</span>
        <span>¿Problemas para pagar? Escríbenos a osd107272@gmail.com y te ayudamos a activar tu plan.</span>
      </div>
    </div>
  );
}
