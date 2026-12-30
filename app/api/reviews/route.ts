import { NextRequest, NextResponse } from 'next/server';
import { isLocalMode } from '@/lib/auth';
import { createServerSupabase } from '@/lib/supabase/server';
import { adminClient } from '@/lib/supabase/admin';
import { getStore } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function validRating(r: unknown): r is number {
  if (typeof r !== 'number' || !Number.isFinite(r)) return false;
  if (r < 0.5 || r > 5) return false;
  return Math.round(r * 2) === r * 2;
}

export async function GET() {
  try {
    if (isLocalMode()) {
      // Modo local: sin reviews persistentes.
      return NextResponse.json({ reviews: [] });
    }
    const admin = adminClient();
    const { data, error } = await admin
      .from('reviews')
      .select('id, user_id, business_id, rating, comment, featured, created_at, updated_at')
      .order('featured', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(30);
    if (error) throw error;
    return NextResponse.json({ reviews: data ?? [] });
  } catch (err) {
    console.error('[reviews] GET error', err);
    return NextResponse.json({ reviews: [] });
  }
}

export async function POST(req: NextRequest) {
  if (isLocalMode()) {
    return NextResponse.json({ ok: false, error: 'local_mode' }, { status: 400 });
  }
  try {
    const supabase = await createServerSupabase();
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const rating = body?.rating;
    const comment = typeof body?.comment === 'string' ? body.comment.trim().slice(0, 500) : null;

    if (!validRating(rating)) {
      return NextResponse.json({ ok: false, error: 'invalid_rating' }, { status: 400 });
    }

    const store = getStore();
    const business = await store.getBusinessForUser(user.id);

    const admin = adminClient();
    const { data, error } = await admin
      .from('reviews')
      .insert({
        user_id: user.id,
        business_id: business?.id ?? null,
        rating,
        comment: comment || null,
        featured: false,
      })
      .select('id, rating, comment, featured, created_at')
      .single();
    if (error) throw error;
    return NextResponse.json({ ok: true, review: data });
  } catch (err) {
    console.error('[reviews] POST error', err);
    return NextResponse.json({ ok: false, error: 'internal_error' }, { status: 500 });
  }
}
