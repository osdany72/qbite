import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BarChart3, FileText, LockKeyhole, TicketPercent, Truck, Users } from 'lucide-react';
import { CouponsPanel, StaffPanel, ZonesPanel } from '@/components/dashboard/growth-clients';
import { Badge } from '@/components/ui/badge';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/data';
import { summarizeAnalytics, type AnalyticsSummary } from '@/lib/analytics';
import { can, effectivePlan, requiredPlanLabel, type Feature } from '@/lib/plans';
import type { Coupon, Plan, ShippingZone, StaffMember } from '@/lib/types';
import { cn, money } from '@/lib/utils';

export const metadata = { title: 'Crecimiento' };
export const dynamic = 'force-dynamic';

type TabKey = 'analiticas' | 'cupones' | 'zonas' | 'equipo' | 'informes';

const TABS: Array<{ key: TabKey; label: string; icon: React.ComponentType<{ className?: string }>; feature?: Feature; description: string }> = [
  { key: 'analiticas', label: 'Analíticas', icon: BarChart3, feature: 'analytics', description: 'Visitas, pedidos, ingresos y productos más vendidos de los últimos 14 días.' },
  { key: 'cupones', label: 'Cupones', icon: TicketPercent, feature: 'coupons', description: 'Descuentos por porcentaje o monto fijo para tus clientes.' },
  { key: 'zonas', label: 'Zonas de envío', icon: Truck, feature: 'shipping_zones', description: 'Costos y pedidos mínimos por barrio o zona de entrega.' },
  { key: 'equipo', label: 'Equipo', icon: Users, feature: 'staff', description: 'Cuentas para encargados y personal de tu negocio.' },
  { key: 'informes', label: 'Informes PDF', icon: FileText, feature: 'pdf_reports', description: 'Informe imprimible o en PDF con el resumen de tu negocio.' },
];

function LockedPanel({ tab, plan }: { tab: (typeof TABS)[number]; plan: Plan }) {
  const needed = tab.feature ? requiredPlanLabel(tab.feature) : 'Premium';
  return (
    <div className="rounded-[28px] border border-line bg-card p-8 text-center" data-testid={`locked-${tab.key}`}>
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-accent-soft text-accent">
        <LockKeyhole className="h-6 w-6" aria-hidden />
      </span>
      <h2 className="mt-4 font-display text-2xl text-ink">{tab.label} con plan {needed}</h2>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink-2">{tab.description}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link
          href={`/dashboard/plan?plan=${needed.toLowerCase()}&billing=monthly`}
          className="btn-primary"
        >
          Activar {needed}
        </Link>
        <Link href="/dashboard/plan" className="btn-secondary">
          Comparar planes
        </Link>
      </div>
      {plan !== 'free' && (
        <p className="mt-4 text-xs text-muted">Tu plan actual es {plan === 'normal' ? 'Normal' : 'Free'}. Al mejorar a {needed} se habilita al instante.</p>
      )}
    </div>
  );
}

