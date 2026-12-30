import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CalendarClock, CheckCircle2, Clock, History, Infinity as InfinityIcon, Info } from 'lucide-react';
import { PlanCheckout } from '@/components/dashboard/plan-client';
import { Badge } from '@/components/ui/badge';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/data';
import { getPaymentId } from '@/lib/allpays';
import {
  PLAN_PRICE,
  billingLabel,
  effectivePlan,
  planExpiryInfo,
  planLabel,
  planLimits,
} from '@/lib/plans';
import type { Billing, Plan } from '@/lib/types';
import { formatDate, formatDateTime, money } from '@/lib/utils';

export const metadata = { title: 'Plan y pagos' };
export const dynamic = 'force-dynamic';

const BILLINGS: Billing[] = ['monthly', 'annual', 'once'];

const REQUEST_STATUS: Record<string, { label: string; variant: 'green' | 'gold' | 'red' | 'neutral' }> = {
  paid: { label: 'Pagado', variant: 'green' },
  pending: { label: 'Pendiente', variant: 'gold' },
  failed: { label: 'Fallido', variant: 'red' },
  refunded: { label: 'Reembolsado', variant: 'neutral' },
};

export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; billing?: string; pago?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard/plan');
  const store = getStore();
  const business = await store.getBusinessForUser(user.id);
  if (!business) redirect('/onboarding');
  const sp = await searchParams;

  const realPlan = effectivePlan(business);
  const info = planExpiryInfo(business);
  const limits = planLimits(realPlan);
  const requests = (await store.listPaymentRequests(business.id)).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const lastPaid = requests.find((r) => r.status === 'paid');

  const initialPlan: Exclude<Plan, 'free'> = sp.plan === 'premium' || sp.plan === 'normal' ? sp.plan : realPlan === 'premium' ? 'premium' : 'normal';
  const initialBilling: Billing = sp.billing === 'annual' || sp.billing === 'once' || sp.billing === 'monthly' ? sp.billing : 'monthly';

  const configured = {
    normal: Object.fromEntries(BILLINGS.map((b) => [b, Boolean(getPaymentId('normal', b))])),
    premium: Object.fromEntries(BILLINGS.map((b) => [b, Boolean(getPaymentId('premium', b))])),
  } as Record<Exclude<Plan, 'free'>, Record<Billing, boolean>>;

  const rawExpired = business.plan !== 'free' && !info.active;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="section-label">Suscripción</p>
        <h1 className="mt-1 font-display text-3xl tracking-tight text-ink sm:text-4xl">Tu plan</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Sin cargos automáticos ni tarjetas guardadas. Te avisamos por correo 7, 3 y 1 día antes del vencimiento para que renueves cuando quieras.
        </p>
      </div>

      {sp.pago === 'exito' && (
        <div className="flex items-start gap-3 rounded-2xl border border-green-300 bg-green-50 p-4 text-sm text-green-950 dark:border-green-800 dark:bg-green-950/40 dark:text-green-100">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <p>
            <strong>¡Pago recibido!</strong> La confirmación de AllPays puede tardar unos segundos. Si tu plan aún no aparece actualizado, actualiza esta página en un momento.
          </p>
        </div>
      )}
      {sp.pago === 'pendiente' && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
          <Clock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <p>
            <strong>Pago pendiente.</strong> AllPays todavía no nos confirma el pago. En cuanto lo haga, tu plan se activará automáticamente y recibirás el aviso.
          </p>
        </div>
      )}
      {sp.pago === 'error' && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-950 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100">
          <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <p>
            <strong>El pago no se completó.</strong> No se realizó ningún cargo. Puedes intentarlo de nuevo cuando quieras o escribirnos a osd107272@gmail.com.
          </p>
        </div>
      )}

      {/* Estado actual */}
      <div className="grid gap-4 lg:grid-cols-[1.05fr_.95fr]">
        <div className="rounded-[28px] border border-line bg-card p-5 sm:p-7" data-testid="current-plan">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-muted">Plan actual</p>
              <h2 className="mt-1 font-display text-4xl tracking-tight text-ink" data-testid="plan-name">
                {planLabel(realPlan)}
              </h2>
            </div>
            <Badge variant={realPlan === 'premium' ? 'gold' : realPlan === 'normal' ? 'brand' : 'neutral'} className="text-xs">
              {realPlan === 'free' ? 'Gratis para siempre' : money(PLAN_PRICE[business.plan][business.plan_billing])} {realPlan === 'free' ? '' : billingLabel(business.plan_billing)}
            </Badge>
          </div>

          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-line bg-paper p-4">
              <dt className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-muted">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden /> Vigencia
              </dt>
              <dd className="mt-1.5 text-sm font-extrabold text-ink">
                {realPlan === 'free'
                  ? rawExpired
                    ? 'Tu plan venció'
                    : 'Sin vencimiento'
                  : business.lifetime
                    ? 'De por vida'
                    : business.plan_expires_at
                      ? formatDate(business.plan_expires_at)
                      : '—'}
              </dd>
              <dd className="mt-0.5 text-xs text-muted">
                {realPlan === 'free'
                  ? rawExpired
                    ? 'Tu cuenta usa los límites del plan Free. Renueva para recuperar tus funciones.'
                    : 'Incluye 1 menú, 10 productos, marca de agua y QR básico.'
                  : business.lifetime
                    ? 'Pago único: no necesitas renovar nunca.'
                    : info.daysLeft !== null && info.daysLeft > 0
                      ? `Quedan ${info.daysLeft} día${info.daysLeft === 1 ? '' : 's'}.`
                      : 'Vencido.'}
              </dd>
            </div>
            <div className="rounded-2xl border border-line bg-paper p-4">
              <dt className="text-[11px] font-extrabold uppercase tracking-wide text-muted">Límites incluidos</dt>
              <dd className="mt-1.5 text-sm font-extrabold text-ink">
                {limits.menus} menú{limits.menus === 1 ? '' : 's'} · {limits.products} productos
              </dd>
              <dd className="mt-0.5 text-xs text-muted">
                {realPlan === 'premium'
                  ? 'Analíticas, zonas de envío, equipo, impresión térmica y más.'
                  : realPlan === 'normal'
                    ? 'Panel de pedidos, CSV, QR PNG, 1 cupón y horario.'
                    : 'Pedidos por WhatsApp sin panel de pedidos.'}
              </dd>
            </div>
          </dl>

          <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            {business.lifetime && realPlan !== 'free'
              ? 'Tienes acceso de por vida. Puedes cambiar de plan si algún día necesitas más funciones, pero no es obligatorio.'
              : 'Cuando tu plan vence, tu cuenta pasa al plan Free sin borrar tu menú, productos ni pedidos. Al renovar todo vuelve al instante.'}
          </p>
        </div>

        <div className="rounded-[28px] border border-line bg-card p-5 sm:p-7">
          <h2 className="font-display text-2xl text-ink">¿Cómo funciona la renovación?</h2>
          <ol className="mt-4 space-y-4 text-sm text-ink-2">
            <li className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-xs font-extrabold text-paper">1</span>
              <span>
                <strong className="block text-ink">Te avisamos antes de vencer</strong>
                7, 3 y 1 día antes recibirás un correo con la fecha exacta y un botón para renovar.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-xs font-extrabold text-paper">2</span>
              <span>
                <strong className="block text-ink">Pagas cuando tú decides</strong>
                Elige mensual, anual o pago único. AllPays procesa el pago en dólares; nosotros no guardamos tu tarjeta.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-xs font-extrabold text-paper">3</span>
              <span>
                <strong className="block text-ink">Tu plan se activa solo</strong>
                En cuanto AllPays confirma el pago, tu plan se actualiza automáticamente. Si renuevas el mismo plan, los días que te quedan se suman.
              </span>
            </li>
          </ol>
          {business.plan !== 'free' && !business.lifetime && business.plan_expires_at && info.active && info.daysLeft !== null && info.daysLeft <= 7 && (
            <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs font-semibold leading-relaxed text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
              Tu plan vence {info.daysLeft === 1 ? 'mañana' : `en ${info.daysLeft} días`} ({formatDate(business.plan_expires_at)}). Renueva ahora para no perder funciones.
            </p>
          )}
        </div>
      </div>

      <PlanCheckout
        currentPlan={realPlan}
        currentBilling={business.plan_billing}
        initialPlan={initialPlan}
        initialBilling={initialBilling}
        configured={configured}
      />

      {/* Historial de pagos */}
      <div className="rounded-2xl border border-line bg-card">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-muted" aria-hidden />
            <h2 className="font-display text-xl text-ink">Historial de pagos</h2>
          </div>
          {lastPaid && (
            <span className="flex items-center gap-1.5 text-xs font-semibold text-green-dark">
              <InfinityIcon className="h-3.5 w-3.5" aria-hidden />
              Último pago: {formatDate(lastPaid.paid_at ?? lastPaid.created_at)}
            </span>
          )}
        </div>
        {requests.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">
            Aún no hay pagos registrados. Cuando actives o renueves un plan aparecerán aquí.
          </p>
        ) : (
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-[11px] uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-5 py-3 font-extrabold">Fecha</th>
                  <th className="px-5 py-3 font-extrabold">Plan</th>
                  <th className="px-5 py-3 font-extrabold">Modalidad</th>
                  <th className="px-5 py-3 font-extrabold">Importe</th>
                  <th className="px-5 py-3 font-extrabold">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {requests.map((r) => {
                  const st = REQUEST_STATUS[r.status] ?? REQUEST_STATUS.pending;
                  return (
                    <tr key={r.id}>
                      <td className="whitespace-nowrap px-5 py-3 text-ink-2">{formatDateTime(r.paid_at ?? r.created_at)}</td>
                      <td className="px-5 py-3 font-bold text-ink">{planLabel(r.plan)}</td>
                      <td className="px-5 py-3 text-ink-2">{billingLabel(r.billing)}</td>
                      <td className="whitespace-nowrap px-5 py-3 font-semibold text-ink">{money(r.amount, r.currency)}</td>
                      <td className="px-5 py-3">
                        <Badge variant={st.variant}>{st.label}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs leading-relaxed text-muted">
        Al pagar aceptas los{' '}
        <Link href="/legal/terminos" className="font-semibold text-accent underline">
          términos del servicio
        </Link>
        . Los pagos son procesados por AllPays. Si tienes un problema con un cobro, escríbenos a osd107272@gmail.com con la fecha y el importe.
      </p>
    </div>
  );
}
