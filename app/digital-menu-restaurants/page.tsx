import type { Metadata } from 'next';
import {
  BarChart3,
  Gift,
  Image as ImageIcon,
  LayoutGrid,
  MessageCircle,
  Percent,
  QrCode,
  Truck,
  Wallet,
} from 'lucide-react';
import { SeoLanding } from '@/components/seo-landing';
import { landingJsonLd } from '@/lib/seo';

const TITLE = 'Digital Menu for Restaurants';
const DESCRIPTION =
  'Create your digital menu with photos and prices. Customers order by WhatsApp. No commissions. Free to start.';

const FAQ = [
  {
    q: 'How much does Qbite cost?',
    a: 'The Free plan is free forever and includes 1 menu, up to 10 products, a public link and WhatsApp orders. Normal costs $10 per month and Premium $25 per month, with annual and one-time payment options available.',
  },
  {
    q: 'Does Qbite charge commission per order?',
    a: 'No. Qbite does not charge per-order commissions and never holds your money. You collect directly from your customers using the payment method you configure.',
  },
  {
    q: 'How do customers pay?',
    a: 'You choose which methods to show: cash, bank transfer, PayPal, Stripe or Mercado Pago payment links, or custom methods with your own details. Customers either see manual instructions or are redirected to your payment link with the total already calculated.',
  },
  {
    q: 'Do my customers need to download an app?',
    a: 'No. They open your menu link or scan your QR code in their phone browser, pick their items and send the order to your WhatsApp. No accounts or downloads required for customers.',
  },
  {
    q: 'Can I try it before paying?',
    a: 'Yes. Open the demo menus at /demos and create a free account. You only upgrade when you need more products or features such as the orders dashboard, coupons, analytics or printable QR codes.',
  },
];

const PROBLEMS = [
  {
    icon: ImageIcon,
    title: 'PDF menus look broken on phones',
    text: 'Customers have to pinch and zoom, download files or scroll through blurry photos just to find a price.',
  },
  {
    icon: Percent,
    title: 'Delivery marketplaces take a cut of every order',
    text: 'Each order loses margin and the customer relationship stays on someone else’s platform instead of your own channel.',
  },
  {
    icon: MessageCircle,
    title: 'Messy orders arriving as chat messages',
    text: 'Voice notes and screenshots with missing options slow down the kitchen and lead to mistakes.',
  },
];

const FEATURES = [
  {
    icon: LayoutGrid,
    title: 'A visual menu with photos and prices',
    text: 'Organize sections, dishes, variants, required options and extras. Your menu looks like an app without installing anything.',
  },
  {
    icon: MessageCircle,
    title: 'Orders straight to your WhatsApp',
    text: 'Customers build their cart and send you a structured message with items, options, subtotal, delivery and total. You decide how to confirm and collect payment.',
  },
  {
    icon: QrCode,
    title: 'Link and QR code for tables and social media',
    text: 'Share your menu URL or print your QR code for tables, counters and flyers. Update prices anytime without reprinting.',
  },
  {
    icon: Wallet,
    title: 'Payment methods that fit your business',
    text: 'Cash, PayPal, Stripe or Mercado Pago payment links, and custom methods like Zelle or Bizum. You paste your own details or links; Qbite never holds your money.',
  },
  {
    icon: Gift,
    title: 'Tips and payment discounts',
    text: 'Enable suggested tips (5%, 10%, 15%…) or let customers enter a custom amount, and offer a discount for paying with a specific method.',
  },
  {
    icon: Truck,
    title: 'Delivery zones and order dashboard',
    text: 'Set delivery areas, fees and minimums. Track orders with statuses, print thermal tickets and export orders to CSV on paid plans.',
  },
];

