import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/data';
import {
  createAllPaysCheckoutLink,
  getPaymentCheckoutUrl,
  getPaymentId,
  isDynamicCheckoutEnabled,
} from '@/lib/allpays';
import { planPrice } from '@/lib/plans';
import type { Billing, Plan } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PLANS: Plan[] = ['free', 'normal', 'premium'];
const BILLINGS: Billing[] = ['monthly', 'annual', 'once'];

/**
 * Crea una solicitud de pago y devuelve la URL de checkout de AllPays.
 *
 * Producción usa un link dinámico por compra (POST /v1/payments) cuyo
 * callback_url incluye ?ref=<payment_request_id>. AllPays conserva esos query
 * params y los reenvía firmados al webhook, así cada pago se atribuye sin
 * ambigüedad. Si la creación del link dinámico falla, se usa el link estático
 * configurado por plan como respaldo.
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

  const store = getStore();
  const business = await store.getBusinessForUser(user.id);
  if (!business) return NextResponse.json({ ok: false, error: 'business_not_found' }, { status: 404 });

  const staticCheckoutUrl = getPaymentCheckoutUrl(plan, billing);
  const staticPaymentId = getPaymentId(plan, billing);
  const dynamicEnabled = isDynamicCheckoutEnabled();
  if (!dynamicEnabled && (!staticCheckoutUrl || !staticPaymentId)) {
    return NextResponse.json({ ok: false, error: 'payment_not_configured' }, { status: 500 });
  }

  const requestId = crypto.randomUUID();
  let paymentId = staticPaymentId ?? '';
  let checkoutUrl = staticCheckoutUrl ?? '';
  let dynamic = false;

  if (dynamicEnabled) {
    try {
      const link = await createAllPaysCheckoutLink({ plan, billing, ref: requestId });
      await store.savePaymentLinkSecret(link.paymentId, link.secret);
      paymentId = link.paymentId;
      checkoutUrl = link.hostedPaymentUrl;
      dynamic = true;
    } catch (err) {
      console.error('[checkout] no se pudo crear el link dinámico; se intenta el link estático', err);
    }
  }

  if (!dynamic) {
    if (!staticCheckoutUrl || !staticPaymentId) {
      return NextResponse.json({ ok: false, error: 'payment_not_configured' }, { status: 500 });
    }
    const url = new URL(staticCheckoutUrl);
    url.searchParams.set('ref', requestId);
    checkoutUrl = url.toString();
    paymentId = staticPaymentId;
  }

  try {
    await store.createPaymentRequest({
      id: requestId,
      business_id: business.id,
      plan,
      billing,
      amount: planPrice(plan, billing),
      currency: 'USD',
      provider: 'allpays',
      provider_payment_id: paymentId,
      pay_request_hash: null,
      hosted_payment_url: checkoutUrl,
      status: 'pending',
    });

    return NextResponse.json({ ok: true, url: checkoutUrl, paymentRequestId: requestId, dynamic });
  } catch (err) {
    console.error('[checkout] create request failed', err);
    return NextResponse.json({ ok: false, error: 'request_failed' }, { status: 500 });
  }
}
