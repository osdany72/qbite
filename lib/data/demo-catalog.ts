export type DemoThemeId = 'clasico' | 'oscuro' | 'elegante' | 'minimal' | 'brasas';

/**
 * Catálogo público de menús de ejemplo. Lo usan la landing (sección "Menús de
 * ejemplo"), la página /demos y la cabecera del menú público (portada propia
 * por demo, sin reutilizar la foto de un producto).
 *
 * Los datos completos de cada negocio viven en `seed.ts` (Sabor Criollo) y
 * `extra-demos.ts` (Taquería, Pizzería, Heladería y Café).
 */
export interface DemoShowcaseEntry {
  slug: string;
  name: string;
  category: string;
  city: string;
  country: string;
  theme: DemoThemeId;
  themeLabel: string;
  tagline: string;
  cover: string;
  /** Color de acento solo para detalles decorativos en la landing. */
  accent: string;
  coupon: { code: string; label: string } | null;
  highlights: string[];
}

export const DEMO_SHOWCASE: DemoShowcaseEntry[] = [
  {
    slug: 'demo',
    name: 'Sabor Criollo',
    category: 'Restaurante criollo',
    city: 'La Habana',
    country: 'Cuba',
    theme: 'clasico',
    themeLabel: 'Clásico',
    tagline: 'Hamburguesas, pizzas y antojos con sabor de casa.',
    cover: '/demo/hero.jpg',
    accent: '#C93C16',
    coupon: { code: 'BIENVENIDO', label: '10% de descuento' },
    highlights: ['Hamburguesas', 'Pizzas', 'Antojos'],
  },
  {
    slug: 'taqueria-el-fuego',
    name: 'Taquería El Fuego',
    category: 'Taquería',
    city: 'Ciudad de México',
    country: 'México',
    theme: 'brasas',
    themeLabel: 'Brasas',
    tagline: 'Tacos al pastor, arrachera y aguas frescas hasta medianoche.',
    cover: '/demo/covers/taqueria.jpg',
    accent: '#FF7A33',
    coupon: { code: 'FUEGO15', label: '15% de descuento' },
    highlights: ['Tacos al pastor', 'Churros', 'Margaritas'],
  },
  {
    slug: 'pizzeria-bella-napoli',
    name: 'Pizzería Bella Napoli',
    category: 'Pizzería artesanal',
    city: 'Buenos Aires',
    country: 'Argentina',
    theme: 'elegante',
    themeLabel: 'Elegante',
    tagline: 'Masa madre, horno a la piedra y recetas de familia.',
    cover: '/demo/covers/pizzeria.jpg',
    accent: '#7B1E2B',
    coupon: { code: 'NAPOLI10', label: '10% de descuento' },
    highlights: ['Pizzas a la piedra', 'Lasaña', 'Tiramisú'],
  },
  {
    slug: 'heladeria-polar',
    name: 'Heladería Polar',
    category: 'Heladería artesanal',
    city: 'Santiago',
    country: 'Chile',
    theme: 'minimal',
    themeLabel: 'Minimal',
    tagline: 'Helados batidos cada mañana y malteadas para compartir.',
    cover: '/demo/covers/heladeria.jpg',
    accent: '#C2255C',
    coupon: { code: 'POLAR15', label: '15% de descuento' },
    highlights: ['Conos artesanales', 'Malteadas', 'Brownie tibio'],
  },
  {
    slug: 'cafe-altura',
    name: 'Café Altura',
    category: 'Cafetería de especialidad',
    city: 'Madrid',
    country: 'España',
    theme: 'oscuro',
    themeLabel: 'Oscuro',
    tagline: 'Café de especialidad, brunch y repostería recién horneada.',
    cover: '/demo/covers/cafe.jpg',
    accent: '#E8B25C',
    coupon: { code: 'ALTURA10', label: '10% de descuento' },
    highlights: ['Cappuccino', 'Cold brew', 'Cheesecake'],
  },
];

const BY_SLUG = new Map(DEMO_SHOWCASE.map((d) => [d.slug, d]));

export function getDemoShowcase(slug: string): DemoShowcaseEntry | null {
  return BY_SLUG.get(slug) ?? null;
}

export function getDemoCover(slug: string): string | null {
  return BY_SLUG.get(slug)?.cover ?? null;
}
