import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { DEMO_COOKIE, isLocalMode } from '@/lib/auth';
import { appUrl } from '@/lib/env';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Entrada al panel en modo local/demo (solo cuando Supabase no está configurado). */
export async function POST() {
  if (!isLocalMode()) {
    return NextResponse.json({ ok: false, error: 'demo_disabled' }, { status: 404 });
  }
  const cookieStore = await cookies();
  cookieStore.set(DEMO_COOKIE, '1', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && appUrl().startsWith('https://'),
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
  return NextResponse.json({ ok: true });
}
