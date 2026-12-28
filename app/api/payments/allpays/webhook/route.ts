import { NextRequest, NextResponse } from 'next/server';
import { getStore } from '@/lib/data';
import { processAllPaysWebhook } from '@/lib/payments';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Webhook de AllPays.
 * AllPays llama por GET con query: ?payment_id=...&pay_request_hash=...&status=...
 * y firma en el header X-AllPays-Signature. También aceptamos POST por robustez.
 */
async function handle(req: NextRequest) {
  const url = new URL(req.url);
  const headerName = (process.env.ALLPAYS_SIGNATURE_HEADER || 'X-AllPays-Signature').toLowerCase();
  const timestampHeader = (process.env.ALLPAYS_TIMESTAMP_HEADER || 'X-AllPays-Timestamp').toLowerCase();
  const signature = req.headers.get(headerName) ?? req.headers.get('x-allpays-signature');
  const timestamp = req.headers.get(timestampHeader) ?? req.headers.get('x-allpays-timestamp');
  let rawBody = '';
  let params = url.searchParams;

  if (req.method === 'POST') {
    rawBody = await req.text().catch(() => '');
    const contentType = req.headers.get('content-type') ?? '';
    if (contentType.includes('application/x-www-form-urlencoded')) {
      const merged = new URLSearchParams(url.search);
      for (const [k, v] of new URLSearchParams(rawBody)) merged.set(k, v);
      params = merged;
    }
  }

  try {
    const result = await processAllPaysWebhook(getStore(), {
      params,
      rawQuery: url.search ? url.search.slice(1) : '',
      rawBody,
      signature,
      timestamp,
    });
    return NextResponse.json(result.body, { status: result.status });
  } catch (err) {
    console.error('[allpays] webhook error', err);
    return NextResponse.json({ ok: false, error: 'internal_error' }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
