CREATE TABLE public.prospect_autopilot_settings (
  id text PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
  enabled boolean NOT NULL DEFAULT false,
  profile text,
  niche text,
  location text,
  origin_lat double precision,
  origin_lng double precision,
  radius_miles double precision NOT NULL DEFAULT 50,
  discover_count integer NOT NULL DEFAULT 12,
  enrich_limit integer NOT NULL DEFAULT 25,
  scan_limit integer NOT NULL DEFAULT 12,
  min_fit_score integer NOT NULL DEFAULT 50,
  min_confidence integer NOT NULL DEFAULT 60,
  outreach_enabled boolean NOT NULL DEFAULT true,
  outreach_subject text NOT NULL DEFAULT 'Quick idea for {{company}}',
  outreach_body text NOT NULL DEFAULT 'I run Apex Flow Solutions here locally. It looks like {{company}} may be working on {{service}} right now — {{summary}}

We set up the phones, booking, follow-up and customer records so the busywork runs itself, and I can show you exactly what that would look like for you in about 15 minutes.

Worth a short call this week?

— Drayken',
  personalize_with_ai boolean NOT NULL DEFAULT true,
  max_outreach_per_run integer NOT NULL DEFAULT 8,
  daily_outreach_cap integer NOT NULL DEFAULT 40,
  send_delay_hours integer NOT NULL DEFAULT 0,
  last_run_at timestamp with time zone,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_by uuid
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.prospect_autopilot_settings TO authenticated;
GRANT ALL ON public.prospect_autopilot_settings TO service_role;
ALTER TABLE public.prospect_autopilot_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage autopilot settings" ON public.prospect_autopilot_settings
  FOR ALL TO authenticated
  USING (public.is_platform_owner(auth.uid()))
  WITH CHECK (public.is_platform_owner(auth.uid()));

CREATE TABLE public.prospect_autopilot_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  started_at timestamp with time zone NOT NULL DEFAULT now(),
  finished_at timestamp with time zone,
  ok boolean NOT NULL DEFAULT true,
  trigger_source text NOT NULL DEFAULT 'schedule',
  discovered integer NOT NULL DEFAULT 0,
  duplicates_removed integer NOT NULL DEFAULT 0,
  enriched integer NOT NULL DEFAULT 0,
  emails_found integer NOT NULL DEFAULT 0,
  signals_added integer NOT NULL DEFAULT 0,
  outreach_queued integer NOT NULL DEFAULT 0,
  skipped integer NOT NULL DEFAULT 0,
  note text,
  error text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT ON public.prospect_autopilot_runs TO authenticated;
GRANT ALL ON public.prospect_autopilot_runs TO service_role;
ALTER TABLE public.prospect_autopilot_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read autopilot runs" ON public.prospect_autopilot_runs
  FOR SELECT TO authenticated
  USING (public.is_platform_owner(auth.uid()));

CREATE INDEX idx_autopilot_runs_started ON public.prospect_autopilot_runs (started_at DESC);

INSERT INTO public.prospect_autopilot_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;
INSERT INTO public.job_leases (job_name, locked_until) VALUES ('prospect_autopilot', now()) ON CONFLICT (job_name) DO NOTHING;

SELECT cron.schedule(
  'prospect-autopilot-hourly',
  '35 * * * *',
  $$
  SELECT net.http_post(
    url:='https://project--19fc8216-384c-4778-abc4-e72687c1b14f.lovable.app/api/public/hooks/prospect-autopilot',
    headers:='{"Content-Type": "application/json", "apikey": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN0cWZ3d3ZxdWVycXJpZWFzeXF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI0NTM2NDEsImV4cCI6MjA5ODAyOTY0MX0.I10itO4Lef2bsnonBCQAYC2Sxi7OJg5VyTf0Rpd0cK0"}'::jsonb,
    body:='{}'::jsonb
  );
  $$
);