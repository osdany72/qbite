import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Sparkles, Wrench } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';

export interface ToolRelatedLink {
  href: string;
  label: string;
}

export function ToolPage({
  badge,
  title,
  intro,
  highlights,
  stepsTitle,
  steps,
  faq,
  related,
  ctaTitle,
  ctaText,
  jsonLd,
  children,
}: {
  badge: string;
  title: ReactNode;
  intro: string;
  highlights: string[];
  stepsTitle: string;
  steps: Array<{ title: string; text: string }>;
  faq: Array<{ q: string; a: string }>;
  related: ToolRelatedLink[];
  ctaTitle: string;
  ctaText: string;
  jsonLd: Record<string, unknown>[];
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-paper">
      {jsonLd.map((item, i) => (
        <script
          key={i}
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, '\\u003c') }}
        />
      ))}

      <SiteHeader />

      <main>
        {/* HERO */}
        <section className="relative isolate overflow-hidden border-b border-line bg-card/50">
          <div aria-hidden className="pointer-events-none absolute -top-28 left-1/2 -z-10 h-[380px] w-[680px] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -right-20 top-10 -z-10 h-64 w-64 rounded-full bg-gold-soft/60 blur-3xl" />
          <div className="relative mx-auto max-w-6xl px-5 pb-10 pt-9 lg:pb-12 lg:pt-12">
            <nav aria-label="Migas de pan" className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-muted">
              <Link href="/" className="hover:text-accent">
                Qbite
              </Link>
              <span aria-hidden>/</span>
              <Link href="/herramientas" className="hover:text-accent">
                Herramientas gratis
              </Link>
              <span aria-hidden>/</span>
              <span className="text-ink-2">{badge}</span>
            </nav>
            <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-line bg-card/80 px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-accent backdrop-blur">
              <Wrench className="h-3.5 w-3.5" aria-hidden />
              {badge}
            </span>
            <h1 className="mt-5 max-w-3xl font-display text-[38px] leading-[1.04] tracking-[-0.035em] text-ink sm:text-5xl lg:text-[60px]">
              {title}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-2">{intro}</p>
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-ink-2">
              {highlights.map((h) => (
                <li key={h} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-dark" aria-hidden />
                  {h}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* HERRAMIENTA */}
        <section className="mx-auto max-w-6xl px-5 py-10 lg:py-14">{children}</section>

        {/* PASOS */}
        <section className="border-y border-line bg-card/50">
          <div className="mx-auto max-w-6xl px-5 py-14 lg:py-16">
            <div className="max-w-2xl">
              <p className="section-label">Paso a paso</p>
              <h2 className="mt-3 font-display text-3xl tracking-[-0.03em] text-ink lg:text-4xl">{stepsTitle}</h2>
            </div>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {steps.map((step, i) => (
                <div key={step.title} className="rounded-[24px] border border-line bg-card p-6">
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gold-soft text-gold-deep">
                      <Sparkles className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="bg-gradient-to-br from-line to-muted/40 bg-clip-text font-display text-4xl text-transparent" aria-hidden>
                      0{i + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-2xl leading-tight text-ink">{step.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-3xl px-5 py-14 lg:py-16">
          <p className="section-label">Preguntas frecuentes</p>
          <h2 className="mt-3 font-display text-4xl tracking-[-0.03em] text-ink">Lo que suelen preguntarnos</h2>
          <div className="mt-8 divide-y divide-line rounded-[24px] border border-line bg-card">
            {faq.map((item) => (
              <details key={item.q} className="group px-5 py-4 open:bg-paper/40">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-[15px] font-extrabold text-ink [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line text-muted transition-transform group-open:rotate-45"
                    aria-hidden
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 pr-8 text-[15px] leading-relaxed text-ink-2">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* RELACIONADOS */}
        {related.length > 0 && (
          <section className="mx-auto max-w-6xl px-5 pb-4">
            <h2 className="font-display text-2xl tracking-tight text-ink">También te puede servir</h2>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {related.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-4 py-2 text-sm font-bold text-ink-2 transition-colors hover:border-accent/40 hover:text-accent"
                >
                  {link.label}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-5 py-12 lg:py-16">
          <div className="relative flex flex-col items-start gap-6 overflow-hidden rounded-[30px] bg-gradient-to-br from-ink via-[#2A1A12] to-[#1B110D] px-6 py-10 text-paper sm:flex-row sm:items-center sm:justify-between lg:px-10 lg:py-12">
            <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />
            <div className="max-w-2xl">
              <h2 className="font-display text-4xl leading-tight tracking-tight sm:text-5xl">{ctaTitle}</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-paper/80">{ctaText}</p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto">
              <Link href="/login" className="btn-primary btn-lg justify-center">
                Crear mi menú gratis
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/demos" className="btn-secondary btn-lg justify-center">
                Ver menús de ejemplo
              </Link>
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
          <nav
            className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm font-semibold text-ink-2 sm:grid-cols-3 lg:max-w-xl"
            aria-label="Pie de página"
          >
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