const STEPS = [
  {
    icon: LayoutGrid,
    title: 'Build your menu',
    text: 'Create sections and add dishes with photos, prices, variants and extras from your dashboard. No technical skills needed.',
  },
  {
    icon: QrCode,
    title: 'Share your link and QR',
    text: 'Your menu lives at its own URL. Download the QR code, print it for your tables and share the link on WhatsApp or social media.',
  },
  {
    icon: MessageCircle,
    title: 'Receive orders',
    text: 'When a customer finishes their cart, the order arrives in your WhatsApp and, on paid plans, is saved in your dashboard.',
  },
];

const RELATED = [
  { href: '/menu-digital-restaurantes', label: 'Menú digital para restaurantes (ES)' },
  { href: '/menu-qr-restaurante', label: 'Menú QR para restaurantes (ES)' },
  { href: '/pedidos-whatsapp-restaurante', label: 'Pedidos por WhatsApp (ES)' },
  { href: '/demos', label: 'Demo menus' },
  { href: '/#planes', label: 'Pricing' },
];

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    'digital menu for restaurants',
    'QR menu for restaurants',
    'WhatsApp ordering for restaurants',
    'restaurant menu builder',
    'no commission restaurant menu',
    'online menu SaaS',
  ],
  alternates: {
    canonical: '/digital-menu-restaurants',
    languages: { es: '/menu-digital-restaurantes', en: '/digital-menu-restaurants' },
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: '/digital-menu-restaurants',
    type: 'website',
    locale: 'en_US',
    siteName: 'Qbite',
  },
};

export default function DigitalMenuRestaurantsPage() {
  return (
    <SeoLanding
      lang="en"
      badge="Digital menu for restaurants"
      title={
        <>
          A{' '}
          <span className="bg-gradient-to-r from-accent to-brand bg-clip-text text-transparent">
            digital menu
          </span>{' '}
          with WhatsApp ordering, ready to share.
        </>
      }
      intro="Publish your menu with photos and prices, share a link and a QR code, and receive structured orders in WhatsApp. No app for your customers, no commissions per sale and a free plan to get started."
      backgroundImage="/demo/burgers.jpg"
      heroImage="/screenshots/menu-demo-mobile.png"
      heroImageAlt="Qbite digital menu for restaurants shown on a phone with photos, prices and WhatsApp ordering"
      highlights={[
        'Free plan forever, no credit card required',
        'No commissions on orders',
        'WhatsApp orders plus a dashboard',
        'Cash, PayPal, Stripe, Mercado Pago or custom methods',
      ]}
      floatingTitle="WhatsApp order"
      floatingText="Table 4 · 2 burgers + 1 pizza"
      problemTitle="Your menu should look as good as your food tastes."
      problemIntro="A heavy PDF or a blurry photo on WhatsApp makes customers hesitate. These are the three problems Qbite solves from day one."
      problems={PROBLEMS}
      featuresTitle="A menu that sells and orders that arrive organized."
      featuresIntro="Qbite brings together your menu, orders, payments and tips in one tool built for food businesses that take orders on WhatsApp."
      features={FEATURES}
      stepsTitle="From a printed menu to a link that takes orders."
      steps={STEPS}
      panelTitle="Your whole restaurant in one clear dashboard."
      panelText="See new orders, check every ticket and update your menu from your phone or computer. No software to install."
      panelBullets={[
        'Orders with items, options, tips and payment method',
        'Order statuses: new, preparing, ready and delivered',
        'Coupons, delivery zones, opening hours and up to 3 locations on Premium',
        'Export orders to CSV or print thermal tickets',
      ]}
      faq={FAQ}
      ctaTitle="Try Qbite with your own menu."
      ctaText="Create a free account, publish your menu and share the link. Start on the Free plan and upgrade whenever your restaurant needs more."
      related={RELATED}
      jsonLd={landingJsonLd({
        name: 'Qbite — Digital menu for restaurants',
        description: DESCRIPTION,
        inLanguage: 'en',
        path: '/digital-menu-restaurants',
        faq: FAQ,
        breadcrumb: [
          { name: 'Qbite', path: '/' },
          { name: 'Digital menu for restaurants', path: '/digital-menu-restaurants' },
        ],
      })}
    />
  );
}
