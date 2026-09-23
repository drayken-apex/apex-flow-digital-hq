-- Apex Core owned schema, applied to the self-hosted database.
--
-- Everything the independent stack needs that the hosted application schema
-- does not already provide. Safe to re-run.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;

-- Background job queue. Claimed with FOR UPDATE SKIP LOCKED by the worker.
CREATE TABLE IF NOT EXISTS public.apex_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','done','failed')),
  attempts integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 5,
  run_at timestamptz NOT NULL DEFAULT now(),
  last_error text,
  result jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS apex_jobs_due_idx ON public.apex_jobs (kind, status, run_at);
CREATE INDEX IF NOT EXISTS apex_jobs_status_idx ON public.apex_jobs (status, updated_at DESC);

-- File metadata for the StorageProvider. Object bytes live in object storage;
-- identifiers, ownership and content type live here.
CREATE TABLE IF NOT EXISTS public.apex_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  object_key text NOT NULL UNIQUE,
  bucket text NOT NULL,
  content_type text NOT NULL,
  byte_size bigint NOT NULL DEFAULT 0,
  owner_id uuid,
  organization_id uuid,
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','organization','public')),
  legacy_reference text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS apex_files_owner_idx ON public.apex_files (owner_id);
CREATE INDEX IF NOT EXISTS apex_files_org_idx ON public.apex_files (organization_id);

-- Audit trail for anything Yui or the API does that changes state.
CREATE TABLE IF NOT EXISTS public.apex_audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  actor_kind text NOT NULL DEFAULT 'user' CHECK (actor_kind IN ('user','yui','worker','system')),
  action text NOT NULL,
  target text,
  permission_level text,
  evidence_grade text,
  outcome text NOT NULL DEFAULT 'ok' CHECK (outcome IN ('ok','denied','failed')),
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS apex_audit_actor_idx ON public.apex_audit_events (actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS apex_audit_action_idx ON public.apex_audit_events (action, created_at DESC);
