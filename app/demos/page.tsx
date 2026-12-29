import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';
import { DemoShowcase } from '@/components/demo-showcase';

export const metadata = {
  title: 'Menús de ejemplo — Qbite',
  description:
    'Cinco menús de ejemplo hechos con Qbite: restaurante criollo, taquería, pizzería, heladería y cafetería, en cinco ciudades.',
};

export default function DemosPage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main>
        <section className="relative isolate overflow-hidden border-b border-line bg-card/60">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <img src="/demo/hero.jpg" alt="" className="h-full w-full object-cover opacity-25" loading="eager" />
            <div className="absolute inset-0 bg-gradient-to-r from-paper via-paper/80 to-paper/50" />
          </div>
          <div className="relative z-10 mx-auto max-w-6xl px-5 py-14 lg:py-20">
            <p className="section-label">Menús de ejemplo</p>
            <h1 className="mt-3 font-display text-4xl tracking-[-0.03em] text-ink lg:text-6xl">
              Abre un menú y pide como su cliente.
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-2">
              Cinco negocios de ejemplo, cada uno con su propio estilo, su carta completa y su QR. Toca cualquiera para verlo en tu móvil o en tu computadora.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/login" className="btn-primary btn-lg shadow-lg shadow-brand/20">
                Crear mi menú gratis
              </Link>
              <Link href="/#como-funciona" className="btn-secondary btn-lg">
                Cómo funciona
              </Link>
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-6xl px-5 py-12 lg:py-16">
          <DemoShowcase />
        </section>
      </main>
    </div>
  );
}
