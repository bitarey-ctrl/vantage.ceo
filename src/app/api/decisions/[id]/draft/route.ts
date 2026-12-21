import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { canAccess, getPlanAccess, type Plan } from '@/lib/plan';
import { draftDecision, type DraftInput } from '@/lib/decisions/draft';

export const maxDuration = 60;
const headers = { 'Cache-Control': 'no-store' };
const json = (value: unknown, status = 200) => NextResponse.json(value, { status, headers });
const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

type Option = { title?: string; description?: string; comparisonChoice?: { why?: string } };
type Rule = { category?: unknown; text?: unknown };

/** Advisor's first draft for one open decision. Reads only the caller's own records; saves nothing. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!isUuid(id)) return json({ error: 'Decision not found.' }, 404);
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return json({ error: 'Sign in again to continue.' }, 401);

    const { data: profile } = await supabase.from('profiles').select('company_name, plan, trial_ends_at, business_model').eq('id', user.id).maybeSingle();
    const access = getPlanAccess((profile?.plan ?? 'trial') as Plan, profile?.trial_ends_at ?? null);
    if (!canAccess('ai_chat', access)) return json({ error: 'Your current plan does not include Advisor.' }, 403);

    const { data: decision } = await supabase.from('decisions').select('id, title, description, deadline, status, source, source_id').eq('id', id).eq('profile_id', user.id).maybeSingle();
    if (!decision) return json({ error: 'Decision not found.' }, 404);
    if (decision.status !== 'open') return json({ error: 'This choice is already recorded. Reconsider it in a new decision.' }, 409);

    const [contextRes, signalRes, pastRes] = await Promise.all([
      supabase.from('ceo_context').select('*').eq('profile_id', user.id).maybeSingle(),
      decision.source === 'signal' && decision.source_id
        ? supabase.from('signals').select('title, category, what_happened, why_it_matters, source').eq('id', decision.source_id).maybeSingle()
        : Promise.resolve({ data: null }),
      supabase.from('decisions').select('title, rationale, actual_outcome, alternatives_considered').eq('profile_id', user.id).eq('status', 'decided').neq('id', id).order('updated_at', { ascending: false }).limit(5),
    ]);
    const c = (contextRes.data ?? {}) as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === 'string' ? v : null);
    const rules = (Array.isArray(c.decision_rules) ? (c.decision_rules as Rule[]) : [])
      .filter((r) => typeof r?.text === 'string' && r.text.trim())
      .map((r) => ({ category: String(r.category ?? ''), text: String(r.text).trim() }));
    const s = signalRes.data as { title: string; category: string | null; what_happened: string | null; why_it_matters: string | null; source: string | null } | null;

    const input: DraftInput = {
      decision: { title: decision.title, description: decision.description, deadline: decision.deadline },
      company: {
        name: profile?.company_name ?? null, product: str(c.product_description), customers: str(c.target_customer),
        focus: str(c.top_priority_other) || str(c.top_priority), revenueModel: str(c.revenue_model) || (profile?.business_model ?? null), extra: str(c.additional_context),
      },
      rules,
      signal: s ? { title: s.title, category: s.category, whatHappened: s.what_happened, whyItMatters: s.why_it_matters, source: s.source } : null,
      past: (pastRes.data ?? []).map((p) => {
        const chosen = (Array.isArray(p.alternatives_considered) ? (p.alternatives_considered as Option[]) : []).find((o) => o?.comparisonChoice);
        return { title: p.title, chosen: chosen ? chosen.title || chosen.description || null : null, why: p.rationale, outcome: p.actual_outcome };
      }),
    };

    const draft = await draftDecision(input);
    return json({ draft, basis: { rules: rules.length, signal: Boolean(s), past: input.past.length } });
  } catch (error) {
    console.error('[POST /api/decisions/[id]/draft]', error instanceof Error ? error.message : 'Unknown error');
    return json({ error: 'Advisor could not draft this right now. Try again in a minute.' }, 502);
  }
}
