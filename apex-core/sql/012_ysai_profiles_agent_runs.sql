-- Persistent YSAI user profile and verified, manually invoked AI agent runs.
-- No background automation or payment/device privileges are implied.
CREATE TABLE IF NOT EXISTS public.ysai_user_profiles (
 user_id uuid PRIMARY KEY,
 display_name text NOT NULL CHECK(char_length(display_name) BETWEEN 1 AND 100),
 about text NOT NULL DEFAULT '' CHECK(char_length(about)<=600),
 time_zone text NOT NULL DEFAULT 'America/Chicago' CHECK(char_length(time_zone) BETWEEN 3 AND 80),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.ysai_agent_runs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 workspace_id uuid NOT NULL REFERENCES public.ysai_workspaces(id) ON DELETE CASCADE,
 agent_id uuid NOT NULL REFERENCES public.ysai_agents(id) ON DELETE CASCADE,
 requested_by uuid NOT NULL,
 objective text NOT NULL CHECK(char_length(objective) BETWEEN 3 AND 2000),
 result text NOT NULL CHECK(char_length(result)<=200000),
 model_runtime text NOT NULL CHECK(char_length(model_runtime)<=200),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ysai_agent_runs_agent_idx ON public.ysai_agent_runs(agent_id,created_at DESC);
REVOKE ALL ON public.ysai_user_profiles,public.ysai_agent_runs FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
   REVOKE ALL ON public.ysai_user_profiles,public.ysai_agent_runs FROM anon;
 END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
   REVOKE ALL ON public.ysai_user_profiles,public.ysai_agent_runs FROM authenticated;
 END IF;
END $$;
