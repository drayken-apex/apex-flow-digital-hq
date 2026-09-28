-- Preserve suppression and delivery deduplication when moving from managed email.
CREATE TABLE IF NOT EXISTS public.apex_mail_deliveries (
  idempotency_key text PRIMARY KEY,
  recipient text NOT NULL,
  label text NOT NULL,
  state text NOT NULL CHECK (state IN ('sending','sent','uncertain')),
  message_id text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.apex_mail_deliveries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.apex_mail_deliveries FROM anon, authenticated;
GRANT ALL ON public.apex_mail_deliveries TO service_role;
