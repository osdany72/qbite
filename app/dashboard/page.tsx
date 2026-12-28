import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Clock,
  Eye,
  Package,
  QrCode,
  ReceiptText,
  UtensilsCrossed,
} from 'lucide-react';
import { CopyButton, PublishToggle, ShareMenuButton } from '@/components/dashboard/overview-widgets';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/data';
import { can, effectivePlan, planExpiryInfo, planLabel, planLimits, PLAN_PRICE, billingLabel } from '@/lib/plans';
import { summarizeAnalytics } from '@/lib/analytics';
import { appUrl } from '@/lib/env';
import { formatDate, money } from '@/lib/utils';
import { redirect } from 'next/navigation';

export const metadata = { title: 'Resumen' };

export default async function DashboardHomePage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const store = getStore();
  const business = await store.getBusinessForUser(user.id);
  if (!business) redirect('/onboarding');

  const plan = effectivePlan(business);
  const limits = planLimits(plan);
  const expiry = planExpiryInfo(business);
  const [menus, products, orders] = await Promise.all([
    store.listMenus(business.id),
    store.listProducts(business.id),
    plan === 'free' ? Promise.resolve([]) : store.listOrders(business.id),
  ]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todaysOrders = orders.filter((o) => new Date(o.created_at).getTime() >= today.getTime());
  const pendingOrders = orders.filter((o) => o.status === 'pending').length;
  const todaysRevenue = todaysOrders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + Number(o.total), 0);

  let views7 = 0;
  if (can('analytics', plan)) {
    try {
      const since = new Date(Date.now() - 6 * 86400000);
      since.setHours(0, 0, 0, 0);
      const events = await store.listEvents(business.id, since.toISOString());
      views7 = summarizeAnalytics(events, orders, 7).views;
    } catch {
      views7 = 0;
    }
  }

  const publicUrl = `${appUrl()}/m/${business.slug}`;
  const profileDone = Boolean(business.whatsapp) && Boolean(business.address || business.delivery_zone);
  const firstProductDone = products.length > 0;
  const qrDone = business.published && firstProductDone;
  const checklist = [
    { done: profileDone, title: 'Completa los datos de tu negocio', text: 'WhatsApp, dirección y forma de entrega.', href: '/dashboard/settings', cta: 'Completar' },
    { done: firstProductDone, title: 'Agrega tu primer producto', text: 'Con foto, precio y secciones tu carta se ve profesional.', href: '/dashboard/menu', cta: 'Ir al menú' },
    { done: qrDone, title: 'Publica y comparte tu link', text: 'Tu menú ya está en línea. Compártelo por WhatsApp o descarga el QR.', href: '/dashboard/qr', cta: 'Ver QR y link' },
  ];
  const allDone = checklist.every((c) => c.done);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="section-label">Resumen</p>
          <h1 className="mt-1 font-display text-3xl tracking-tight text-ink sm:text-4xl">Hola, {business.name}</h1>
          <p className="mt-1 text-sm text-muted">Así va tu negocio hoy.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/menu" className="btn-primary btn-sm">
            Editar menú
          </Link>
          <Link href="/dashboard/orders" className="btn-secondary btn-sm">
            Ver pedidos
          </Link>
        </div>
      </div>

      {/* Métricas */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold uppercase tracking-wide text-muted">Plan actual</p>
              <Badge variant={plan === 'premium' ? 'gold' : plan === 'normal' ? 'brand' : 'neutral'}>{planLabel(plan)}</Badge>
            </div>
            <p className="mt-3 font-display text-2xl text-ink">
              {plan === 'free' ? '$0' : `${money(PLAN_PRICE[business.plan][business.plan_billing])}`}
              <span className="ml-1 font-sans text-xs font-semibold text-muted">
                {plan === 'free' ? 'para siempre' : billingLabel(business.plan_billing)}
              </span>
            </p>
            <p className="mt-2 text-xs text-muted">
              {business.lifetime && plan !== 'free'
                ? 'Pago único · sin vencimiento'
                : plan === 'free'
                  ? 'Incluye 10 productos y marca de agua'
                  : business.plan_expires_at
                    ? `Vence el ${formatDate(business.plan_expires_at)}`
                    : ''}
            </p>
            <Link href="/dashboard/plan" className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-accent hover:underline">
              {plan === 'free' ? 'Mejorar plan' : 'Gestionar plan'} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold uppercase tracking-wide text-muted">Productos</p>
              <Package className="h-4 w-4 text-muted" aria-hidden />
            </div>
            <p className="mt-3 font-display text-2xl text-ink" data-testid="products-count">
              {products.length} <span className="font-sans text-sm font-semibold text-muted">/ {limits.products}</span>
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-sand" aria-hidden>
              <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (products.length / limits.products) * 100)}%` }} />
            </div>
            <p className="mt-2 text-xs text-muted">
              {menus.length} de {limits.menus} {limits.menus === 1 ? 'menú' : 'menús'} en uso
            </p>
          </CardContent>
        </Card>

        {plan === 'free' ? (
          <Card className="sm:col-span-2">
            <CardContent className="flex h-full flex-col justify-center gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wide text-muted">Pedidos en el panel</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">
                  Con el plan Normal ves cada pedido en tiempo real, cambias su estado y lo exportas a CSV.
                </p>
              </div>
              <Link href="/dashboard/plan" className="btn-primary btn-sm shrink-0">
                Ver planes
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-muted">Pedidos de hoy</p>
                  <ReceiptText className="h-4 w-4 text-muted" aria-hidden />
                </div>
                <p className="mt-3 font-display text-2xl text-ink">{todaysOrders.length}</p>
                <p className="mt-2 text-xs text-muted">
                  {todaysOrders.length > 0 ? `${money(todaysRevenue)} en ventas · ` : ''}
                  {pendingOrders > 0 ? `${pendingOrders} nuevos por atender` : 'Todo al día'}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-muted">{can('analytics', plan) ? 'Visitas (7 días)' : 'Siguiente nivel'}</p>
                  {can('analytics', plan) ? <Eye className="h-4 w-4 text-muted" aria-hidden /> : <ArrowUpRight className="h-4 w-4 text-muted" aria-hidden />}
                </div>
                {can('analytics', plan) ? (
                  <>
                    <p className="mt-3 font-display text-2xl text-ink">{views7}</p>
                    <Link href="/dashboard/crecimiento" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-accent hover:underline">
                      Ver analíticas <ArrowRight className="h-3 w-3" aria-hidden />
                    </Link>
                  </>
                ) : (
                  <>
                    <p className="mt-3 text-sm font-bold text-ink">Analíticas con Premium</p>
                    <Link href="/dashboard/plan" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-accent hover:underline">
                      Conocer Premium <ArrowRight className="h-3 w-3" aria-hidden />
                    </Link>
                  </>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_.95fr]">
        {/* Link público */}
        <Card>
          <CardHeader>
            <CardTitle>Tu menú público</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3 rounded-2xl border border-line bg-paper p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-muted">Link para tus clientes</p>
                <p className="mt-1 truncate font-mono text-sm font-bold text-ink" data-testid="public-url">
                  {publicUrl}
                </p>
              </div>
              <CopyButton text={publicUrl} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold text-ink">Estado del menú</p>
                <p className="text-xs text-muted">Cuando está publicado, tus clientes pueden verlo y pedir.</p>
              </div>
              <PublishToggle published={business.published} slug={business.slug} />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <ShareMenuButton url={publicUrl} businessName={business.name} />
              <Link href={`/m/${business.slug}`} target="_blank" className="btn-secondary btn-sm">
                Abrir mi menú <ArrowUpRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/dashboard/qr" className="btn-ghost btn-sm">
                <QrCode className="h-4 w-4" aria-hidden /> Descargar QR
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Checklist */}
        <Card>
          <CardHeader>
            <CardTitle>{allDone ? 'Todo listo para vender' : 'Primeros pasos'}</CardTitle>
            <p className="text-sm text-muted">{allDone ? 'Tu menú está completo. Revisa los pedidos y comparte tu link.' : 'Completa estos pasos para aprovechar Qbite al máximo.'}</p>
          </CardHeader>
          <CardContent className="space-y-2">
            {checklist.map((item) => (
              <div key={item.title} className="flex items-start gap-3 rounded-xl border border-line bg-paper p-3.5">
                {item.done ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-dark" aria-hidden />
                ) : (
                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-muted" aria-hidden />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-ink">{item.title}</p>
                  <p className="text-xs leading-relaxed text-muted">{item.text}</p>
                </div>
                {!item.done && (
                  <Link href={item.href} className="btn-secondary btn-sm shrink-0">
                    {item.cta}
                  </Link>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {expiry.active && business.plan !== 'free' && !business.lifetime && expiry.daysLeft !== null && expiry.daysLeft <= 7 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>
            Tu plan {planLabel(business.plan)} vence {expiry.daysLeft === 1 ? 'mañana' : `en ${expiry.daysLeft} días`}. No hacemos cargos automáticos: renueva desde{' '}
            <Link href="/dashboard/plan" className="font-bold underline">
              Plan
            </Link>{' '}
            para no perder las funciones.
          </p>
        </div>
      )}

      <div className="flex items-center gap-2 text-xs text-muted">
        <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden />
        Los cambios que guardas en tu menú se publican al instante en tu link y tu QR.
      </div>
    </div>
  );
}
