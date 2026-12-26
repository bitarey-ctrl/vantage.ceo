import { normaliseCompanyContext } from "@/lib/company-context/context";
import { NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { canAccess, getPlanAccess, type Plan } from '@/lib/plan';
import { callClaude } from '@/lib/ai/claude';
import { EVENTS, logEvent } from '@/lib/analytics/log-event';
import { workspaceSupport, scenarioResult } from '@/lib/workspace/contract';
import { decisionRules, stressTest, type EngineInput } from '@/lib/decisions/engine';

export const maxDuration = 180;
const headers = { 'Cache-Control': 'no-store' };
const json = (value: unknown, status = 200) => NextResponse.json(value, { status, headers });
const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const RUNS_PER_HOUR = 10;

type Option = { title?: string; description?: string; expected?: string; reasonRejected?: string; comparisonChoice?: unknown };
const options = (v: unknown) => (Array.isArray(v) ? (v as Option[]) : []).filter((o) => o && typeof o === 'object');
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v : null);
/** Runs the full decision engine on one open decision. Saves only the blind spots, on that decision. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!isUuid(id)) return json({ error: 'Decision not found.' }, 404);
    const origin = request.headers.get('origin');
    if (origin && URL.canParse(origin) && new URL(origin).host !== request.headers.get('host')) return json({ error: 'This action must come from your VANTAGE workspace.' }, 403);
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return json({ error: 'Sign in again to continue.' }, 401);

    const { data: profile, error: profileError } = await supabase.from('profiles').select('company_name, plan, trial_ends_at, business_model, geography, industry').eq('id', user.id).maybeSingle();
    if (profileError || !profile) return json({ error: 'Profile unavailable.' }, 503);
    if (!canAccess('blind_spots', getPlanAccess((profile?.plan ?? 'trial') as Plan, profile?.trial_ends_at ?? null))) return json({ error: 'Your current plan does not include this.' }, 403);

    const { data: decision, error: decisionError } = await supabase.from('decisions').select('id, updated_at, title, description, deadline, status, source, source_id, known_context, open_questions, alternatives_considered').eq('id', id).eq('profile_id', user.id).maybeSingle();
    if (decisionError) return json({ error: 'Decision unavailable.' }, 503);
    if (!decision) return json({ error: 'Decision not found.' }, 404);
    if (decision.status !== 'open') return json({ error: 'This choice is already recorded. Reconsider it in a new decision.' }, 409);

    // Do not start billable work if the recent usage count is unavailable.
    const admin = await createAdminClient();
    const { count, error: usageError } = await admin.from('feature_events').select('id', { count: 'exact', head: true }).eq('profile_id', user.id).eq('event', EVENTS.blind_spot_scan).gte('created_at', new Date(Date.now() - 3_600_000).toISOString());
    if (usageError || count == null) return json({ error: 'Usage check unavailable. Try again later.' }, 503);
    if (count >= RUNS_PER_HOUR) return json({ error: 'You’ve run a lot of these in the last hour. Try again a little later.' }, 429);

    const [contextRes, workspaceRes, triageRes, pastRes] = await Promise.all([
      supabase.from('ceo_context').select('*').eq('profile_id', user.id).maybeSingle(),
      supabase.from('decision_workspaces').select('support').eq('decision_id', id).eq('profile_id', user.id).maybeSingle(),
      supabase.from('signal_triages').select('signal:signals(id, title, what_happened, source, published_at)').eq('profile_id', user.id).order('created_at', { ascending: false }).limit(20),
      supabase.from('decisions').select('title, rationale, actual_outcome, alternatives_considered, updated_at').eq('profile_id', user.id).eq('status', 'decided').neq('id', id).order('updated_at', { ascending: false }).limit(8),
    ]);
    // Without the company context this would be a confident answer about nobody in particular.
    if (contextRes.error || workspaceRes.error || triageRes.error || pastRes.error) return json({ error: 'Your company context could not be loaded, so nothing was analysed. Try again in a minute.' }, 502);
    const c = (contextRes.data ?? {}) as Record<string, unknown>;
    const company = normaliseCompanyContext(user.id, profile, c);
    const parsed = workspaceSupport.safeParse(workspaceRes.data?.support ?? {});
    if (!parsed.success) return json({ error: 'Decision context is invalid. Review the saved evidence first.' }, 422);
    const support = parsed.data;
    type Sig = { id: string; title: string; what_happened: string | null; source: string | null; published_at: string | null };
    const signals = (triageRes.data ?? []).map((r) => r.signal as unknown as Sig | null).filter((s): s is Sig => Boolean(s?.title));
    signals.sort((a, b) => Number(b.id === decision.source_id) - Number(a.id === decision.source_id));

    const calculation = support.scenario && scenarioResult(support.scenario);
    const sensitivity = calculation?.available ? [
      'Monthly revenue at supplied volumes: ' + calculation.current + ' vs ' + calculation.proposed,
      'Annualized at unchanged volume: ' + calculation.annualCurrent + ' vs ' + calculation.annualProposed,
      'Customers to match revenue: ' + calculation.breakEvenCustomers,
      calculation.contribution && ('Monthly contribution: ' + calculation.contribution.current + ' vs ' + calculation.contribution.proposed +
        '. ' + (calculation.contribution.warning || 'Customers to match contribution: ' + calculation.contribution.requiredCustomers)),
      calculation.limitation,
    ].filter(Boolean).join('. ') : '';
    const input: EngineInput = {
      scenario: calculation?.available ? calculation : undefined,
      decision: {
        title: decision.title, whyNow: decision.description, goal: support.goal, limit: support.limit, deadline: decision.deadline,
        known: decision.known_context, open: decision.open_questions, waiting: support.inaction,
        options: options(decision.alternatives_considered).map((o) => ({ title: o.title || o.description || 'Untitled', gain: str(o.expected), giveUp: str(o.reasonRejected) })),
        evidence: [
          ...(sensitivity ? [{ kind: 'assumption', claim: sensitivity, source: 'Calculated scenario, not observed demand', date: null, decisive: true }] : []),
          ...support.evidence.map((e) => ({ kind: e.kind, claim: e.claim, source: e.source, date: e.date, limit: e.limit, decisive: e.decisive })),
        ],
      },
      company: {
        name: company.companyName, product: company.product, customers: company.buyers,
        focus: company.topPriority, revenueModel: company.revenueModel,
        geography: company.geography.join(', '), stage: str(c.arr_band), competitors: company.competitors,
        notes: [company.notes, ...company.constraints.filter(f => !decisionRules(c).includes(f.text)).map(f => 'Preference, can be traded off: ' + f.text),
          ...company.dependencies.map(f => 'Dependency: ' + f.text),
          ...company.estimates.map(e => e.label + ': ' + e.value + ' ' + e.unit + ' (' + e.basis + ')'),
          ...company.publicFacts.map(f => 'Research (' + (f.basis ?? 'unverified') + '): ' + f.text)].filter(Boolean).join('\n'),
      },
      rules: decisionRules(c),
      signals: signals.map((s) => ({ title: s.title, whatHappened: s.what_happened, source: s.source, date: s.published_at })),
      past: (pastRes.data ?? []).map((p) => {
        const picked = options(p.alternatives_considered).find((o) => o.comparisonChoice);
        return { title: p.title, chosen: picked ? picked.title || picked.description || null : null, why: p.rationale, outcome: p.actual_outcome, date: p.updated_at };
      }),
    };

    const started = Date.now();
    // One shared deadline across retries and parallel views, with time left for saving.
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(135_000)]);
    const result = await stressTest(input, (prompt, maxTokens) => {
      signal.throwIfAborted();
      return callClaude<unknown>(prompt, { maxTokens, signal });
    });
    signal.throwIfAborted();

    // Reject results computed while the saved evidence or company changed.
    const [latestCtx, latestSupport] = await Promise.all([
      supabase.from('ceo_context').select('*').eq('profile_id', user.id).maybeSingle(),
      supabase.from('decision_workspaces').select('support').eq('decision_id', id).eq('profile_id', user.id).maybeSingle(),
    ]);
    if (latestCtx.error || latestSupport.error) return json({ error: 'Could not verify current evidence.' }, 503);
    if (company.version !== normaliseCompanyContext(user.id, profile, latestCtx.data).version ||
        JSON.stringify(input.rules) !== JSON.stringify(decisionRules(latestCtx.data)) ||
        JSON.stringify(latestSupport.data?.support) !== JSON.stringify(workspaceRes.data?.support)) {
      return json({ error: 'Your evidence changed during analysis. Reload and retry.' }, 409);
    }
    // An inconclusive re-check invalidates previous findings too.
    {
      const { data: row, error: saveError } = await supabase.from('decisions')
        .update({ blind_spots: result.blindSpots.map(({ title, what, severity, category, check, evidence, alreadyKnown }) => ({ category, severity, title, description: what, check, evidence, alreadyKnown })) })
        .eq('id', id).eq('profile_id', user.id).eq('status', 'open').eq('updated_at', decision.updated_at).select('id').maybeSingle();
      if (saveError) return json({ error: 'Could not save the analysis.' }, 503);
      if (!row) return json({ error: 'Unable to save. Reload the open decision before retrying.' }, 409);
    }
    // Counts only, never decision text.
    await logEvent(user.id, EVENTS.blind_spot_scan, { decision_id: id, engine: 1, status: result.status, problem: result.frame.problem, critical: result.blindSpots.filter((b) => b.severity === 'critical').length, count: result.blindSpots.length, ...result.checks, ms: Date.now() - started });
    return json({ result, saved: true });
  } catch (error) {
    console.error('[POST /api/decisions/[id]/stress-test]', error instanceof Error ? error.name : 'Unknown error');
    return json({ error: 'The stress test could not finish, so nothing is shown or saved. Try again in a minute.' }, 502);
  }
}
