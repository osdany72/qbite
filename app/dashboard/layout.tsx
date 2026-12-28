import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AlertTriangle, ExternalLink, LogOut } from 'lucide-react';
import { DashboardNav } from '@/components/dashboard/nav';
import { ThemeToggle } from '@/components/theme-provider';
import { getCurrentUser, isLocalMode } from '@/lib/auth';
import { getStore } from '@/lib/data';
import { formatDate, initials } from '@/lib/utils';
import { planExpiryInfo, planLabel } from '@/lib/plans';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard');
  const store = getStore();
  const business = await store.getBusinessForUser(user.id).catch(() => null);
  if (!business) redirect('/onboarding');

  const expiry = planExpiryInfo(business);
  const plan = expiry.active ? business.plan : 'free';
  const planText = planLabel(plan);
  const local = isLocalMode();
  const showExpiryWarning =
    business.plan !== 'free' && !business.lifetime && business.plan_expires_at && expiry.daysLeft !== null && expiry.daysLeft <= 7;

  return (
    <div className="min-h-screen bg-paper">
      <div className="mx-auto flex max-w-[1280px]">
        {/* Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col overflow-y-auto border-r border-line bg-card/60 px-4 py-5 md:flex thin-scroll">
          <Link href="/" className="flex items-center gap-2.5 px-2 text-lg font-black tracking-tight text-ink">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-base font-black text-brand-fg" aria-hidden>
              Q
            </span>
            Qbite
          </Link>

          <div className="mt-6 rounded-2xl border border-line bg-card p-3">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sand text-xs font-black text-ink-2" aria-hidden>
                {initials(business.name) || 'Q'}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-ink">{business.name}</p>
                <p className="truncate text-xs text-muted">/m/{business.slug}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="chip bg-accent-soft text-accent">Plan {planText}</span>
              {expiry.daysLeft !== null && expiry.daysLeft > 0 ? (
                <span className="text-[11px] font-bold text-muted">{expiry.daysLeft} días</span>
              ) : null}
            </div>
            {business.custom_domain && (
              <p className="mt-2 truncate text-[11px] text-muted">{business.custom_domain}</p>
            )}
          </div>

          <div className="mt-5 flex-1">
            <DashboardNav />
          </div>

          <div className="mt-4 space-y-2 border-t border-line pt-4">
            <Link
              href={`/m/${business.slug}`}
              target="_blank"
              className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-sm font-bold text-ink-2 hover:bg-sand hover:text-ink"
            >
              <ExternalLink className="h-4 w-4" aria-hidden />
              Ver mi menú
            </Link>
            <form action="/api/auth/logout" method="post">
              <button
                type="submit"
                className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-sm font-bold text-ink-2 hover:bg-sand hover:text-ink"
              >
                <LogOut className="h-4 w-4" aria-hidden />
                Cerrar sesión
              </button>
            </form>
            {local && (
              <p className="px-3 pt-1 text-[11px] leading-relaxed text-muted">
                Modo local con datos de ejemplo. Configura Supabase para producción.
              </p>
            )}
            <p className="truncate px-3 pt-1 text-[11px] text-muted">{user.email}</p>
          </div>
        </aside>

        {/* Contenido */}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
            <div className="flex h-[60px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <Link href="/dashboard" className="flex items-center gap-2 font-black tracking-tight text-ink md:hidden">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-sm font-black text-brand-fg" aria-hidden>
                    Q
                  </span>
                  <span className="hidden sm:inline">Qbite</span>
                </Link>
                <div className="hidden min-w-0 md:block">
                  <p className="truncate text-sm font-extrabold text-ink">{business.name}</p>
                  <p className="text-[11px] font-semibold text-muted">Panel de administración</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link href={`/m/${business.slug}`} target="_blank" className="btn-secondary btn-sm hidden sm:inline-flex">
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  Ver menú
                </Link>
                <ThemeToggle />
                <form action="/api/auth/logout" method="post" className="md:hidden">
                  <button type="submit" className="grid h-11 w-11 place-items-center rounded-full border border-line bg-card text-ink-2" aria-label="Cerrar sesión">
                    <LogOut className="h-4 w-4" aria-hidden />
                  </button>
                </form>
              </div>
            </div>
            <div className="px-4 pb-3 sm:px-6 md:hidden">
              <DashboardNav />
            </div>
          </header>

          {showExpiryWarning && (
            <div className="border-b border-amber-300 bg-amber-50 px-4 py-3 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-sm">
                <p className="flex items-start gap-2 font-semibold">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  {expiry.expired
                    ? `Tu plan ${planLabel(business.plan)} venció. Tu cuenta ya usa los límites del plan Free.`
                    : `Tu plan ${planLabel(business.plan)} vence ${expiry.daysLeft === 1 ? 'mañana' : `en ${expiry.daysLeft} días`} (${business.plan_expires_at ? formatDate(business.plan_expires_at) : ''}).`}
                </p>
                <Link href="/dashboard/plan" className="btn-primary btn-sm">
                  Renovar plan
                </Link>
              </div>
            </div>
          )}

          <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
