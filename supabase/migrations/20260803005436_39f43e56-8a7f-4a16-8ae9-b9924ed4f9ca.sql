CREATE TABLE public.email_engagement_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id TEXT NOT NULL,
  recipient_email TEXT,
  template_name TEXT,
  event_type TEXT NOT NULL CHECK (event_type IN ('open','click')),
  target_url TEXT,
  user_agent TEXT,
  client_hint TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX email_engagement_events_message_idx ON public.email_engagement_events (message_id);
CREATE INDEX email_engagement_events_created_idx ON public.email_engagement_events (created_at DESC);

GRANT ALL ON public.email_engagement_events TO service_role;
GRANT SELECT ON public.email_engagement_events TO authenticated;

ALTER TABLE public.email_engagement_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner can view email engagement"
  ON public.email_engagement_events FOR SELECT TO authenticated
  USING (public.is_platform_owner(auth.uid()));