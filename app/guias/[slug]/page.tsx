import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';
import { ArticleLayout } from '@/components/article-layout';
import { GUIDE_FAQS, GUIDE_RELATED, GUIDE_HERO, GuideBody } from '@/components/guides/guide-content';
import { findGuide, articleJsonLd } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = findGuide(slug);
  if (!guide) return {};
  return {
    title: `${guide.title} — Qbite`,
    description: guide.description,
    alternates: { canonical: `/guias/${slug}` },
    openGraph: {
      title: guide.title,
      description: guide.description,
      type: 'article',
      url: `/guias/${slug}`,
    },
  };
}

export async function generateStaticParams() {
  const { GUIDES } = await import('@/lib/seo');
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = findGuide(slug);
  if (!guide) notFound();

  const faq = GUIDE_FAQS[slug] ?? [];
  const related = GUIDE_RELATED[slug] ?? [];
  const heroImage = GUIDE_HERO[slug] ?? '/demo/hero.jpg';
  const jsonLd = articleJsonLd({
    headline: guide.title,
    description: guide.description,
    path: `/guias/${slug}`,
    section: guide.category,
    datePublished: '2026-12-01',
    dateModified: '2026-12-30',
    faq,
  });

  return (
    <ArticleLayout
      category={guide.category}
      title={guide.title}
      description={guide.description}
      readingMinutes={guide.readingMinutes}
      heroImage={heroImage}
      related={related}
      faq={faq}
      jsonLd={jsonLd}
    >
      <GuideBody slug={slug} />
    </ArticleLayout>
  );
}
