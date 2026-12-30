import { NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { isLocalMode } from '@/lib/auth';
import { createServerSupabase } from '@/lib/supabase/server';
import { captureReferral } from '@/lib/referrals';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Callback del magic link de Supabase Auth. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const next = sanitizeNext(url.searchParams.get('next'));
  if (isLocalMode()) return NextResponse.redirect(new URL(next, url.origin));

  const code = url.searchParams.get('code');
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type') as EmailOtpType | null;

  try {
    const supabase = await createServerSupabase();
    let userId: string | null = null;
    if (code) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) throw error;
      userId = data.user?.id ?? null;
    } else if (tokenHash && type) {
      const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
      if (error) throw error;
      userId = data.user?.id ?? null;
    } else {
      return NextResponse.redirect(new URL('/login?error=auth', url.origin));
    }

    try {
      const cookieStore = await cookies();
      const refCode = cookieStore.get('qbite_ref')?.value || url.searchParams.get('ref');
      if (refCode && userId) {
        await captureReferral(refCode, userId);
      }
      cookieStore.delete('qbite_ref');
    } catch (refErr) {
      console.error('[auth/callback] referral capture failed', refErr);
    }

    return NextResponse.redirect(new URL(next, url.origin));
  } catch (err) {
    console.error('[auth/callback] failed', err);
  }
  return NextResponse.redirect(new URL('/login?error=auth', url.origin));
}

function sanitizeNext(next: string | null) {
  if (!next || !next.startsWith('/') || next.startsWith('//')) return '/dashboard';
  return next;
}