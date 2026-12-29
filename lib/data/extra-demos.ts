import type { Business, Coupon, Menu, Product, Section, ShippingZone, StaffMember } from '../types';
import { businessDefaults, productDefaults } from './seed';

export interface DemoBundle {
  business: Business;
  menu: Menu;
  sections: Section[];
  products: Product[];
  coupons: Coupon[];
  zones: ShippingZone[];
  staff: StaffMember[];
  orders?: import('../types').Order[];
  orderItems?: import('../types').OrderItem[];
}

type ProductInput = Partial<Product> & Pick<Product, 'id' | 'section_id' | 'name' | 'price' | 'position'>;

function makeBusiness(ownerId: string, iso: string, data: Partial<Business> & Pick<Business, 'id' | 'name' | 'slug'>): Business {
  return {
    ...businessDefaults(iso),
    owner_id: ownerId,
    plan: 'premium',
    plan_billing: 'once',
    lifetime: true,
    published: true,
    ...data,
  };
}

function makeMenu(id: string, businessId: string, iso: string): Menu {
  return { id, business_id: businessId, name: 'Carta principal', is_active: true, position: 0, created_at: iso };
}

function makeSection(
  id: string,
  businessId: string,
  menuId: string,
  name: string,
  prepTime: string | null,
  position: number,
  iso: string
): Section {
  return { id, business_id: businessId, menu_id: menuId, name, prep_time: prepTime, position, created_at: iso };
}

function makeProduct(businessId: string, menuId: string, iso: string, data: ProductInput): Product {
  return {
    ...productDefaults(),
    business_id: businessId,
    menu_id: menuId,
    created_at: iso,
    updated_at: iso,
    ...data,
  };
}

function makeCoupon(id: string, businessId: string, code: string, value: number, iso: string): Coupon {
  return {
    id,
    business_id: businessId,
    code,
    type: 'percentage',
    value,
    max_uses: null,
    used_count: 0,
    expires_at: null,
    active: true,
    created_at: iso,
  };
}

function makeStaff(id: string, businessId: string, email: string, iso: string): StaffMember {
  return { id, business_id: businessId, user_id: null, email, role: 'manager', permissions: {}, created_at: iso };
}

