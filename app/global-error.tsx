'use client';

import Link from 'next/link';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-paper text-ink">
        <main className="grid min-h-screen place-items-center px-5 py-16">
          <div className="w-full max-w-lg text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-accent-soft text-accent">
              <AlertTriangle className="h-8 w-8" aria-hidden />
            </span>
            <p className="section-label mt-6">Error inesperado</p>
            <h1 className="mt-2 font-display text-4xl tracking-tight">Qbite no pudo cargar</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Ocurrió un error inesperado. Intenta recargar la página. Si persiste, contáctanos por WhatsApp.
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
      </body>
    </html>
  );
}
