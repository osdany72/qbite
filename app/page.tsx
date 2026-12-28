import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  BellRing,
  Clock,
  CreditCard,
  LayoutGrid,
  ListChecks,
  MessageCircle,
  Printer,
  QrCode,
  ShieldCheck,
  Smartphone,
  Truck,
  Users,
} from 'lucide-react';
import { PricingCards } from '@/components/pricing';
import { SiteHeader } from '@/components/site-header';

const STEPS = [
  {
    n: '1',
    icon: LayoutGrid,
    title: 'Arma tu menú en minutos',
    text: 'Crea secciones, agrega platos con fotos, precios, variantes, opciones obligatorias y extras. Sin conocimientos técnicos.',
  },
  {
    n: '2',
    icon: QrCode,
    title: 'Comparte tu link y tu QR',
    text: 'Tu carta queda en una dirección como qbite.app/m/tu-negocio. Descarga el QR en PNG para mesas, mostrador o redes.',
  },
  {
    n: '3',
    icon: MessageCircle,
    title: 'Recibe pedidos por WhatsApp',
    text: 'Tu cliente elige, arma su carrito y te llega un mensaje ordenado. El pedido también queda guardado en tu panel.',
  },
];

const FEATURES = [
  {
    icon: ListChecks,
    title: 'Menú completo',
    text: 'Secciones, productos destacados, promociones con precio anterior, disponibilidad, stock, variantes, opciones obligatorias y extras con precio.',
  },
  {
    icon: BellRing,
    title: 'Pedidos que no se pierden',
    text: 'Cada pedido se guarda con su detalle. Cámbialo de nuevo a en preparación y listo. En Premium suena un aviso y llega una notificación.',
  },
  {
    icon: QrCode,
    title: 'QR y link listos para compartir',
    text: 'QR descargable en PNG y enlace directo para WhatsApp, Instagram o Google Maps. Se actualiza solo cuando cambias tu menú.',
  },
  {
    icon: Truck,
    title: 'Delivery y recogida',
    text: 'Configura costo de envío, pedido mínimo, zonas por barrio (Premium) y horario de apertura. Tus clientes ven si estás abierto.',
  },
  {
    icon: BarChart3,
    title: 'Decisiones con datos',
    text: 'En Premium: visitas al menú, pedidos, ingresos, ticket promedio, conversión y productos más vendidos de los últimos 14 días.',
  },
  {
    icon: Users,
    title: 'Crece con tu equipo',
    text: 'Cupones, hasta 3 menús para sucursales, cuentas de equipo, logo y color de marca propios, dominio personalizado e informes en PDF.',
  },
];

const FAQ = [
  {
    q: '¿Necesito una página web o servidor propio?',
    a: 'No. Qbite te da tu menú en un link público y un panel para administrarlo. Tú solo te preocupas por tus productos y por responder los pedidos.',
  },
  {
    q: '¿Cómo me llegan los pedidos?',
    a: 'Cada pedido se guarda en tu panel (planes Normal y Premium) y además se arma un mensaje ordenado para abrir WhatsApp con tu cliente. Tú confirmas y cobras como prefieras.',
  },
  {
    q: '¿Los pagos del plan se renuevan solos?',
    a: 'No. No guardamos tarjetas ni hacemos cargos automáticos. Cuando tu plan está por vencer te avisamos por correo (7, 3 y 1 día antes) y renuevas con un clic cuando quieras.',
  },
  {
    q: '¿Puedo empezar gratis?',
    a: 'Sí. El plan Free es gratis para siempre: 1 menú, hasta 10 productos, link público y pedidos por WhatsApp. Tu menú lleva una marca de agua discreta de Qbite.',
  },
  {
    q: '¿Qué pasa si mi plan vence?',
    a: 'Tu cuenta pasa al plan Free. Tu menú sigue publicado y no se borra nada: ni productos, ni secciones, ni pedidos. Al renovar recuperas todas las funciones al instante.',
  },
  {
    q: '¿Cómo se paga?',
    a: 'Con AllPays, en dólares (USD), con tarjeta u otros métodos disponibles en tu país. Puedes elegir pago mensual, anual o único de por vida.',
  },
];