// ============================================================
// Taquería El Fuego — Ciudad de México · tema Brasas
// ============================================================
function buildTaqueria(ownerId: string, iso: string): DemoBundle {
  const business = makeBusiness(ownerId, iso, {
    id: 'biz-taqueria',
    name: 'Taquería El Fuego',
    slug: 'taqueria-el-fuego',
    theme: 'brasas',
    timezone: 'America/Mexico_City',
    primary_currency: 'USD',
    secondary_enabled: true,
    secondary_currency: 'MXN',
    exchange_rate: 18.5,
    whatsapp: '525555550101',
    phone: '+52 55 5555 0101',
    address: 'Av. Álvaro Obregón 128, Roma Norte, CDMX',
    map_url: 'https://maps.google.com/?q=Av+Alvaro+Obregon+128+Roma+Norte+CDMX',
    welcome_message:
      'Tacos al pastor recién cortados, salsas de la casa y aguas frescas. Pide por WhatsApp y te avisamos cuando esté listo.',
    delivery_zone: 'Roma Norte, Condesa y Juárez',
    delivery_cost: 1.5,
    delivery_time: '25-35 min',
    delivery_min: 8,
    open_time: '13:00',
    close_time: '23:30',
  });
  const menu = makeMenu('menu-taqueria', business.id, iso);
  const b = business.id;
  const m = menu.id;
  const sections = [
    makeSection('sec-taq-antojos', b, m, 'Para empezar', '5-8 min', 0, iso),
    makeSection('sec-taq-tacos', b, m, 'Tacos al carbón', '10-15 min', 1, iso),
    makeSection('sec-taq-bebidas', b, m, 'Aguas y cocteles', null, 2, iso),
    makeSection('sec-taq-postres', b, m, 'Postres', null, 3, iso),
  ];
  const picante = {
    name: 'Nivel de picante',
    required: true,
    choices: [
      { name: 'Suave', price: 0 },
      { name: 'Medio', price: 0 },
      { name: 'Fuego', price: 0 },
    ],
  };
  const products = [
    makeProduct(b, m, iso, {
      id: 'taq-guac',
      section_id: 'sec-taq-antojos',
      name: 'Guacamole con totopos',
      description: 'Aguacate machacado al momento con jitomate, cebolla, cilantro y chile serrano. Con totopos de maíz.',
      price: 4.5,
      image_url: '/demo/guacamole.jpg',
      badge: 'Popular',
      featured: true,
      prep_time: '8 min',
      position: 0,
      options: [picante],
      extras: [
        { name: 'Totopos extra', price: 1 },
        { name: 'Queso fresco', price: 1.25 },
        { name: 'Chicharrón', price: 1.5 },
      ],
    }),
    makeProduct(b, m, iso, {
      id: 'taq-quesadilla',
      section_id: 'sec-taq-antojos',
      name: 'Quesadilla de queso Oaxaca',
      description: 'Tortilla hecha a mano con queso Oaxaca derretido y pico de gallo.',
      price: 3.8,
      image_url: '/demo/quesadilla.jpg',
      position: 1,
      options: [
        {
          name: 'Tortilla',
          required: true,
          choices: [
            { name: 'Maíz', price: 0 },
            { name: 'Harina', price: 0 },
          ],
        },
      ],
      extras: [
        { name: 'Guacamole', price: 1.25 },
        { name: 'Pollo al pastor', price: 1.8 },
        { name: 'Queso extra', price: 0.9 },
      ],
    }),
    makeProduct(b, m, iso, {
      id: 'taq-pastor',
      section_id: 'sec-taq-tacos',
      name: 'Tacos al pastor (3 pzas)',
      description: 'Cerdo adobado en trompo, piña asada, cebolla y cilantro en tortilla de maíz.',
      price: 4.2,
      image_url: '/demo/tacos-pastor.jpg',
      badge: 'Popular',
      featured: true,
      prep_time: '12 min',
      position: 0,
      options: [
        {
          name: 'Preparación',
          required: true,
          choices: [
            { name: 'Con todo', price: 0 },
            { name: 'Sin cebolla', price: 0 },
            { name: 'Sin cilantro', price: 0 },
          ],
        },
      ],
      extras: [
        { name: 'Queso gratinado', price: 0.75 },
        { name: 'Guacamole', price: 1 },
        { name: 'Piña extra', price: 0.5 },
        { name: 'Doble tortilla', price: 0.3 },
      ],
    }),
    makeProduct(b, m, iso, {
      id: 'taq-arrachera',
      section_id: 'sec-taq-tacos',
      name: 'Tacos de arrachera (3 pzas)',
      description: 'Arrachera marinada a la parrilla, cebollitas asadas y salsa verde tatemada.',
      price: 5.9,
      old_price: 6.8,
      image_url: '/demo/tacos-arrachera.jpg',
      badge: 'Oferta',
      featured: true,
      prep_time: '15 min',
      position: 1,
      extras: [
        { name: 'Queso', price: 0.75 },
        { name: 'Guacamole', price: 1 },
        { name: 'Salsa extra', price: 0.4 },
      ],
    }),
    makeProduct(b, m, iso, {
      id: 'taq-arabes',
      section_id: 'sec-taq-tacos',
      name: 'Tacos árabes (2 pzas)',
      description: 'Pan árabe tostado con carne al pastor, ensalada de col, crema y salsa roja.',
      price: 4.8,
      image_url: '/demo/empanadas.jpg',
      position: 2,
      extras: [
        { name: 'Queso', price: 0.75 },
        { name: 'Aguacate', price: 1 },
      ],
    }),
    makeProduct(b, m, iso, {
      id: 'taq-aguas',
      section_id: 'sec-taq-bebidas',
      name: 'Aguas frescas del día',
      description: 'Jamaica, horchata o sandía. Preparadas en casa, sin conservadores.',
      price: 2.2,
      image_url: '/demo/juices.jpg',
      position: 0,
      variants: [
        { name: 'Vaso 12 oz', price: 2.2 },
        { name: 'Medio litro', price: 4 },
        { name: 'Jarra 1 L', price: 6 },
      ],
    }),
    makeProduct(b, m, iso, {
      id: 'taq-margarita',
      section_id: 'sec-taq-bebidas',
      name: 'Margarita El Fuego',
      description: 'Tequila blanco, jugo de lima, triple seco y escarchado de chile piquín. Solo mayores de edad.',
      price: 5.8,
      image_url: '/demo/drinks.jpg',
      badge: 'Coctelería',
      position: 1,
    }),
    makeProduct(b, m, iso, {
      id: 'taq-churros',
      section_id: 'sec-taq-postres',
      name: 'Churros con chocolate',
      description: 'Cuatro churros recién hechos con azúcar y canela, con chocolate caliente para mojar.',
      price: 3.5,
      old_price: 4.2,
      image_url: '/demo/churros.jpg',
      badge: 'Oferta',
      featured: true,
      position: 0,
      extras: [
        { name: 'Helado de vainilla', price: 1.2 },
        { name: 'Cajeta', price: 0.6 },
      ],
    }),
    makeProduct(b, m, iso, {
      id: 'taq-brownie',
      section_id: 'sec-taq-postres',
      name: 'Brownie con helado',
      description: 'Brownie tibio de chocolate oscuro con helado de vainilla y caramelo.',
      price: 4.2,
      image_url: '/demo/desserts.jpg',
      position: 1,
    }),
  ];
  const coupons = [makeCoupon('coupon-fuego', b, 'FUEGO15', 15, iso)];
  const zones: ShippingZone[] = [
    { id: 'zone-taq-roma', business_id: b, name: 'Roma Norte y Condesa', cost: 1.5, min_order: 8, is_active: true },
    { id: 'zone-taq-juarez', business_id: b, name: 'Juárez y Centro', cost: 2.25, min_order: 12, is_active: true },
  ];
  const staff = [makeStaff('staff-taqueria', b, 'encargado@elfuego.demo', iso)];
  return { business, menu, sections, products, coupons, zones, staff };
}

