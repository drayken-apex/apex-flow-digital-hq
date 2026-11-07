-- Yui Super App Store (YSAS), stage one: immutable source provenance,
-- app reviews, compatibility declarations, and workspace shortcuts.
-- 'Saved' app records are NOT automatic executable installations.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS public.ysas_apps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.ysai_workspaces(id) ON DELETE CASCADE,
  slug text NOT NULL CHECK(slug ~ '^[a-z0-9][a-z0-9-]{1,63}$'),
  name text NOT NULL CHECK(char_length(name) BETWEEN 2 AND 120),
  description text NOT NULL DEFAULT '' CHECK(char_length(description) <= 3000),
  app_type text NOT NULL CHECK(app_type IN ('web','source','desktop')),
  source_repo text,
  source_ref text,
  launch_url text,
  publisher text NOT NULL DEFAULT 'Workspace owner',
  target_platform text NOT NULL DEFAULT 'any'
    CHECK(target_platform IN ('any','windows','linux','macos','web')),
  permission_manifest jsonb NOT NULL DEFAULT '[]'::jsonb,
  sha256 text CHECK (sha256 IS NULL OR sha256 ~ '^[a-f0-9]{64}$'),
  lifecycle text NOT NULL DEFAULT 'draft'
    CHECK(lifecycle IN ('draft','reviewed','deprecated')),
  owner_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  UNIQUE(workspace_id,slug)
);
CREATE INDEX IF NOT EXISTS ysas_apps_workspace_idx ON public.ysas_apps(workspace_id);
CREATE TABLE IF NOT EXISTS public.ysas_saved_apps (
  workspace_id uuid NOT NULL REFERENCES public.ysai_workspaces(id) ON DELETE CASCADE,
  app_id uuid NOT NULL REFERENCES public.ysas_apps(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  saved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(workspace_id,app_id,user_id)
);
REVOKE ALL ON public.ysas_apps,public.ysas_saved_apps FROM PUBLIC;
DO $$
BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
  REVOKE ALL ON public.ysas_apps,public.ysas_saved_apps FROM anon;
 END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
  REVOKE ALL ON public.ysas_apps,public.ysas_saved_apps FROM authenticated;
 END IF;
END $$;
