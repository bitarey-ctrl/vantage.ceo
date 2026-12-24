import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createCheckout, isBillingPlan, polarConfigured } from '@/lib/billing/polar';

// GET /api/billing/checkout?plan=starter|monthly|annual
// Sends the visitor to a Polar checkout. Signed-in users are linked by account id;
// anyone else pays with their email and is matched to their account by that email.
export async function GET(request: NextRequest) {
  const plan = request.nextUrl.searchParams.get('plan') ?? 'starter';
  const origin = request.nextUrl.origin;
  if (!isBillingPlan(plan)) return NextResponse.redirect(`${origin}/pricing`, 303);
  if (!polarConfigured()) return NextResponse.redirect(`${origin}/book`, 303);

  let userId: string | undefined;
  let email: string | null = null;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    userId = user?.id;
    email = user?.email ?? null;
  } catch { /* not signed in */ }

  try {
    const checkout = await createCheckout({ plan, origin, userId, email });
    return NextResponse.redirect(checkout.url, 303);
  } catch (err) {
    console.error('[billing/checkout]', err);
    return NextResponse.redirect(`${origin}/pricing?checkout=unavailable`, 303);
  }
}
