-- Durable, tenant-scoped conversational history. Content remains in a private
-- PostgreSQL table, never in model weights. Owner/member sessions cannot cross.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS public.ysai_conversations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 workspace_id uuid NOT NULL REFERENCES public.ysai_workspaces(id) ON DELETE CASCADE,
 user_id uuid NOT NULL,
 title text NOT NULL DEFAULT 'New conversation' CHECK(char_length(title) <= 180),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 locked_until timestamptz
);
CREATE INDEX IF NOT EXISTS ysai_conversations_user_idx
 ON public.ysai_conversations(workspace_id,user_id,updated_at DESC);

CREATE TABLE IF NOT EXISTS public.ysai_conversation_messages (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 conversation_id uuid NOT NULL REFERENCES public.ysai_conversations(id) ON DELETE CASCADE,
 workspace_id uuid NOT NULL REFERENCES public.ysai_workspaces(id) ON DELETE CASCADE,
 user_id uuid NOT NULL,
 role text NOT NULL CHECK(role IN ('user','assistant','system_error')),
 content text NOT NULL CHECK(char_length(content) BETWEEN 1 AND 16000),
 model_route text,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ysai_conversation_message_idx
 ON public.ysai_conversation_messages(conversation_id,id DESC);
CREATE INDEX IF NOT EXISTS ysai_conversation_user_idx
 ON public.ysai_conversation_messages(workspace_id,user_id);

-- Space-efficient source retrieval over content in this workspace. The API
-- scopes by workspace_id before including anything in a model prompt.
CREATE INDEX IF NOT EXISTS ysai_knowledge_fts_idx ON public.ysai_knowledge
 USING GIN(to_tsvector('english',coalesce(title,'') || ' ' || coalesce(content,'')));

REVOKE ALL ON public.ysai_conversations,public.ysai_conversation_messages FROM PUBLIC;
DO $$
BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
  REVOKE ALL ON public.ysai_conversations,public.ysai_conversation_messages FROM anon;
 END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
  REVOKE ALL ON public.ysai_conversations,public.ysai_conversation_messages FROM authenticated;
 END IF;
END $$;
