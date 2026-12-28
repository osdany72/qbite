import Link from 'next/link';
import { redirect } from 'next/navigation';
import { LockKeyhole } from 'lucide-react';
import { OrdersClient } from '@/components/dashboard/orders-client';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/data';
import { effectivePlan, historyDays, planLabel } from '@/lib/plans';
import { formatDate } from '@/lib/utils';

export const metadata = { title: 'Pedidos' };
export const dynamic = 'force-dynamic';

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard/orders');
  const store = getStore();
  const business = await store.getBusinessForUser(user.id);
  if (!business) redirect('/onboarding');

  const plan = effectivePlan(business);

  if (plan === 'free') {
    return (
      <div className="mx-auto max-w-3xl">
        <p className="section-label">Pedidos</p>
        <h1 className="mt-1 font-display text-3xl tracking-tight text-ink sm:text-4xl">Panel de pedidos</h1>
        <div className="mt-6 rounded-[28px] border border-line bg-card p-8 text-center" data-testid="orders-gate">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-accent-soft text-accent">
            <LockKeyhole className="h-6 w-6" aria-hidden />
          </span>
          <h2 className="mt-4 font-display text-2xl text-ink">Recibe y gestiona pedidos desde el panel</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink-2">
            Con el plan <strong>Normal</strong> ves cada pedido en tiempo real, lo cambias de estado (nuevo, en preparación, listo), lo imprimes y lo exportas a CSV.
            Tus clientes ya pueden pedirte por WhatsApp incluso en el plan Free.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link href="/dashboard/plan?plan=normal&billing=monthly" className="btn-primary">
              Activar Normal desde $10/mes
            </Link>
            <Link href="/dashboard/plan" className="btn-secondary">
              Ver todos los planes
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted">
            {business.plan !== 'free' && !business.lifetime && business.plan_expires_at
              ? `Tu plan ${planLabel(business.plan)} venció el ${formatDate(business.plan_expires_at)}. Renuévalo para recuperar el panel y tus pedidos.`
              : 'Sin cargos automáticos: pagas cuando tú decides.'}
          </p>
        </div>
      </div>
    );
  }

  const days = historyDays(plan);
  const since = days === null ? null : new Date(Date.now() - days * 86400000).toISOString();
  const orders = await store.listOrders(business.id, { sinceIso: since });

  return (
    <>
      <OrdersClient plan={plan} business={business} initialOrders={orders} />
      {plan === 'normal' && (
        <p className="mx-auto mt-6 max-w-6xl text-xs text-muted">
          Estás viendo los pedidos de los últimos 90 días. Con Premium el historial es ilimitado y puedes exportar informes en PDF.
        </p>
      )}
    </>
  );
}
