CREATE TABLE IF NOT EXISTS public.apex_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  repository_path text NOT NULL,
  git_remote text,
  default_branch text NOT NULL DEFAULT 'main',
  languages text[] NOT NULL DEFAULT '{}',
  frameworks text[] NOT NULL DEFAULT '{}',
  package_manager text,
  database_type text,
  allowed_write_paths text[] NOT NULL DEFAULT '{}',
  protected_paths text[] NOT NULL DEFAULT '{}',
  development_commands text[] NOT NULL DEFAULT '{}',
  test_commands text[] NOT NULL DEFAULT '{}',
  build_commands text[] NOT NULL DEFAULT '{}',
  preview_configuration jsonb NOT NULL DEFAULT '{}'::jsonb,
  deployment_configuration jsonb NOT NULL DEFAULT '{}'::jsonb,
  authorization_policy text NOT NULL DEFAULT 'READ',
  infrastructure_relationships jsonb NOT NULL DEFAULT '{}'::jsonb,
  project_knowledge text,
  registered_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS apex_projects_slug_idx ON public.apex_projects (slug);

CREATE TABLE IF NOT EXISTS public.apex_developer_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES public.apex_projects(id) ON DELETE SET NULL,
  tool_name text NOT NULL,
  permission text NOT NULL,
  arguments jsonb NOT NULL DEFAULT '{}'::jsonb,
  ok boolean NOT NULL,
  grade text NOT NULL,
  failure text,
  actor uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS apex_developer_actions_recent_idx ON public.apex_developer_actions (created_at DESC);

GRANT SELECT ON public.apex_projects TO authenticated;
GRANT ALL ON public.apex_projects TO service_role;
GRANT SELECT ON public.apex_developer_actions TO authenticated;
GRANT ALL ON public.apex_developer_actions TO service_role;

ALTER TABLE public.apex_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.apex_developer_actions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Signed-in users can read the project registry" ON public.apex_projects;
CREATE POLICY "Signed-in users can read the project registry"
  ON public.apex_projects FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Signed-in users can read developer audit records" ON public.apex_developer_actions;
CREATE POLICY "Signed-in users can read developer audit records"
  ON public.apex_developer_actions FOR SELECT TO authenticated USING (true);