import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';

export const metadata = { title: 'Política de privacidad' };

export default function PrivacidadPage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 py-12">
        <p className="section-label">Legal</p>
        <h1 className="mt-3 font-display text-4xl tracking-tight text-ink">Política de privacidad</h1>
        <p className="mt-2 text-sm text-muted">Última actualización: diciembre de 2026</p>

        <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-ink-2">
          <section>
            <h2 className="font-display text-2xl text-ink">1. Datos que tratamos</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                <strong>De tu cuenta:</strong> correo electrónico, nombre del negocio, WhatsApp, dirección, horario y configuración de tu menú.
              </li>
              <li>
                <strong>De tus pedidos:</strong> nombre, teléfono, dirección de entrega, productos pedidos, notas y hora del pedido.
              </li>
              <li>
                <strong>De tus clientes finales:</strong> los datos que escriben al hacer un pedido y eventos técnicos agregados (visitas al menú) para las analíticas.
              </li>
              <li>
                <strong>De pago:</strong> registro de la solicitud y confirmación del pago (plan, importe, estado, referencia e identificador de transacción). Qbite nunca ve ni almacena los datos de tu tarjeta; los procesa AllPays.
              </li>
            </ul>
          </section>
          <section>
            <h2 className="font-display text-2xl text-ink">2. Para qué los usamos</h2>
            <p className="mt-2">
              Para prestar el servicio (publicar tu menú, guardar y mostrar pedidos, generar tu QR), gestionar tu plan y avisarte por correo antes del vencimiento, medir el uso de forma agregada y proteger la plataforma frente a abusos.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-ink">3. Proveedores</h2>
            <p className="mt-2">
              Nos apoyamos en proveedores que tratan datos por nuestra cuenta: Supabase (base de datos, autenticación y almacenamiento de imágenes), Vercel (alojamiento), AllPays (procesamiento de pagos del plan) y Resend (envío de correos transaccionales y recordatorios). Cada uno aplica sus propias medidas de seguridad.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-ink">4. Conservación</h2>
            <p className="mt-2">
              Conservamos los datos de tu cuenta mientras la uses. Los pedidos se conservan según el historial de tu plan (90 días en Normal, ilimitado en Premium y mientras el negocio exista en Free) y puedes solicitar su eliminación escribiéndonos.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-ink">5. Tus derechos</h2>
            <p className="mt-2">
              Puedes acceder, corregir, exportar o eliminar tus datos escribiendo a{' '}
              <a href="mailto:osd107272@gmail.com" className="font-semibold text-accent underline">
                osd107272@gmail.com
              </a>
              . También puedes actualizar la mayoría de los datos directamente desde tu panel.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-ink">6. Cookies</h2>
            <p className="mt-2">
              Usamos cookies estrictamente necesarias para mantener tu sesión iniciada y recordar tu preferencia de tema claro u oscuro. No usamos cookies publicitarias ni vendemos datos a terceros.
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
