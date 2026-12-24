-- Migration 046: Polar billing (numbered after the 040–045 files on the codex/advisor-reliability branch)
-- Run in the Supabase SQL editor.
-- Adds the billing state VANTAGE keeps per account, plus an audit log of every Polar webhook.

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS billing_status text;           -- active | canceled | past_due | revoked | refunded | paid
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS billing_product text;          -- starter | monthly | annual
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS billing_period_end timestamptz;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS billing_cancel_at_period_end boolean NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS polar_customer_id text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS polar_subscription_id text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS paid_at timestamptz;

CREATE TABLE IF NOT EXISTS public.billing_events (
  id text PRIMARY KEY,                 -- Polar webhook-id, so a retried delivery is stored once
  type text NOT NULL,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  customer_email text,
  product text,
  amount integer,                      -- in cents, when the event carries one
  payload jsonb NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);

-- Service role only: no policies means signed-in users cannot read or write it.
ALTER TABLE public.billing_events ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS billing_events_profile_idx ON public.billing_events (profile_id, received_at DESC);
