-- Portable Yui memory definition for the self-hosted database.
--
-- The hosted dump already contains public.yui_memory with its access policies.
-- This file exists so a FRESH independent database (a new staging or
-- development environment, or a machine restored without the app schema) has a
-- working memory store with no vendor-specific auth dependency.
--
-- Safe to re-run, and a no-op when the table already exists.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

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
  user_id uuid,
  observed_at timestamptz NOT NULL DEFAULT now(),
  stale_after timestamptz,
  superseded_by uuid REFERENCES public.yui_memory(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Duplicate suppression: the same statement about the same subject is one row
-- whose times_seen grows, not a thousand rows that inflate every prompt.
CREATE UNIQUE INDEX IF NOT EXISTS yui_memory_identity_idx
  ON public.yui_memory (kind, subject, content_digest);
CREATE INDEX IF NOT EXISTS yui_memory_retrieval_idx
  ON public.yui_memory (importance DESC, observed_at DESC);
CREATE INDEX IF NOT EXISTS yui_memory_user_idx ON public.yui_memory (user_id);
