import { appUrl } from './env';

interface SoftwareApplicationInput {
  name: string;
  description: string;
  inLanguage: 'es' | 'en';
  path: string;
  faq?: Array<{ q: string; a: string }>;
  breadcrumb?: Array<{ name: string; path: string }>;
}

/**
 * Construye el JSON-LD de una landing SEO: SoftwareApplication + FAQPage +
 * BreadcrumbList. Se genera con datos reales del producto (planes y URL
 * pública) para que los buscadores muestren información veraz.
 */
export function landingJsonLd({
  name,
  description,
  inLanguage,
  path,
  faq,
  breadcrumb,
}: SoftwareApplicationInput): Record<string, unknown>[] {
  const base = appUrl();
  const url = `${base}${path}`;

  const app: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name,
    description,
    url,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    inLanguage,
    offers: [
      {
        '@type': 'Offer',
        name: inLanguage === 'es' ? 'Plan Free' : 'Free plan',
        price: '0',
        priceCurrency: 'USD',
        description:
          inLanguage === 'es'
            ? '1 menú, hasta 10 productos, link público y pedidos por WhatsApp.'
            : '1 menu, up to 10 products, public link and WhatsApp orders.',
      },
      {
        '@type': 'Offer',
        name: 'Normal',
        price: '10',
        priceCurrency: 'USD',
        description:
          inLanguage === 'es'
            ? 'Hasta 60 productos, panel de pedidos, cupones, QR PNG y sin marca de agua. Desde $10/mes.'
            : 'Up to 60 products, orders dashboard, coupons, QR PNG and no watermark. From $10/month.',
      },
      {
        '@type': 'Offer',
        name: 'Premium',
        price: '25',
        priceCurrency: 'USD',
        description:
          inLanguage === 'es'
            ? 'Hasta 3 menús, 200 productos, analíticas, zonas de envío, equipo y marca propia. Desde $25/mes.'
            : 'Up to 3 menus, 200 products, analytics, delivery zones, team and custom branding. From $25/month.',
      },
    ],
    publisher: {
      '@type': 'Organization',
      name: 'Qbite',
      url: base,
      email: 'osd107272@gmail.com',
    },
  };

  const list: Record<string, unknown>[] = [app];

  if (faq && faq.length > 0) {
    list.push(faqJsonLd(faq));
  }

  if (breadcrumb && breadcrumb.length > 0) {
    list.push(breadcrumbJsonLd(breadcrumb));
  }

  return list;
}

