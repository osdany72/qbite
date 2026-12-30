import type { Metadata } from 'next';
import { ToolPage } from '@/components/tool-page';
import { WhatsAppLinkGenerator } from '@/components/tools/whatsapp-link-generator';
import { toolJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Generador de enlace de WhatsApp (gratis) — Qbite',
  description:
    'Crea un enlace de WhatsApp con mensaje preescrito y un código QR. Sin registro, sin marca de agua. Ideal para negocios, cartas y redes sociales.',
  alternates: { canonical: '/herramientas/generador-enlace-whatsapp' },
  openGraph: {
    title: 'Generador de enlace de WhatsApp gratis',
    description: 'Crea tu link de WhatsApp con mensaje y QR en segundos. Sin registro ni marca de agua.',
    type: 'website',
  },
};

const faq = [
  {
    q: '¿El enlace de WhatsApp caduca?',
    a: 'No. El enlace wa.me es permanente mientras tu número siga activo en WhatsApp.',
  },
  {
    q: '¿Puedo usarlo en Instagram o Facebook?',
    a: 'Sí. Pega el enlace en la bio de tus redes o conviértelo en QR para imprimirlo en tu carta o envases.',
  },
  {
    q: '¿El mensaje preescrito se puede editar por el cliente?',
    a: 'Sí. El mensaje aparece preescrito en el chat, pero el cliente puede modificarlo antes de enviar.',
  },
  {
    q: '¿Funciona sin tener WhatsApp Business?',
    a: 'Sí. Funciona con cualquier cuenta de WhatsApp personal o Business.',
  },
];

export default function WhatsAppLinkGeneratorPage() {
  return (
    <ToolPage
      badge="Enlace WhatsApp"
      title={
        <>
          Crea tu <span className="text-accent">enlace de WhatsApp</span> en segundos.
        </>
      }
      intro="Escribe tu número, añade un mensaje inicial y obtén un enlace wa.me listo para compartir, más un código QR para imprimir. Sin registro, sin marca de agua y sin límites."
      highlights={['Gratis para siempre', 'Sin registro', 'Enlace + QR', 'Mensaje preescrito']}
      stepsTitle="Cómo usar tu enlace"
      steps={[
        {
          title: 'Escribe tu número',
          text: 'Incluye el código de país sin el signo + (ej. 5351390291). El generador valida el formato.',
        },
        {
          title: 'Añade un mensaje',
          text: 'Escribe un mensaje inicial o elige una plantilla. Aparecerá preescrito en el chat del cliente.',
        },
        {
          title: 'Comparte o imprime',
          text: 'Copia el enlace para tus redes o descarga el QR para tu carta, envases o flyers.',
        },
      ]}
      faq={faq}
      related={[
        { href: '/guias/como-recibir-pedidos-por-whatsapp', label: 'Cómo recibir pedidos por WhatsApp' },
        { href: '/herramientas/generador-qr-menu', label: 'Generador de QR para menú' },
        { href: '/pedidos-whatsapp-restaurante', label: 'Pedidos por WhatsApp' },
      ]}
      ctaTitle="¿Quieres que tu enlace abra un menú que recibe pedidos?"
      ctaText="Crea tu menú digital gratis en Qbite: fotos, precios, pedidos por WhatsApp y tu enlace listo para compartir."
      jsonLd={toolJsonLd({
        name: 'Generador de enlace de WhatsApp',
        description:
          'Crea un enlace de WhatsApp con mensaje preescrito y un código QR. Gratis, sin registro ni marca de agua.',
        path: '/herramientas/generador-enlace-whatsapp',
        faq,
      })}
    >
      <WhatsAppLinkGenerator />
    </ToolPage>
  );
}
