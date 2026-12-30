import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';
import { GUIDES, articleJsonLd } from '@/lib/seo';
import { BookOpen, ArrowRight, Clock } from 'lucide-react';

export const metadata = {
  title: 'Guías prácticas para tu negocio de comida — Qbite',
  description:
    'Guías gratuitas para restaurantes, cafeterías y emprendimientos de comida: menú digital, pedidos por WhatsApp, fotos, cobros y ventas.',
  alternates: { canonical: '/guias' },
};

export default function GuiasHubPage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main>
        <section className="relative isolate overflow-hidden border-b border-line bg-card/50">
          <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-[360px] w-[640px] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl" />
          <div className="relative mx-auto max-w-6xl px-5 pb-10 pt-10 lg:pb-12 lg:pt-14">
            <p className="section-label">Guías gratuitas</p>
            <h1 className="mt-3 font-display text-4xl tracking-[-0.03em] text-ink lg:text-6xl">
              Aprende a vender más con tu menú digital.
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-2">
              Guías prácticas, sin relleno, para restaurantes, cafeterías, reposterías y emprendimientos de comida.
              Escritas por el equipo de Qbite con lo que funciona en negocios reales.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-12 lg:py-16">
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {GUIDES.map((guide) => (
              <Link
                key={guide.slug}
                href={`/guias/${guide.slug}`}
                className="group flex flex-col rounded-[24px] border border-line bg-card p-6 transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-soft"
              >
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-extrabold text-accent">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden />
                  {guide.category}
                </span>
                <h2 className="mt-4 font-display text-2xl leading-tight tracking-tight text-ink group-hover:text-accent">
                  {guide.title}
                </h2>
                <p className="mt-2 flex-1 text-[15px] leading-relaxed text-ink-2">{guide.description}</p>
                <div className="mt-5 flex items-center justify-between text-xs font-bold text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" aria-hidden />
                    {guide.readingMinutes} min de lectura
                  </span>
                  <span className="inline-flex items-center gap-1 text-accent">
                    Leer guía <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="border-t border-line bg-card/50">
          <div className="mx-auto max-w-6xl px-5 py-12 lg:py-16">
            <div className="grid gap-6 rounded-[28px] bg-gradient-to-br from-ink via-[#2A1A12] to-[#1B110D] p-6 text-paper sm:p-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-gold">Qbite</p>
                <h2 className="mt-3 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
                  Convierte tu carta en un menú que recibe pedidos.
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-paper/80">
                  Crea tu menú digital gratis, comparte tu link y recibe pedidos ordenados por WhatsApp. Sin
                  comisiones por venta y con plan Free para siempre.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Link href="/login" className="btn-primary btn-lg justify-center">
                  Crear mi menú gratis
                </Link>
                <Link href="/demos" className="btn-secondary btn-lg justify-center">
                  Ver menús de ejemplo
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative border-t border-line bg-card/60">
        <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent" />
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-10 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-sm">
            <p className="flex items-center gap-2.5 text-lg font-black tracking-tight text-ink">
              <img src="/icon.svg" alt="" width={32} height={32} className="h-8 w-8 drop-shadow-sm" aria-hidden />
              Qbite
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Menú digital con pedidos por WhatsApp para restaurantes, cafeterías, reposterías y emprendimientos de comida.
            </p>
          </div>
          <nav className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm font-semibold text-ink-2 sm:grid-cols-3 lg:max-w-xl" aria-label="Pie de página">
            <Link href="/" className="hover:text-accent">Qbite</Link>
            <Link href="/demos" className="hover:text-accent">Menús de ejemplo</Link>
            <Link href="/guias" className="hover:text-accent">Guías</Link>
            <Link href="/herramientas" className="hover:text-accent">Herramientas gratis</Link>
            <Link href="/#planes" className="hover:text-accent">Planes</Link>
            <Link href="/login" className="hover:text-accent">Iniciar sesión</Link>
            <Link href="/menu-digital-restaurantes" className="hover:text-accent">Menú digital</Link>
            <Link href="/menu-qr-restaurante" className="hover:text-accent">Menú QR</Link>
            <Link href="/pedidos-whatsapp-restaurante" className="hover:text-accent">Pedidos por WhatsApp</Link>
            <Link href="/legal/terminos" className="hover:text-accent">Términos</Link>
            <Link href="/legal/privacidad" className="hover:text-accent">Privacidad</Link>
            <a href="mailto:osd107272@gmail.com" className="break-words hover:text-accent">osd107272@gmail.com</a>
          </nav>
        </div>
        <div className="border-t border-line">
          <p className="mx-auto max-w-6xl px-5 py-5 text-xs text-muted">
            © {new Date().getFullYear()} Qbite. Hecho para negocios que atienden por WhatsApp.
          </p>
        </div>
      </footer>
    </div>
  );
}
