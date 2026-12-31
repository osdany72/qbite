import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';

export const metadata = {
  title: 'Novedades — Qbite',
  description: 'Historial de mejoras y nuevas funciones de Qbite.',
  alternates: { canonical: '/changelog' },
};

const ENTRIES = [
  {
    date: '30 de diciembre de 2026',
    title: 'Reseñas, referidos y mejoras de checkout',
    items: [
      'Sistema de reseñas: los dueños pueden calificar Qbite (1 a 5 estrellas, con medias) y dejar un comentario. Las reseñas aparecen en la landing.',
      'Programa de referidos: cada usuario tiene un enlace único; al referir a alguien que pague un plan, ambos reciben 1 mes gratis.',
      'Propina en el checkout ahora se ajusta en múltiplos de 5 (por defecto 0), con botones −/+.',
      'Los cupones ya no se muestran al entrar al menú; el dueño los distribuye y el cliente los aplica en el checkout.',
      'Páginas de error (404/500) con el estilo de Qbite.',
      'Aviso de cookies esenciales.',
    ],
  },
  {
    date: '29 de diciembre de 2026',
    title: 'Métodos de pago por negocio y propinas',
    items: [
      'Cada negocio configura sus métodos de pago (efectivo, Transfermóvil, EnZona, PayPal, Stripe, Mercado Pago, personalizados) con descuento por método.',
      'Propina opcional en el checkout con opciones configurables por el dueño.',
      'Migración 0004 aplicada en producción.',
    ],
  },
  {
    date: '28 de diciembre de 2026',
    title: 'Lanzamiento de Qbite',
    items: [
      'Menú digital con fotos, precios y pedidos por WhatsApp.',
      'Panel de pedidos, cupones, zonas de envío, equipo, analíticas.',
      'Planes Free / Normal / Premium.',
      '5 menús de ejemplo.',
    ],
  },
];

export default function ChangelogPage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main>
        <section className="mx-auto max-w-3xl px-5 py-12 lg:py-16">
          <p className="section-label">Novedades</p>
          <h1 className="mt-3 font-display text-4xl tracking-[-0.03em] text-ink lg:text-5xl">
            Lo nuevo en Qbite
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-2">
            Historial de mejoras y nuevas funciones. Sin relleno: solo lo que cambió y por qué importa.
          </p>

          <div className="mt-10 space-y-10">
            {ENTRIES.map((e) => (
              <article key={e.date} className="border-l-2 border-accent/40 pl-5">
                <p className="text-xs font-extrabold uppercase tracking-wide text-muted">{e.date}</p>
                <h2 className="mt-1 font-display text-2xl tracking-tight text-ink">{e.title}</h2>
                <ul className="mt-3 space-y-2 text-[15px] leading-relaxed text-ink-2">
                  {e.items.map((it, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div className="mt-12">
            <Link href="/" className="btn-secondary btn-sm">
              Volver al inicio
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
