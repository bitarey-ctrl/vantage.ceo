import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createPortalSession, polarConfigured } from '@/lib/billing/polar';

// GET /api/billing/portal — opens the Polar customer portal (invoices, card, cancel).
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(`${origin}/login`, 303);
  if (!polarConfigured()) return NextResponse.redirect(`${origin}/app`, 303);
  try {
    const session = await createPortalSession(user.id);
    return NextResponse.redirect(session.customer_portal_url, 303);
  } catch (err) {
    console.error('[billing/portal]', err);
    // Customers who paid before signing in are not linked by id yet; Polar's portal accepts their email.
    return NextResponse.redirect('https://polar.sh/vantageceo/portal', 303);
  }
}
