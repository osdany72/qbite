import type {
  Business,
  Coupon,
  Menu,
  Order,
  OrderItem,
  Product,
  Section,
  ShippingZone,
  StaffMember,
} from '../types';

const nowIso = () => new Date().toISOString();

export const DEMO_SLUG = 'demo';

export function businessDefaults(now = nowIso()): Omit<Business, 'id' | 'owner_id' | 'name' | 'slug'> {
  return {
    logo_url: null,
    theme: 'clasico',
    brand_color: null,
    custom_domain: null,
    timezone: 'America/Havana',
    primary_currency: 'USD',
    secondary_enabled: false,
    secondary_currency: 'CUP',
    exchange_rate: 1,
    whatsapp: null,
    phone: null,
    address: null,
    map_url: null,
    welcome_message: null,
    delivery_zone: null,
    delivery_cost: 0,
    delivery_time: null,
    delivery_min: 0,
    hours_enabled: false,
    open_time: '09:00',
    close_time: '22:00',
    plan: 'free',
    plan_billing: 'monthly',
    plan_expires_at: null,
    lifetime: false,
    reminder_7d_sent: false,
    reminder_3d_sent: false,
    reminder_1d_sent: false,
    published: false,
    created_at: now,
    updated_at: now,
  };
}

export function productDefaults(): Omit<Product, 'id' | 'business_id' | 'menu_id' | 'section_id' | 'name' | 'price' | 'created_at' | 'updated_at'> {
  return {
    description: null,
    old_price: null,
    image_url: null,
    badge: null,
    available: true,
    stock: null,
    prep_time: null,
    featured: false,
    variants: [],
    options: [],
    extras: [],
    position: 0,
  };
}

