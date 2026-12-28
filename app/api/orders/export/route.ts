import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/data';
import { buildOrdersCsv } from '@/lib/csv';
import { can, effectivePlan, historyDays } from '@/lib/plans';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Exporta pedidos a CSV. Función del plan Normal (90 días) y Premium (ilimitado). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  const store = getStore();
  const business = await store.getBusinessForUser(user.id);
  if (!business) return NextResponse.json({ ok: false, error: 'business_not_found' }, { status: 404 });

  const plan = effectivePlan(business);
  if (!can('csv_export', plan)) {
    return NextResponse.json({ ok: false, error: 'upgrade_required' }, { status: 403 });
  }

  const days = historyDays(plan);
  let sinceIso: string | null = null;
  if (days !== null) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    sinceIso = d.toISOString();
  }

  try {
    const orders = await store.listOrders(business.id, { sinceIso });
    const csv = buildOrdersCsv(orders);
    const fileName = `pedidos-qbite-${new Date().toISOString().slice(0, 10)}.csv`;
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('[orders] export failed', err);
    return NextResponse.json({ ok: false, error: 'export_failed' }, { status: 500 });
  }
}
