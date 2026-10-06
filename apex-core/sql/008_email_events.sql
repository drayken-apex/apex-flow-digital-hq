-- Idempotency ledger for authenticated mail-relay outcome events.
-- No relay is configured or contacted by this migration.
CREATE TABLE IF NOT EXISTS public.apex_email_events (
  event_id text PRIMARY KEY,
  event_type text NOT NULL CHECK (event_type IN ('email.bounced','email.complaint','email.unsubscribed')),
  recipient_email text NOT NULL,
  message_id text,
  received_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS apex_email_events_recipient_idx
  ON public.apex_email_events (recipient_email, received_at DESC);

ALTER TABLE public.apex_email_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.apex_email_events FROM anon, authenticated;
GRANT ALL ON public.apex_email_events TO service_role;
