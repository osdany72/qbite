import type { Metadata } from 'next';
import {
  Clock,
  Image as ImageIcon,
  LayoutGrid,
  MessageCircle,
  Percent,
  QrCode,
  RefreshCw,
  ScanLine,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { SeoLanding } from '@/components/seo-landing';
import { landingJsonLd } from '@/lib/seo';

const TITLE = 'Menú QR para Restaurantes';
const DESCRIPTION =
  'Convierte tu carta en un menú QR con fotos y precios. Tus clientes escanean, eligen y piden por WhatsApp. Sin comisiones. Empieza gratis.';

const FAQ = [
  {
    q: '¿Qué es un menú QR?',
    a: 'Es tu carta digital con fotos y precios que se abre al escanear un código QR con la cámara del móvil. No hace falta descargar ninguna app: el cliente ve el menú en el navegador y arma su pedido desde ahí.',
  },
  {
    q: '¿Los clientes tienen que instalar algo?',
    a: 'No. Escanean el QR con la cámara de su teléfono, se abre tu menú en el navegador y pueden ver productos, precios y opciones. Al finalizar, el pedido les llega a tu WhatsApp.',
  },
  {
    q: '¿Cuánto cuesta el menú QR de Qbite?',
    a: 'El plan Free es gratis e incluye tu menú público con un QR básico para compartir. Normal cuesta $10 al mes y permite descargar el QR en PNG para imprimir, además de más productos, panel de pedidos y cupones. Premium cuesta $25 al mes.',
  },
  {
    q: '¿Tengo que cambiar el QR si actualizo precios o platos?',
    a: 'No. El QR apunta siempre a la dirección de tu menú. Cuando cambias un precio, agregas un plato o marcas un producto como agotado, el cambio se ve al instante sin reimprimir el código.',
  },
  {
    q: '¿Puedo usar el QR en varios lugares?',
    a: 'Sí. Puedes imprimirlo en mesas, mostrador, escaparate o flyers. En planes de pago además puedes crear hasta 3 menús para distintas sucursales, cada uno con su propio QR.',
  },
];

const PROBLEMS = [
  {
    icon: ImageIcon,
    title: 'Cartas plastificadas que se ensucian y quedan viejas',
    text: 'Cada cambio de precio obliga a reimprimir. Un plato agotado sigue apareciendo en la carta y genera reclamos.',
  },
  {
    icon: Clock,
    title: 'El cliente espera a que alguien tome la orden',
    text: 'En horas pico, los meseros no dan abasto y las mesas tardan más en pedir. El cliente duda de si el taco es picante o cuánto cuesta el extra.',
  },
  {
    icon: Percent,
    title: 'QR que solo abren un PDF incómodo',
    text: 'Un enlace a un PDF sin fotos ni opciones no ayuda a vender: el cliente tiene que hacer zoom y termina pidiendo lo de siempre.',
  },
];

const FEATURES = [
  {
    icon: QrCode,
    title: 'Un QR para tu carta real',
    text: 'Tu menú público vive en una dirección propia. Comparte el enlace o imprime el QR: siempre muestra tu carta actualizada.',
  },
  {
    icon: ScanLine,
    title: 'Escanea, mira fotos y elige',
    text: 'Cada plato con su foto, descripción, variantes, opciones obligatorias y extras. Se ve bien en cualquier teléfono.',
  },
  {
    icon: MessageCircle,
    title: 'Del QR al pedido por WhatsApp',
    text: 'El cliente arma su carrito y envía el pedido a tu WhatsApp con productos, opciones, total y método de pago. Sin apps intermediarias.',
  },
  {
    icon: RefreshCw,
    title: 'Edita y el QR sigue funcionando',
    text: 'Cambia precios, agrega platos de temporada o marca agotados desde el panel. El código impreso nunca cambia.',
  },
  {
    icon: Smartphone,
    title: 'Sin descargas ni registros',
    text: 'Tus clientes no crean cuentas ni instalan aplicaciones. Abren el enlace, piden y listo. Tú administras todo desde tu panel.',
  },
  {
    icon: Wallet,
    title: 'Cobra como te convenga',
    text: 'Muestra efectivo, Transfermóvil, EnZona, PayPal, links de Stripe o Mercado Pago u otros métodos. Activa propinas y descuentos por método de pago.',
  },
];

const STEPS = [
  {
    icon: LayoutGrid,
    title: 'Crea tu carta digital',
    text: 'Agrega secciones, productos, fotos, precios y opciones desde el panel. Puedes empezar con los platos que más vendes.',
  },
  {
    icon: QrCode,
    title: 'Descarga e imprime tu QR',
    text: 'En los planes de pago descargas el QR en PNG para mesas y mostrador. En Free tienes un QR básico para compartir por WhatsApp o redes.',
  },
  {
    icon: MessageCircle,
    title: 'Recibe pedidos escaneados',
    text: 'Tus clientes escanean, eligen y el pedido llega ordenado a tu WhatsApp. En planes de pago también queda guardado en tu panel.',
  },
];

const RELATED = [
  { href: '/menu-digital-restaurantes', label: 'Menú digital para restaurantes' },
  { href: '/pedidos-whatsapp-restaurante', label: 'Pedidos por WhatsApp' },
  { href: '/digital-menu-restaurants', label: 'Digital menu for restaurants (EN)' },
  { href: '/demos', label: 'Menús de ejemplo' },
  { href: '/#planes', label: 'Planes y precios' },
];

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    'menú QR para restaurantes',
    'carta QR',
    'código QR restaurante',
    'menú digital con QR',
    'QR para mesas',
    'menú QR Cuba',
  ],
  alternates: { canonical: '/menu-qr-restaurante' },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: '/menu-qr-restaurante',
    type: 'website',
    locale: 'es_ES',
    siteName: 'Qbite',
  },
};

