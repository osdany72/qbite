import 'server-only';
import { isSupabaseConfigured } from './env';
import { adminClient } from './supabase/admin';

function genCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'QB';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export async function getOrCreateReferralCode(userId: string): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const admin = adminClient();
    const { data: existing } = await admin
      .from('referral_codes')
      .select('code')
      .eq('user_id', userId)
      .maybeSingle();
    if (existing?.code) return existing.code as string;
    // generar único
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = genCode();
      const { error } = await admin.from('referral_codes').insert({ user_id: userId, code });
      if (!error) return code;
      if (!/duplicate|unique/i.test(error.message)) throw error;
    }
    return null;
  } catch (err) {
    console.error('[referrals] getOrCreateReferralCode', err);
    return null;
  }
}

export async function captureReferral(refCode: string, referredUserId: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const code = refCode.trim().toUpperCase();
  if (!code) return;
  try {
    const admin = adminClient();
    const { data: rc } = await admin
      .from('referral_codes')
      .select('user_id')
      .eq('code', code)
      .maybeSingle();
    if (!rc?.user_id || rc.user_id === referredUserId) return;
    await admin.from('referrals').insert({
      referrer_id: rc.user_id,
      referred_id: referredUserId,
      code,
      status: 'pending',
    });
  } catch (err) {
    // unique violation = ya capturado; ignorar
    const msg = (err as { message?: string })?.message ?? '';
    if (!/duplicate|unique/i.test(msg)) console.error('[referrals] captureReferral', err);
  }
}

export async function getReferralStats(userId: string): Promise<{ code: string | null; count: number; credited: number }> {
  if (!isSupabaseConfigured()) return { code: null, count: 0, credited: 0 };
  try {
    const admin = adminClient();
    const code = await getOrCreateReferralCode(userId);
    const { data } = await admin
      .from('referrals')
      .select('status')
      .eq('referrer_id', userId);
    const rows = data ?? [];
    return {
      code,
      count: rows.length,
      credited: rows.filter((r: { status: string }) => r.status === 'credited').length,
    };
  } catch (err) {
    console.error('[referrals] getReferralStats', err);
    return { code: null, count: 0, credited: 0 };
  }
}

export async function creditReferralIfNeeded(referredUserId: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const admin = adminClient();
    const { data: ref } = await admin
      .from('referrals')
      .select('id, referrer_id, status')
      .eq('referred_id', referredUserId)
      .eq('status', 'pending')
      .maybeSingle();
    if (!ref) return;
    // extender plan del referidor en 30 días si tiene negocio
    const { data: biz } = await admin
      .from('businesses')
      .select('id, plan, plan_expires_at')
      .eq('owner_id', ref.referrer_id)
      .maybeSingle();
    if (biz) {
      const base = biz.plan_expires_at ? new Date(biz.plan_expires_at) : new Date();
      const now = new Date();
      const start = base > now ? base : now;
      const next = new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000);
      await admin
        .from('businesses')
        .update({ plan_expires_at: next.toISOString() })
        .eq('id', biz.id);
    }
    await admin.from('referrals').update({ status: 'credited' }).eq('id', ref.id);
  } catch (err) {
    console.error('[referrals] creditReferralIfNeeded', err);
  }
}
