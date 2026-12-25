import { decisionRules } from "@/lib/decisions/engine";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logEvent, EVENTS } from "@/lib/analytics/log-event";
import { analyzeBlindSpots } from "@/lib/decisions/blind-spots";

export const maxDuration = 60;

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const { data: decision, error: fetchError } = await supabase
      .from("decisions")
      .select("id, status, updated_at, title, description, rationale, confidence, known_context, open_questions")
      .eq("id", id)
      .eq("profile_id", user.id)
      .single();

    if (fetchError || !decision) {
      return NextResponse.json({ error: "Decision not found" }, { status: 404 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("company_name, industry, company_stage, business_model, geography, revenue_range")
      .eq("id", user.id)
      .single();

    if (decision.status !== "open") return NextResponse.json({ error: "Decision is no longer open." }, { status: 409 });
    const ctx = await supabase.from("ceo_context").select("*").eq("profile_id", user.id).maybeSingle();
    if (ctx.error) return NextResponse.json({ error: "Company context unavailable." }, { status: 503 });
    const result = await analyzeBlindSpots({
      rules: decisionRules(ctx.data),
      title: decision.title,
      description: decision.description,
      rationale: decision.rationale,
      confidence: decision.confidence,
      knownContext: decision.known_context,
      openQuestions: decision.open_questions,
      business: {
        companyName: profile?.company_name ?? null,
        industry: profile?.industry ?? null,
        companyStage: profile?.company_stage ?? null,
        businessModel: profile?.business_model ?? null,
        geography: profile?.geography ?? null,
        revenueRange: profile?.revenue_range ?? null,
      },
    });

    // When the input is too thin to analyze, clear any stale blind spots and
    // tell the client to show the "not enough context" state.
    const blindSpots = result.analyzable ? result.blindSpots : [];

    const { error: updateError } = await supabase
      .from("decisions")
      .update({ blind_spots: blindSpots, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("profile_id", user.id).eq("status", "open").eq("updated_at", decision.updated_at).select("id").single();

    if (updateError) {
      console.error("[POST /api/decisions/[id]/analyze]", updateError);
      return NextResponse.json({ error: "Failed to save analysis" }, { status: 500 });
    }

    await logEvent(user.id, EVENTS.blind_spot_scan, {
      decision_id: id,
      count: blindSpots.length,
      analyzable: result.analyzable,
    });

    if (!result.analyzable) {
      return NextResponse.json({ analyzable: false, reason: result.reason });
    }

    return NextResponse.json({ analyzable: true, blind_spots: blindSpots });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Analysis failed";
    console.error("[POST /api/decisions/[id]/analyze]", message);
    return NextResponse.json({ error: "Analysis unavailable." }, { status: 500 });
  }
}
