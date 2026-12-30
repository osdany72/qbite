import type { PaymentMethod, PaymentMethodType, TipSettings } from './types';

/**
 * Configuración de ejemplo para los menús demo.
 *
 * Los menús demo no guardan métodos de pago ni propina en la base de datos:
 * se inyectan en el servidor (página pública) y en la creación del pedido
 * para que el checkout funcione igual que en un menú real, pero con datos
 * ficticios y un aviso de demo.
 */

export const DEMO_OWNER_ID = '00000000-0000-4000-8000-000000000001';

export function isDemoBusiness(business: { owner_id?: string | null } | null | undefined): boolean {
  return Boolean(business && business.owner_id === DEMO_OWNER_ID);
}

interface DemoPaymentSeed {
  method_type: PaymentMethodType;
  discount_percent: number;
  account_info: Record<string, unknown>;
}

const CASH: DemoPaymentSeed = {
  method_type: 'cash',
  discount_percent: 0,
  account_info: { instructions: 'Paga al recibir tu pedido' },
};

const DEMO_METHODS_BY_SLUG: Record<string, DemoPaymentSeed[]> = {
  // Sabor Criollo (Cuba): efectivo, Transfermóvil, EnZona y PayPal
  demo: [
    CASH,
    { method_type: 'transfermovil', discount_percent: 3, account_info: { phone: '+53 5123 4567', name: 'Demo Titular' } },
    { method_type: 'enzona', discount_percent: 3, account_info: { account_number: '9226 0000 0000 0001', name: 'Demo Titular' } },
    { method_type: 'paypal', discount_percent: 0, account_info: { paypal_me_link: 'https://paypal.me/qbite-demo' } },
  ],
  // Taquería El Fuego (México): efectivo, MercadoPago y PayPal
  'taqueria-el-fuego': [
    CASH,
    { method_type: 'mercadopago', discount_percent: 5, account_info: { payment_link: 'https://example.com/mercadopago-demo' } },
    { method_type: 'paypal', discount_percent: 0, account_info: { paypal_me_link: 'https://paypal.me/qbite-demo' } },
  ],
  // Pizzería Bella Napoli (Argentina): efectivo, MercadoPago, Stripe y transferencia
  'pizzeria-bella-napoli': [
    CASH,
    { method_type: 'mercadopago', discount_percent: 5, account_info: { payment_link: 'https://example.com/mercadopago-demo' } },
    { method_type: 'stripe', discount_percent: 0, account_info: { payment_link: 'https://example.com/stripe-demo' } },
    { method_type: 'custom', discount_percent: 3, account_info: { payment_url: 'https://example.com/transferencia-demo', instructions: 'Transferencia bancaria (CBU) — pide los datos por WhatsApp' } },
  ],
  // Heladería Polar (Chile): efectivo, MercadoPago y transferencia
  'heladeria-polar': [
    CASH,
    { method_type: 'mercadopago', discount_percent: 5, account_info: { payment_link: 'https://example.com/mercadopago-demo' } },
    { method_type: 'custom', discount_percent: 3, account_info: { payment_url: 'https://example.com/transferencia-demo', instructions: 'Transferencia bancaria — pide los datos por WhatsApp' } },
  ],
  // Café Altura (España): efectivo, PayPal, Stripe y Bizum
  'cafe-altura': [
    CASH,
    { method_type: 'paypal', discount_percent: 0, account_info: { paypal_me_link: 'https://paypal.me/qbite-demo' } },
    { method_type: 'stripe', discount_percent: 0, account_info: { payment_link: 'https://example.com/stripe-demo' } },
    { method_type: 'custom', discount_percent: 5, account_info: { payment_url: 'https://example.com/bizum-demo', instructions: 'Paga por Bizum al +34 600 000 000' } },
  ],
};

export function getDemoPaymentMethods(businessId: string, slug?: string | null): PaymentMethod[] {
  const seeds = (slug && DEMO_METHODS_BY_SLUG[slug]) || DEMO_METHODS_BY_SLUG.demo;
  return seeds.map((seed, index) => ({
    id: `demo-${seed.method_type}`,
    business_id: businessId,
    method_type: seed.method_type,
    enabled: true,
    discount_percent: seed.discount_percent,
    account_info: { ...seed.account_info },
    display_order: index,
    created_at: '',
    updated_at: '',
  }));
}

export function getDemoTipSettings(businessId: string): TipSettings {
  return {
    id: 'demo-tip',
    business_id: businessId,
    enabled: true,
    options: [0, 5, 10, 15, 20],
    custom_allowed: true,
    label: '¿Deseas dejar propina?',
    created_at: '',
    updated_at: '',
  };
}
