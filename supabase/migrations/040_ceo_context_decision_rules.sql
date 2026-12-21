-- 040: the CEO's own decision rules ("Gross margin never below 18%").
-- Signals that touch a rule are shown first on Today and in Signals.
-- Each item: { id: text, category: margin|pricing|customers|regulation|cash, text: text }.
ALTER TABLE public.ceo_context
  ADD COLUMN IF NOT EXISTS decision_rules jsonb NOT NULL DEFAULT '[]'::jsonb;
