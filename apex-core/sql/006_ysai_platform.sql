-- YSAI global intelligence workspaces, autonomous agent definitions and
-- knowledge-source registry. No vendor authentication assumptions.
-- This schema is not production-deployed merely by being committed.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.ysai_workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  kind text NOT NULL CHECK (kind IN ('personal','business','portfolio','research')),
  owner_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, owner_id)
);

CREATE TABLE IF NOT EXISTS public.ysai_brains (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.ysai_workspaces(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  purpose text NOT NULL DEFAULT '' CHECK (char_length(purpose) <= 2000),
  model_route text NOT NULL DEFAULT 'general' CHECK (model_route IN ('general','development')),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ysai_brains_workspace_idx ON public.ysai_brains(workspace_id);

CREATE TABLE IF NOT EXISTS public.ysai_agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.ysai_workspaces(id) ON DELETE CASCADE,
  brain_id uuid REFERENCES public.ysai_brains(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  instruction text NOT NULL DEFAULT '' CHECK (char_length(instruction) <= 8000),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','paused','active')),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ysai_agents_workspace_idx ON public.ysai_agents(workspace_id);

CREATE TABLE IF NOT EXISTS public.ysai_access (
  workspace_id uuid NOT NULL REFERENCES public.ysai_workspaces(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('admin','operator','member','viewer')),
  can_view_agents boolean NOT NULL DEFAULT false,
  can_manage_agents boolean NOT NULL DEFAULT false,
  can_view_brains boolean NOT NULL DEFAULT false,
  can_manage_brains boolean NOT NULL DEFAULT false,
  can_manage_knowledge boolean NOT NULL DEFAULT false,
  can_read_knowledge boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id,user_id)
);
CREATE INDEX IF NOT EXISTS ysai_access_user_idx ON public.ysai_access(user_id);

CREATE TABLE IF NOT EXISTS public.ysai_knowledge (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.ysai_workspaces(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  source_url text,
  source_type text NOT NULL CHECK (source_type IN ('owner_text','url_reference','website_snapshot')),
  content text NOT NULL DEFAULT '' CHECK (char_length(content) <= 50000),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ysai_knowledge_workspace_idx ON public.ysai_knowledge(workspace_id);

CREATE TABLE IF NOT EXISTS public.ysai_knowledge_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.ysai_workspaces(id) ON DELETE CASCADE,
  from_id uuid NOT NULL REFERENCES public.ysai_knowledge(id) ON DELETE CASCADE,
  to_id uuid NOT NULL REFERENCES public.ysai_knowledge(id) ON DELETE CASCADE,
  relation text NOT NULL DEFAULT 'related' CHECK(char_length(relation) BETWEEN 1 AND 80),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK(from_id <> to_id),
  UNIQUE(workspace_id,from_id,to_id)
);
CREATE INDEX IF NOT EXISTS ysai_links_workspace_idx ON public.ysai_knowledge_links(workspace_id);


-- Apex Core authenticates and authorizes these tables at the API boundary.
-- Restrict direct PostgREST clients: no anonymous or authenticated table grants.
REVOKE ALL ON public.ysai_workspaces, public.ysai_brains, public.ysai_agents,
  public.ysai_access, public.ysai_knowledge, public.ysai_knowledge_links FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON public.ysai_workspaces, public.ysai_brains, public.ysai_agents,
      public.ysai_access, public.ysai_knowledge, public.ysai_knowledge_links FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON public.ysai_workspaces, public.ysai_brains, public.ysai_agents,
      public.ysai_access, public.ysai_knowledge, public.ysai_knowledge_links FROM authenticated;
  END IF;
END $$;
