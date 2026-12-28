import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PrintButton } from '@/components/dashboard/print-button';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/data';
import { summarizeAnalytics } from '@/lib/analytics';
import { can, effectivePlan } from '@/lib/plans';
import { ORDER_STATUS_LABEL } from '@/lib/orders';
import { formatDate, formatDateTime, money } from '@/lib/utils';

export const metadata = { title: 'Informe del negocio' };
export const dynamic = 'force-dynamic';

export default async function ReportPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard/crecimiento/informe');
  const store = getStore();
  const business = await store.getBusinessForUser(user.id);
  if (!business) redirect('/onboarding');
  const plan = effectivePlan(business);
  if (!can('pdf_reports', plan)) redirect('/dashboard/crecimiento?tab=informes');

  const since = new Date(Date.now() - 14 * 86400000);
  const [events, orders] = await Promise.all([
    store.listEvents(business.id, since.toISOString()),
    store.listOrders(business.id, { sinceIso: since.toISOString() }),
  ]);
  const summary = summarizeAnalytics(events, orders, 14);
  const cur = business.primary_currency;
  const recent = orders.slice(0, 25);

  return (
    <div className="min-h-screen bg-paper">
      <div className="no-print sticky top-0 z-10 border-b border-line bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-5 py-3">
          <Link href="/dashboard/crecimiento?tab=informes" className="btn-ghost btn-sm">
            ← Volver
          </Link>
          <PrintButton />
        </div>
      </div>

      <main className="print-sheet mx-auto max-w-3xl px-5 py-8">
        <div className="rounded-3xl border border-line bg-card p-6 sm:p-10 print:rounded-none print:border-0 print:p-0">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-muted">Informe Qbite</p>
              <h1 className="mt-1 font-display text-4xl tracking-tight text-ink">{business.name}</h1>
              <p className="mt-1 text-sm text-muted">
                {business.address ?? `/m/${business.slug}`} · Plan {plan === 'premium' ? 'Premium' : plan === 'normal' ? 'Normal' : 'Free'}
              </p>
            </div>
            <div className="text-right text-xs text-muted">
              <p className="font-bold text-ink">Generado el {formatDate(new Date().toISOString())}</p>
              <p>Periodo: últimos 14 días</p>
              <p>Moneda: {cur}</p>
            </div>
          </div>

          <section className="mt-6">
            <h2 className="font-display text-2xl text-ink">Resumen del periodo</h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                { label: 'Visitas', value: String(summary.views) },
                { label: 'Pedidos', value: String(summary.orders) },
                { label: 'Ingresos', value: money(summary.revenue, cur) },
                { label: 'Ticket promedio', value: money(summary.avgTicket, cur) },
                { label: 'Conversión', value: `${summary.conversion}%` },
              ].map((m) => (
                <div key={m.label} className="rounded-xl border border-line bg-paper p-3 print:bg-white">
                  <p className="text-[10px] font-extrabold uppercase tracking-wide text-muted">{m.label}</p>
                  <p className="mt-1 font-display text-xl text-ink">{m.value}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-8">
            <h2 className="font-display text-2xl text-ink">Productos más vendidos</h2>
            {summary.topProducts.length === 0 ? (
              <p className="mt-2 text-sm text-muted">Sin pedidos en el periodo.</p>
            ) : (
              <table className="mt-3 w-full text-left text-sm">
                <thead className="border-b border-line text-[11px] uppercase tracking-wide text-muted">
                  <tr>
                    <th className="py-2 font-extrabold">Producto</th>
                    <th className="py-2 text-right font-extrabold">Unidades</th>
                    <th className="py-2 text-right font-extrabold">Ingresos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {summary.topProducts.map((p) => (
                    <tr key={p.name}>
                      <td className="py-2 font-semibold text-ink">{p.name}</td>
                      <td className="py-2 text-right text-ink-2">{p.quantity}</td>
                      <td className="py-2 text-right font-semibold text-ink">{money(p.revenue, cur)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="mt-8">
            <h2 className="font-display text-2xl text-ink">Pedidos recientes</h2>
            {recent.length === 0 ? (
              <p className="mt-2 text-sm text-muted">Sin pedidos en el periodo.</p>
            ) : (
              <table className="mt-3 w-full text-left text-xs">
                <thead className="border-b border-line text-[10px] uppercase tracking-wide text-muted">
                  <tr>
                    <th className="py-2 font-extrabold">Fecha</th>
                    <th className="py-2 font-extrabold">Cliente</th>
                    <th className="py-2 font-extrabold">Entrega</th>
                    <th className="py-2 font-extrabold">Estado</th>
                    <th className="py-2 text-right font-extrabold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {recent.map((o) => (
                    <tr key={o.id}>
                      <td className="whitespace-nowrap py-2 text-ink-2">{formatDateTime(o.created_at)}</td>
                      <td className="py-2 font-semibold text-ink">{o.customer_name}</td>
                      <td className="py-2 text-ink-2">{o.customer_address ? 'Delivery' : 'Recogida'}</td>
                      <td className="py-2 text-ink-2">{ORDER_STATUS_LABEL[o.status] ?? o.status}</td>
                      <td className="whitespace-nowrap py-2 text-right font-semibold text-ink">{money(o.total, o.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <p className="mt-8 border-t border-line pt-4 text-[11px] leading-relaxed text-muted">
            Informe generado por Qbite. Los ingresos corresponden a pedidos no cancelados registrados en el panel; no incluyen los pagos del plan de Qbite. Las visitas son aperturas del menú público.
          </p>
        </div>
      </main>
    </div>
  );
}
