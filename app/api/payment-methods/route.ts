import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/data';
import { verifyOrigin } from '@/lib/csrf';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!verifyOrigin(req)) return NextResponse.json({ ok: false, error: 'Origen no permitido.' }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  const store = getStore();
  const business = await store.getBusinessForUser(user.id);
  if (!business) return NextResponse.json({ ok: false, error: 'business_not_found' }, { status: 404 });

  const body = (await req.json().catch(() => null)) as {
    business_id?: string;
    method_type?: string;
    enabled?: boolean;
    discount_percent?: number;
    account_info?: Record<string, unknown>;
    display_order?: number;
  } | null;

  if (!body || !body.method_type) {
    return NextResponse.json({ ok: false, error: 'method_type requerido' }, { status: 400 });
  }

  try {
    const pm = await store.upsertPaymentMethod({
      business_id: business.id,
      method_type: body.method_type,
      enabled: body.enabled ?? false,
      discount_percent: body.discount_percent ?? 0,
      account_info: body.account_info ?? {},
      display_order: body.display_order ?? 0,
    });
    return NextResponse.json({ ok: true, paymentMethod: pm });
  } catch (err) {
    console.error('[payment-methods] upsert failed', err);
    return NextResponse.json({ ok: false, error: 'Error al guardar método de pago.' }, { status: 500 });
  }
}