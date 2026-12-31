'use client';

import Link from 'next/link';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="grid min-h-screen place-items-center bg-paper px-5 py-16 text-ink">
      <div className="w-full max-w-lg text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-accent-soft text-accent">
          <AlertTriangle className="h-8 w-8" aria-hidden />
        </span>
        <p className="section-label mt-6">Error 500</p>
        <h1 className="mt-2 font-display text-4xl tracking-tight">Algo salió mal</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Tuvimos un problema al cargar esta página. Puedes intentar de nuevo o volver al inicio. Si el error persiste,
          escríbenos por WhatsApp.
        </p>
        {error?.digest && (
          <p className="mt-2 font-mono text-[11px] text-muted">Ref: {error.digest}</p>
        )}
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => reset()} className="btn-primary">
            <RefreshCw className="h-4 w-4" aria-hidden /> Reintentar
          </button>
          <Link href="/" className="btn-secondary">
            <Home className="h-4 w-4" aria-hidden /> Ir a Qbite
          </Link>
        </div>
      </div>
    </main>
  );
}
