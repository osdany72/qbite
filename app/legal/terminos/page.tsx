import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';

export const metadata = { title: 'Términos del servicio' };

export default function TerminosPage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main className="prose-qbite mx-auto max-w-3xl px-5 py-12">
        <p className="section-label">Legal</p>
        <h1 className="mt-3 font-display text-4xl tracking-tight text-ink">Términos del servicio</h1>
        <p className="mt-2 text-sm text-muted">Última actualización: diciembre de 2026</p>

        <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-ink-2">
          <section>
            <h2 className="font-display text-2xl text-ink">1. Qué es Qbite</h2>
            <p className="mt-2">
              Qbite es una herramienta para que negocios de comida publiquen un menú digital, compartan un enlace o código QR y reciban pedidos por WhatsApp. Qbite no procesa los pagos de los pedidos de tus clientes ni participa en la entrega de la comida: esa relación es entre tu negocio y tu cliente.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-ink">2. Tu cuenta</h2>
            <p className="mt-2">
              Accedes con un enlace mágico enviado a tu correo. Eres responsable de mantener el acceso a tu correo y de la información que publicas en tu menú (nombres, descripciones, precios, fotos y disponibilidad). Debes publicar información veraz y cumplir las normas sanitarias y comerciales de tu localidad.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-ink">3. Planes y pagos</h2>
            <p className="mt-2">
              El plan Free es gratuito. Los planes Normal y Premium se pagan por adelantado en dólares estadounidenses (USD) a través de AllPays, en modalidad mensual, anual o pago único. Los pagos no se renombran ni se renuevan automáticamente: al llegar la fecha de vencimiento te avisamos por correo y decides si renuevas.
            </p>
            <p className="mt-2">
              Si tu plan vence, tu cuenta pasa al plan Free sin borrar tu menú ni tus pedidos; se aplican los límites del plan Free. Puedes renovar en cualquier momento. Los pagos ya realizados no son reembolsables salvo que la ley aplicable disponga lo contrario o que exista un error técnico comprobable.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-ink">4. Uso aceptable</h2>
            <p className="mt-2">
              No está permitido usar Qbite para publicar contenido ilegal, engañoso, ofensivo o que infrinja derechos de terceros; intentar vulnerar la seguridad del servicio; ni sobrecargar la plataforma de forma abusiva. Podemos suspender cuentas que incumplan estas reglas.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-ink">5. Disponibilidad</h2>
            <p className="mt-2">
              Trabajamos para que el servicio esté disponible de forma continua, pero puede haber interrupciones por mantenimiento o causas ajenas a nuestro control. Qbite se ofrece &quot;tal cual&quot;, sin garantía de resultados comerciales.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-ink">6. Cambios</h2>
            <p className="mt-2">
              Podemos actualizar estos términos y los precios de los planes. Si un cambio afecta a un plan que ya pagaste, lo aplicaremos a partir de tu siguiente renovación y te avisaremos con antelación razonable.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-ink">7. Contacto</h2>
            <p className="mt-2">
              Para dudas sobre estos términos escríbenos a{' '}
              <a href="mailto:osd107272@gmail.com" className="font-semibold text-accent underline">
                osd107272@gmail.com
              </a>
              .
            </p>
          </section>
        </div>

        <Link href="/" className="btn-secondary btn-sm mt-10">
          Volver al inicio
        </Link>
      </main>
    </div>
  );
}
