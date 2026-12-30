import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/data';
import { createOrderFromPublic } from '@/lib/orders-server';
import { effectivePlan, historyDays } from '@/lib/plans';
import type { CreateOrderInput } from '@/lib/types';
import { verifyOrigin } from '@/lib/csrf';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Rate limiting simple en memoria (por IP, 30 req/min para POST).
const rateMap = new Map<string, { count: number; reset: number }>();
function checkRate(ip: string, limit = 30): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.reset) {
    rateMap.set(ip, { count: 1, reset: now + 60_000 });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count++;
  return true;
}

function historySince(business: Parameters<typeof effectivePlan>[0], plan: ReturnType<typeof effectivePlan>) {
  const days = historyDays(plan);
  if (days === null) return null;
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

/** Lista de pedidos del negocio (panel). Requiere plan Normal o Premium vigente. */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  const store = getStore();
  const business = await store.getBusinessForUser(user.id);
  if (!business) return NextResponse.json({ ok: false, error: 'business_not_found' }, { status: 404 });

  const plan = effectivePlan(business);
  if (plan === 'free') {
    return NextResponse.json({ ok: false, error: 'upgrade_required' }, { status: 403 });
  }

  const sinceParam = req.nextUrl.searchParams.get('since');
  const cutoff = historySince(business, plan);
  let since = cutoff;
  if (sinceParam && (!since || sinceParam > since)) since = sinceParam;

  try {
    const orders = await store.listOrders(business.id, { sinceIso: since });
    return NextResponse.json({ ok: true, orders, plan, serverTime: new Date().toISOString() });
  } catch (err) {
    console.error('[orders] list failed', err);
    return NextResponse.json({ ok: false, error: 'list_failed' }, { status: 500 });
  }
}

/** Crear pedido desde el menú público. Público (sin sesión), valida todo en el servidor. */
export async function POST(req: NextRequest) {
  if (!verifyOrigin(req)) return NextResponse.json({ ok: false, error: 'Origen no permitido.' }, { status: 403 });
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!checkRate(ip, 20)) return NextResponse.json({ ok: false, error: 'Demasiadas solicitudes. Espera un momento.' }, { status: 429 });

  const body = (await req.json().catch(() => null)) as CreateOrderInput | null;
  if (!body) return NextResponse.json({ ok: false, error: 'Revisa los datos de tu pedido.' }, { status: 400 });

  try {
    const result = await createOrderFromPublic(getStore(), body);
    if (!result.ok) {
      return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
    }
    return NextResponse.json(
      {
        ok: true,
        orderId: result.order.id,
        whatsappUrl: result.whatsappUrl,
        total: result.order.total,
        currency: result.order.currency,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[orders] create failed', err);
    return NextResponse.json({ ok: false, error: 'No pudimos guardar tu pedido. Inténtalo de nuevo.' }, { status: 500 });
  }
}
