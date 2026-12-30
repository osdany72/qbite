import type { MetadataRoute } from 'next';
import { DEMO_SHOWCASE } from '@/lib/data/demo-catalog';
import { appUrl } from '@/lib/env';
import { GUIDES, SEO_PAGES, TOOLS } from '@/lib/seo';

// Se genera en cada petición para usar la URL pública real del entorno.
export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = appUrl();
  const now = new Date();

  const staticPages: Array<{ path: string; priority: number; changeFrequency: 'weekly' | 'monthly' }> = [
    { path: '/', priority: 1, changeFrequency: 'weekly' },
    { path: '/demos', priority: 0.9, changeFrequency: 'weekly' },
    { path: '/guias', priority: 0.85, changeFrequency: 'weekly' },
    ...GUIDES.map((g) => ({ path: `/guias/${g.slug}`, priority: 0.75, changeFrequency: 'monthly' as const })),
    { path: '/herramientas', priority: 0.85, changeFrequency: 'weekly' },
    ...TOOLS.map((t) => ({ path: t.path, priority: 0.8, changeFrequency: 'monthly' as const })),
    ...SEO_PAGES.map((page) => ({ path: page.path, priority: 0.8, changeFrequency: 'monthly' as const })),
    { path: '/legal/terminos', priority: 0.2, changeFrequency: 'monthly' },
    { path: '/legal/privacidad', priority: 0.2, changeFrequency: 'monthly' },
  ];

  return [
    ...staticPages.map((page) => ({
      url: `${base}${page.path === '/' ? '' : page.path}`,
      lastModified: now,
      changeFrequency: page.changeFrequency,
      priority: page.priority,
    })),
    ...DEMO_SHOWCASE.map((demo) => ({
      url: `${base}/m/${demo.slug}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
  ];
}
