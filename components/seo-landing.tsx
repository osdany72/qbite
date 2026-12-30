import type { ReactNode } from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowRight,
  Check,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { DemoShowcase } from '@/components/demo-showcase';
import { SiteHeader } from '@/components/site-header';

export interface SeoIconItem {
  icon: LucideIcon;
  title: string;
  text: string;
}

export interface SeoFaqItem {
  q: string;
  a: string;
}

export interface SeoRelatedLink {
  href: string;
  label: string;
}

export interface SeoLandingProps {
  lang: 'es' | 'en';
  badge: string;
  title: ReactNode;
  intro: string;
  /** Foto de comida para el fondo del hero (no la captura del menú). */
  backgroundImage: string;
  /** Captura vertical del menú que se muestra dentro del teléfono. */
  heroImage: string;
  heroImageAlt: string;
  highlights: string[];
  floatingTitle: string;
  floatingText: string;
  problemLabel?: string;
  problemTitle: string;
  problemIntro: string;
  problems: SeoIconItem[];
  featuresTitle: string;
  featuresIntro: string;
  features: SeoIconItem[];
  stepsTitle: string;
  steps: SeoIconItem[];
  panelTitle: string;
  panelText: string;
  panelBullets: string[];
  faq: SeoFaqItem[];
  ctaTitle: string;
  ctaText: string;
  related: SeoRelatedLink[];
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
  ctaSecondaryHref?: string;
}

const UI = {
  es: {
    ctaPrimary: 'Crear mi menú gratis',
    ctaSecondary: 'Ver menú de ejemplo',
    galleryLabel: 'Menús de ejemplo',
    galleryTitle: 'Así se ven los menús hechos con Qbite.',
    galleryText:
      'Cinco negocios, cinco ciudades y cinco estilos. Abre cualquiera y pide como si fueras su cliente.',
    problemLabel: 'El problema',
    featuresLabel: 'La solución',
    stepsLabel: 'Cómo funciona',
    panelLabel: 'Tu panel',
    floatingStatus: 'Pedido listo para enviar',
    faqLabel: 'Preguntas frecuentes',
    faqTitle: 'Lo que suelen preguntarnos',
    relatedTitle: 'Más guías de Qbite',
    footerTagline:
      'Menú digital con pedidos por WhatsApp para restaurantes, cafeterías, reposterías y emprendimientos de comida.',
    footerDemos: 'Menús de ejemplo',
    footerPlans: 'Planes',
    footerLogin: 'Iniciar sesión',
    footerTerms: 'Términos',
    footerPrivacy: 'Privacidad',
    footerSupport: 'Soporte WhatsApp',
  },
  en: {
    ctaPrimary: 'Create your free menu',
    ctaSecondary: 'See a demo menu',
    galleryLabel: 'Demo menus',
    galleryTitle: 'This is what menus made with Qbite look like.',
    galleryText:
      'Five businesses, five cities and five styles. Open any of them and order like a real customer.',
    problemLabel: 'The problem',
    featuresLabel: 'The solution',
    stepsLabel: 'How it works',
    panelLabel: 'Your dashboard',
    floatingStatus: 'Order ready to send',
    faqLabel: 'FAQ',
    faqTitle: 'Frequently asked questions',
    relatedTitle: 'More Qbite guides',
    footerTagline:
      'Digital menus with WhatsApp ordering for restaurants, cafés, bakeries and food businesses.',
    footerDemos: 'Demo menus',
    footerPlans: 'Pricing',
    footerLogin: 'Log in',
    footerTerms: 'Terms',
    footerPrivacy: 'Privacy',
    footerSupport: 'WhatsApp support',
  },
} as const;

function LiveDot() {
  return (
    <span className="relative flex h-2 w-2" aria-hidden>
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-dark opacity-60" />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-green-dark" />
    </span>
  );
}

