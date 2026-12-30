import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { ToolPage } from '@/components/tool-page';
import { QrMenuGenerator } from '@/components/tools/qr-menu-generator';
import { toolJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Generador de QR para menú (gratis, sin registro) — Qbite',
  description:
    'Crea un código QR para tu menú o carta en segundos. Elige color y tamaño, descarga en PNG y úsalo en mesas, envases o redes. Gratis, sin registro y sin marca de agua.',
  alternates: { canonical: '/herramientas/generador-qr-menu' },
  openGraph: {
    title: 'Generador de QR para menú gratis',
    description: 'Crea tu código QR para menú en segundos. Descarga en PNG, sin registro ni marca de agua.',
    type: 'website',
  },
};

const faq = [
  {
    q: '¿El QR que genero aquí es gratis para siempre?',
    a: 'Sí. El código QR es tuyo y no caduca. Puedes usarlo en mesas, envases, redes o imprimirlo, aunque cambies de plan o de menú.',
  },
  {
    q: '¿Qué tamaño debo elegir para imprimir?',
    a: 'Para mesas y flyers usa 1024 px. Para imprenta o carteles grandes usa 2048 px. Para redes sociales basta con 512 px.',
  },
  {
    q: '¿Puedo cambiar el color del QR?',
    a: 'Sí. Elige entre varios colores predefinidos o usa el selector de color. Usa siempre un color oscuro sobre fondo blanco para que cualquier cámara lo lea.',
  },
  {
    q: '¿El QR se actualiza si cambio mi menú?',
    a: 'El código apunta a tu enlace. Si usas Qbite, el mismo QR siempre muestra tu carta actualizada, aunque cambies precios o platos.',
  },
];

export default function QrGeneratorPage() {
  return (
    <ToolPage
      badge="Generador QR"
      title={
        <>
          Genera tu <span className="text-accent">código QR</span> para menú en segundos.
        </>
      }
      intro="Pega el enlace de tu menú, elige color y tamaño, y descarga tu QR en PNG. Sin registro, sin marca de agua y sin límites. Úsalo en mesas, envases, redes o flyers."
      highlights={['Gratis para siempre', 'Sin registro', 'Descarga en PNG', 'Color personalizable']}
      stepsTitle="Cómo usar tu QR"
      steps={[
        {
          title: 'Pega tu enlace',
          text: 'Copia la dirección de tu menú, tu carta en PDF o tu página web y pégala en el campo. El QR abrirá exactamente esa dirección.',
        },
        {
          title: 'Personaliza',
          text: 'Elige el color de tu marca y el tamaño de descarga (512, 1024 o 2048 px). Un color oscuro sobre fondo blanco se lee mejor.',
        },
        {
          title: 'Descarga e imprime',
          text: 'Descarga el PNG y úsalo en mesas, envases, flyers o redes. El QR no caduca y siempre apunta a tu carta.',
        },
      ]}
      faq={faq}
      related={[
        { href: '/guias/como-hacer-un-menu-digital', label: 'Cómo hacer un menú digital' },
        { href: '/menu-qr-restaurante', label: 'Menú QR para restaurantes' },
        { href: '/herramientas/calculadora-comisiones-delivery', label: 'Calculadora de comisiones de delivery' },
      ]}
      ctaTitle="¿Quieres que tu QR abra un menú que recibe pedidos?"
      ctaText="Crea tu menú digital gratis en Qbite: fotos, precios, pedidos por WhatsApp y tu QR listo para imprimir."
      jsonLd={toolJsonLd({
        name: 'Generador de QR para menú',
        description:
          'Crea un código QR para tu menú o carta en segundos. Personaliza color y tamaño, descarga en PNG. Gratis, sin registro.',
        path: '/herramientas/generador-qr-menu',
        faq,
      })}
    >
      <QrMenuGenerator />
    </ToolPage>
  );
}
