import { NextRequest, NextResponse } from 'next/server';
import { getStore } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALLOWED = new Set(['menu_view', 'whatsapp_click']);

/** Tracking público y anónimo de visitas al menú (para analíticas Premium). */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { slug?: string; event?: string } | null;
  const slug = body?.slug?.toLowerCase();
  const event = body?.event;
  if (!slug || !event || !ALLOWED.has(event)) return new NextResponse(null, { status: 204 });

  try {
    const store = getStore();
    const business = await store.getBusinessBySlug(slug);
    if (business && business.published) {
      await store.trackEvent(business.id, event, { source: 'public_menu' });
    }
  } catch (err) {
    console.error('[analytics] track failed', err);
  }
  return new NextResponse(null, { status: 204 });
}
