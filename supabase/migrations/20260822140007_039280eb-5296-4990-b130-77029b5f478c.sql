CREATE TABLE public.prospect_demand_signals (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null references public.prospect_companies(id) on delete cascade,
  service text not null,
  summary text,
  evidence text,
  source_url text,
  confidence integer,
  status text not null default 'open',
  detected_at timestamptz not null default now(),
  source text not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

CREATE INDEX prospect_demand_signals_prospect_idx ON public.prospect_demand_signals(prospect_id);
CREATE INDEX prospect_demand_signals_service_idx ON public.prospect_demand_signals(service);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.prospect_demand_signals TO authenticated;
GRANT ALL ON public.prospect_demand_signals TO service_role;

ALTER TABLE public.prospect_demand_signals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner manages demand signals"
ON public.prospect_demand_signals FOR ALL TO authenticated
USING (public.is_platform_owner(auth.uid()))
WITH CHECK (public.is_platform_owner(auth.uid()));

CREATE TRIGGER prospect_demand_signals_updated BEFORE UPDATE ON public.prospect_demand_signals
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.site_ai_questions (
  id uuid primary key default gen_random_uuid(),
  session_id text,
  user_id uuid,
  page_path text,
  question text not null,
  answer text,
  status text not null default 'new',
  owner_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

CREATE INDEX site_ai_questions_created_idx ON public.site_ai_questions(created_at desc);

GRANT SELECT, UPDATE, DELETE ON public.site_ai_questions TO authenticated;
GRANT ALL ON public.site_ai_questions TO service_role;

ALTER TABLE public.site_ai_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner reviews site AI questions"
ON public.site_ai_questions FOR ALL TO authenticated
USING (public.is_platform_owner(auth.uid()))
WITH CHECK (public.is_platform_owner(auth.uid()));

CREATE TRIGGER site_ai_questions_updated BEFORE UPDATE ON public.site_ai_questions
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();