// ============================================================
// Pizzería Bella Napoli — Buenos Aires · tema Elegante
// ============================================================
function buildPizzeria(ownerId: string, iso: string): DemoBundle {
  const business = makeBusiness(ownerId, iso, {
    id: 'biz-pizzeria',
    name: 'Pizzería Bella Napoli',
    slug: 'pizzeria-bella-napoli',
    theme: 'elegante',
    timezone: 'America/Argentina/Buenos_Aires',
    primary_currency: 'USD',
    whatsapp: '5491155550102',
    phone: '+54 11 5555 0102',
    address: 'Av. Corrientes 1530, Buenos Aires',
    map_url: 'https://maps.google.com/?q=Av+Corrientes+1530+Buenos+Aires',
    welcome_message:
      'Masa madre fermentada 48 horas y horno a la piedra. La pizza como en Nápoles, recién salida del horno a tu mesa.',
    delivery_zone: 'Palermo, Recoleta y Belgrano',
    delivery_cost: 2.5,
    delivery_time: '35-45 min',
    delivery_min: 12,
    open_time: '19:00',
    close_time: '00:30',
  });
  const menu = makeMenu('menu-pizzeria', business.id, iso);
  const b = business.id;
  const m = menu.id;
  const sections = [
    makeSection('sec-piz-entradas', b, m, 'Para picar', '8-10 min', 0, iso),
    makeSection('sec-piz-pizzas', b, m, 'Pizzas a la piedra', '15-20 min', 1, iso),
    makeSection('sec-piz-pastas', b, m, 'Pastas y lasañas', '18-22 min', 2, iso),
    makeSection('sec-piz-postres', b, m, 'Postres', null, 3, iso),
    makeSection('sec-piz-bebidas', b, m, 'Bebidas', null, 4, iso),
  ];
  const products = [
    makeProduct(b, m, iso, {
      id: 'piz-bruschettas',
      section_id: 'sec-piz-entradas',
      name: 'Bruschettas rústicas (4 uds)',
      description: 'Pan de campo tostado con tomate, rúcula, jamón crudo y aceite de oliva.',
      price: 4.8,
      image_url: '/demo/bruschetta.jpg',
      prep_time: '8 min',
      position: 0,
      extras: [{ name: 'Parmesano', price: 0.8 }],
    }),
    makeProduct(b, m, iso, {
      id: 'piz-margarita',
      section_id: 'sec-piz-pizzas',
      name: 'Pizza margarita',
      description: 'Salsa de tomate San Marzano, muzzarella fresca, albahaca y aceite de oliva.',
      price: 9.5,
      old_price: 11,
      image_url: '/demo/pizza.jpg',
      badge: 'Popular',
      featured: true,
      prep_time: '18 min',
      position: 0,
      variants: [
        { name: 'Mediana', price: 9.5 },
        { name: 'Familiar', price: 13.5 },
      ],
      options: [
        {
          name: 'Masa',
          required: true,
          choices: [
            { name: 'Clásica', price: 0 },
            { name: 'Integral', price: 0 },
            { name: 'Sin gluten', price: 1.5 },
          ],
        },
      ],
      extras: [
        { name: 'Muzzarella extra', price: 1.5 },
        { name: 'Pepperoni', price: 2 },
        { name: 'Albahaca fresca', price: 0.5 },
      ],
    }),
    makeProduct(b, m, iso, {
      id: 'piz-pepperoni',
      section_id: 'sec-piz-pizzas',
      name: 'Pizza de pepperoni',
      description: 'Muzzarella, pepperoni artesanal y orégano.',
      price: 11,
      image_url: '/demo/pizza-pepperoni.jpg',
      featured: true,
      position: 1,
      variants: [
        { name: 'Mediana', price: 11 },
        { name: 'Familiar', price: 15.5 },
      ],
      extras: [
        { name: 'Muzzarella extra', price: 1.5 },
        { name: 'Aceitunas verdes', price: 0.9 },
      ],
    }),
    makeProduct(b, m, iso, {
      id: 'piz-cuatroquesos',
      section_id: 'sec-piz-pizzas',
      name: 'Pizza cuatro quesos',
      description: 'Muzzarella, gorgonzola, parmesano y fontina sobre masa fina.',
      price: 12.5,
      image_url: '/demo/pizza-cuatro-quesos.jpg',
      badge: 'Nuevo',
      featured: true,
      position: 2,
      extras: [
        { name: 'Parmesano extra', price: 1.2 },
        { name: 'Miel de abeja', price: 0.8 },
      ],
    }),
    makeProduct(b, m, iso, {
      id: 'piz-rucula',
      section_id: 'sec-piz-pizzas',
      name: 'Pizza rúcula y parmesano',
      description: 'Muzzarella, rúcula fresca, tomates cherry y lascas de parmesano.',
      price: 12.2,
      image_url: '/demo/pizza-napolitana.jpg',
      position: 3,
    }),
    makeProduct(b, m, iso, {
      id: 'piz-hawaiana',
      section_id: 'sec-piz-pizzas',
      name: 'Pizza hawaiana',
      description: 'Muzzarella, jamón cocido, piña asada y pollo a la plancha.',
      price: 11.2,
      image_url: '/demo/pizza-2.jpg',
      position: 4,
    }),
    makeProduct(b, m, iso, {
      id: 'piz-lasana',
      section_id: 'sec-piz-pastas',
      name: 'Lasaña de la nonna',
      description: 'Capas de pasta fresca, ragú de carne cocido a fuego lento, bechamel y parmesano gratinado.',
      price: 10.5,
      image_url: '/demo/lasana.jpg',
      badge: 'Casero',
      featured: true,
      prep_time: '20 min',
      position: 0,
    }),
    makeProduct(b, m, iso, {
      id: 'piz-fusilli',
      section_id: 'sec-piz-pastas',
      name: 'Fusilli al pesto',
      description: 'Pesto genovés de albahaca, piñones y parmesano con tomates cherry.',
      price: 8.9,
      image_url: '/demo/pasta.jpg',
      position: 1,
    }),
    makeProduct(b, m, iso, {
      id: 'piz-tiramisu',
      section_id: 'sec-piz-postres',
      name: 'Tiramisú de la casa',
      description: 'Bizcocho borracho en café, crema de mascarpone y cacao amargo.',
      price: 4.8,
      image_url: '/demo/tiramisu.jpg',
      featured: true,
      position: 0,
    }),
    makeProduct(b, m, iso, {
      id: 'piz-limonada',
      section_id: 'sec-piz-bebidas',
      name: 'Limonada de la casa',
      description: 'Limones exprimidos al momento, agua con gas y un toque de menta.',
      price: 2.8,
      image_url: '/demo/limonada.jpg',
      position: 0,
      variants: [
        { name: 'Vaso', price: 2.8 },
        { name: 'Jarra', price: 7.5 },
      ],
    }),
  ];
  const coupons = [makeCoupon('coupon-napoli', b, 'NAPOLI10', 10, iso)];
  const zones: ShippingZone[] = [
    { id: 'zone-piz-palermo', business_id: b, name: 'Palermo', cost: 2.5, min_order: 15, is_active: true },
    { id: 'zone-piz-recoleta', business_id: b, name: 'Recoleta', cost: 3, min_order: 18, is_active: true },
    { id: 'zone-piz-belgrano', business_id: b, name: 'Belgrano', cost: 3.5, min_order: 20, is_active: true },
  ];
  const staff = [makeStaff('staff-pizzeria', b, 'encargado@bellanapoli.demo', iso)];
  return { business, menu, sections, products, coupons, zones, staff };
}

