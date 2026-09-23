-- Yui memory: the typed, durable memory the runtime owns.
CREATE TABLE IF NOT EXISTS public.yui_memory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN (
    'working','conversation','episodic','semantic','procedural','organization',
    'world_state','action_history','task_history','outcome','skill','infrastructure','code_knowledge'
  )),
  subject text NOT NULL,
  content text NOT NULL,
  content_digest text NOT NULL,
  source text NOT NULL,
  confidence numeric NOT NULL DEFAULT 0.8 CHECK (confidence >= 0 AND confidence <= 1),
  importance numeric NOT NULL DEFAULT 0.5 CHECK (importance >= 0 AND importance <= 1),
  times_seen integer NOT NULL DEFAULT 1,
  user_id uuid REFERENCES auth.users ON DELETE CASCADE,
  observed_at timestamptz NOT NULL DEFAULT now(),
  stale_after timestamptz,
  superseded_by uuid REFERENCES public.yui_memory(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS yui_memory_identity_idx
  ON public.yui_memory (kind, subject, content_digest);
CREATE INDEX IF NOT EXISTS yui_memory_retrieval_idx
  ON public.yui_memory (importance DESC, observed_at DESC);
CREATE INDEX IF NOT EXISTS yui_memory_user_idx ON public.yui_memory (user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.yui_memory TO authenticated;
GRANT ALL ON public.yui_memory TO service_role;

ALTER TABLE public.yui_memory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Signed-in users read shared and own memories"
  ON public.yui_memory FOR SELECT TO authenticated
  USING (user_id IS NULL OR user_id = auth.uid());

CREATE POLICY "Signed-in users write their own memories"
  ON public.yui_memory FOR INSERT TO authenticated
  WITH CHECK (user_id IS NULL OR user_id = auth.uid());

CREATE POLICY "Signed-in users update their own memories"
  ON public.yui_memory FOR UPDATE TO authenticated
  USING (user_id IS NULL OR user_id = auth.uid());

CREATE POLICY "Admins delete memories"
  ON public.yui_memory FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

COMMENT ON TABLE public.yui_memory IS 'Yui durable memory. Every row records its source, confidence, importance and staleness so unknowns are never promoted to facts.';