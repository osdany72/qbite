import Link from 'next/link';
import { QrCode, SearchX } from 'lucide-react';

export const metadata = { title: 'Página no encontrada' };

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-paper px-5 py-16 text-ink">
      <div className="w-full max-w-lg text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-accent-soft text-accent">
          <SearchX className="h-8 w-8" aria-hidden />
        </span>
        <p className="section-label mt-6">Error 404</p>
        <h1 className="mt-2 font-display text-4xl tracking-tight">No encontramos esta página</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Puede que el enlace esté mal escrito o que el menú que buscas ya no esté publicado. Si llegaste escaneando un QR,
          pide al negocio su link actualizado.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          <Link href="/" className="btn-primary">
            Ir a Qbite
          </Link>
          <Link href="/m/demo" className="btn-secondary">
            <QrCode className="h-4 w-4" aria-hidden /> Ver menú de ejemplo
          </Link>
        </div>
      </div>
    </main>
  );
}