// ============================================================
// Heladería Polar — Santiago de Chile · tema Minimal
// ============================================================
function buildHeladeria(ownerId: string, iso: string): DemoBundle {
  const business = makeBusiness(ownerId, iso, {
    id: 'biz-heladeria',
    name: 'Heladería Polar',
    slug: 'heladeria-polar',
    theme: 'minimal',
    brand_color: '#C2255C',
    timezone: 'America/Santiago',
    primary_currency: 'USD',
    secondary_enabled: true,
    secondary_currency: 'CLP',
    exchange_rate: 950,
    whatsapp: '56955550103',
    phone: '+56 9 5555 0103',
    address: 'Av. Providencia 2120, Santiago',
    map_url: 'https://maps.google.com/?q=Av+Providencia+2120+Santiago',
    welcome_message:
      'Helados artesanales batidos cada mañana con fruta de temporada. Elige tus sabores y te lo llevamos bien frío.',
    delivery_zone: 'Providencia, Ñuñoa y Las Condes',
    delivery_cost: 2,
    delivery_time: '20-30 min',
    delivery_min: 8,
    open_time: '12:00',
    close_time: '22:00',
  });
  const menu = makeMenu('menu-heladeria', business.id, iso);
  const b = business.id;
  const m = menu.id;
  const sections = [
    makeSection('sec-hel-helados', b, m, 'Helados artesanales', '5-8 min', 0, iso),
    makeSection('sec-hel-malteadas', b, m, 'Malteadas', '5 min', 1, iso),
    makeSection('sec-hel-postres', b, m, 'Para endulzar', null, 2, iso),
  ];
  const products = [
    makeProduct(b, m, iso, {
      id: 'hel-cono',
      section_id: 'sec-hel-helados',
      name: 'Cono artesanal',
      description: 'Una o dos bolas de helado artesanal en cono de barquillo. Pregunta por los sabores del día.',
      price: 3.5,
      image_url: '/demo/helado-cono.jpg',
      badge: 'Popular',
      featured: true,
      prep_time: '3 min',
      position: 0,
      variants: [
        { name: 'Una bola', price: 3.5 },
        { name: 'Dos bolas', price: 4.8 },
      ],
      options: [
        {
          name: 'Sabor principal',
          required: true,
          choices: [
            { name: 'Chocolate 70%', price: 0 },
            { name: 'Vainilla de Madagascar', price: 0 },
            { name: 'Frutilla de la casa', price: 0 },
            { name: 'Dulce de leche', price: 0 },
            { name: 'Limón de Pica', price: 0 },
            { name: 'Pistacho', price: 0.8 },
          ],
        },
      ],
      extras: [
        { name: 'Salsa de chocolate', price: 0.6 },
        { name: 'Maní tostado', price: 0.5 },
        { name: 'Barquillo extra', price: 0.4 },
      ],
    }),
    makeProduct(b, m, iso, {
      id: 'hel-copa',
      section_id: 'sec-hel-helados',
      name: 'Copa Polar',
      description: 'Tres bolas a elección con crema batida, frutillas frescas, plátano y salsa de chocolate.',
      price: 5.9,
      old_price: 6.9,
      image_url: '/demo/helado-copa.jpg',
      badge: 'Oferta',
      featured: true,
      position: 1,
      extras: [
        { name: 'Salsa de chocolate', price: 0.6 },
        { name: 'Maní tostado', price: 0.5 },
        { name: 'Galleta extra', price: 0.4 },
      ],
    }),
    makeProduct(b, m, iso, {
      id: 'hel-sundae',
      section_id: 'sec-hel-helados',
      name: 'Sundae de cookies',
      description: 'Helado de vainilla y chocolate, salsa de fudge, galletas trituradas y crema batida.',
      price: 5.5,
      image_url: '/demo/helado-sundae.jpg',
      position: 2,
      extras: [{ name: 'Salsa extra', price: 0.5 }],
    }),
    makeProduct(b, m, iso, {
      id: 'hel-malteada-cookies',
      section_id: 'sec-hel-malteadas',
      name: 'Malteada de cookies',
      description: 'Helado artesanal de vainilla, galletas trituradas, leche fría y crema batida.',
      price: 4.9,
      image_url: '/demo/malteada-cookies.jpg',
      featured: true,
      prep_time: '5 min',
      position: 0,
      extras: [
        { name: 'Crema extra', price: 0.5 },
        { name: 'Shot de espresso', price: 0.9 },
      ],
    }),
    makeProduct(b, m, iso, {
      id: 'hel-malteada-frutilla',
      section_id: 'sec-hel-malteadas',
      name: 'Malteada de frutilla',
      description: 'Frutillas naturales, helado de crema y leche. Sin saborizantes artificiales.',
      price: 4.9,
      image_url: '/demo/malteada-frutilla.jpg',
      position: 1,
      extras: [{ name: 'Crema extra', price: 0.5 }],
    }),
    makeProduct(b, m, iso, {
      id: 'hel-brownie',
      section_id: 'sec-hel-postres',
      name: 'Brownie tibio con helado',
      description: 'Brownie de chocolate recién horneado con una bola de helado de vainilla y caramelo.',
      price: 5.5,
      image_url: '/demo/desserts.jpg',
      badge: 'Popular',
      featured: true,
      position: 0,
    }),
  ];
  const coupons = [makeCoupon('coupon-polar', b, 'POLAR15', 15, iso)];
  const zones: ShippingZone[] = [
    { id: 'zone-hel-providencia', business_id: b, name: 'Providencia y Ñuñoa', cost: 2, min_order: 10, is_active: true },
    { id: 'zone-hel-lascondes', business_id: b, name: 'Las Condes', cost: 2.8, min_order: 14, is_active: true },
  ];
  const staff = [makeStaff('staff-heladeria', b, 'encargado@heladeriapolar.demo', iso)];
  return { business, menu, sections, products, coupons, zones, staff };
}

