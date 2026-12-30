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
    enabled?: boolean;
    options?: number[];
    custom_allowed?: boolean;
    label?: string;
  } | null;

  try {
    const ts = await store.upsertTipSettings({
      business_id: business.id,
      enabled: body?.enabled ?? false,
      options: body?.options ?? [0, 5, 10, 15, 20],
      custom_allowed: body?.custom_allowed ?? true,
      label: body?.label ?? '¿Deseas dejar propina?',
    });
    return NextResponse.json({ ok: true, tipSettings: ts });
  } catch (err) {
    console.error('[tip-settings] upsert failed', err);
    return NextResponse.json({ ok: false, error: 'Error al guardar configuración de propina.' }, { status: 500 });
  }
}

export async function GET(_req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  const store = getStore();
  const business = await store.getBusinessForUser(user.id);
  if (!business) return NextResponse.json({ ok: false, error: 'business_not_found' }, { status: 404 });

  const ts = await store.getTipSettings(business.id);
  return NextResponse.json({ ok: true, tipSettings: ts });
}