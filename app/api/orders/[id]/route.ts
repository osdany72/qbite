import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/data';
import { effectivePlan } from '@/lib/plans';
import type { OrderStatus } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const STATUSES: OrderStatus[] = ['pending', 'paid', 'preparing', 'ready', 'cancelled'];

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  const store = getStore();
  const business = await store.getBusinessForUser(user.id);
  if (!business) return NextResponse.json({ ok: false, error: 'business_not_found' }, { status: 404 });
  if (effectivePlan(business) === 'free') {
    return NextResponse.json({ ok: false, error: 'upgrade_required' }, { status: 403 });
  }

  const { id } = await ctx.params;
  const body = (await req.json().catch(() => null)) as { status?: string } | null;
  const status = body?.status as OrderStatus | undefined;
  if (!status || !STATUSES.includes(status)) {
    return NextResponse.json({ ok: false, error: 'invalid_status' }, { status: 400 });
  }

  try {
    const updated = await store.updateOrderStatus(business.id, id, status);
    if (!updated) return NextResponse.json({ ok: false, error: 'not_found' }, { status: 404 });
    return NextResponse.json({ ok: true, id, status });
  } catch (err) {
    console.error('[orders] update failed', err);
    return NextResponse.json({ ok: false, error: 'update_failed' }, { status: 500 });
  }
}
