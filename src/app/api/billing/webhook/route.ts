import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { planForProduct, verifyWebhook } from '@/lib/billing/polar';

// POST /api/billing/webhook — Polar sends order and subscription events here.
// Every verified event is logged in billing_events; the payer's profile gets its billing state.

type Customer = { id?: string; external_id?: string | null; email?: string | null };
type Data = {
  id?: string; status?: string; product_id?: string; subscription_id?: string | null;
  current_period_end?: string | null; cancel_at_period_end?: boolean;
  total_amount?: number; amount?: number; customer?: Customer; customer_id?: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  const secret = process.env.POLAR_WEBHOOK_SECRET ?? '';
  const raw = await request.text();
  if (!secret || !verifyWebhook(raw, request.headers, secret)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 403 });
  }

  let event: { type?: string; data?: Data };
  try { event = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Bad payload' }, { status: 400 }); }
  const type = event.type ?? 'unknown';
  const data = event.data ?? {};
  const customer = data.customer ?? {};
  const plan = planForProduct(data.product_id);
  const admin = await createAdminClient();

  // Find the account: by the id we passed at checkout, else by the email they paid with.
  let profileId: string | null = null;
  if (customer.external_id && UUID.test(customer.external_id)) {
    const { data: p } = await admin.from('profiles').select('id').eq('id', customer.external_id).maybeSingle();
    profileId = p?.id ?? null;
  }
  if (!profileId && customer.email) {
    const { data: p } = await admin.from('profiles').select('id').ilike('email', customer.email).limit(1).maybeSingle();
    profileId = p?.id ?? null;
  }

  const eventId = request.headers.get('webhook-id') ?? `${type}:${data.id ?? Date.now()}`;
  const { error: logError } = await admin.from('billing_events').upsert({
    id: eventId, type, profile_id: profileId, customer_email: customer.email ?? null, product: plan,
    amount: data.total_amount ?? data.amount ?? null, payload: event,
  }, { onConflict: 'id', ignoreDuplicates: true });
  if (logError) console.error('[billing/webhook] log', logError.message);

  if (!profileId) return NextResponse.json({ ok: true, matched: false });

  const now = new Date();
  const update: Record<string, unknown> = { polar_customer_id: customer.id ?? data.customer_id ?? null };

  if (type === 'order.paid') {
    update.paid_at = now.toISOString();
    update.plan = 'pro';
    if (plan) update.billing_product = plan;
    if (plan === 'starter') {
      update.billing_status = 'paid';
      update.billing_period_end = new Date(now.getTime() + 30 * 86400000).toISOString();
    } else {
      update.billing_status = 'active';
    }
    if (data.subscription_id) update.polar_subscription_id = data.subscription_id;
  } else if (type === 'order.refunded') {
    update.billing_status = 'refunded';
  } else if (type.startsWith('subscription.')) {
    update.polar_subscription_id = data.id ?? null;
    if (plan) update.billing_product = plan;
    update.billing_status = type === 'subscription.revoked' ? 'revoked' : (data.status ?? null);
    update.billing_period_end = data.current_period_end ?? null;
    update.billing_cancel_at_period_end = Boolean(data.cancel_at_period_end);
    if (data.status === 'active') update.plan = 'pro';
  } else {
    return NextResponse.json({ ok: true, ignored: type });
  }

  const { error } = await admin.from('profiles').update(update).eq('id', profileId);
  if (error) {
    console.error('[billing/webhook] update', error.message);
    // 500 makes Polar retry, which is what we want if the migration hasn't been run yet.
    return NextResponse.json({ error: 'Could not save billing state' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
