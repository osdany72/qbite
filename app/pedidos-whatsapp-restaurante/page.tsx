import type { Metadata } from 'next';
import {
  BellRing,
  ClipboardList,
  Clock,
  Gift,
  LayoutGrid,
  MessageCircle,
  Printer,
  Send,
  Truck,
  Wallet,
} from 'lucide-react';
import { SeoLanding } from '@/components/seo-landing';
import { landingJsonLd } from '@/lib/seo';

const TITLE = 'Pedidos por WhatsApp para Restaurantes';
const DESCRIPTION =
  'Recibe pedidos ordenados por WhatsApp con tu menú digital: productos, opciones, totales y método de pago. Sin comisiones. Empieza gratis.';

const FAQ = [
  {
    q: '¿Cómo llegan los pedidos a mi WhatsApp?',
    a: 'El cliente arma su carrito en tu menú público, elige envío o recogida y completa sus datos. Al confirmar, se abre WhatsApp con un mensaje ordenado que incluye productos, opciones, subtotal, descuentos, envío, propina y total.',
  },
  {
    q: '¿Necesito WhatsApp Business o una API?',
    a: 'No. Qbite usa el enlace oficial de WhatsApp (wa.me) con el número que registres en tu negocio. Funciona con WhatsApp normal o WhatsApp Business, sin configurar APIs ni bots.',
  },
  {
    q: '¿Los pedidos quedan guardados?',
    a: 'Sí. En los planes Normal y Premium cada pedido queda registrado en tu panel con su detalle, estado y método de pago, además de enviarse a tu WhatsApp. El plan Free incluye pedidos por WhatsApp.',
  },
  {
    q: '¿Puedo cobrar por adelantado?',
    a: 'Puedes mostrar métodos de pago con instrucciones o enlaces: efectivo, Transfermóvil, EnZona, PayPal, links de Stripe o Mercado Pago, y otros métodos personalizados. Si eliges un enlace de pago, el cliente es redirigido con el total ya calculado.',
  },
  {
    q: '¿Puedo pedir propina o dar descuentos?',
    a: 'Sí. Activa propinas sugeridas (por ejemplo 5 %, 10 %, 15 % o 20 %) o un monto libre, y configura un descuento por método de pago para incentivar el pago por adelantado. También puedes crear cupones desde el panel.',
  },
];

const PROBLEMS = [
  {
    icon: ClipboardList,
    title: 'Mensajes sueltos que no se entienden',
    text: '“Dame dos hamburguesas sin cebolla y una pizza” llega sin precio, sin dirección y sin forma de pago. Cocina pregunta y el cliente se impacienta.',
  },
  {
    icon: Clock,
    title: 'Cálculos a mano que cuestan tiempo y errores',
    text: 'Sumar extras, aplicar un cupón, agregar el envío y calcular el total en mitad de una conversación es lento y propenso a equivocaciones.',
  },
  {
    icon: Wallet,
    title: 'Cobrar es un rompecabezas',
    text: 'Un cliente paga por transferencia, otro en efectivo y otro pregunta por PayPal. Sin instrucciones claras, confirmar cada pago consume tiempo.',
  },
];

const FEATURES = [
  {
    icon: MessageCircle,
    title: 'Mensaje de pedido listo para cocina',
    text: 'Productos, variantes, opciones, extras, cupón, envío, propina y total. El cliente solo pulsa enviar y tú recibes todo claro.',
  },
  {
    icon: Wallet,
    title: 'Métodos de pago con instrucciones',
    text: 'Configura efectivo, Transfermóvil, EnZona, PayPal, links de Stripe o Mercado Pago y métodos personalizados. El cliente elige y ve qué hacer.',
  },
  {
    icon: Gift,
    title: 'Propinas y descuentos inteligentes',
    text: 'Ofrece propinas sugeridas o personalizadas y descuentos por pagar con un método específico. Los totales se calculan solos.',
  },
  {
    icon: Truck,
    title: 'Envío o recogida en el local',
    text: 'Agrega tus zonas de envío con costos y mínimos, o deja que el cliente recoja. Los datos de entrega llegan dentro del pedido.',
  },
  {
    icon: BellRing,
    title: 'Panel de pedidos con estados',
    text: 'Cada pedido queda registrado con su estado: nuevo, en preparación, listo o entregado. Avisos con sonido y notificaciones push en Premium.',
  },
  {
    icon: Printer,
    title: 'Ticket térmico y exportación',
    text: 'Imprime comandas con impresora térmica (Premium) o exporta tus pedidos a CSV para llevar tus cuentas al día.',
  },
];

