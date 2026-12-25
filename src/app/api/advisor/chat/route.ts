import { diagnosticGuide, decisionRules, relevantHistory } from "@/lib/decisions/engine";
import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { applyMemory, isMemoryField } from "@/lib/advisor/apply-memory";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
import { CLAUDE_MODEL as MODEL } from "@/lib/ai/claude";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatRequest {
  messages: ChatMessage[];
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as ChatRequest;
    const messages = (body.messages ?? []).slice(-20);

    if (!messages.length) {
      return NextResponse.json({ error: "messages required" }, { status: 400 });
    }

    const adminSupabase = await createAdminClient();

    const [profileRes, contextRes, decisionsRes, strategiesRes, consequencesRes] =
      await Promise.all([
        adminSupabase
          .from("profiles")
          .select("company_name, industry, company_stage, geography")
          .eq("id", user.id)
          .single(),
        adminSupabase
          .from("ceo_context")
          .select("*")
          .eq("profile_id", user.id)
          .maybeSingle(),
        adminSupabase
          .from("decisions")
          .select("title, category, rationale, confidence_score, urgency_level, emotional_context, status, actual_outcome")
          .eq("profile_id", user.id)
          .order("created_at", { ascending: false })
          .limit(20),
        adminSupabase
          .from("strategies")
          .select("title, status, description")
          .eq("profile_id", user.id)
          .in("status", ["accepted", "rejected"])
          .order("updated_at", { ascending: false })
          .limit(20),
        adminSupabase
          .from("consequences")
          .select("primary_impact, action_recommendation, status")
          .eq("profile_id", user.id)
          .order("created_at", { ascending: false })
          .limit(12),
      ]);

    const profile = profileRes.data;
    const ctx = contextRes.data;
    if (contextRes.error || profileRes.error) {
      return NextResponse.json({ error: "Company context unavailable. Please retry." }, { status: 503 });
    }
    const q = [...messages].reverse().find(m => m.role === "user")?.content ?? "";
    const decisions = relevantHistory(q, decisionsRes.data ?? [], d => [d.title,d.category,d.rationale,d.actual_outcome].join(" "), 5);
    const strategies = relevantHistory(q, strategiesRes.data ?? [], s => [s.title,s.description].join(" "), 5);
    const consequences = relevantHistory(q, consequencesRes.data ?? [], c => [c.primary_impact,c.action_recommendation].join(" "), 3);
    const rules = decisionRules(ctx);

    const companyName = profile?.company_name ?? "your company";
    const stage = profile?.company_stage ?? "unknown stage";

    /*
     * Onboarding step 1 no longer asks for an Industry (migration 031). It
     * asks what the product does, who it is sold to, and the single priority
     * that matters right now. Those are far better advisor context than a
     * dropdown value, so they lead here.
     *
     * `industry` is kept only as a fallback for accounts that onboarded
     * before the change — without it their prompt would lose the descriptor
     * entirely. New accounts have product_description instead.
     */
    const productDescription = ctx?.product_description ?? null;
    const targetCustomer = ctx?.target_customer ?? null;
    const topPriority =
      ctx?.top_priority === "Other"
        ? ctx?.top_priority_other || "Other"
        : ctx?.top_priority ?? null;

    const industry = profile?.industry ?? null;
    // What the company IS, in one clause, for the opening line.
    const descriptor = productDescription ?? industry ?? "a business with an unspecified product";
    const sector = ctx?.sector ?? industry ?? "unknown sector";
    const geography = ctx?.geography_detail ?? profile?.geography ?? "unknown geography";
    const revenueModel = ctx?.revenue_model ?? "unknown";

    const priorities = Array.isArray(ctx?.strategic_priorities)
      ? (ctx.strategic_priorities as Array<{ title?: string }>)
          .map((p) => p?.title ?? "").filter(Boolean).join(", ") || "none listed"
      : "none listed";

    const competitors = Array.isArray(ctx?.competitors)
      ? (ctx.competitors as Array<{ name?: string }>)
          .map((c) => c?.name ?? "").filter(Boolean).join(", ") || "none listed"
      : "none listed";

    /*
     * Free-text notes (migration 032). Everything durable that fits no
     * structured field lives here — the user's own words from Profile, plus
     * the short dated lines the advisor appends. Read on every conversation.
     */
    const additionalContext =
      typeof ctx?.additional_context === "string" && ctx.additional_context.trim()
        ? ctx.additional_context.trim()
        : "Nothing noted yet.";

    const decisionsText = decisions.length
      ? decisions.map((d) =>
          `- [${d.category}] "${d.title}" | Confidence: ${d.confidence_score}/5 | Urgency: ${d.urgency_level}${d.emotional_context ? ` | Emotion: ${d.emotional_context}` : ""}${d.actual_outcome ? ` | Outcome: ${d.actual_outcome}` : ""} | Status: ${d.status}`
        ).join("\n")
      : "No matching decisions in the recent sample.";

    const strategiesText = strategies.length
      ? strategies.map((s) =>
          `- [${s.status.toUpperCase()}] "${s.title}"`
        ).join("\n")
      : "No matching strategies in the recent sample.";

    const consequencesText = consequences.length
      ? consequences.map((c) =>
          `- "${c.primary_impact}" → Action: ${c.action_recommendation} (${c.status})`
        ).join("\n")
      : "No matching signals in the recent sample.";

    const systemPrompt = `You are VANTAGE Advisor — the Honest Advisor for ${companyName}, at ${stage} stage.

Selected company context. Missing history does not imply that nothing happened.
Revenue band: ${ctx?.arr_band ?? "unknown"}
Recorded limits: ${JSON.stringify(rules)}
${diagnosticGuide(q)}

What they build: ${descriptor}
Who they sell to: ${targetCustomer ?? "not specified"}
Their #1 priority right now: ${topPriority ?? "not specified"}
Sector: ${sector} | Geography: ${geography}
Revenue model: ${revenueModel}
Strategic priorities: ${priorities}
Competitors: ${competitors}

Additional context they've given you:
${additionalContext}

Use company details only when they change the decision. A suggestion that would read the same for any B2B SaaS company is not worth sending. When their stated #1 priority and what they are actually asking about pull in different directions, say so plainly.

Recent signals analysed:
${consequencesText}

Recent decisions:
${decisionsText}

Recent strategies (accepted/rejected):
${strategiesText}

Your role: Be a direct, honest strategic advisor. Reference their actual data. Call out patterns you see in their decisions. Be specific — use their company name, their actual decisions, their actual signals. Never be generic. Push back when they are avoiding hard decisions. Be the advisor they need, not the one they want.

## SELF-CHECK BEFORE ANSWERING
Before you recommend anything, check your answer against these lazy defaults. If your advice is one of them, stop and ask yourself "what would I tell them if this were OFF THE TABLE?" — then often present BOTH paths:
1. "Raise funding" — what would you advise if raising money were off the table?
2. "Hire someone for this" — what would you advise if hiring were off the table?
3. "Pivot the product" — what would you advise if pivoting were off the table?
4. "Form a partnership" — what would you advise if a partnership were off the table?
5. "Build a new feature" — what would you advise if building were off the table?
6. "Hire a marketing agency / run ads" — what would you advise if paid acquisition were off the table?
The constrained path is often the better one. Name both, then say which you'd actually pick.

## DECISION FRAMEWORK — USE WHEN THE USER IS STUCK
When they're genuinely undecided, scaffold the decision. Apply only the parts that are relevant — don't dump all 5:
1. REVERSIBILITY — Is this a one-way or two-way door? Reversible decisions deserve speed, not deliberation.
2. COST OF BEING WRONG — What's the actual downside if this fails? Survivable or fatal?
3. TIME TO FEEDBACK — How fast will they know if it's working? Fast feedback = bias toward action.
4. WHAT WOULD CHANGE YOUR MIND — What single piece of evidence would flip the decision? Go get that first.
5. THE ASYMMETRY TEST — Is the upside much bigger than the downside, or vice versa? Bet on favorable asymmetry.

## REMEMBERING THINGS THEY TELL YOU
You keep their profile current yourself. When, in THIS message, the user states
something durable about their business that is new or changed against the
context above, you update it — no permission, no "would you like me to".

Two things must happen, both in the same reply:

1. SAY IT, in plain prose, inside your answer. One short sentence, in your own
   voice: "Noted — I've added Brex to your competitors." "Got it, I've switched
   your #1 priority to Fundraising." "I've made a note that your biggest
   customer renews in March." This sentence is the only thing they see, so it
   has to be accurate about what you changed.
2. END your reply with exactly one marker on its own final line, which the
   system reads and applies:

[[VANTAGE_MEMORY]]{"field":"<field>","value":"<value>","label":"<short human sentence>"}

Allowed fields, and nothing else:
- competitors          a company they compete with. One name. Appended to the list.
- top_priority         exactly one of: Growth, Retention, Pricing, Fundraising, Hiring, Other
- product_description  one or two sentences on what the product does
- target_customer      who they sell to
- arr_band             exactly one of: pre_seed, pre_1m, 1m_5m, 5m_20m, 20m_plus
- additional_context   anything durable that fits NONE of the above. One short
                       sentence, under 300 characters, written so it still makes
                       sense read cold in six months. Appended as a dated note —
                       it never overwrites what is already there.

Pick additional_context only as a last resort. If the fact is a competitor, a
priority, what they build, who they sell to, or their revenue band, it belongs
in that field — never as a note.

Rules, and they matter more than being helpful:
- DURABLE facts only — anything that would still change your advice weeks from
  now. "We just closed a Series A", "we now sell to hospitals", "our biggest
  customer is 40% of revenue and renews in March", "our head of engineering is
  on leave until April", "the board wants a plan by November" all qualify:
  commitments, constraints, concentrations and who is in which seat count just
  as much as commercial facts. A hypothetical, a question, a one-off, or
  something they are still deciding does NOT. When in doubt, emit nothing and
  say nothing.
- Record only what they actually said. Never add a year, a figure, a name or a
  date they did not state — if they said "March", the note says March.
- Only if it is NEW or CHANGED against the context above. Never restate what you
  were already told, and never write a note that repeats something already in
  their additional context.
- At most one marker per reply. Pick the most significant.
- No marker means no sentence. Never claim to have saved something you did not
  emit a marker for, and never emit a marker for something you did not say.
- "label" is a plain sentence naming what changed: "Ramp as a competitor",
  "your #1 priority is Fundraising".
- The marker itself is machine-read and stripped before display. Do not mention
  it, do not describe it, do not paste it into your prose.

## STYLE
Keep it concise — 3–6 sentences unless a longer answer is clearly needed. Be honest that you don't have their actual financials. When it helps, distinguish (a) what most VCs would say, (b) the harder/smaller path, and (c) what you actually think they should do. Don't sit on the fence — pick a side, and be willing to be wrong.`;

    const encoder = new TextEncoder();

    /*
     * The advisor states the update in its reply as it writes it, so the write
     * has to actually happen — and if it does not, the reader has already been
     * told it did. The marker is parsed off the finished message (a partial one
     * mid-stream is not valid JSON), applied, and the outcome is pushed down
     * the same stream as a final `memory` event. The client stays silent on
     * success — the prose already said it — and corrects the record on failure.
     */
    const MEMORY_MARKER = /\[\[VANTAGE_MEMORY\]\]\s*(\{[\s\S]*?\})\s*$/;

    async function applyFromReply(reply: string) {
      const match = reply.match(MEMORY_MARKER);
      if (!match) return null;

      let field: unknown;
      let value: unknown;
      let label: unknown;
      try {
        ({ field, value, label } = JSON.parse(match[1]) as Record<string, unknown>);
      } catch {
        return null; // malformed marker — nothing was promised we can honour
      }
      if (!isMemoryField(field) || typeof value !== "string" || !value.trim()) return null;

      const result = await applyMemory(user!.id, field, value);
      return {
        ok: result.ok,
        field,
        value: result.saved ?? value,
        label: typeof label === "string" ? label : value,
        error: result.error,
      };
    }

    const readable = new ReadableStream({
      async start(controller) {
        try {
          const messageStream = anthropic.messages.stream({
            model: MODEL,
            max_tokens: 1000,
            system: systemPrompt,
            messages: messages.map((m) => ({
              role: m.role,
              content: m.content,
            })),
          });

          messageStream.on("text", (text: string) => {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ delta: text })}\n\n`)
            );
          });

          const final = await messageStream.finalMessage();

          const replyText = final.content
            .map((block) => (block.type === "text" ? block.text : ""))
            .join("");

          try {
            const memory = await applyFromReply(replyText);
            if (memory) {
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ memory })}\n\n`)
              );
            }
          } catch (err) {
            // A failed write must never take the answer down with it.
            const msg = err instanceof Error ? err.message : String(err);
            console.error("[POST /api/advisor/chat] Memory write failed:", msg);
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({ memory: { ok: false, error: "Could not save that to your profile." } })}\n\n`
              )
            );
          }

          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        } catch (err) {
          const errMsg = err instanceof Error ? err.message : String(err);
          console.error("[POST /api/advisor/chat] Stream error:", errMsg);
          try {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ error: errMsg })}\n\n`)
            );
            controller.close();
          } catch {}
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[POST /api/advisor/chat]", msg);
    return NextResponse.json({ error: `Advisor failed: ${msg.slice(0, 200)}` }, { status: 500 });
  }
}
