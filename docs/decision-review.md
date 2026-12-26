# VANTAGE decision review · 25 December 2026

Production 3a57ff4, stress-test preview d85f8b2 and reliability work 256d6e2 are separate. A trial merge found 11 conflicts. Keep the existing versioned memory and research implementation when resolving them.

## Release order

1. **Account isolation**. Production catalog showed an authenticated read policy for all signals. Remove the admin fallback and validate the proposed 045 policy with two synthetic accounts in isolated staging. Verify ingestion, consequence updates and account deletion. Do not use main-qa.mjs on production.
2. **Schema**. The production catalog has ceo_context.business_facts and arr_band but lacks decision_rules and billing_events. Two branches use version 040. Reconcile by inspecting objects, then prepare unique forward versions for missing changes. Never replay by number alone.
3. **Diagnosis**. Test Advisor streaming, rules with and without the column, precise refusal when evidence is inadequate, and stale results after edits. Run the same cases against the current app and the new stress test. The old analyzer and scheduled blind-spot detector remain separate. Topic matching is an initial filter and cannot resolve synonyms or conflicting memories.
4. **Cost and reliability**. Benchmark requires a dedicated PROVIDER_BUDGET_FILE outside Git with a positive integer limit and empty calls array. Run one process per ledger. Add model prices and dollarLimit for a monetary ceiling. Add server-side total request limits and verify Vercel timeouts before rollout.
5. **Validation**. Run npm run test:diagnosis and npm run build. Run node --experimental-strip-types scripts/engine/compare.mjs run --case vantage-pricing,manufacturing-silence,manufacturing-quotes,software-silence,software-quotes --out /tmp/vantage-review in an isolated environment. Compare redacted answers blind for objective fidelity, diagnosis, evidence, alternatives, feasibility and reversal criteria. The pricing case still includes old proposed prices as distractors. Do not score agreement with a particular price. A missing response invalidates a comparison. The outside arm intentionally has less context. Collect MyExecs answers separately. No superiority claim yet.
6. **Further work**. Resolve remaining migration and branch conflicts, connect versioned facts and their provenance, add verified margin and annualization calculations, strengthen numerical checks, test decision-specific research and evaluate expected versus actual outcomes.

## Local follow-up, December 25

This worktree tracks codex/evidence-diagnosis-review at c43f636. Keep changes local while a push would trigger a preview. No schema, role, credential or hosted configuration changes are part of this follow-up.

### What changed

- Reused the existing company-context reader, constraint utilities, field validation, number tracing and model settings from the local reliability branch. Advisor now uses a normalized company summary. Decision scans retain caveats and prioritize evidence marked decisive. The profile-derived version is a content fingerprint. It does not implement the database history tables.
- A second read checks current context, rules and saved workspace support before writing. The decision update still checks owner, open status and timestamp. This reduces stale writes, but a concurrent change can still occur after the second read. Atomic verification of workspace version and decision version needs an isolated database implementation and tests. The model-call deadline does not include every database operation.
- Pricing uses integer minor units and optional same-per-customer cost. For 100 customers at 1,000 versus 800 with cost 300, revenue parity is 125 and contribution parity is 140. No unit cost means no contribution estimate. The server recomputes the scenario and sends it as an assumption.
- Model comparisons discard incomplete groups. Scoring requires the original answer IDs and a score for every row. The diagnose mode uses one model request per selected case, no verdict. Existing benchmark budgets are test-only. Call and dollar ceilings still require accurate local prices and a single writer per ledger.

### Isolated checks still needed

1. The test project vantage-rls-test was inactive on recheck. Use an active isolated instance with a representative schema, existing test accounts for two distinct tenants, and no real customer content. Inspect schema history separately from table names. Confirm profile rules, event logging, workspace revisions, memory writes and version tracking. The prior catalog inspection found 040 company research objects and business_facts, but no decision_rules, advisor_memory_ops, company_fact_versions/history, track_company_fact_versions, decision_style, risk_tolerance, team_size or billing_events. Do not replay both 040 files by number.
2. Preview needs NEXT_PUBLIC_SUPABASE_URL for that isolated instance, with matching isolated NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY. Existing shared variable scopes do not demonstrate correct key pairing. Keep model testing separately capped. A new preview would be needed after configuration changes. No production database should back this test.
3. Validate login and session refresh, account isolation in both directions, cross-account signal visibility, stale updates during concurrent edits, reopening saved decisions, honest empty findings, usage guard failures, cancellation and provider timeouts. Route fakes do not test Postgres policies. Do not run the production-writing comparison QA runner.
4. The full blind study, MyExecs comparison, live decision research, persistent versioned memory, and outcome learning remain open. Resolve reliability branch divergence without replacing the current Advisor or publishing an untested combination. Recheck pilot data before making performance claims.

### Test results

97 offline checks passed, including 14 scripted prompt-boundary cases. TypeScript and the local Next.js build passed. Both real-model no-exposure comparisons eventually returned three answers. VANTAGE advised checking exposure before discounting, but both initially classified the bottleneck as pricing. After revising the classification instructions, a separate four-case diagnosis-only replay returned getting_customers for both no-exposure cases and pricing_offer for both evaluated-quote cases. These cases informed the change and are regression checks, not independent validation. No post-change full verdict comparison or blind scores are available. Other real-model attempts included incomplete groups. Test budget reservations reached 8/8 for the probe and 28/32 for the paired run. No new allowance was added for failed requests.

### December 26 review update

The isolated project is active and the review preview uses its browser URL. Three isolated database subjects passed scoped profile, signal, decision and session read checks and reversible context updates. Password sign-in and hosted workspace mutation require separate verification. Production policy parity, billing and version history remain release gates. No migrations applied. The fallback rule store uses a distinct business_facts key and a conditional update. Reconcile that key before moving data to the native column.
