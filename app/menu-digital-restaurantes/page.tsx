import type { Metadata } from 'next';
import {
  BarChart3,
  ClipboardList,
  Gift,
  Image as ImageIcon,
  LayoutGrid,
  MessageCircle,
  Percent,
  QrCode,
  Wallet,
} from 'lucide-react';
import { SeoLanding } from '@/components/seo-landing';
import { landingJsonLd } from '@/lib/seo';

const TITLE = 'Menú Digital para Restaurantes';
const DESCRIPTION =
  'Crea tu menú digital con fotos y precios. Tus clientes piden por WhatsApp. Sin comisiones. Empieza gratis.';

const FAQ = [
  {
    q: '¿Cuánto cuesta Qbite?',
    a: 'El plan Free es gratis para siempre e incluye 1 menú, hasta 10 productos, link público y pedidos por WhatsApp. Normal cuesta $10 al mes y Premium $25 al mes; también hay opciones anuales y de pago único.',
  },
  {
    q: '¿Qbite cobra comisión por pedido?',
    a: 'No. Qbite no cobra comisiones por venta ni retiene el dinero de tus pedidos. Tú cobras directamente a tus clientes con el método que configures.',
  },
  {
    q: '¿Cómo pagan mis clientes?',
    a: 'Tú eliges qué métodos mostrar: efectivo, Transfermóvil, EnZona, PayPal, links de pago de Stripe o Mercado Pago u otros métodos personalizados con tus propios datos. El cliente ve las instrucciones o es redirigido a tu enlace de pago con el total ya calculado.',
  },
  {
    q: '¿Necesito una página web o una app?',
    a: 'No. Con Qbite tienes tu menú público en un link y un QR. Tus clientes lo abren en el navegador y tú lo administras desde el panel desde el móvil o la computadora.',
  },
  {
    q: '¿Puedo probarlo antes de pagar?',
    a: 'Sí. Abre los menús de ejemplo en /demos y crea tu cuenta gratis. Solo pasas a un plan de pago si necesitas más productos o funciones como panel de pedidos, cupones o analíticas.',
  },
];

const PROBLEMS = [
  {
    icon: ImageIcon,
    title: 'Tu carta en PDF pesa y se ve mal en el móvil',
    text: 'Tus clientes tienen que hacer zoom, descargar archivos o pedirte fotos sueltas por WhatsApp para poder elegir.',
  },
  {
    icon: Percent,
    title: 'Las apps de delivery se quedan con una comisión',
    text: 'Cada pedido pierde margen y el cliente queda en su plataforma, no en tu canal directo.',
  },
  {
    icon: ClipboardList,
    title: 'Pedidos desordenados y mensajes incompletos',
    text: 'Audios, capturas y mensajes sin especificaciones hacen que cocina pierda tiempo y se equivoque.',
  },
];

const FEATURES = [
  {
    icon: LayoutGrid,
    title: 'Carta visual con fotos y precios',
    text: 'Organiza secciones, platos, variantes, opciones obligatorias y extras. Tu carta se ve como una app, sin instalar nada.',
  },
  {
    icon: MessageCircle,
    title: 'Pedidos directo a tu WhatsApp',
    text: 'El cliente arma su carrito y te llega un mensaje ordenado con productos, opciones, subtotal, envío y total. Tú decides cómo confirmar y cobrar.',
  },
  {
    icon: QrCode,
    title: 'Link y QR para mesas y redes',
    text: 'Comparte la dirección de tu menú. En los planes de pago descargas el QR en PNG para imprimir en mesas, mostrador o flyers.',
  },
  {
    icon: Wallet,
    title: 'Métodos de pago a tu medida',
    text: 'Efectivo, Transfermóvil, EnZona, PayPal, links de Stripe o Mercado Pago y métodos personalizados como Zelle o Bizum. Tú pegas tus datos o enlaces; Qbite no retiene el dinero.',
  },
  {
    icon: Gift,
    title: 'Propinas y descuentos por método',
    text: 'Activa propinas sugeridas (5 %, 10 %, 15 %…) o un monto libre, y ofrece un descuento a quien pague con un método concreto.',
  },
  {
    icon: BarChart3,
    title: 'Panel, analíticas y equipo',
    text: 'Gestiona pedidos, cupones, zonas de envío, horarios y sucursales. En Premium agregas hasta 3 cuentas de equipo y ves analíticas de ventas.',
  },
];

