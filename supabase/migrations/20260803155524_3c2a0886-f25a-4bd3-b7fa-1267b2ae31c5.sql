CREATE TABLE public.funnel_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL CHECK (event_type IN ('form_start','form_submit','form_error','cta_click')),
  form_key text NOT NULL,
  path text,
  session_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT INSERT ON public.funnel_events TO anon, authenticated;
GRANT SELECT ON public.funnel_events TO authenticated;
GRANT ALL ON public.funnel_events TO service_role;

ALTER TABLE public.funnel_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can record funnel events"
  ON public.funnel_events FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Owners and admins read funnel events"
  ON public.funnel_events FOR SELECT TO authenticated
  USING (public.is_platform_owner(auth.uid()) OR public.has_role(auth.uid(), 'admin'));

CREATE INDEX idx_funnel_events_created_at ON public.funnel_events (created_at DESC);
CREATE INDEX idx_funnel_events_form_key ON public.funnel_events (form_key, event_type);

ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS followed_up_at timestamptz;