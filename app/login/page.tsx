import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Check } from 'lucide-react';
import { LoginForm } from '@/components/auth/login-form';
import { Logo } from '@/components/site-header';
import { ThemeToggle } from '@/components/theme-provider';
import { getCurrentUser, isLocalMode } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/env';

export const metadata = { title: 'Iniciar sesión' };

function safeNext(next?: string) {
  if (!next || !next.startsWith('/') || next.startsWith('//')) return '/dashboard';
  return next;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  const user = await getCurrentUser().catch(() => null);
  if (user) redirect(next);

  // Modo local si el store local está activo (sin Supabase+service role).
  const localMode = isLocalMode() || !isSupabaseConfigured();

  return (
    <div className="min-h-screen bg-paper">
      <header className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-5">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/" className="btn-ghost btn-sm">
            Volver
          </Link>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-10 px-5 py-8 lg:grid-cols-[1fr_.9fr] lg:py-16">
        <div className="hidden flex-col justify-center lg:flex">
          <p className="section-label">Tu panel de Qbite</p>
          <h1 className="mt-3 font-display text-5xl leading-[1.05] tracking-[-0.03em] text-ink">
            Tu menú, tus pedidos y tus clientes en un solo lugar.
          </h1>
          <ul className="mt-8 space-y-4 text-[15px] text-ink-2">
            {[
              'Publica cambios en tu menú al instante, sin volver a imprimir nada.',
              'Recibe los pedidos ordenados por WhatsApp y gestiónalos desde el panel.',
              'Descarga tu QR en PNG y compártelo en mesas, mostrador y redes.',
              'Cambia o renueva tu plan cuando quieras; nunca te cobramos automáticamente.',
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-green-soft text-green-dark">
                  <Check className="h-3.5 w-3.5" aria-hidden />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="mx-auto w-full max-w-md rounded-[28px] border border-line bg-card p-6 shadow-soft sm:p-8">
          <p className="section-label">Entrar</p>
          <h2 className="mt-2 font-display text-3xl tracking-tight text-ink">Accede a tu panel</h2>
          <p className="mb-6 mt-2 text-sm leading-relaxed text-muted">
            Escribe tu correo y te enviamos un enlace mágico. Si es tu primera vez, creamos tu cuenta automáticamente.
          </p>
          <LoginForm next={next} localMode={localMode} initialError={sp.error} />
        </div>
      </main>
    </div>
  );
}