const STEPS = [
  {
    icon: LayoutGrid,
    title: 'Publica tu menú',
    text: 'Agrega tus productos con fotos, precios, opciones y extras. Configura tu número de WhatsApp y tus métodos de pago.',
  },
  {
    icon: Send,
    title: 'Comparte tu link',
    text: 'Envía tu enlace por WhatsApp, Instagram o redes, o imprímelo como QR en tus mesas. Tus clientes lo abren en el navegador.',
  },
  {
    icon: MessageCircle,
    title: 'Recibe y gestiona pedidos',
    text: 'Cada pedido llega ordenado a tu WhatsApp y a tu panel. Cambia su estado, imprímelo o expórtalo cuando lo necesites.',
  },
];

const RELATED = [
  { href: '/menu-digital-restaurantes', label: 'Menú digital para restaurantes' },
  { href: '/menu-qr-restaurante', label: 'Menú QR para restaurantes' },
  { href: '/digital-menu-restaurants', label: 'Digital menu for restaurants (EN)' },
  { href: '/demos', label: 'Menús de ejemplo' },
  { href: '/#planes', label: 'Planes y precios' },
];

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    'pedidos por WhatsApp',
    'pedidos WhatsApp restaurante',
    'recibir pedidos por WhatsApp',
    'menú digital con pedidos',
    'sistema de pedidos para restaurantes',
  ],
  alternates: { canonical: '/pedidos-whatsapp-restaurante' },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: '/pedidos-whatsapp-restaurante',
    type: 'website',
    locale: 'es_ES',
    siteName: 'Qbite',
  },
};

export default function PedidosWhatsappRestaurantePage() {
  return (
    <SeoLanding
      lang="es"
      badge="Pedidos por WhatsApp para restaurantes"
      title={
        <>
          Recibe{' '}
          <span className="bg-gradient-to-r from-accent to-brand bg-clip-text text-transparent">
            pedidos ordenados
          </span>{' '}
          en tu WhatsApp, sin comisiones.
        </>
      }
      intro="Comparte tu menú digital y deja que tus clientes armen su pedido con fotos, opciones y total calculado. A tu WhatsApp llega un mensaje claro y tú decides cómo cobrar y entregar."
      backgroundImage="/demo/tacos.jpg"
      heroImage="/screenshots/menu-demo-mobile.png"
      heroImageAlt="Cliente armando un pedido por WhatsApp desde el menú digital de Qbite en su móvil"
      highlights={[
        'Mensaje con productos, opciones y total',
        'Efectivo, Transfermóvil, EnZona, PayPal o links de pago',
        'Propinas opcionales y cupones de descuento',
        'Panel de pedidos desde el plan Normal',
      ]}
      floatingTitle="Nuevo pedido por WhatsApp"
      floatingText="2 tacos al pastor + 1 limonada · $8.50"
      problemTitle="WhatsApp vende, pero los pedidos escritos a mano no escalan."
      problemIntro="Tus clientes ya te escriben por WhatsApp. El problema es cuando cada pedido es una conversación distinta: sin precios claros, sin totales y con idas y vueltas para cobrar."
      problems={PROBLEMS}
      featuresTitle="Un embudo completo: del menú al pedido en tu WhatsApp."
      featuresIntro="Qbite ordena la conversación sin alejarte de WhatsApp, el canal donde tus clientes ya te buscan."
      features={FEATURES}
      stepsTitle="Empieza a recibir pedidos en tres pasos."
      steps={STEPS}
      panelTitle="Tu operación diaria, ordenada y bajo control."
      panelText="Revisa pedidos nuevos mientras cocinas, consulta el historial y entiende qué se vende más. El panel está pensado para usarse desde el móvil."
      panelBullets={[
        'Detalle de cada pedido con método de pago, propina y descuento',
        'Cupones y zonas de envío configurables',
        'Exportación a CSV e impresión térmica en Premium',
        'Analíticas de visitas, pedidos e ingresos en Premium',
      ]}
      faq={FAQ}
      ctaTitle="Deja de armar pedidos a mano."
      ctaText="Crea tu menú gratis, comparte tu link y recibe tu primer pedido ordenado por WhatsApp. Puedes probar el flujo completo en los menús de ejemplo."
      related={RELATED}
      jsonLd={landingJsonLd({
        name: 'Qbite — Pedidos por WhatsApp para restaurantes',
        description: DESCRIPTION,
        inLanguage: 'es',
        path: '/pedidos-whatsapp-restaurante',
        faq: FAQ,
        breadcrumb: [
          { name: 'Qbite', path: '/' },
          { name: 'Pedidos por WhatsApp para restaurantes', path: '/pedidos-whatsapp-restaurante' },
        ],
      })}
    />
  );
}
