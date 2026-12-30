import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';
import { TOOLS } from '@/lib/seo';
import { ArrowRight, Sparkles } from 'lucide-react';

export const metadata = {
  title: 'Herramientas gratis para tu negocio de comida — Qbite',
  description:
    'Herramientas gratuitas sin registro: generador de QR para menú y calculadora de comisiones de delivery. Para restaurantes y negocios de comida.',
  alternates: { canonical: '/herramientas' },
};

export default function HerramientasHubPage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main>
        <section className="relative isolate overflow-hidden border-b border-line bg-card/50">
          <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-[360px] w-[640px] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl" />
          <div className="relative mx-auto max-w-6xl px-5 pb-10 pt-10 lg:pb-12 lg:pt-14">
            <p className="section-label">Herramientas gratis</p>
            <h1 className="mt-3 font-display text-4xl tracking-[-0.03em] text-ink lg:text-6xl">
              Herramientas gratuitas para tu negocio de comida.
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-2">
              Sin registro, sin marca de agua, sin límites. Úsalas hoy y, si te sirven, crea tu menú digital
              en Qbite.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-12 lg:py-16">
          <div className="grid gap-5 md:grid-cols-2">
            {TOOLS.map((tool) => (
              <Link
                key={tool.path}
                href={tool.path}
                className="group flex flex-col rounded-[24px] border border-line bg-card p-7 transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-soft"
              >
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-gold-soft px-3 py-1 text-xs font-extrabold text-gold-deep">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden />
                  {tool.short}
                </span>
                <h2 className="mt-4 font-display text-2xl leading-tight tracking-tight text-ink group-hover:text-accent">
                  {tool.name}
                </h2>
                <p className="mt-2 flex-1 text-[15px] leading-relaxed text-ink-2">{tool.description}</p>
                <span className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-accent">
                  Usar herramienta <ArrowRight className="h-4 w-4" aria-hidden />
                </span>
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
                  ¿Te sirvieron las herramientas?
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-paper/80">
                  Crea tu menú digital gratis y recibe pedidos por WhatsApp. Sin comisiones por venta.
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