// ============================================================
// Café Altura — Madrid · tema Oscuro
// ============================================================
function buildCafe(ownerId: string, iso: string): DemoBundle {
  const business = makeBusiness(ownerId, iso, {
    id: 'biz-cafe',
    name: 'Café Altura',
    slug: 'cafe-altura',
    theme: 'oscuro',
    timezone: 'Europe/Madrid',
    primary_currency: 'USD',
    secondary_enabled: true,
    secondary_currency: 'EUR',
    exchange_rate: 0.92,
    whatsapp: '34655550104',
    phone: '+34 655 55 01 04',
    address: 'Calle de Fuencarral 45, Malasaña, Madrid',
    map_url: 'https://maps.google.com/?q=Calle+de+Fuencarral+45+Madrid',
    welcome_message:
      'Café de especialidad tostado en casa, brunch hasta las 13:00 y repostería del día. Pide para llevar o recoger en barra.',
    delivery_zone: 'Malasaña, Chueca y Chamberí',
    delivery_cost: 1.8,
    delivery_time: '15-25 min',
    delivery_min: 6,
    open_time: '08:00',
    close_time: '20:00',
  });
  const menu = makeMenu('menu-cafe', business.id, iso);
  const b = business.id;
  const m = menu.id;
  const sections = [
    makeSection('sec-cafe-cafes', b, m, 'Café de especialidad', '3-5 min', 0, iso),
    makeSection('sec-cafe-brunch', b, m, 'Brunch y tostadas', '8-12 min', 1, iso),
    makeSection('sec-cafe-dulces', b, m, 'Repostería', null, 2, iso),
  ];
  const milkChoices = [
    { name: 'Entera', price: 0 },
    { name: 'Deslactosada', price: 0 },
    { name: 'Avena', price: 0.4 },
    { name: 'Almendra', price: 0.4 },
  ];
  const products = [
    makeProduct(b, m, iso, {
      id: 'caf-cappuccino',
      section_id: 'sec-cafe-cafes',
      name: 'Cappuccino',
      description: 'Espresso doble con leche emulsionada y una capa densa de espuma.',
      price: 3.2,
      image_url: '/demo/cafe-cappuccino.jpg',
      badge: 'Popular',
      featured: true,
      prep_time: '4 min',
      position: 0,
      variants: [
        { name: 'Clásico', price: 3.2 },
        { name: 'Grande', price: 3.8 },
      ],
      options: [{ name: 'Tipo de leche', required: true, choices: milkChoices }],
    }),
    makeProduct(b, m, iso, {
      id: 'caf-espresso',
      section_id: 'sec-cafe-cafes',
      name: 'Espresso doble',
      description: 'Mezcla de la casa con notas de cacao, avellana y caramelo.',
      price: 2.4,
      image_url: '/demo/cafe-espresso.jpg',
      position: 1,
    }),
    makeProduct(b, m, iso, {
      id: 'caf-latte',
      section_id: 'sec-cafe-cafes',
      name: 'Latte de vainilla',
      description: 'Espresso, leche texturizada y sirope de vainilla de Madagascar.',
      price: 3.8,
      image_url: '/demo/cafe-latte.jpg',
      position: 2,
      options: [{ name: 'Tipo de leche', required: true, choices: milkChoices }],
      extras: [
        { name: 'Sirope extra', price: 0.5 },
        { name: 'Crema batida', price: 0.5 },
      ],
    }),
    makeProduct(b, m, iso, {
      id: 'caf-coldbrew',
      section_id: 'sec-cafe-cafes',
      name: 'Cold brew',
      description: 'Café de Etiopía extraído en frío durante 16 horas. Suave, dulce y sin amargor.',
      price: 4.2,
      image_url: '/demo/cafe-cold-brew.jpg',
      badge: 'Nuevo',
      featured: true,
      position: 3,
    }),
    makeProduct(b, m, iso, {
      id: 'caf-matcha',
      section_id: 'sec-cafe-cafes',
      name: 'Matcha latte helado',
      description: 'Matcha ceremonial batido a mano con leche fría y un toque de vainilla.',
      price: 4,
      image_url: '/demo/cafe-matcha.jpg',
      position: 4,
      options: [
        {
          name: 'Tipo de leche',
          required: true,
          choices: [
            { name: 'Entera', price: 0 },
            { name: 'Avena', price: 0.4 },
            { name: 'Almendra', price: 0.4 },
          ],
        },
      ],
    }),
    makeProduct(b, m, iso, {
      id: 'caf-tostada',
      section_id: 'sec-cafe-brunch',
      name: 'Tostada de huevo y tomate asado',
      description: 'Pan de masa madre, huevo a la plancha, tomate asado y aceite de oliva virgen extra.',
      price: 6.9,
      image_url: '/demo/breakfast.jpg',
      featured: true,
      prep_time: '10 min',
      position: 0,
      extras: [
        { name: 'Aguacate', price: 1.5 },
        { name: 'Pavo', price: 1.2 },
      ],
    }),
    makeProduct(b, m, iso, {
      id: 'caf-sandwich',
      section_id: 'sec-cafe-brunch',
      name: 'Sándwich tostado de pollo',
      description: 'Pan de molde dorado a la plancha con pollo, queso y salsa de la casa. Con alioli y mostaza.',
      price: 6.5,
      image_url: '/demo/sandwiches.jpg',
      prep_time: '8 min',
      position: 1,
      extras: [{ name: 'Papas rústicas', price: 2 }],
    }),
    makeProduct(b, m, iso, {
      id: 'caf-croissant',
      section_id: 'sec-cafe-dulces',
      name: 'Croissant de mantequilla',
      description: 'Hojaldrado fuera, tierno por dentro. Horneado cada mañana.',
      price: 2.8,
      image_url: '/demo/cafe-croissant.jpg',
      position: 0,
      extras: [
        { name: 'Mermelada casera', price: 0.6 },
        { name: 'Jamón y queso', price: 1.4 },
      ],
    }),
    makeProduct(b, m, iso, {
      id: 'caf-cheesecake',
      section_id: 'sec-cafe-dulces',
      name: 'Cheesecake de arándanos',
      description: 'Base de galleta, crema de queso y compota de arándanos.',
      price: 5.2,
      image_url: '/demo/cafe-cheesecake.jpg',
      badge: 'Popular',
      featured: true,
      position: 1,
    }),
    makeProduct(b, m, iso, {
      id: 'caf-brownie',
      section_id: 'sec-cafe-dulces',
      name: 'Brownie de chocolate',
      description: 'Brownie denso con nueces tostadas y sal marina.',
      price: 4.2,
      old_price: 4.8,
      image_url: '/demo/desserts.jpg',
      badge: 'Oferta',
      position: 2,
    }),
  ];
  const coupons = [makeCoupon('coupon-altura', b, 'ALTURA10', 10, iso)];
  const zones: ShippingZone[] = [
    { id: 'zone-caf-malasana', business_id: b, name: 'Malasaña y Chueca', cost: 1.8, min_order: 8, is_active: true },
    { id: 'zone-caf-chamberi', business_id: b, name: 'Chamberí', cost: 2.2, min_order: 10, is_active: true },
  ];
  const staff = [makeStaff('staff-cafe', b, 'encargado@cafealtura.demo', iso)];
  return { business, menu, sections, products, coupons, zones, staff };
}

/** Devuelve los 4 menús de ejemplo adicionales (además de Sabor Criollo). */
export function buildExtraDemos(opts: { ownerId: string; now?: Date }): DemoBundle[] {
  const iso = (opts.now ?? new Date()).toISOString();
  return [
    buildTaqueria(opts.ownerId, iso),
    buildPizzeria(opts.ownerId, iso),
    buildHeladeria(opts.ownerId, iso),
    buildCafe(opts.ownerId, iso),
  ];
}