export function buildDemoData(opts: { ownerId: string; withOrders?: boolean; withAnalytics?: boolean; now?: Date }) {
  const now = opts.now ?? new Date();
  const iso = now.toISOString();
  const business: Business = {
    ...businessDefaults(iso),
    id: 'biz-demo',
    owner_id: opts.ownerId,
    name: 'Sabor Criollo',
    slug: DEMO_SLUG,
    theme: 'clasico',
    timezone: 'America/Havana',
    primary_currency: 'USD',
    secondary_enabled: true,
    secondary_currency: 'CUP',
    exchange_rate: 320,
    whatsapp: '5355123456',
    phone: '+53 5512 3456',
    address: 'Calle Central #123, Centro',
    map_url: 'https://maps.google.com/?q=Calle+Central+123',
    welcome_message: 'Bienvenido a Sabor Criollo. Pide por WhatsApp y te confirmamos en minutos.',
    delivery_zone: 'Centro y zonas cercanas',
    delivery_cost: 2,
    delivery_time: '30-45 min',
    delivery_min: 10,
    hours_enabled: false,
    open_time: '09:00',
    close_time: '22:00',
    plan: 'premium',
    plan_billing: 'once',
    plan_expires_at: null,
    lifetime: true,
    published: true,
    created_at: iso,
    updated_at: iso,
  };

  const menu: Menu = {
    id: 'menu-demo',
    business_id: business.id,
    name: 'Carta principal',
    is_active: true,
    position: 0,
    created_at: iso,
  };

  const sections: Section[] = [
    { id: 'sec-burgers', business_id: business.id, menu_id: menu.id, name: 'Hamburguesas', prep_time: '12-15 min', position: 0, created_at: iso },
    { id: 'sec-pizzas', business_id: business.id, menu_id: menu.id, name: 'Pizzas y pastas', prep_time: '15-20 min', position: 1, created_at: iso },
    { id: 'sec-antojos', business_id: business.id, menu_id: menu.id, name: 'Antojos', prep_time: '10-15 min', position: 2, created_at: iso },
    { id: 'sec-bebidas', business_id: business.id, menu_id: menu.id, name: 'Bebidas', prep_time: null, position: 3, created_at: iso },
    { id: 'sec-postres', business_id: business.id, menu_id: menu.id, name: 'Postres', prep_time: null, position: 4, created_at: iso },
  ];

  const base = {
    business_id: business.id,
    menu_id: menu.id,
    description: null,
    old_price: null,
    image_url: null,
    badge: null,
    available: true,
    stock: null,
    prep_time: null,
    featured: false,
    variants: [],
    options: [],
    extras: [],
    created_at: iso,
    updated_at: iso,
  };

  const products: Product[] = [
    {
      ...base,
      id: 'prod-clasica',
      section_id: 'sec-burgers',
      name: 'Hamburguesa clásica',
      description: 'Carne de res a la plancha, queso, lechuga, tomate y salsa de la casa.',
      price: 5.5,
      old_price: 6.5,
      image_url: '/demo/burgers.jpg',
      badge: 'Popular',
      featured: true,
      prep_time: '15 min',
      stock: 30,
      position: 0,
      variants: [
        { name: 'Sencilla', price: 5.5 },
        { name: 'Doble', price: 8 },
      ],
      options: [
        {
          name: 'Término de la carne',
          required: true,
          choices: [
            { name: 'Bien cocida', price: 0 },
            { name: 'Al punto', price: 0 },
          ],
        },
      ],
      extras: [
        { name: 'Queso extra', price: 1 },
        { name: 'Bacon', price: 1.5 },
        { name: 'Papas fritas', price: 2 },
      ],
    },
    {
      ...base,
      id: 'prod-bbq',
      section_id: 'sec-burgers',
      name: 'Hamburguesa BBQ',
      description: 'Doble carne, queso cheddar, cebolla caramelizada y salsa BBQ ahumada.',
      price: 7.0,
      image_url: '/demo/burgers-2.jpg',
      featured: true,
      position: 1,
      extras: [
        { name: 'Queso extra', price: 1 },
        { name: 'Aro de cebolla', price: 1.25 },
      ],
    },
    {
      ...base,
      id: 'prod-margarita',
      section_id: 'sec-pizzas',
      name: 'Pizza margarita',
      description: 'Salsa de tomate, mozzarella fresca y albahaca.',
      price: 8.0,
      image_url: '/demo/pizza.jpg',
      featured: true,
      position: 0,
      variants: [
        { name: 'Mediana', price: 8 },
        { name: 'Familiar', price: 12 },
      ],
      extras: [
        { name: 'Extra queso', price: 1.5 },
        { name: 'Pepperoni', price: 2 },
      ],
    },
    {
      ...base,
      id: 'prod-pepperoni',
      section_id: 'sec-pizzas',
      name: 'Pizza de pepperoni',
      description: 'Pepperoni, mozzarella y orégano.',
      price: 9.5,
      image_url: '/demo/pizza-2.jpg',
      position: 1,
    },
    {
      ...base,
      id: 'prod-alfredo',
      section_id: 'sec-pizzas',
      name: 'Pasta alfredo',
      description: 'Fettuccini en salsa cremosa de parmesano con pollo a la plancha.',
      price: 7.5,
      image_url: '/demo/pasta.jpg',
      position: 2,
    },
    {
      ...base,
      id: 'prod-pollo',
      section_id: 'sec-antojos',
      name: 'Pollo crispy',
      description: 'Pechuga empanizada con papas fritas y salsa de la casa.',
      price: 6.5,
      image_url: '/demo/chicken.jpg',
      badge: 'Nuevo',
      position: 0,
      options: [
        {
          name: 'Salsa',
          required: true,
          choices: [
            { name: 'Ajo', price: 0 },
            { name: 'BBQ', price: 0 },
            { name: 'Picante', price: 0 },
          ],
        },
      ],
    },
    {
      ...base,
      id: 'prod-tacos',
      section_id: 'sec-antojos',
      name: 'Tacos de carne (3 uds)',
      description: 'Tortillas de maíz con carne desmechada, cilantro y cebolla.',
      price: 6.0,
      image_url: '/demo/tacos.jpg',
      position: 1,
    },
    {
      ...base,
      id: 'prod-empanadas',
      section_id: 'sec-antojos',
      name: 'Empanadas de carne (3 uds)',
      description: 'Empanadas horneadas rellenas de carne molida y especias.',
      price: 3.5,
      image_url: '/demo/empanadas.jpg',
      position: 2,
    },
    {
      ...base,
      id: 'prod-cesar',
      section_id: 'sec-antojos',
      name: 'Ensalada césar',
      description: 'Lechuga romana, crutones, parmesano y aderezo césar.',
      price: 5.0,
      image_url: '/demo/salads.jpg',
      position: 3,
    },
    {
      ...base,
      id: 'prod-jugo',
      section_id: 'sec-bebidas',
      name: 'Jugo natural',
      description: 'Recién exprimido, sin azúcar añadida.',
      price: 2.0,
      image_url: '/demo/juices.jpg',
      position: 0,
      variants: [
        { name: 'Mango', price: 2 },
        { name: 'Piña', price: 2 },
        { name: 'Guayaba', price: 2.5 },
      ],
    },
    {
      ...base,
      id: 'prod-refresco',
      section_id: 'sec-bebidas',
      name: 'Refresco en lata',
      description: 'Bien frío. Consulta sabores disponibles.',
      price: 1.5,
      image_url: '/demo/drinks.jpg',
      position: 1,
    },
    {
      ...base,
      id: 'prod-cafe',
      section_id: 'sec-bebidas',
      name: 'Café cubano',
      description: 'Espresso corto y dulce.',
      price: 1.25,
      image_url: '/demo/coffee.jpg',
      position: 2,
    },
    {
      ...base,
      id: 'prod-flan',
      section_id: 'sec-postres',
      name: 'Flan de la casa',
      description: 'Flan de vainilla con caramelo.',
      price: 2.75,
      image_url: '/demo/desserts.jpg',
      badge: 'Casero',
      position: 0,
    },
  ];

  const coupons: Coupon[] = [
    {
      id: 'coupon-bienvenido',
      business_id: business.id,
      code: 'BIENVENIDO',
      type: 'percentage',
      value: 10,
      max_uses: null,
      used_count: 0,
      expires_at: null,
      active: true,
      created_at: iso,
    },
  ];

  const zones: ShippingZone[] = [
    { id: 'zone-centro', business_id: business.id, name: 'Centro', cost: 2, min_order: 10, is_active: true },
    { id: 'zone-norte', business_id: business.id, name: 'Zona norte', cost: 3.5, min_order: 15, is_active: true },
  ];

  const staff: StaffMember[] = [
    {
      id: 'staff-encargado',
      business_id: business.id,
      user_id: null,
      email: 'encargado@saborcriollo.demo',
      role: 'manager',
      permissions: {},
      created_at: iso,
    },
  ];

  const orders: Order[] = [];
  const orderItems: OrderItem[] = [];
  if (opts.withOrders) {
    const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600 * 1000).toISOString();
    const o1 = 'order-demo-1';
    orders.push({
      id: o1,
      business_id: business.id,
      menu_id: menu.id,
      customer_name: 'Laura Méndez',
      customer_phone: '+53 5555 0101',
      customer_address: 'Calle 8 #45, Centro',
      status: 'pending',
      subtotal: 19,
      discount: 1.9,
      delivery_cost: 2,
      total: 19.1,
      currency: 'USD',
      notes: 'Tocar el timbre dos veces.',
      scheduled_for: null,
      whatsapp_message: null,
      payment_method: null,
      payment_discount: 0,
      tip_amount: 0,
      tip_percent: 0,
      created_at: hoursAgo(0.3),
      updated_at: hoursAgo(0.3),
    });
    orderItems.push(
      { id: 'oi-1', order_id: o1, product_id: 'prod-clasica', product_name: 'Hamburguesa clásica', unit_price: 6.5, quantity: 2, notes: null, options: [{ name: 'Término de la carne: Bien cocida', price: 0 }], extras: [{ name: 'Queso extra', price: 1 }], subtotal: 13 },
      { id: 'oi-2', order_id: o1, product_id: 'prod-jugo', product_name: 'Jugo natural', unit_price: 2, quantity: 3, notes: null, options: [], extras: [], subtotal: 6 }
    );

    const o2 = 'order-demo-2';
    orders.push({
      id: o2,
      business_id: business.id,
      menu_id: menu.id,
      customer_name: 'Carlos Pérez',
      customer_phone: '+53 5555 0202',
      customer_address: null,
      status: 'ready',
      subtotal: 15.5,
      discount: 0,
      delivery_cost: 0,
      total: 15.5,
      currency: 'USD',
      notes: null,
      scheduled_for: null,
      whatsapp_message: null,
      payment_method: null,
      payment_discount: 0,
      tip_amount: 0,
      tip_percent: 0,
      created_at: hoursAgo(26),
      updated_at: hoursAgo(25),
    });
    orderItems.push(
      { id: 'oi-3', order_id: o2, product_id: 'prod-margarita', product_name: 'Pizza margarita', unit_price: 8, quantity: 1, notes: null, options: [], extras: [{ name: 'Extra queso', price: 1.5 }], subtotal: 9.5 },
      { id: 'oi-4', order_id: o2, product_id: 'prod-tacos', product_name: 'Tacos de carne (3 uds)', unit_price: 6, quantity: 1, notes: null, options: [], extras: [], subtotal: 6 }
    );
  }

  return { business, menu, sections, products, coupons, zones, staff, orders, orderItems };
}

export function buildDemoAnalytics(businessId: string, now = new Date()) {
  const events: Array<{ id: string; business_id: string; event_name: string; payload: Record<string, unknown>; created_at: string }> = [];
  let n = 0;
  for (let d = 13; d >= 0; d--) {
    const day = new Date(now);
    day.setDate(day.getDate() - d);
    day.setHours(12 + (d % 3), 0, 0, 0);
    const views = 8 + ((d * 7) % 11) + (d < 3 ? 6 : 0);
    for (let i = 0; i < views; i++) {
      const t = new Date(day.getTime() + i * 60000);
      events.push({ id: `ev-v-${n++}`, business_id: businessId, event_name: 'menu_view', payload: {}, created_at: t.toISOString() });
    }
    const orderCount = 1 + ((d + 2) % 4);
    for (let i = 0; i < orderCount; i++) {
      const t = new Date(day.getTime() + (i + 3) * 60000);
      events.push({ id: `ev-o-${n++}`, business_id: businessId, event_name: 'order_created', payload: { total: 8 + ((d + i) % 14) }, created_at: t.toISOString() });
    }
  }
  return events;
}
