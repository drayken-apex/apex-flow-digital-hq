-- AI conversation memory, builder access, and owner-published site updates.

CREATE TABLE public.ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  mode text NOT NULL DEFAULT 'assistant',
  title text NOT NULL DEFAULT 'New conversation',
  summary text,
  page_path text,
  archived boolean NOT NULL DEFAULT false,
  last_message_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_conversations_user_idx ON public.ai_conversations (user_id, last_message_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_conversations TO authenticated;
GRANT ALL ON public.ai_conversations TO service_role;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own AI conversations" ON public.ai_conversations
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Owners can review AI conversations" ON public.ai_conversations
  FOR SELECT TO authenticated USING (public.is_platform_owner(auth.uid()));

CREATE TABLE public.ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_messages_conversation_idx ON public.ai_messages (conversation_id, created_at);
GRANT SELECT, INSERT, DELETE ON public.ai_messages TO authenticated;
GRANT ALL ON public.ai_messages TO service_role;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own AI messages" ON public.ai_messages
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Owners can review AI messages" ON public.ai_messages
  FOR SELECT TO authenticated USING (public.is_platform_owner(auth.uid()));

CREATE TABLE public.ai_builder_access (
  user_id uuid PRIMARY KEY,
  email text,
  enabled boolean NOT NULL DEFAULT true,
  tier text NOT NULL DEFAULT 'standard',
  note text,
  granted_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ai_builder_access TO authenticated;
GRANT ALL ON public.ai_builder_access TO service_role;
ALTER TABLE public.ai_builder_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage builder access" ON public.ai_builder_access
  FOR ALL TO authenticated USING (public.is_platform_owner(auth.uid())) WITH CHECK (public.is_platform_owner(auth.uid()));
CREATE POLICY "Users see their own builder access" ON public.ai_builder_access
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_builder_access(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_platform_owner(_user_id)
     OR EXISTS (SELECT 1 FROM public.ai_builder_access WHERE user_id = _user_id AND enabled);
$$;

CREATE OR REPLACE FUNCTION public.can_i_build()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_builder_access(auth.uid());
$$;

CREATE TABLE public.site_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  summary text,
  body text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'update',
  status text NOT NULL DEFAULT 'draft',
  pinned boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  author_id uuid,
  author_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX site_updates_published_idx ON public.site_updates (status, published_at DESC);
GRANT SELECT ON public.site_updates TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_updates TO authenticated;
GRANT ALL ON public.site_updates TO service_role;
ALTER TABLE public.site_updates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read published updates" ON public.site_updates
  FOR SELECT TO anon, authenticated USING (status = 'published');
CREATE POLICY "Owners manage site updates" ON public.site_updates
  FOR ALL TO authenticated USING (public.is_platform_owner(auth.uid())) WITH CHECK (public.is_platform_owner(auth.uid()));

CREATE TRIGGER ai_conversations_set_updated_at BEFORE UPDATE ON public.ai_conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER ai_builder_access_set_updated_at BEFORE UPDATE ON public.ai_builder_access
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER site_updates_set_updated_at BEFORE UPDATE ON public.site_updates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();