export function faqJsonLd(faq: Array<{ q: string; a: string }>): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>): Record<string, unknown> {
  const base = appUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${base}${item.path}`,
    })),
  };
}

/** JSON-LD para artículos de la sección de guías. */
export function articleJsonLd({
  headline,
  description,
  path,
  section,
  datePublished,
  dateModified,
  faq,
}: {
  headline: string;
  description: string;
  path: string;
  section: string;
  datePublished: string;
  dateModified: string;
  faq?: Array<{ q: string; a: string }>;
}): Record<string, unknown>[] {
  const base = appUrl();
  const list: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline,
      description,
      inLanguage: 'es',
      articleSection: section,
      datePublished,
      dateModified,
      mainEntityOfPage: `${base}${path}`,
      author: { '@type': 'Organization', name: 'Qbite', url: base },
      publisher: {
        '@type': 'Organization',
        name: 'Qbite',
        url: base,
        logo: { '@type': 'ImageObject', url: `${base}/icon.svg` },
      },
    },
    breadcrumbJsonLd([
      { name: 'Qbite', path: '/' },
      { name: 'Guías', path: '/guias' },
      { name: headline, path },
    ]),
  ];
  if (faq && faq.length > 0) list.push(faqJsonLd(faq));
  return list;
}

/** JSON-LD para herramientas gratuitas (WebApplication + FAQ + migas). */
export function toolJsonLd({
  name,
  description,
  path,
  faq,
}: {
  name: string;
  description: string;
  path: string;
  faq?: Array<{ q: string; a: string }>;
}): Record<string, unknown>[] {
  const base = appUrl();
  const list: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name,
      description,
      url: `${base}${path}`,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      inLanguage: 'es',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      isAccessibleForFree: true,
      publisher: { '@type': 'Organization', name: 'Qbite', url: base },
    },
    breadcrumbJsonLd([
      { name: 'Qbite', path: '/' },
      { name: 'Herramientas gratis', path: '/herramientas' },
      { name, path },
    ]),
  ];
  if (faq && faq.length > 0) list.push(faqJsonLd(faq));
  return list;
}

export const SEO_PAGES = [
  { path: '/menu-digital-restaurantes', label: 'Menú digital para restaurantes' },
  { path: '/menu-qr-restaurante', label: 'Menú QR para restaurantes' },
  { path: '/pedidos-whatsapp-restaurante', label: 'Pedidos por WhatsApp' },
  { path: '/digital-menu-restaurants', label: 'Digital menu for restaurants (EN)' },
] as const;

export interface GuideMeta {
  slug: string;
  title: string;
  description: string;
  category: string;
  readingMinutes: number;
}

/** Catálogo de guías prácticas (el contenido vive en app/guias/[slug]/page.tsx). */
export const GUIDES: GuideMeta[] = [
  {
    slug: 'como-hacer-un-menu-digital',
    title: 'Cómo hacer un menú digital para tu restaurante (paso a paso)',
    description:
      'Guía práctica para crear un menú digital con fotos, precios y pedidos por WhatsApp: qué incluir, cuánto cuesta y cómo compartirlo.',
    category: 'Guía práctica',
    readingMinutes: 6,
  },
  {
    slug: 'como-recibir-pedidos-por-whatsapp',
    title: 'Cómo recibir pedidos por WhatsApp de forma ordenada',
    description:
      'Aprende a organizar los pedidos que llegan por WhatsApp: qué datos pedir, cómo calcular totales y cómo usar un menú digital para no perder ventas.',
    category: 'Pedidos',
    readingMinutes: 6,
  },
  {
    slug: 'menu-qr-vs-apps-de-delivery',
    title: 'Menú QR vs. apps de delivery: comisiones y control de tu negocio',
    description:
      'Comparamos qué cuesta vender por apps de delivery frente a un menú digital propio con pedidos por WhatsApp: comisiones, datos de clientes y márgenes.',
    category: 'Negocio',
    readingMinutes: 6,
  },
  {
    slug: 'como-cobrar-por-transfermovil-y-enzona',
    title: 'Cómo cobrar por Transfermóvil y EnZona en tu negocio (con pedidos por WhatsApp)',
    description:
      'Guía para negocios en Cuba: cómo mostrar Transfermóvil, EnZona, efectivo y PayPal en tu menú digital, confirmar pagos y reducir errores.',
    category: 'Cobros',
    readingMinutes: 7,
  },
  {
    slug: 'fotos-de-comida-con-el-movil',
    title: 'Cómo tomar fotos de tus platos con el móvil (que de verdad vendan)',
    description:
      'Luz, ángulo, fondo y edición: consejos prácticos para que las fotos de tu carta vendan más, con el teléfono que ya tienes.',
    category: 'Contenido',
    readingMinutes: 5,
  },
  {
    slug: 'ideas-para-vender-mas-por-whatsapp',
    title: '10 ideas para vender más por WhatsApp en tu restaurante',
    description:
      'Combos, cupones, estados, respuestas rápidas y propinas: ideas concretas para aumentar el ticket promedio y conseguir pedidos repetidos.',
    category: 'Ventas',
    readingMinutes: 6,
  },
];

export interface ToolMeta {
  path: string;
  name: string;
  short: string;
  description: string;
  cta: string;
}

export const TOOLS: ToolMeta[] = [
  {
    path: '/herramientas/generador-enlace-whatsapp',
    name: 'Generador de enlace de WhatsApp',
    short: 'Enlace WhatsApp',
    description:
      'Crea un enlace de WhatsApp con mensaje preescrito y un código QR. Gratis, sin registro y sin marca de agua. Ideal para negocios, cartas y redes.',
    cta: 'Crear mi enlace gratis',
  },
  {
    path: '/herramientas/generador-qr-menu',
    name: 'Generador de QR para menú',
    short: 'QR gratis',
    description:
      'Crea un código QR para tu menú con el color de tu marca y descárgalo en PNG en segundos. Gratis, sin registro y sin marca de agua.',
    cta: 'Crear mi QR gratis',
  },
  {
    path: '/herramientas/calculadora-comisiones-delivery',
    name: 'Calculadora de comisiones de delivery',
    short: 'Calculadora',
    description:
      'Descubre cuánto te cuestan las comisiones de las apps de delivery al mes y compáralo con una tarifa fija como la de Qbite.',
    cta: 'Calcular mis comisiones',
  },
];

export function findGuide(slug: string): GuideMeta | undefined {
  return GUIDES.find((guide) => guide.slug === slug);
}