function AnalyticsView({ summary, currency }: { summary: AnalyticsSummary; currency: string }) {
  const maxViews = Math.max(1, ...summary.daily.map((d) => d.views));
  return (
    <div className="space-y-5" data-testid="analytics-view">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: 'Visitas al menú', value: String(summary.views), hint: 'Últimos 14 días' },
          { label: 'Pedidos', value: String(summary.orders), hint: 'Sin cancelados' },
          { label: 'Ingresos', value: money(summary.revenue, currency), hint: 'Pedidos no cancelados' },
          { label: 'Ticket promedio', value: money(summary.avgTicket, currency), hint: 'Por pedido' },
          { label: 'Conversión', value: `${summary.conversion}%`, hint: 'Pedidos / visitas' },
        ].map((m) => (
          <div key={m.label} className="rounded-2xl border border-line bg-card p-4">
            <p className="text-[11px] font-extrabold uppercase tracking-wide text-muted">{m.label}</p>
            <p className="mt-2 font-display text-[28px] leading-none tracking-tight text-ink">{m.value}</p>
            <p className="mt-1.5 text-xs text-muted">{m.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.25fr_.75fr]">
        <div className="rounded-2xl border border-line bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl text-ink">Visitas por día</h2>
            <div className="flex items-center gap-3 text-xs text-muted">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-brand" aria-hidden /> Visitas
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-gold" aria-hidden /> Pedidos
              </span>
            </div>
          </div>
          <div className="mt-5 flex h-48 items-end gap-1.5 sm:gap-2.5">
            {summary.daily.map((d) => (
              <div key={d.date} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                <div className="flex h-full w-full items-end justify-center gap-0.5 sm:gap-1">
                  <div
                    className="w-1/2 max-w-[18px] rounded-t-md bg-brand transition-colors group-hover:bg-brand/80"
                    style={{ height: `${Math.max(2, (d.views / maxViews) * 100)}%` }}
                    title={`${d.label}: ${d.views} visitas`}
                  />
                  <div
                    className="w-1/2 max-w-[18px] rounded-t-md bg-gold transition-colors group-hover:bg-gold/80"
                    style={{ height: `${Math.max(0, (d.orders / maxViews) * 100)}%`, minHeight: d.orders > 0 ? 4 : 0 }}
                    title={`${d.label}: ${d.orders} pedidos`}
                  />
                </div>
                <span className="text-[9px] font-semibold text-muted sm:text-[10px]">{d.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-2 border-t border-line pt-4 text-xs text-muted sm:grid-cols-3">
            <p>
              Día con más visitas:{' '}
              <strong className="text-ink">
                {summary.daily.reduce((a, b) => (b.views > a.views ? b : a), summary.daily[0])?.label ?? '—'}
              </strong>
            </p>
            <p>
              Pedidos en 14 días: <strong className="text-ink">{summary.orders}</strong>
            </p>
            <p>
              Ingresos en 14 días: <strong className="text-ink">{money(summary.revenue, currency)}</strong>
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-card p-5">
          <h2 className="font-display text-xl text-ink">Productos más vendidos</h2>
          {summary.topProducts.length === 0 ? (
            <p className="mt-4 text-sm text-muted">Aún no hay pedidos en los últimos 14 días.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {summary.topProducts.map((p, i) => (
                <li key={p.name} className="flex items-center gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-sand text-xs font-extrabold text-ink-2">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold text-ink">{p.name}</p>
                    <p className="text-xs text-muted">
                      {p.quantity} vendido{p.quantity === 1 ? '' : 's'} · {money(p.revenue, currency)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-5 rounded-xl border border-line bg-paper px-3.5 py-3 text-xs leading-relaxed text-muted">
            Las visitas se cuentan cuando alguien abre tu menú público. Los ingresos son el total de los pedidos no cancelados (no incluyen pagos de tu plan Qbite).
          </p>
        </div>
      </div>
    </div>
  );
}

export default async function GrowthPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard/crecimiento');
  const store = getStore();
  const business = await store.getBusinessForUser(user.id);
  if (!business) redirect('/onboarding');
  const sp = await searchParams;
  const plan = effectivePlan(business);
  const tabKey: TabKey = TABS.some((t) => t.key === sp.tab) ? (sp.tab as TabKey) : 'analiticas';
  const tab = TABS.find((t) => t.key === tabKey)!;

  const allowed = !tab.feature || can(tab.feature, plan);

  let summary: AnalyticsSummary | null = null;
  let coupons: Coupon[] = [];
  let zones: ShippingZone[] = [];
  let staff: StaffMember[] = [];

  if (tabKey === 'analiticas' && allowed) {
    const since = new Date(Date.now() - 14 * 86400000);
    const [events, orders] = await Promise.all([store.listEvents(business.id, since.toISOString()), store.listOrders(business.id, { sinceIso: since.toISOString() })]);
    summary = summarizeAnalytics(events, orders, 14);
  } else if (tabKey === 'cupones' && allowed) {
    coupons = await store.listCoupons(business.id);
  } else if (tabKey === 'zonas' && allowed) {
    zones = await store.listZones(business.id);
  } else if (tabKey === 'equipo' && allowed) {
    staff = await store.listStaff(business.id);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="section-label">Crecimiento</p>
          <h1 className="mt-1 font-display text-3xl tracking-tight text-ink sm:text-4xl">Haz crecer tu negocio</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">Analiza tus resultados, crea promociones y organiza tu operación. Las funciones disponibles dependen de tu plan.</p>
        </div>
        <Badge variant={plan === 'premium' ? 'gold' : plan === 'normal' ? 'brand' : 'neutral'} className="w-fit px-3 py-1.5 text-xs">
          Plan {plan === 'premium' ? 'Premium' : plan === 'normal' ? 'Normal' : 'Free'}
        </Badge>
      </div>

      <nav className="thin-scroll -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" aria-label="Secciones de crecimiento">
        {TABS.map((t) => {
          const active = t.key === tabKey;
          const locked = Boolean(t.feature && !can(t.feature, plan));
          return (
            <Link
              key={t.key}
              href={`/dashboard/crecimiento?tab=${t.key}`}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full px-4 text-sm font-bold transition-colors',
                active ? 'bg-ink text-paper' : 'border border-line bg-card text-ink-2 hover:bg-sand'
              )}
              data-testid={`growth-tab-${t.key}`}
            >
              <t.icon className="h-4 w-4" aria-hidden />
              {t.label}
              {locked && <LockKeyhole className="h-3.5 w-3.5 opacity-60" aria-label="Requiere plan superior" />}
            </Link>
          );
        })}
      </nav>

      <div>
        <h2 className="font-display text-2xl text-ink">{tab.label}</h2>
        <p className="mt-1 text-sm text-muted">{tab.description}</p>
      </div>

      {!allowed ? (
        <LockedPanel tab={tab} plan={plan} />
      ) : tabKey === 'analiticas' && summary ? (
        <AnalyticsView summary={summary} currency={business.primary_currency} />
      ) : tabKey === 'cupones' ? (
        <CouponsPanel coupons={coupons} plan={plan} currency={business.primary_currency} />
      ) : tabKey === 'zonas' ? (
        <ZonesPanel zones={zones} currency={business.primary_currency} />
      ) : tabKey === 'equipo' ? (
        <StaffPanel staff={staff} />
      ) : tabKey === 'informes' ? (
        <div className="rounded-[28px] border border-line bg-card p-6 sm:p-8" data-testid="reports-panel">
          <h2 className="font-display text-2xl text-ink">Informe de tu negocio</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-2">
            Genera un informe limpio con los indicadores de los últimos 14 días, los productos más vendidos y el detalle de pedidos recientes. Puedes guardarlo como PDF desde la ventana de impresión de tu navegador.
          </p>
          <ul className="mt-5 space-y-2 text-sm text-ink-2">
            <li>• Resumen: visitas, pedidos, ingresos, ticket promedio y conversión.</li>
            <li>• Productos más vendidos.</li>
            <li>• Detalle de pedidos recientes con estado y total.</li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/dashboard/crecimiento/informe" className="btn-primary" data-testid="open-report">
              <FileText className="h-4 w-4" aria-hidden /> Abrir informe
            </Link>
            <Link href="/dashboard/orders" className="btn-secondary">
              Ver pedidos
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
