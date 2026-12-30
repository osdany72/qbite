import Link from 'next/link';
import { Copy } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/data';
import { getOrCreateReferralCode, getReferralStats } from '@/lib/referrals';
import { redirect } from 'next/navigation';
import { appUrl } from '@/lib/env';

export const metadata = { title: 'Referidos' };

export default async function ReferidosPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const store = getStore();
  const business = await store.getBusinessForUser(user.id);
  if (!business) redirect('/onboarding');

  const code = await getOrCreateReferralCode(user.id);
  const stats = await getReferralStats(user.id);
  const link = code ? `${appUrl()}/login?ref=${code}` : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="section-label">Referidos</p>
        <h1 className="mt-1 font-display text-3xl tracking-tight text-ink">Invita a un amigo</h1>
        <p className="mt-1 text-sm text-muted">
          Comparte tu enlace. Cuando un amigo se registra y paga un plan, ambos reciben 1 mes gratis.
        </p>
      </div>

      <div className="rounded-2xl border border-line bg-card p-5">
        <p className="text-xs font-extrabold uppercase tracking-wide text-muted">Tu enlace de referido</p>
        {link ? (
          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="truncate font-mono text-sm font-bold text-ink" data-testid="referral-link">{link}</p>
            <a href={`https://wa.me/?text=${encodeURIComponent('Prueba Qbite: ' + link)}`} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm shrink-0">
              Compartir por WhatsApp
            </a>
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted">No disponible en modo local.</p>
        )}
        <p className="mt-3 text-xs text-muted">
          También puedes copiar el código <strong className="text-ink">{code ?? '—'}</strong> y compartirlo directamente.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-card p-5">
          <p className="text-xs font-extrabold uppercase tracking-wide text-muted">Amigos referidos</p>
          <p className="mt-2 font-display text-3xl text-ink">{stats.count}</p>
        </div>
        <div className="rounded-2xl border border-line bg-card p-5">
          <p className="text-xs font-extrabold uppercase tracking-wide text-muted">Meses acreditados</p>
          <p className="mt-2 font-display text-3xl text-ink">{stats.credited}</p>
        </div>
      </div>

      <p className="text-xs text-muted">
        El crédito se aplica automáticamente cuando tu referido completa el pago de un plan. Plan Free no otorga crédito.
      </p>
    </div>
  );
}
