-- Apex AI memory: durable facts, separate from conversation transcripts.
CREATE TABLE public.ai_memory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  scope text NOT NULL DEFAULT 'user',
  kind text NOT NULL DEFAULT 'fact',
  subject text NOT NULL,
  content text NOT NULL,
  importance integer NOT NULL DEFAULT 50,
  pinned boolean NOT NULL DEFAULT false,
  source text NOT NULL DEFAULT 'conversation',
  conversation_id uuid,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_memory TO authenticated;
GRANT ALL ON public.ai_memory TO service_role;
ALTER TABLE public.ai_memory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "People manage their own AI memory" ON public.ai_memory
  FOR ALL TO authenticated
  USING (user_id = auth.uid() OR public.is_platform_owner(auth.uid()))
  WITH CHECK (user_id = auth.uid() OR public.is_platform_owner(auth.uid()));
CREATE INDEX ai_memory_user_idx ON public.ai_memory (user_id, pinned DESC, importance DESC);
CREATE TRIGGER ai_memory_touch BEFORE UPDATE ON public.ai_memory
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Apex AI personality: one shared profile.
CREATE TABLE public.ai_personality (
  id text PRIMARY KEY DEFAULT 'default',
  assistant_name text NOT NULL DEFAULT 'Apex AI',
  traits text[] NOT NULL DEFAULT ARRAY['calm','curious','compassionate','proactive','organized','honest'],
  directive text,
  proactivity integer NOT NULL DEFAULT 60,
  depth text NOT NULL DEFAULT 'balanced',
  memory_enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
GRANT SELECT ON public.ai_personality TO authenticated;
GRANT ALL ON public.ai_personality TO service_role;
ALTER TABLE public.ai_personality ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed in people read the AI personality" ON public.ai_personality
  FOR SELECT TO authenticated USING (true);
INSERT INTO public.ai_personality (id, directive)
VALUES ('default', 'Act as the intelligence layer of Apex Flow Solutions: understand the business, remember what matters, tell the truth, and offer the next useful step without being asked.');

-- Apex AI runtimes: which engine answers, hosted or local.
CREATE TABLE public.ai_runtimes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL,
  kind text NOT NULL DEFAULT 'lovable_gateway',
  base_url text,
  model text NOT NULL,
  reasoning_model text,
  api_key_secret_name text,
  is_local boolean NOT NULL DEFAULT false,
  enabled boolean NOT NULL DEFAULT true,
  priority integer NOT NULL DEFAULT 100,
  health text NOT NULL DEFAULT 'unknown',
  health_detail text,
  last_checked_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ai_runtimes TO authenticated;
GRANT ALL ON public.ai_runtimes TO service_role;
ALTER TABLE public.ai_runtimes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage AI runtimes" ON public.ai_runtimes
  FOR ALL TO authenticated
  USING (public.is_platform_owner(auth.uid()))
  WITH CHECK (public.is_platform_owner(auth.uid()));
CREATE TRIGGER ai_runtimes_touch BEFORE UPDATE ON public.ai_runtimes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.ai_runtimes (label, kind, model, reasoning_model, priority, notes)
VALUES
  ('Apex hosted intelligence', 'lovable_gateway', 'google/gemini-3.7-flash', 'google/gemini-3.1-pro-preview', 10,
   'Default hosted engine. Used until a local Apex runtime is online.'),
  ('Apex local core (offline)', 'local_openai', 'apex-core', NULL, 5,
   'Reserved for the Apex runtime running on your own hardware. Set the address and enable it when the local core is live.');
UPDATE public.ai_runtimes SET enabled = false, is_local = true WHERE kind = 'local_openai';

-- Apex AI activity: which tool ran, on which runtime, and whether it worked.
CREATE TABLE public.ai_activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  conversation_id uuid,
  runtime_label text,
  model text,
  tool_name text,
  mutates boolean NOT NULL DEFAULT false,
  ok boolean NOT NULL DEFAULT true,
  detail text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.ai_activity_log TO authenticated;
GRANT ALL ON public.ai_activity_log TO service_role;
ALTER TABLE public.ai_activity_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "People read their own AI activity" ON public.ai_activity_log
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_platform_owner(auth.uid()));
CREATE POLICY "People record their own AI activity" ON public.ai_activity_log
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
CREATE INDEX ai_activity_log_user_idx ON public.ai_activity_log (user_id, created_at DESC);