import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/data';
import { getPaymentCheckoutUrl, getPaymentId } from '@/lib/allpays';
import { planPrice } from '@/lib/plans';
import type { Billing, Plan } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PLANS: Plan[] = ['free', 'normal', 'premium'];
const BILLINGS: Billing[] = ['monthly', 'annual', 'once'];

/**
 * Crea una solicitud de pago y devuelve la URL de AllPays con ?ref=<payment_request_id>.
 * El webhook usa ese ref (o el historial de la solicitud) para saber a quién acreditar el plan.
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { plan?: string; billing?: string } | null;
  const plan = body?.plan as Plan;
  const billing = body?.billing as Billing;
  if (!PLANS.includes(plan) || plan === 'free') {
    return NextResponse.json({ ok: false, error: 'invalid_plan' }, { status: 400 });
  }
  if (!BILLINGS.includes(billing)) {
    return NextResponse.json({ ok: false, error: 'invalid_billing' }, { status: 400 });
  }

  const checkoutUrl = getPaymentCheckoutUrl(plan, billing);
  const paymentId = getPaymentId(plan, billing);
  if (!checkoutUrl || !paymentId) {
    return NextResponse.json({ ok: false, error: 'payment_not_configured' }, { status: 500 });
  }

  const store = getStore();
  const business = await store.getBusinessForUser(user.id);
  if (!business) return NextResponse.json({ ok: false, error: 'business_not_found' }, { status: 404 });

  const amount = planPrice(plan, billing);
  try {
    const request = await store.createPaymentRequest({
      business_id: business.id,
      plan,
      billing,
      amount,
      currency: 'USD',
      provider: 'allpays',
      provider_payment_id: paymentId,
      pay_request_hash: null,
      hosted_payment_url: checkoutUrl,
      status: 'pending',
    });

    const url = new URL(checkoutUrl);
    url.searchParams.set('ref', request.id);
    await store.updatePaymentRequest(request.id, { hosted_payment_url: url.toString() });

    return NextResponse.json({ ok: true, url: url.toString(), paymentRequestId: request.id });
  } catch (err) {
    console.error('[checkout] create request failed', err);
    return NextResponse.json({ ok: false, error: 'request_failed' }, { status: 500 });
  }
}
