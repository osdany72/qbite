import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PublicMenu, type PublicMenuFeatures } from '@/components/menu/public-menu';
import { getStore } from '@/lib/data';
import { getDemoCover } from '@/lib/data/demo-catalog';
import { menuCssVars } from '@/lib/menu-themes';
import { can, effectivePlan } from '@/lib/plans';
import { isOpenNow } from '@/lib/utils';
import { appUrl } from '@/lib/env';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const store = getStore();
  const business = await store.getBusinessBySlug(slug.trim().toLowerCase());
  if (!business || !business.published) {
    return { title: 'Menú no encontrado', robots: { index: false, follow: false } };
  }
  const title = `${business.name} — Menú y pedidos por WhatsApp`;
  const description =
    business.welcome_message ??
    `Mira el menú de ${business.name}, arma tu pedido y envíalo por WhatsApp${business.address ? ` · ${business.address}` : ''}.`;
  return {
    title,
    description,
    alternates: { canonical: `${appUrl()}/m/${business.slug}` },
    openGraph: {
      title,
      description,
      type: 'website',
      locale: 'es_ES',
      siteName: business.name,
      url: `/m/${business.slug}`,
    },
    twitter: { card: 'summary_large_image', title, description },
    robots: { index: true, follow: true },
  };
}

const ALLOWED_THEMES = new Set(['clasico', 'oscuro', 'elegante', 'minimal', 'brasas']);

export default async function PublicMenuPage({ params }: PageProps) {
  const { slug } = await params;
  const store = getStore();
  const business = await store.getBusinessBySlug(slug.trim().toLowerCase());
  if (!business || !business.published) notFound();

  const plan = effectivePlan(business);
  const couponsEnabled = can('coupons', plan);
  const [menus, allProducts, zones, sections, allCoupons, paymentMethods, tipSettings] = await Promise.all([
    store.listMenus(business.id),
    store.listProducts(business.id),
    store.listZones(business.id),
    store.listSections(business.id),
    couponsEnabled ? store.listCoupons(business.id) : Promise.resolve([]),
    store.listPaymentMethods(business.id),
    store.getTipSettings(business.id),
  ]);

  // Menús demo: añadir métodos de pago de ejemplo para que se vean en el checkout
  const isDemo = business.owner_id === '00000000-0000-4000-8000-000000000001';
  const demoPaymentMethods = isDemo ? [
    { id: 'demo-cash', business_id: business.id, method_type: 'cash' as const, enabled: true, discount_percent: 0, account_info: { instructions: 'Paga al recibir tu pedido' }, display_order: 0, created_at: '', updated_at: '' },
    { id: 'demo-transfermovil', business_id: business.id, method_type: 'transfermovil' as const, enabled: true, discount_percent: 3, account_info: { phone: '+53 5123 4567', name: 'Demo Titular' }, display_order: 1, created_at: '', updated_at: '' },
    { id: 'demo-paypal', business_id: business.id, method_type: 'paypal' as const, enabled: true, discount_percent: 0, account_info: { paypal_me_link: 'https://paypal.me/demo' }, display_order: 2, created_at: '', updated_at: '' },
    { id: 'demo-custom', business_id: business.id, method_type: 'custom' as const, enabled: true, discount_percent: 5, account_info: { payment_url: 'https://example.com/pay', instructions: 'Paga por Bizum al +53 5123 4567' }, display_order: 3, created_at: '', updated_at: '' },
  ] : [];
  const finalPaymentMethods = isDemo ? demoPaymentMethods : paymentMethods.filter((m) => m.enabled);

  const demoTipSettings = isDemo ? {
    id: 'demo-tip',
    business_id: business.id,
    enabled: true,
    options: [0, 5, 10, 15, 20],
    custom_allowed: true,
    label: '¿Deseas dejar propina?',
    created_at: '',
    updated_at: '',
  } : tipSettings;

  // Cupones vigentes que se muestran al cliente como promociones aplicables.
  const now = Date.now();
  const publicCoupons = allCoupons
    .filter(
      (c) =>
        c.active &&
        Number(c.value) > 0 &&
        (!c.expires_at || new Date(c.expires_at).getTime() > now) &&
        (c.max_uses === null || c.used_count < c.max_uses)
    )
    .map((c) => ({ id: c.id, code: c.code, type: c.type, value: Number(c.value) }));

  const activeMenu = menus.find((m) => m.is_active) ?? menus[0] ?? null;
  const menuId = activeMenu?.id ?? null;
  // Solo productos visibles del menú activo.
  const products = allProducts
    .filter((p) => p.available !== false && (menuId ? p.menu_id === menuId : true))
    .sort((a, b) => a.position - b.position);
  const menuSections = sections
    .filter((s) => (menuId ? s.menu_id === menuId || s.menu_id === null : true))
    .sort((a, b) => a.position - b.position);

  const hoursActive = can('hours', plan) && business.hours_enabled;
  const open = isOpenNow({ ...business, hours_enabled: hoursActive });

  const features: PublicMenuFeatures = {
    watermark: plan === 'free',
    scheduled: can('scheduled_orders', plan),
    shippingZones: can('shipping_zones', plan),
    coupons: can('coupons', plan),
  };

  const theme = ALLOWED_THEMES.has(business.theme) ? business.theme : 'clasico';
  const brandColor = can('brand_custom', plan) ? business.brand_color : null;
  const logoUrl = can('brand_custom', plan) ? business.logo_url : null;
  // Portada propia del menú: cada demo tiene una portada dedicada; los demás
  // negocios caen en un degradado de marca (nunca en la foto de un producto,
  // para evitar que la cabecera repita, por ejemplo, la hamburguesa del primer plato).
  const heroImage = getDemoCover(business.slug);

  const vars = menuCssVars(theme, brandColor);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: business.name,
    url: `${appUrl()}/m/${business.slug}`,
    ...(business.address ? { address: { '@type': 'PostalAddress', streetAddress: business.address } } : {}),
    ...(business.phone ? { telephone: business.phone } : {}),
    ...(business.welcome_message ? { description: business.welcome_message } : {}),
    hasMenu: `${appUrl()}/m/${business.slug}`,
  };

  return (
    <div
      className="menu-root min-h-screen"
      style={{ ...vars, backgroundColor: 'var(--m-bg)', color: 'var(--m-text)' }}
      data-menu-theme={theme}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <PublicMenu
        business={{
          name: business.name,
          slug: business.slug,
          logoUrl,
          theme,
          brandColor,
          whatsapp: business.whatsapp,
          phone: business.phone,
          address: business.address,
          mapUrl: business.map_url,
          welcomeMessage: business.welcome_message,
          deliveryZone: business.delivery_zone,
          deliveryCost: Number(business.delivery_cost) || 0,
          deliveryMin: Number(business.delivery_min) || 0,
          deliveryTime: business.delivery_time,
          primaryCurrency: business.primary_currency,
          secondaryEnabled: business.secondary_enabled,
          secondaryCurrency: business.secondary_currency,
          exchangeRate: Number(business.exchange_rate) || 1,
          hoursActive,
          openTime: (business.open_time || '').slice(0, 5),
          closeTime: (business.close_time || '').slice(0, 5),
          isOpen: open,
        }}
        heroImage={heroImage}
        sections={menuSections}
        products={products}
        zones={features.shippingZones ? zones : []}
        features={features}
        coupons={publicCoupons}
        paymentMethods={finalPaymentMethods}
        tipSettings={demoTipSettings}
        isDemo={isDemo}
      />
    </div>
  );
}