const STEPS = [
  {
    icon: LayoutGrid,
    title: 'Arma tu menú',
    text: 'Crea secciones y agrega platos con fotos, precios, variantes y extras desde el panel. No necesitas conocimientos técnicos.',
  },
  {
    icon: QrCode,
    title: 'Comparte link y QR',
    text: 'Tu carta queda en una dirección propia. Descarga el QR, imprímelo en las mesas y envía el link por WhatsApp o redes.',
  },
  {
    icon: MessageCircle,
    title: 'Recibe pedidos',
    text: 'Cuando un cliente termina su carrito te llega el pedido por WhatsApp y, en planes de pago, queda registrado en tu panel.',
  },
];

const RELATED = [
  { href: '/menu-qr-restaurante', label: 'Menú QR para restaurantes' },
  { href: '/pedidos-whatsapp-restaurante', label: 'Pedidos por WhatsApp' },
  { href: '/digital-menu-restaurants', label: 'Digital menu for restaurants (EN)' },
  { href: '/demos', label: 'Menús de ejemplo' },
  { href: '/#planes', label: 'Planes y precios' },
];

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    'menú digital para restaurantes',
    'carta digital',
    'menú QR',
    'pedidos por WhatsApp',
    'menú digital Cuba',
    'software para restaurantes',
  ],
  alternates: {
    canonical: '/menu-digital-restaurantes',
    languages: { es: '/menu-digital-restaurantes', en: '/digital-menu-restaurants' },
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: '/menu-digital-restaurantes',
    type: 'website',
    locale: 'es_ES',
    siteName: 'Qbite',
  },
};

export default function MenuDigitalRestaurantesPage() {
  return (
    <SeoLanding
      lang="es"
      badge="Menú digital para restaurantes"
      title={
        <>
          Tu restaurante con{' '}
          <span className="bg-gradient-to-r from-accent to-brand bg-clip-text text-transparent">
            menú digital
          </span>{' '}
          y pedidos por WhatsApp.
        </>
      }
      intro="Publica tu carta con fotos y precios, compártela con un link y un QR, y recibe pedidos ordenados en tu WhatsApp. Sin app para tus clientes, sin comisiones por venta y con plan Free para empezar."
      backgroundImage="/demo/hero.jpg"
      heroImage="/screenshots/menu-demo-mobile.png"
      heroImageAlt="Menú digital de un restaurante en Qbite con fotos, precios y pedidos por WhatsApp"
      highlights={[
        'Plan Free para siempre, sin tarjeta',
        'Sin comisiones por cada pedido',
        'Pedidos por WhatsApp y panel de control',
        'Efectivo, Transfermóvil, EnZona, PayPal, Stripe o Mercado Pago',
      ]}
      floatingTitle="Pedido por WhatsApp"
      floatingText="Mesa 4 · 2 hamburguesas + 1 pizza"
      problemTitle="Tu carta merece verse tan bien como sabe tu comida."
      problemIntro="Una carta en PDF o una foto borrosa en WhatsApp hace que el cliente dude, pida menos o se vaya a otra parte. Estos son los tres problemas que Qbite resuelve desde el primer día."
      problems={PROBLEMS}
      featuresTitle="Una carta que vende y un pedido que llega ordenado."
      featuresIntro="Qbite reúne menú, pedidos, pagos y propinas en una sola herramienta pensada para negocios de comida que atienden por WhatsApp."
      features={FEATURES}
      stepsTitle="De la carta en papel a un link que recibe pedidos."
      steps={STEPS}
      panelTitle="Todo tu restaurante en un panel claro."
      panelText="Mira pedidos nuevos, revisa el detalle de cada ticket y controla tu carta desde el móvil o la computadora. Sin instalar software."
      panelBullets={[
        'Pedidos con detalle de productos, opciones, propinas y método de pago',
        'Estados de pedido: nuevo, en preparación, listo y entregado',
        'Cupones, zonas de envío, horarios y hasta 3 sucursales en Premium',
        'Exporta pedidos a CSV o imprime tickets térmicos',
      ]}
      faq={FAQ}
      ctaTitle="Prueba Qbite con tu propio menú."
      ctaText="Crea tu cuenta gratis, publica tu carta y comparte el link. Puedes empezar con el plan Free y subir de plan cuando tu restaurante lo necesite."
      related={RELATED}
      jsonLd={landingJsonLd({
        name: 'Qbite — Menú digital para restaurantes',
        description: DESCRIPTION,
        inLanguage: 'es',
        path: '/menu-digital-restaurantes',
        faq: FAQ,
        breadcrumb: [
          { name: 'Qbite', path: '/' },
          { name: 'Menú digital para restaurantes', path: '/menu-digital-restaurantes' },
        ],
      })}
    />
  );
}
