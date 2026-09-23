-- Project / repository registry for Yui Developer.
--
-- Yui Developer is NOT hard-coded to Apex. Every repository she may touch is a
-- row here, with its own commands, writable paths, protected paths and
-- authorization policy. Nothing outside a registered repository_path is
-- reachable by the repository tools.
--
-- Safe to re-run.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.apex_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,

  -- Filesystem root of the working copy on the machine running the runtime.
  repository_path text NOT NULL,
  git_remote text,
  default_branch text NOT NULL DEFAULT 'main',

  languages text[] NOT NULL DEFAULT '{}',
  frameworks text[] NOT NULL DEFAULT '{}',
  package_manager text,
  database_type text,

  -- Sandbox boundaries. Empty allowed_write_paths means "nothing is writable".
  allowed_write_paths text[] NOT NULL DEFAULT '{}',
  protected_paths text[] NOT NULL DEFAULT '{}',

  development_commands text[] NOT NULL DEFAULT '{}',
  test_commands text[] NOT NULL DEFAULT '{}',
  build_commands text[] NOT NULL DEFAULT '{}',

  preview_configuration jsonb NOT NULL DEFAULT '{}'::jsonb,
  deployment_configuration jsonb NOT NULL DEFAULT '{}'::jsonb,

  -- READ | ANALYZE | DRAFT | SANDBOX_EXECUTE | LOW_RISK_EXECUTE |
  -- HIGH_IMPACT_APPROVAL_REQUIRED | OWNER_ONLY
  authorization_policy text NOT NULL DEFAULT 'READ',
  infrastructure_relationships jsonb NOT NULL DEFAULT '{}'::jsonb,
  project_knowledge text,

  registered_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS apex_projects_slug_idx ON public.apex_projects (slug);

-- Audit trail for every repository tool invocation. A developer action with no
-- row here did not happen as far as the platform is concerned.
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

CREATE INDEX IF NOT EXISTS apex_developer_actions_recent_idx
  ON public.apex_developer_actions (created_at DESC);

-- The application tier reads these through the Apex Core API, never directly,
-- so only the API role needs privileges. Grants are kept here for databases
-- that expose a data API role.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'GRANT SELECT ON public.apex_projects TO authenticated';
    EXECUTE 'GRANT SELECT ON public.apex_developer_actions TO authenticated';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    EXECUTE 'GRANT ALL ON public.apex_projects TO service_role';
    EXECUTE 'GRANT ALL ON public.apex_developer_actions TO service_role';
  END IF;
END $$;

ALTER TABLE public.apex_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.apex_developer_actions ENABLE ROW LEVEL SECURITY;