export function SeoLanding({
  lang,
  badge,
  title,
  intro,
  backgroundImage,
  heroImage,
  heroImageAlt,
  highlights,
  floatingTitle,
  floatingText,
  problemTitle,
  problemIntro,
  problems,
  featuresTitle,
  featuresIntro,
  features,
  stepsTitle,
  steps,
  panelTitle,
  panelText,
  panelBullets,
  faq,
  ctaTitle,
  ctaText,
  related,
  jsonLd,
  ctaSecondaryHref = '/m/demo',
}: SeoLandingProps) {
  const t = UI[lang];
  const jsonLdList = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <div className="min-h-screen bg-paper">
      {jsonLdList.map((item, i) => (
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
        <section className="relative isolate overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <img src={backgroundImage} alt="" className="h-full w-full object-cover" loading="eager" />
            <div className="absolute inset-0 bg-gradient-to-r from-paper from-30% via-paper/90 via-60% to-paper/45" />
            <div className="absolute inset-0 bg-gradient-to-t from-paper via-transparent to-paper/40" />
          </div>
          <div aria-hidden className="pointer-events-none absolute -top-32 right-[-100px] -z-10 h-[460px] w-[460px] rounded-full bg-accent/15 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute top-44 -left-36 -z-10 h-[360px] w-[360px] rounded-full bg-gold-soft/60 blur-3xl" />

          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-14 pt-10 lg:grid-cols-[1.05fr_.95fr] lg:pb-20 lg:pt-16">
            <div className="relative z-10">
              <nav aria-label="Migas de pan" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs font-bold text-muted">
                <Link href="/" className="hover:text-accent">
                  Qbite
                </Link>
                <span aria-hidden>/</span>
                <span className="text-ink-2">{badge}</span>
              </nav>
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card/80 px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-accent backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" aria-hidden />
                {badge}
              </span>
              <h1 className="mt-5 font-display text-[40px] leading-[1.04] tracking-[-0.04em] text-ink sm:text-5xl lg:text-[62px]">
                {title}
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-2">{intro}</p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/login" className="btn-primary btn-lg shadow-lg shadow-brand/20 transition-transform hover:-translate-y-0.5">
                  {t.ctaPrimary}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link href={ctaSecondaryHref} className="btn-secondary btn-lg transition-transform hover:-translate-y-0.5">
                  {t.ctaSecondary}
                </Link>
              </div>
              <ul className="mt-7 grid gap-2.5 text-sm font-semibold text-ink-2 sm:grid-cols-2">
                {highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-dark" aria-hidden />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Teléfono con captura real del menú */}
            <div className="relative z-10 mx-auto w-full max-w-[380px]">
              <div aria-hidden className="pointer-events-none absolute -inset-6 -z-10 rounded-[60px] bg-gradient-to-br from-gold/30 via-transparent to-accent/20 blur-2xl" />
              <div className="relative mx-auto w-[262px] rounded-[46px] bg-gradient-to-b from-[#1f1f23] via-[#111115] to-[#050507] p-[9px] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.45),inset_0_0_0_1px_rgba(255,255,255,0.12)] [animation:float_6s_ease-in-out_infinite] sm:w-[284px]">
                <span aria-hidden className="absolute -left-[3px] top-[104px] h-10 w-[3px] rounded-l-md bg-[#3a3a3e]" />
                <span aria-hidden className="absolute -right-[3px] top-[86px] h-14 w-[3px] rounded-r-md bg-[#3a3a3e]" />
                <div className="relative h-[540px] overflow-hidden rounded-[38px] bg-[#FFFCFA] sm:h-[580px]">
                  <img
                    src={heroImage}
                    alt={heroImageAlt}
                    width={720}
                    height={1280}
                    className="h-full w-full object-cover object-top"
                    loading="eager"
                  />
                  <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-transparent" />
                </div>
              </div>

              <div className="absolute -bottom-5 -left-2 z-20 max-w-[230px] rounded-2xl border border-line bg-card/95 px-4 py-3 shadow-soft backdrop-blur sm:-left-10 [animation:float-soft_6s_ease-in-out_infinite_1.2s]">
                <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wide text-muted">
                  <MessageCircle className="h-3.5 w-3.5 text-green-dark" aria-hidden />
                  {floatingTitle}
                </p>
                <p className="mt-1 text-sm font-black leading-snug text-ink">{floatingText}</p>
                <p className="mt-2 flex items-center gap-2 text-xs font-bold text-green-dark">
                  <LiveDot />
                  {t.floatingStatus}
                </p>
              </div>

              <div className="absolute -right-2 top-6 z-20 hidden items-center gap-2 rounded-2xl border border-line bg-card/95 px-3.5 py-2.5 shadow-soft backdrop-blur sm:flex sm:-right-6 [animation:float-soft_5s_ease-in-out_infinite_0.6s]">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-gold-soft text-gold-deep">
                  <QrCode className="h-4 w-4" aria-hidden />
                </span>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wide text-muted">QR</p>
                  <p className="text-xs font-black text-ink">/m/tu-negocio</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PROBLEMA */}
        <section className="relative isolate overflow-hidden border-y border-line bg-card/60">
          <div className="relative z-10 mx-auto max-w-6xl px-5 py-16 lg:py-20">
            <div className="max-w-2xl">
              <p className="section-label">{t.problemLabel}</p>
              <h2 className="mt-3 font-display text-4xl tracking-[-0.03em] text-ink lg:text-5xl">{problemTitle}</h2>
              <p className="mt-4 text-ink-2">{problemIntro}</p>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {problems.map((p) => (
                <div
                  key={p.title}
                  className="group rounded-[24px] border border-line bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:border-accent/30 hover:shadow-lg"
                >
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-accent-soft text-accent transition-transform group-hover:scale-110">
                    <p.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 font-display text-2xl leading-tight text-ink">{p.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{p.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SOLUCIÓN / FUNCIONES */}
        <section className="relative isolate overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <img src="/demo/pizza.jpg" alt="" className="h-full w-full object-cover opacity-30" loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-l from-paper via-paper/90 to-paper/55" />
          </div>
          <div className="relative z-10 mx-auto max-w-6xl px-5 py-16 lg:py-24">
            <div className="grid items-end gap-6 lg:grid-cols-[1fr_.8fr]">
              <div>
                <p className="section-label">{t.featuresLabel}</p>
                <h2 className="mt-3 font-display text-4xl tracking-[-0.03em] text-ink lg:text-5xl">{featuresTitle}</h2>
              </div>
              <p className="text-ink-2 lg:pb-2">{featuresIntro}</p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <div
                  key={f.title}
                  className="group rounded-[24px] border border-line bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:border-accent/30 hover:shadow-xl hover:shadow-accent/5"
                >
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gold-soft text-gold-deep transition-transform group-hover:scale-110 group-hover:rotate-3">
                    <f.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 font-display text-2xl leading-tight text-ink">{f.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{f.text}</p>
                </div>
              ))}
            </div>

            {/* Captura real del panel */}
            <div className="mt-14 grid items-center gap-8 rounded-[30px] border border-line bg-card p-5 lg:grid-cols-[1.15fr_.85fr] lg:p-8">
              <div className="overflow-hidden rounded-2xl border border-line bg-sand shadow-2xl transition-transform duration-500 lg:[transform:perspective(1200px)_rotateY(-4deg)_rotateX(2deg)] lg:hover:[transform:perspective(1200px)_rotateY(0deg)_rotateX(0deg)]">
                <img
                  src="/screenshots/dashboard-desktop.png"
                  alt={lang === 'es' ? 'Panel de Qbite con pedidos, menú y analíticas del negocio' : 'Qbite dashboard with orders, menu and business analytics'}
                  width={1440}
                  height={900}
                  className="h-auto w-full"
                  loading="lazy"
                />
              </div>
              <div>
                <p className="section-label">{t.panelLabel}</p>
                <h3 className="mt-3 font-display text-3xl leading-tight tracking-tight text-ink lg:text-4xl">{panelTitle}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{panelText}</p>
                <ul className="mt-5 space-y-3 text-[15px] text-ink-2">
                  {panelBullets.map((b) => (
                    <li key={b} className="flex gap-3">
                      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* PASOS */}
        <section className="relative isolate overflow-hidden border-y border-line bg-card/60">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <img src="/demo/burgers.jpg" alt="" className="h-full w-full object-cover opacity-40" loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-r from-card via-card/90 to-card/50" />
          </div>
          <div className="relative z-10 mx-auto max-w-6xl px-5 py-16 lg:py-20">
            <div className="max-w-2xl">
              <p className="section-label">{t.stepsLabel}</p>
              <h2 className="mt-3 font-display text-4xl tracking-[-0.03em] text-ink lg:text-5xl">{stepsTitle}</h2>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {steps.map((step, i) => (
                <div
                  key={step.title}
                  className="group rounded-[24px] border border-line bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gold-soft text-gold-deep transition-transform group-hover:scale-110">
                      <step.icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="bg-gradient-to-br from-line to-muted/40 bg-clip-text font-display text-4xl text-transparent" aria-hidden>
                      0{i + 1}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-2xl leading-tight text-ink">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-2">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* MENÚS DE EJEMPLO */}
        <section className="relative isolate overflow-hidden border-b border-line bg-card/60">
          <div className="relative z-10 mx-auto max-w-6xl px-5 py-16 lg:py-20">
            <div className="max-w-2xl">
              <p className="section-label">{t.galleryLabel}</p>
              <h2 className="mt-3 font-display text-4xl tracking-[-0.03em] text-ink lg:text-5xl">{t.galleryTitle}</h2>
              <p className="mt-4 text-ink-2">{t.galleryText}</p>
            </div>
            <DemoShowcase compact />
            <div className="mt-8">
              <Link href="/demos" className="btn-secondary">
                {t.galleryLabel}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-3xl px-5 py-16">
          <p className="section-label">{t.faqLabel}</p>
          <h2 className="mt-3 font-display text-4xl tracking-[-0.03em] text-ink">{t.faqTitle}</h2>
          <div className="mt-8 divide-y divide-line rounded-[24px] border border-line bg-card">
            {faq.map((item) => (
              <details key={item.q} className="group px-5 py-4 open:bg-paper/40">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-[15px] font-extrabold text-ink [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line text-muted transition-transform group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </summary>
                <p className="mt-3 pr-8 text-[15px] leading-relaxed text-ink-2">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* ENLACES RELACIONADOS */}
        {related.length > 0 && (
          <section className="mx-auto max-w-6xl px-5 pb-16">
            <h2 className="font-display text-2xl tracking-tight text-ink">{t.relatedTitle}</h2>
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

        {/* CTA FINAL */}
        <section className="mx-auto max-w-6xl px-5 pb-20">
          <div className="relative flex flex-col items-start gap-6 overflow-hidden rounded-[30px] bg-gradient-to-br from-ink via-[#2A1A12] to-[#1B110D] px-6 py-10 text-paper sm:flex-row sm:items-center sm:justify-between lg:px-10 lg:py-12">
            <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />
            <div className="max-w-2xl">
              <h2 className="font-display text-4xl leading-tight tracking-tight sm:text-5xl">{ctaTitle}</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-paper/80">{ctaText}</p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto">
              <Link href="/login" className="btn-primary btn-lg justify-center">
                {t.ctaPrimary}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href={ctaSecondaryHref} className="btn-secondary btn-lg justify-center">
                {t.ctaSecondary}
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
            <p className="mt-3 text-sm leading-relaxed text-muted">{t.footerTagline}</p>
          </div>
          <nav className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm font-semibold text-ink-2 sm:grid-cols-3 lg:max-w-xl" aria-label="Pie de página">
            <Link href="/" className="hover:text-accent">Qbite</Link>
            <Link href="/demos" className="hover:text-accent">{t.footerDemos}</Link>
            <Link href="/guias" className="hover:text-accent">{lang === 'es' ? 'Guías' : 'Guides'}</Link>
            <Link href="/herramientas" className="hover:text-accent">{lang === 'es' ? 'Herramientas' : 'Free tools'}</Link>
            <Link href="/m/demo" className="hover:text-accent">Sabor Criollo</Link>
            <Link href="/#planes" className="hover:text-accent">{t.footerPlans}</Link>
            <Link href="/login" className="hover:text-accent">{t.footerLogin}</Link>
            <Link href="/legal/terminos" className="hover:text-accent">{t.footerTerms}</Link>
            <Link href="/legal/privacidad" className="hover:text-accent">{t.footerPrivacy}</Link>
            {related.slice(0, 4).map((link) => (
              <Link key={link.href} href={link.href} className="hover:text-accent">
                {link.label}
              </Link>
            ))}
            <a href="mailto:osd107272@gmail.com" className="break-words hover:text-accent">osd107272@gmail.com</a>
            <a
              href="https://wa.me/5351390291?text=Hola%2C%20tengo%20una%20duda%20sobre%20Qbite"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-accent"
            >
              {t.footerSupport}
            </a>
          </nav>
        </div>
        <div className="border-t border-line">
          <p className="mx-auto max-w-6xl px-5 py-5 text-xs text-muted">
            © {new Date().getFullYear()} Qbite. {lang === 'es' ? 'Hecho para negocios que atienden por WhatsApp.' : 'Built for businesses that take orders on WhatsApp.'}
          </p>
        </div>
      </footer>
    </div>
  );
}
