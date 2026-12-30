import { NextRequest, NextResponse } from 'next/server';
import { getStore } from '@/lib/data';
import { verifyOrigin } from '@/lib/csrf';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALLOWED = new Set(['menu_view', 'whatsapp_click']);

// Rate limiting simple en memoria (por IP, 60 req/min).
const rateMap = new Map<string, { count: number; reset: number }>();
function checkRate(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.reset) {
    rateMap.set(ip, { count: 1, reset: now + 60_000 });
    return true;
  }
  if (entry.count >= 60) return false;
  entry.count++;
  return true;
}

/** Tracking público y anónimo de visitas al menú (para analíticas Premium). */
export async function POST(req: NextRequest) {
  if (!verifyOrigin(req)) return new NextResponse(null, { status: 403 });
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!checkRate(ip)) return new NextResponse(null, { status: 429 });

  const body = (await req.json().catch(() => null)) as { slug?: string; event?: string; visitorId?: string } | null;
  const slug = body?.slug?.toLowerCase()?.slice(0, 60);
  const event = body?.event;
  if (!slug || !event || !ALLOWED.has(event)) return new NextResponse(null, { status: 204 });

  try {
    const store = getStore();
    const business = await store.getBusinessBySlug(slug);
    if (business && business.published) {
      const visitorId = typeof body?.visitorId === 'string' ? body.visitorId.slice(0, 64) : undefined;
      await store.trackEvent(business.id, event, { source: 'public_menu', ...(visitorId ? { visitorId } : {}) });
    }
  } catch (err) {
    console.error('[analytics] track failed', err);
  }
  return new NextResponse(null, { status: 204 });
}
