import type { Metadata } from 'next';
import { ToolPage } from '@/components/tool-page';
import { DeliveryCommissionCalculator } from '@/components/tools/delivery-commission-calculator';
import { toolJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Calculadora de comisiones de delivery — Qbite',
  description:
    'Descubre cuánto te cuestan las comisiones de las apps de delivery al mes y compáralo con una tarifa fija. Calcula tu ahorro y decide mejor.',
  alternates: { canonical: '/herramientas/calculadora-comisiones-delivery' },
  openGraph: {
    title: 'Calculadora de comisiones de delivery',
    description: 'Calcula cuánto te cuestan las comisiones de las apps de delivery y cuánto ahorrarías con un menú propio.',
    type: 'website',
  },
};

const faq = [
  {
    q: '¿Las apps de delivery siempre son más caras?',
    a: 'No siempre. Si tienes pocos pedidos, la comisión puede ser menor que una tarifa fija mensual. La calculadora te muestra el punto de equilibrio según tu volumen.',
  },
  {
    q: '¿Puedo usar una app de delivery y un menú propio a la vez?',
    a: 'Sí. Muchos negocios combinan ambas: la app para captar clientes nuevos y el menú propio para fidelizar y cobrar sin comisiones.',
  },
  {
    q: '¿Qué comisión cobran las apps de delivery?',
    a: 'Entre 15 % y 35 % por pedido, según la app y el acuerdo. Algunas también cobran tarifa de servicio al cliente. Ajusta el porcentaje en la calculadora a tu caso.',
  },
  {
    q: '¿El plan Free de Qbite también evita comisiones?',
    a: 'Sí. El plan Free no cobra comisión por venta. Tiene límite de 1 menú y 10 productos, pero puedes recibir pedidos por WhatsApp sin pagar por pedido.',
  },
];

export default function CommissionCalculatorPage() {
  return (
    <ToolPage
      badge="Calculadora"
      title={
        <>
          ¿Cuánto te cuestan las <span className="text-accent">comisiones</span> de delivery?
        </>
      }
      intro="Ajusta tu ticket promedio, tus pedidos al mes y la comisión de la app. La calculadora te muestra lo que pagas en comisiones y cuánto ahorrarías con una tarifa fija como la de Qbite."
      highlights={['Sin registro', 'Resultados al instante', 'Compara planes', 'Estimación real']}
      stepsTitle="Cómo interpretar el resultado"
      steps={[
        {
          title: 'Pon tus números',
          text: 'Mueve los controles con tu ticket promedio, tus pedidos al mes y la comisión que te cobra la app.',
        },
        {
          title: 'Compara',
          text: 'La calculadora muestra lo que pagas en comisiones frente a una tarifa fija mensual de Qbite.',
        },
        {
          title: 'Decide',
          text: 'Si la tarifa fija te ahorra dinero, crea tu menú gratis y empieza a recibir pedidos por WhatsApp.',
        },
      ]}
      faq={faq}
      related={[
        { href: '/guias/menu-qr-vs-apps-de-delivery', label: 'Menú QR vs. apps de delivery' },
        { href: '/herramientas/generador-qr-menu', label: 'Generador de QR para menú' },
        { href: '/pedidos-whatsapp-restaurante', label: 'Pedidos por WhatsApp' },
      ]}
      ctaTitle="Deja de pagar comisiones por cada pedido."
      ctaText="Crea tu menú digital gratis y recibe pedidos por WhatsApp. Sin comisiones por venta, con plan Free para siempre."
      jsonLd={toolJsonLd({
        name: 'Calculadora de comisiones de delivery',
        description:
          'Calcula cuánto te cuestan las comisiones de las apps de delivery al mes y cuánto ahorrarías con una tarifa fija.',
        path: '/herramientas/calculadora-comisiones-delivery',
        faq,
      })}
    >
      <DeliveryCommissionCalculator />
    </ToolPage>
  );
}
