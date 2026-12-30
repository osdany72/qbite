import type { ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Clock,
  Lightbulb,
  MessageCircle,
} from 'lucide-react';
import { SiteHeader } from '@/components/site-header';

export interface ArticleRelatedLink {
  href: string;
  label: string;
}

export interface ArticleFaqItem {
  q: string;
  a: string;
}

export function ArticleLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="font-bold text-accent underline decoration-accent/30 underline-offset-2 transition-colors hover:decoration-accent"
    >
      {children}
    </Link>
  );
}

export function ArticleLayout({
  category,
  title,
  description,
  readingMinutes,
  heroImage,
  updatedLabel = 'Actualizado en diciembre de 2026',
  related,
  faq,
  ctaTitle = 'Convierte tu carta en un menú que recibe pedidos.',
  ctaText = 'Crea tu menú digital gratis, comparte tu link y recibe pedidos ordenados por WhatsApp. Sin comisiones por venta y con plan Free para siempre.',
  jsonLd,
  children,
}: {
  category: string;
  title: string;
  description: string;
  readingMinutes: number;
  heroImage: string;
  updatedLabel?: string;
  related: ArticleRelatedLink[];
  faq?: ArticleFaqItem[];
  ctaTitle?: string;
  ctaText?: string;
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
        <section className="relative isolate overflow-hidden border-b border-line">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <img src={heroImage} alt="" className="h-full w-full object-cover" loading="eager" />
            <div className="absolute inset-0 bg-gradient-to-r from-paper from-35% via-paper/90 via-65% to-paper/50" />
            <div className="absolute inset-0 bg-gradient-to-t from-paper via-transparent to-paper/40" />
          </div>
          <div className="relative mx-auto max-w-4xl px-5 pb-12 pt-9 lg:pb-16 lg:pt-12">
            <nav aria-label="Migas de pan" className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-muted">
              <Link href="/" className="hover:text-accent">
                Qbite
              </Link>
              <span aria-hidden>/</span>
              <Link href="/guias" className="hover:text-accent">
                Guías
              </Link>
              <span aria-hidden>/</span>
              <span className="text-ink-2">{category}</span>
            </nav>
            <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-line bg-card/80 px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-accent backdrop-blur">
              <BookOpen className="h-3.5 w-3.5" aria-hidden />
              {category}
            </span>
            <h1 className="mt-5 max-w-3xl font-display text-[36px] leading-[1.06] tracking-[-0.035em] text-ink sm:text-5xl lg:text-[56px]">
              {title}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-2">{description}</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" aria-hidden />
                {readingMinutes} min de lectura
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                {updatedLabel}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5" aria-hidden />
                Equipo de Qbite
              </span>
            </div>
          </div>
        </section>

        <article className="mx-auto max-w-3xl px-5 py-12 lg:py-16">
          <div className="space-y-5 text-[16.5px] leading-[1.8] text-ink-2 [&_p]:text-[16.5px] [&_p]:leading-[1.8]">
            {children}
          </div>

          {/* CTA */}
          <aside className="mt-12 overflow-hidden rounded-[28px] bg-gradient-to-br from-ink via-[#2A1A12] to-[#1B110D] px-6 py-8 text-paper sm:px-8">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-gold">Qbite</p>
            <h2 className="mt-3 font-display text-3xl leading-tight tracking-tight sm:text-4xl">{ctaTitle}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-paper/80">{ctaText}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/login" className="btn-primary btn-lg justify-center">
                Crear mi menú gratis
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/demos" className="btn-secondary btn-lg justify-center">
                Ver menús de ejemplo
              </Link>
            </div>
          </aside>

          {/* FAQ */}
          {faq && faq.length > 0 && (
            <section className="mt-14" aria-labelledby="faq-guia">
              <p className="section-label">Preguntas frecuentes</p>
              <h2 id="faq-guia" className="mt-3 font-display text-3xl tracking-[-0.02em] text-ink">
                Dudas habituales
              </h2>
              <div className="mt-6 divide-y divide-line rounded-[24px] border border-line bg-card">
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
          )}

          {/* Relacionados */}
          {related.length > 0 && (
            <section className="mt-14">
              <h2 className="font-display text-2xl tracking-tight text-ink">Sigue leyendo</h2>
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
        </article>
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

export function ArticleH2({ children }: { children: ReactNode }) {
  return (
    <h2 className="!mt-11 scroll-mt-24 font-display text-[28px] leading-tight tracking-[-0.025em] text-ink sm:text-[32px]">
      {children}
    </h2>
  );
}

export function ArticleH3({ children }: { children: ReactNode }) {
  return <h3 className="!mt-6 text-lg font-extrabold tracking-tight text-ink">{children}</h3>;
}

export function ArticleList({ items, ordered = false }: { items: ReactNode[]; ordered?: boolean }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3">
          {ordered ? (
            <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-black text-accent">
              {i + 1}
            </span>
          ) : (
            <Check className="mt-1 h-4 w-4 shrink-0 text-green-dark" aria-hidden />
          )}
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function ArticleCallout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="!my-7 rounded-2xl border border-accent/20 bg-accent-soft/60 p-5">
      <p className="flex items-center gap-2 text-sm font-extrabold text-ink">
        <Lightbulb className="h-4 w-4 text-accent" aria-hidden />
        {title}
      </p>
      <div className="mt-2 text-[15px] leading-relaxed text-ink-2">{children}</div>
    </div>
  );
}

export function ArticleSteps({ steps }: { steps: Array<{ title: string; text: ReactNode }> }) {
  return (
    <div className="!my-7 grid gap-4 sm:grid-cols-2">
      {steps.map((step, i) => (
        <div key={step.title} className="rounded-2xl border border-line bg-card p-5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gold-soft font-display text-lg text-gold-deep">
            {i + 1}
          </span>
          <p className="mt-3 font-extrabold tracking-tight text-ink">{step.title}</p>
          <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{step.text}</p>
        </div>
      ))}
    </div>
  );
}

export function ArticleTable({ headers, rows }: { headers: string[]; rows: ReactNode[][] }) {
  return (
    <div className="!my-7 overflow-x-auto rounded-2xl border border-line bg-card">
      <table className="w-full min-w-[520px] text-left text-[15px]">
        <thead className="border-b border-line bg-paper/60 text-xs uppercase tracking-wide text-muted">
          <tr>
            {headers.map((h) => (
              <th key={h} className="px-4 py-3 font-extrabold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j} className="px-4 py-3 align-top text-ink-2">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function WhatsAppNote() {
  return (
    <span className="inline-flex items-center gap-1.5 font-bold text-green-dark">
      <MessageCircle className="h-4 w-4" aria-hidden />
      WhatsApp
    </span>
  );
}