const CURRENCY_METHODS = ['Tarjeta', 'Transferencia', 'Pago móvil', 'Efectivo'];

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string }>;
}) {
  // Detección opcional de país (Vercel inyecta x-vercel-ip-country en el request).
  // El precio de referencia siempre se muestra en USD; el cobro real es en USD vía AllPays.
  void searchParams;
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />

      <main>
        {/* HERO */}
        <section className="relative overflow-hidden">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 lg:grid-cols-[1.05fr_.95fr] lg:pb-24 lg:pt-20">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-accent">
                <MessageCircle className="h-3.5 w-3.5" aria-hidden />
                Para negocios que ya venden por WhatsApp
              </span>
              <h1 className="mt-6 font-display text-[42px] leading-[1.04] tracking-[-0.035em] text-ink sm:text-6xl lg:text-[68px]">
                Tu menú digital, listo para compartir por WhatsApp.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-2">
                Arma tu carta con fotos y precios, comparte un link y un QR, y recibe pedidos ordenados por WhatsApp. Sin página web, sin comisiones por venta y sin complicaciones.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/login" className="btn-primary btn-lg">
                  Crear mi menú gratis
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link href="/m/demo" className="btn-secondary btn-lg">
                  Ver menú de ejemplo
                </Link>
              </div>
              <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-ink-2">
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-green-dark" aria-hidden /> Plan Free para siempre
                </li>
                <li className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-green-dark" aria-hidden /> Sin tarjeta para empezar
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-green-dark" aria-hidden /> Listo en menos de 10 minutos
                </li>
              </ul>
            </div>

            <div className="relative mx-auto w-full max-w-[420px]">
              <div className="rounded-[34px] border border-line bg-card p-3 shadow-soft">
                <div className="overflow-hidden rounded-[24px] border border-line bg-sand">
                  <img
                    src="/screenshots/menu-demo-mobile.png"
                    alt="Menú digital de ejemplo de Sabor Criollo con productos, precios y carrito de pedido"
                    width={720}
                    height={1280}
                    className="h-auto w-full"
                    loading="eager"
                  />
                </div>
              </div>
              <div className="absolute -bottom-5 -left-3 hidden rounded-2xl border border-line bg-card px-4 py-3 shadow-soft sm:block">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-muted">Menú real de ejemplo</p>
                <p className="mt-0.5 text-sm font-black text-ink">/m/demo · Sabor Criollo</p>
              </div>
            </div>
          </div>
        </section>

        {/* CÓMO FUNCIONA */}
        <section id="como-funciona" className="scroll-mt-24 border-y border-line bg-card/60">
          <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
            <div className="max-w-2xl">
              <p className="section-label">Cómo funciona</p>
              <h2 className="mt-3 font-display text-4xl tracking-[-0.03em] text-ink lg:text-5xl">
                De la carta en papel a un link que vende.
              </h2>
              <p className="mt-4 text-ink-2">Tres pasos. Sin instalar nada, sin pagar comisiones por cada pedido.</p>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {STEPS.map((step) => (
                <div key={step.n} className="rounded-[24px] border border-line bg-card p-6">
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gold-soft text-gold-deep">
                      <step.icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="font-display text-4xl text-line" aria-hidden>
                      0{step.n}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-2xl leading-tight text-ink">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-2">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FUNCIONES */}
        <section id="funciones" className="scroll-mt-24">
          <div className="mx-auto max-w-6xl px-5 py-16 lg:py-24">
            <div className="grid items-end gap-6 lg:grid-cols-[1fr_.8fr]">
              <div>
                <p className="section-label">Funciones</p>
                <h2 className="mt-3 font-display text-4xl tracking-[-0.03em] text-ink lg:text-5xl">
                  Todo lo que tu negocio necesita para vender mejor.
                </h2>
              </div>
              <p className="text-ink-2 lg:pb-2">
                Empieza con lo esencial gratis y activa más herramientas cuando tu negocio lo pida. Sin cambiar de plataforma ni migrar datos.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.title} className="rounded-[24px] border border-line bg-card p-6">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-accent-soft text-accent">
                    <f.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 font-display text-2xl leading-tight text-ink">{f.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{f.text}</p>
                </div>
              ))}
            </div>

            {/* Captura real del panel */}
            <div className="mt-14 grid items-center gap-8 rounded-[30px] border border-line bg-card p-5 lg:grid-cols-[1.15fr_.85fr] lg:p-8">
              <div className="overflow-hidden rounded-2xl border border-line bg-sand">
                <img
                  src="/screenshots/dashboard-desktop.png"
                  alt="Panel de Qbite con el resumen del negocio, plan activo y accesos al menú, pedidos y QR"
                  width={1440}
                  height={900}
                  className="h-auto w-full"
                  loading="lazy"
                />
              </div>
              <div>
                <p className="section-label">Tu panel</p>
                <h3 className="mt-3 font-display text-3xl leading-tight tracking-tight text-ink lg:text-4xl">
                  Un solo lugar para tu menú y tus pedidos.
                </h3>
                <ul className="mt-5 space-y-3 text-[15px] text-ink-2">
                  <li className="flex gap-3">
                    <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
                    Edita tu menú desde el móvil o la computadora; los cambios se publican al instante.
                  </li>
                  <li className="flex gap-3">
                    <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
                    Mira los pedidos nuevos, cámbialos de estado y avísale a tu cliente.
                  </li>
                  <li className="flex gap-3">
                    <Printer className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
                    Imprime tickets en impresora térmica y exporta tus pedidos a CSV o PDF.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* PLANES */}
        <section id="planes" className="scroll-mt-24 border-y border-line bg-card/60">
          <div className="mx-auto max-w-6xl px-5 py-16 lg:py-24">
            <div className="mx-auto max-w-2xl text-center">
              <p className="section-label">Planes y precios</p>
              <h2 className="mt-3 font-display text-4xl tracking-[-0.03em] text-ink lg:text-5xl">
                Elige cuánto necesitas hoy. Cambia cuando quieras.
              </h2>
              <p className="mt-4 text-ink-2">
                Precios claros en dólares. Sin cargos automáticos ni letras pequeñas: tú decides cuándo renovar.
              </p>
            </div>
            <div className="mt-10">
              <PricingCards compact />
            </div>
            <p className="mt-6 text-center text-sm text-muted">
              Cobro en USD procesado por AllPays. ¿Estás fuera de la zona USD? Mostramos la referencia en USD y tu banco o AllPays aplica la conversión del día.
            </p>
          </div>
        </section>

        {/* PAGOS */}
        <section className="mx-auto max-w-6xl px-5 py-14">
          <div className="flex flex-col items-start justify-between gap-6 rounded-[28px] border border-line bg-card p-6 sm:flex-row sm:items-center lg:p-8">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl leading-tight tracking-tight text-ink">Pagos simples y seguros con AllPays.</h2>
              <p className="mt-2 text-ink-2">
                Elige mensual, anual o pago único. Te avisamos antes de cada vencimiento y renuevas en segundos, sin suscripciones escondidas.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {CURRENCY_METHODS.map((m) => (
                <span key={m} className="rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-extrabold text-ink-2">
                  {m}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-3xl px-5 pb-16">
          <p className="section-label">Preguntas frecuentes</p>
          <h2 className="mt-3 font-display text-4xl tracking-[-0.03em] text-ink">Lo que suelen preguntarnos</h2>
          <div className="mt-8 divide-y divide-line rounded-[24px] border border-line bg-card">
            {FAQ.map((item) => (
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

        {/* CTA FINAL */}
        <section className="mx-auto max-w-6xl px-5 pb-20">
          <div className="flex flex-col items-start gap-6 rounded-[30px] bg-ink px-6 py-10 text-paper sm:flex-row sm:items-center sm:justify-between lg:px-10 lg:py-12">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-gold">Empieza hoy</p>
              <h2 className="mt-3 font-display text-4xl leading-tight tracking-tight sm:text-5xl">
                Tu próxima venta puede empezar con un link.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-paper/80">
                Crea tu menú gratis, publícalo y compártelo. Si necesitas más, subes de plan en un par de clics.
              </p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto">
              <Link href="/login" className="btn-primary btn-lg justify-center">
                Crear mi menú gratis
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/m/demo" className="btn-secondary btn-lg justify-center">
                Ver el menú de ejemplo
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-card/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm">
            <p className="flex items-center gap-2.5 text-lg font-black tracking-tight text-ink">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-sm font-black text-brand-fg" aria-hidden>
                Q
              </span>
              Qbite
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Menú digital con pedidos por WhatsApp para restaurantes, cafeterías, reposterías y emprendimientos de comida.
            </p>
          </div>
          <nav className="grid grid-cols-2 gap-x-12 gap-y-2 text-sm font-semibold text-ink-2" aria-label="Pie de página">
            <Link href="/m/demo" className="hover:text-accent">Menú de ejemplo</Link>
            <Link href="/#planes" className="hover:text-accent">Planes</Link>
            <Link href="/login" className="hover:text-accent">Iniciar sesión</Link>
            <Link href="/legal/terminos" className="hover:text-accent">Términos</Link>
            <Link href="/legal/privacidad" className="hover:text-accent">Privacidad</Link>
            <a href="mailto:hola@qbite.app" className="hover:text-accent">hola@qbite.app</a>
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
