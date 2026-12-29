import Link from 'next/link';
import { DEMO_SHOWCASE } from '@/lib/data/demo-catalog';

/**
 * Galería de menús de ejemplo reales. Cada tarjeta enlaza al menú público
 * correspondiente; se usa tanto en la landing como en /demos.
 */
export function DemoShowcase({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? 'mt-10' : ''}>
      <div
        className={
          compact
            ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5'
            : 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3'
        }
      >
        {DEMO_SHOWCASE.map((demo) => (
          <Link
            key={demo.slug}
            href={`/m/${demo.slug}`}
            className="group relative flex flex-col overflow-hidden rounded-[24px] border border-line bg-card shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-accent/5"
            data-testid={`demo-card-${demo.slug}`}
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-sand">
              <img
                src={demo.cover}
                alt={`Menú de ejemplo de ${demo.name}`}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
              />
              <div
                aria-hidden
                className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
              />
              <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                <span
                  className="rounded-full border border-white/25 bg-black/45 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white backdrop-blur-sm"
                  style={{ borderColor: `${demo.accent}66` }}
                >
                  {demo.category}
                </span>
                <span className="rounded-full border border-white/25 bg-black/45 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white backdrop-blur-sm">
                  {demo.themeLabel}
                </span>
              </div>
              <div className="absolute bottom-3 left-3 right-3 text-white">
                <p className="text-xs font-bold uppercase tracking-wide text-white/80">
                  {demo.city}, {demo.country}
                </p>
                <h3 className="mt-0.5 font-display text-xl leading-tight drop-shadow-sm">
                  {demo.name}
                </h3>
              </div>
            </div>
            <div className="flex flex-1 flex-col gap-3 p-4">
              <p className="text-sm leading-relaxed text-ink-2 [text-wrap:pretty]">{demo.tagline}</p>
              <div className="flex flex-wrap gap-1.5">
                {demo.highlights.map((h) => (
                  <span
                    key={h}
                    className="rounded-full bg-sand px-2.5 py-1 text-[11px] font-bold text-ink-2"
                  >
                    {h}
                  </span>
                ))}
              </div>
              <div
                className={
                  compact
                    ? 'mt-auto flex flex-col items-start gap-2.5 border-t border-line pt-3'
                    : 'mt-auto flex items-center justify-between gap-3 border-t border-line pt-3'
                }
              >
                {demo.coupon ? (
                  <span className="text-xs font-extrabold leading-snug text-accent">
                    {demo.coupon.code} · {demo.coupon.label}
                  </span>
                ) : (
                  <span className="text-xs font-bold text-muted">Cupón disponible</span>
                )}
                <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-extrabold text-ink group-hover:text-accent">
                  Ver menú
                  <svg
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <path d="M5 12h14M13 5l7 7-7 7" />
                  </svg>
                </span>
              </div>
            </div>
          </Link>
        ))}

        {!compact && (
          <Link
            href="/login"
            className="group relative flex min-h-[420px] flex-col justify-between overflow-hidden rounded-[24px] bg-ink p-6 text-paper shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-ink/20"
            data-testid="demo-cta-card"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_100%_0%,rgba(242,89,58,0.42),transparent_56%),radial-gradient(90%_80%_at_0%_100%,rgba(232,178,92,0.24),transparent_62%)]"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -right-10 top-24 h-40 w-40 rounded-full border border-paper/10"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -right-2 top-32 h-24 w-24 rounded-full border border-gold/25"
            />
            <div className="relative">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-gold">
                Tu negocio
              </span>
              <h3 className="mt-4 max-w-[15ch] font-display text-[30px] leading-[1.05] tracking-tight text-paper">
                El sexto menú puede ser el tuyo.
              </h3>
              <p className="mt-3 max-w-[34ch] text-sm leading-relaxed text-paper/75">
                Elige tu estilo, sube tus fotos y comparte tu link. Empieza gratis y sin comisiones por pedido.
              </p>
            </div>
            <div className="relative">
              <div className="flex flex-wrap gap-1.5">
                {['Listo en minutos', 'Plan Free', 'Sin comisiones'].map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-paper/15 bg-paper/10 px-2.5 py-1 text-[11px] font-bold text-paper/85"
                  >
                    {t}
                  </span>
                ))}
              </div>
              <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-paper px-4 py-2.5 text-sm font-extrabold text-ink transition-colors group-hover:bg-gold">
                Crear mi menú gratis
                <svg
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M5 12h14M13 5l7 7-7 7" />
                </svg>
              </span>
            </div>
          </Link>
        )}
      </div>
    </div>
  );
}