export default function MenuQrRestaurantePage() {
  return (
    <SeoLanding
      lang="es"
      badge="Menú QR para restaurantes"
      title={
        <>
          Tu carta en un{' '}
          <span className="bg-gradient-to-r from-accent to-brand bg-clip-text text-transparent">
            código QR
          </span>{' '}
          con fotos, precios y pedidos.
        </>
      }
      intro="Olvídate de reimprimir cartas en cada cambio de precio. Con Qbite tu menú QR muestra fotos, opciones y precios actualizados al instante, y tus clientes piden por WhatsApp sin instalar ninguna app."
      backgroundImage="/demo/pizza.jpg"
      heroImage="/screenshots/menu-demo-mobile.png"
      heroImageAlt="Menú QR de un restaurante abierto en el móvil con la carta, fotos y carrito de Qbite"
      highlights={[
        'Escanea y pide sin descargar apps',
        'El QR no cambia aunque edites el menú',
        'QR en PNG para imprimir desde el plan Normal',
        'Ideal para mesas, mostrador y delivery',
      ]}
      floatingTitle="Escaneó el QR de la mesa"
      floatingText="Mesa 2 · 1 pizza margarita + bebida"
      problemTitle="Tu QR debería abrir una carta que vende, no un PDF incómodo."
      problemIntro="El menú QR funciona cuando el cliente entiende rápido qué vendes, cuánto cuesta y cómo pedir. Si solo abre un archivo plano, pierdes la venta."
      problems={PROBLEMS}
      featuresTitle="Un QR simple para el cliente. Potente para tu negocio."
      featuresIntro="Qbite convierte tu carta en una experiencia móvil que muestra tus platos con fotos y conecta directo con tu WhatsApp."
      features={FEATURES}
      stepsTitle="Tu menú QR funcionando en tres pasos."
      steps={STEPS}
      panelTitle="Edita tu carta y controla los pedidos desde un solo lugar."
      panelText="Cuando un cliente escanea el QR y envía su pedido, lo ves en tu WhatsApp y, en planes de pago, en el panel de Qbite con el detalle completo."
      panelBullets={[
        'Productos con fotos, variantes, opciones obligatorias y extras',
        'Pedidos con método de pago, propina y descuentos aplicados',
        'Cupones, horarios y zonas de envío para tu delivery',
        'QR en PNG listo para imprimir o compartir en redes',
      ]}
      faq={FAQ}
      ctaTitle="Crea tu menú QR gratis hoy."
      ctaText="Regístrate, arma tu carta y comparte tu QR. Puedes empezar en el plan Free y pasar a Normal o Premium cuando quieras imprimir el QR y usar el panel completo."
      related={RELATED}
      jsonLd={landingJsonLd({
        name: 'Qbite — Menú QR para restaurantes',
        description: DESCRIPTION,
        inLanguage: 'es',
        path: '/menu-qr-restaurante',
        faq: FAQ,
        breadcrumb: [
          { name: 'Qbite', path: '/' },
          { name: 'Menú QR para restaurantes', path: '/menu-qr-restaurante' },
        ],
      })}
    />
  );
}
