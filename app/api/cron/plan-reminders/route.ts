import { NextRequest, NextResponse } from 'next/server';
import { getStore } from '@/lib/data';
import { sendEmail } from '@/lib/email';
import { appUrl, isSupabaseConfigured, hasServiceRole } from '@/lib/env';
import { runPlanReminders } from '@/lib/reminders';
import { DEMO_EMAIL } from '@/lib/auth';
import { adminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Cron diario (Cloudflare Cron Trigger, ver wrangler.jsonc + custom-worker.ts):
 * avisa a 7, 3 y 1 día del vencimiento del plan y degrada a Free el día del
 * vencimiento. Protegido con CRON_SECRET (el scheduled handler lo envía como
 * Bearer; también puede invocarse manualmente con la misma cabecera).
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get('authorization') ?? '';
  if (secret) {
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
    }
  } else {
    const local = !(isSupabaseConfigured() && hasServiceRole());
    if (!local) {
      return NextResponse.json(
        { ok: false, error: 'cron_not_configured', hint: 'Configura CRON_SECRET como secret del Worker' },
        { status: 503 }
      );
    }
  }

  const local = !(isSupabaseConfigured() && hasServiceRole());
  const resolveEmail = async (ownerId: string): Promise<string | null> => {
    if (local) return DEMO_EMAIL;
    try {
      const { data, error } = await adminClient().auth.admin.getUserById(ownerId);
      if (error) return null;
      return data.user?.email ?? null;
    } catch {
      return null;
    }
  };

  try {
    const result = await runPlanReminders({
      store: getStore(),
      sendEmail,
      resolveEmail,
      appUrl: appUrl(),
    });
    console.info('[cron] plan reminders', JSON.stringify({ scanned: result.scanned, outcomes: result.outcomes }));
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error('[cron] plan reminders failed', err);
    return NextResponse.json({ ok: false, error: 'cron_failed' }, { status: 500 });
  }
}
