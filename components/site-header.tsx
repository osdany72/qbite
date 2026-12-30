import Link from 'next/link';
import { ThemeToggle } from '@/components/theme-provider';
import { getCurrentUser } from '@/lib/auth';

export function Logo({ className = '' }: { className?: string }) {
  return (
    <Link href="/" className={`flex items-center gap-2.5 text-lg font-black tracking-tight text-ink ${className}`}>
      <img src="/icon.svg" alt="" width={36} height={36} className="h-9 w-9 drop-shadow-sm" aria-hidden />
      <span>Qbite</span>
    </Link>
  );
}

export async function SiteHeader() {
  const user = await getCurrentUser().catch(() => null);
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-5">
        <Logo />
        <nav className="hidden items-center gap-5 whitespace-nowrap text-sm font-bold text-ink-2 lg:flex xl:gap-7" aria-label="Principal">
          <Link href="/demos" className="hover:text-accent">Ejemplos</Link>
          <Link href="/guias" className="hover:text-accent">Guías</Link>
          <Link href="/herramientas" className="hover:text-accent">Herramientas</Link>
          <Link href="/#como-funciona" className="hover:text-accent">Cómo funciona</Link>
          <Link href="/#funciones" className="hover:text-accent">Funciones</Link>
          <Link href="/#planes" className="hover:text-accent">Planes</Link>
          <Link href="/m/demo" className="hover:text-accent">Demo</Link>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <Link href="/dashboard" className="btn-primary btn-sm">
              Ir a mi panel
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn-ghost btn-sm hidden sm:inline-flex">
                Entrar
              </Link>
              <Link href="/login" className="btn-primary btn-sm">
                Crear mi menú
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
