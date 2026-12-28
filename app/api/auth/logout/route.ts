import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { DEMO_COOKIE, isLocalMode } from '@/lib/auth';
import { createServerSupabase } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Cierre de sesión (form POST) → redirige a la portada. */
export async function POST(req: Request) {
  try {
    if (isLocalMode()) {
      const cookieStore = await cookies();
      cookieStore.delete(DEMO_COOKIE);
    } else {
      const supabase = await createServerSupabase();
      await supabase.auth.signOut();
    }
  } catch (err) {
    console.error('[logout] failed', err);
  }
  return NextResponse.redirect(new URL('/', new URL(req.url).origin), { status: 303 });
}
