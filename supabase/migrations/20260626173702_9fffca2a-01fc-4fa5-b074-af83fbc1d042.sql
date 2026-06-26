
-- ============== ENUMS ==============
CREATE TYPE public.conversation_type AS ENUM (
  'general','lead','organization','discovery','roadmap','project','pricing_request','support','billing'
);

CREATE TYPE public.notification_type AS ENUM (
  'new_lead','lead_converted','discovery_scheduled','discovery_completed',
  'roadmap_created','recommendation_created','pricing_requested','pricing_request_approved',
  'project_created','project_status_changed','milestone_completed','document_uploaded','new_message'
);

CREATE TYPE public.participant_role AS ENUM ('admin','employee','organization','system');

-- ============== TABLES ==============
CREATE TABLE public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_type public.conversation_type NOT NULL DEFAULT 'general',
  subject TEXT,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  discovery_id UUID REFERENCES public.discoveries(id) ON DELETE SET NULL,
  roadmap_id UUID REFERENCES public.roadmaps(id) ON DELETE SET NULL,
  project_id UUID REFERENCES public.organization_projects(id) ON DELETE SET NULL,
  pricing_request_id UUID REFERENCES public.pricing_requests(id) ON DELETE SET NULL,
  is_internal BOOLEAN NOT NULL DEFAULT false,
  last_message_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.conversations TO authenticated;
GRANT ALL ON public.conversations TO service_role;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.conversation_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.participant_role NOT NULL DEFAULT 'organization',
  last_read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (conversation_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.conversation_participants TO authenticated;
GRANT ALL ON public.conversation_participants TO service_role;
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  internal_only BOOLEAN NOT NULL DEFAULT false,
  edited_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.message_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  mime_type TEXT,
  size_bytes BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.message_attachments TO authenticated;
GRANT ALL ON public.message_attachments TO service_role;
ALTER TABLE public.message_attachments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  notification_type public.notification_type NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  discovery_id UUID REFERENCES public.discoveries(id) ON DELETE SET NULL,
  roadmap_id UUID REFERENCES public.roadmaps(id) ON DELETE SET NULL,
  project_id UUID REFERENCES public.organization_projects(id) ON DELETE SET NULL,
  pricing_request_id UUID REFERENCES public.pricing_requests(id) ON DELETE SET NULL,
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE SET NULL,
  message_id UUID REFERENCES public.messages(id) ON DELETE SET NULL,
  document_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE INDEX notifications_user_unread_idx ON public.notifications(user_id, read_at);

CREATE TABLE public.notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email_enabled BOOLEAN NOT NULL DEFAULT true,
  in_app_enabled BOOLEAN NOT NULL DEFAULT true,
  project_updates BOOLEAN NOT NULL DEFAULT true,
  discovery_updates BOOLEAN NOT NULL DEFAULT true,
  pricing_updates BOOLEAN NOT NULL DEFAULT true,
  message_updates BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notification_preferences TO authenticated;
GRANT ALL ON public.notification_preferences TO service_role;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

-- ============== HELPER FUNCTIONS ==============
CREATE OR REPLACE FUNCTION public.is_conversation_participant(_user_id UUID, _conversation_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.conversation_participants
    WHERE user_id = _user_id AND conversation_id = _conversation_id);
$$;

CREATE OR REPLACE FUNCTION public.is_employee(_user_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(_user_id, 'employee') OR public.has_role(_user_id, 'admin');
$$;

-- ============== RLS POLICIES ==============
-- conversations
CREATE POLICY "Admins manage all conversations" ON public.conversations
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Participants read conversations" ON public.conversations
  FOR SELECT TO authenticated USING (public.is_conversation_participant(auth.uid(), id));
CREATE POLICY "Org members read org conversations" ON public.conversations
  FOR SELECT TO authenticated USING (organization_id IS NOT NULL AND public.is_org_member(auth.uid(), organization_id));

-- participants
CREATE POLICY "Admins manage participants" ON public.conversation_participants
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Self read participants" ON public.conversation_participants
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_conversation_participant(auth.uid(), conversation_id));
CREATE POLICY "Update own last_read" ON public.conversation_participants
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- messages
CREATE POLICY "Admins manage all messages" ON public.messages
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Participants read non-internal messages" ON public.messages
  FOR SELECT TO authenticated USING (
    public.is_conversation_participant(auth.uid(), conversation_id)
    AND (internal_only = false OR public.is_employee(auth.uid()))
  );
CREATE POLICY "Participants send messages" ON public.messages
  FOR INSERT TO authenticated WITH CHECK (
    public.is_conversation_participant(auth.uid(), conversation_id)
    AND sender_id = auth.uid()
    AND (internal_only = false OR public.is_employee(auth.uid()))
  );
CREATE POLICY "Sender edit own message" ON public.messages
  FOR UPDATE TO authenticated USING (sender_id = auth.uid()) WITH CHECK (sender_id = auth.uid());

-- attachments
CREATE POLICY "Admins manage attachments" ON public.message_attachments
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Read attachments via message access" ON public.message_attachments
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.messages m
      WHERE m.id = message_id
        AND public.is_conversation_participant(auth.uid(), m.conversation_id)
        AND (m.internal_only = false OR public.is_employee(auth.uid())))
  );
CREATE POLICY "Insert attachments on own message" ON public.message_attachments
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.messages m WHERE m.id = message_id AND m.sender_id = auth.uid())
  );

-- notifications
CREATE POLICY "Admins manage all notifications" ON public.notifications
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Self read notifications" ON public.notifications
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Self update notifications" ON public.notifications
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- preferences
CREATE POLICY "Admins manage all prefs" ON public.notification_preferences
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Self manage prefs" ON public.notification_preferences
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============== TRIGGERS: updated_at ==============
CREATE TRIGGER conversations_set_updated_at BEFORE UPDATE ON public.conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER notification_preferences_set_updated_at BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============== NOTIFICATION FAN-OUT HELPERS ==============
CREATE OR REPLACE FUNCTION public.notify_admins(
  _type public.notification_type, _title TEXT, _body TEXT, _metadata JSONB DEFAULT '{}'::jsonb,
  _organization_id UUID DEFAULT NULL, _lead_id UUID DEFAULT NULL, _discovery_id UUID DEFAULT NULL,
  _roadmap_id UUID DEFAULT NULL, _project_id UUID DEFAULT NULL, _pricing_request_id UUID DEFAULT NULL,
  _conversation_id UUID DEFAULT NULL, _message_id UUID DEFAULT NULL
) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications(user_id, notification_type, title, body, metadata,
    organization_id, lead_id, discovery_id, roadmap_id, project_id, pricing_request_id, conversation_id, message_id)
  SELECT ur.user_id, _type, _title, _body, _metadata,
    _organization_id, _lead_id, _discovery_id, _roadmap_id, _project_id, _pricing_request_id, _conversation_id, _message_id
  FROM public.user_roles ur WHERE ur.role = 'admin';
END $$;

CREATE OR REPLACE FUNCTION public.notify_org_members(
  _organization_id UUID, _type public.notification_type, _title TEXT, _body TEXT,
  _metadata JSONB DEFAULT '{}'::jsonb,
  _lead_id UUID DEFAULT NULL, _discovery_id UUID DEFAULT NULL,
  _roadmap_id UUID DEFAULT NULL, _project_id UUID DEFAULT NULL, _pricing_request_id UUID DEFAULT NULL,
  _conversation_id UUID DEFAULT NULL, _message_id UUID DEFAULT NULL
) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _organization_id IS NULL THEN RETURN; END IF;
  INSERT INTO public.notifications(user_id, notification_type, title, body, metadata,
    organization_id, lead_id, discovery_id, roadmap_id, project_id, pricing_request_id, conversation_id, message_id)
  SELECT m.user_id, _type, _title, _body, _metadata,
    _organization_id, _lead_id, _discovery_id, _roadmap_id, _project_id, _pricing_request_id, _conversation_id, _message_id
  FROM public.organization_members m WHERE m.organization_id = _organization_id;
END $$;

CREATE OR REPLACE FUNCTION public.notify_project_employees(
  _project_id UUID, _type public.notification_type, _title TEXT, _body TEXT,
  _metadata JSONB DEFAULT '{}'::jsonb
) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_org UUID;
BEGIN
  IF _project_id IS NULL THEN RETURN; END IF;
  SELECT organization_id INTO v_org FROM public.organization_projects WHERE id = _project_id;
  INSERT INTO public.notifications(user_id, notification_type, title, body, metadata, organization_id, project_id)
  SELECT pe.user_id, _type, _title, _body, _metadata, v_org, _project_id
  FROM public.project_employees pe WHERE pe.project_id = _project_id;
END $$;

-- ============== NOTIFICATION TRIGGERS ==============
CREATE OR REPLACE FUNCTION public.notify_on_lead_insert() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.notify_admins('new_lead', 'New lead: ' || NEW.full_name,
    COALESCE(NEW.message, NEW.email), jsonb_build_object('lead_id', NEW.id),
    NULL, NEW.id);
  RETURN NEW;
END $$;
CREATE TRIGGER leads_notify_new AFTER INSERT ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_lead_insert();

CREATE OR REPLACE FUNCTION public.notify_on_lead_converted() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'converted' AND OLD.status IS DISTINCT FROM 'converted' THEN
    PERFORM public.notify_admins('lead_converted', 'Lead converted: ' || NEW.full_name,
      NULL, jsonb_build_object('lead_id', NEW.id),
      NEW.organization_id, NEW.id);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER leads_notify_converted AFTER UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_lead_converted();

CREATE OR REPLACE FUNCTION public.notify_on_discovery_change() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.status = 'scheduled' AND OLD.status IS DISTINCT FROM 'scheduled' THEN
    PERFORM public.notify_admins('discovery_scheduled', 'Discovery scheduled', NULL,
      jsonb_build_object('discovery_id', NEW.id), NEW.organization_id, NULL, NEW.id);
    PERFORM public.notify_org_members(NEW.organization_id, 'discovery_scheduled',
      'Discovery scheduled', NULL, jsonb_build_object('discovery_id', NEW.id),
      NULL, NEW.id);
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed' THEN
    PERFORM public.notify_admins('discovery_completed', 'Discovery completed', NULL,
      jsonb_build_object('discovery_id', NEW.id), NEW.organization_id, NULL, NEW.id);
    PERFORM public.notify_org_members(NEW.organization_id, 'discovery_completed',
      'Discovery completed', NULL, jsonb_build_object('discovery_id', NEW.id),
      NULL, NEW.id);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER discoveries_notify AFTER UPDATE ON public.discoveries
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_discovery_change();

CREATE OR REPLACE FUNCTION public.notify_on_roadmap_insert() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.notify_admins('roadmap_created', 'Roadmap created: ' || NEW.title, NULL,
    jsonb_build_object('roadmap_id', NEW.id), NEW.organization_id, NULL, NULL, NEW.id);
  PERFORM public.notify_org_members(NEW.organization_id, 'roadmap_created',
    'Roadmap created: ' || NEW.title, NULL, jsonb_build_object('roadmap_id', NEW.id),
    NULL, NULL, NEW.id);
  RETURN NEW;
END $$;
CREATE TRIGGER roadmaps_notify AFTER INSERT ON public.roadmaps
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_roadmap_insert();

CREATE OR REPLACE FUNCTION public.notify_on_recommendation_insert() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.notify_admins('recommendation_created', 'Recommendation: ' || NEW.title, NEW.summary,
    jsonb_build_object('recommendation_id', NEW.id), NEW.organization_id);
  RETURN NEW;
END $$;
CREATE TRIGGER recommendations_notify AFTER INSERT ON public.recommendations
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_recommendation_insert();

CREATE OR REPLACE FUNCTION public.notify_on_pricing_request_change() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_cap TEXT;
BEGIN
  SELECT name INTO v_cap FROM public.capabilities WHERE id = NEW.capability_id;
  IF TG_OP = 'INSERT' THEN
    PERFORM public.notify_admins('pricing_requested', 'Pricing requested: ' || COALESCE(v_cap,'capability'),
      NEW.message, jsonb_build_object('pricing_request_id', NEW.id),
      NEW.organization_id, NULL, NULL, NULL, NULL, NEW.id);
  ELSIF TG_OP = 'UPDATE' AND NEW.status = 'approved' AND OLD.status IS DISTINCT FROM 'approved' THEN
    PERFORM public.notify_org_members(NEW.organization_id, 'pricing_request_approved',
      'Pricing approved: ' || COALESCE(v_cap,'capability'), NULL,
      jsonb_build_object('pricing_request_id', NEW.id),
      NULL, NULL, NULL, NULL, NEW.id);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER pricing_requests_notify AFTER INSERT OR UPDATE ON public.pricing_requests
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_pricing_request_change();

CREATE OR REPLACE FUNCTION public.notify_on_project_change() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.notify_admins('project_created', 'Project created: ' || NEW.name, NULL,
      jsonb_build_object('project_id', NEW.id), NEW.organization_id, NULL, NULL, NULL, NEW.id);
    PERFORM public.notify_org_members(NEW.organization_id, 'project_created',
      'Project created: ' || NEW.name, NULL, jsonb_build_object('project_id', NEW.id),
      NULL, NULL, NULL, NEW.id);
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM public.notify_org_members(NEW.organization_id, 'project_status_changed',
      'Project status: ' || NEW.name, OLD.status || ' → ' || NEW.status,
      jsonb_build_object('project_id', NEW.id, 'from', OLD.status, 'to', NEW.status),
      NULL, NULL, NULL, NEW.id);
    PERFORM public.notify_project_employees(NEW.id, 'project_status_changed',
      'Project status: ' || NEW.name, OLD.status || ' → ' || NEW.status,
      jsonb_build_object('from', OLD.status, 'to', NEW.status));
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER organization_projects_notify AFTER INSERT OR UPDATE ON public.organization_projects
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_project_change();

CREATE OR REPLACE FUNCTION public.notify_on_milestone_completed() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_org UUID; v_pname TEXT;
BEGIN
  IF NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed' THEN
    SELECT organization_id, name INTO v_org, v_pname FROM public.organization_projects WHERE id = NEW.project_id;
    PERFORM public.notify_org_members(v_org, 'milestone_completed',
      'Milestone completed: ' || NEW.title, v_pname,
      jsonb_build_object('project_id', NEW.project_id, 'milestone_id', NEW.id),
      NULL, NULL, NULL, NEW.project_id);
    PERFORM public.notify_project_employees(NEW.project_id, 'milestone_completed',
      'Milestone completed: ' || NEW.title, v_pname,
      jsonb_build_object('milestone_id', NEW.id));
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER project_milestones_notify AFTER UPDATE ON public.project_milestones
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_milestone_completed();

CREATE OR REPLACE FUNCTION public.notify_on_project_document() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.notify_org_members(NEW.organization_id, 'document_uploaded',
    'Document uploaded: ' || NEW.name, NULL,
    jsonb_build_object('project_id', NEW.project_id, 'document_id', NEW.id),
    NULL, NULL, NULL, NEW.project_id);
  PERFORM public.notify_project_employees(NEW.project_id, 'document_uploaded',
    'Document uploaded: ' || NEW.name, NULL, jsonb_build_object('document_id', NEW.id));
  RETURN NEW;
END $$;
CREATE TRIGGER project_documents_notify AFTER INSERT ON public.project_documents
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_project_document();

-- new message: notify other participants
CREATE OR REPLACE FUNCTION public.notify_on_new_message() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_org UUID; v_subj TEXT;
BEGIN
  UPDATE public.conversations SET last_message_at = NEW.created_at WHERE id = NEW.conversation_id
    RETURNING organization_id, subject INTO v_org, v_subj;

  INSERT INTO public.notifications(user_id, notification_type, title, body,
    organization_id, conversation_id, message_id)
  SELECT cp.user_id, 'new_message', COALESCE('New message: ' || v_subj, 'New message'),
    LEFT(NEW.body, 200), v_org, NEW.conversation_id, NEW.id
  FROM public.conversation_participants cp
  WHERE cp.conversation_id = NEW.conversation_id
    AND cp.user_id <> COALESCE(NEW.sender_id, '00000000-0000-0000-0000-000000000000'::uuid)
    AND (NEW.internal_only = false OR public.is_employee(cp.user_id));
  RETURN NEW;
END $$;
CREATE TRIGGER messages_notify_new AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_new_message();

-- ============== AUTO CONVERSATION CREATION ==============
-- Add admins + org members + (for projects) assigned employees as participants
CREATE OR REPLACE FUNCTION public.seed_conversation_participants(_conversation_id UUID, _organization_id UUID, _project_id UUID DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.conversation_participants(conversation_id, user_id, role)
  SELECT _conversation_id, ur.user_id, 'admin'::participant_role FROM public.user_roles ur WHERE ur.role = 'admin'
  ON CONFLICT DO NOTHING;

  IF _organization_id IS NOT NULL THEN
    INSERT INTO public.conversation_participants(conversation_id, user_id, role)
    SELECT _conversation_id, m.user_id, 'organization'::participant_role FROM public.organization_members m
    WHERE m.organization_id = _organization_id ON CONFLICT DO NOTHING;
  END IF;

  IF _project_id IS NOT NULL THEN
    INSERT INTO public.conversation_participants(conversation_id, user_id, role)
    SELECT _conversation_id, pe.user_id, 'employee'::participant_role FROM public.project_employees pe
    WHERE pe.project_id = _project_id ON CONFLICT DO NOTHING;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.auto_conv_for_organization() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id UUID;
BEGIN
  INSERT INTO public.conversations(conversation_type, subject, organization_id, created_by)
  VALUES ('organization', NEW.name, NEW.id, NEW.created_by) RETURNING id INTO v_id;
  PERFORM public.seed_conversation_participants(v_id, NEW.id);
  RETURN NEW;
END $$;
CREATE TRIGGER organizations_auto_conversation AFTER INSERT ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.auto_conv_for_organization();

CREATE OR REPLACE FUNCTION public.auto_conv_for_discovery() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id UUID;
BEGIN
  IF NEW.status = 'scheduled' AND OLD.status IS DISTINCT FROM 'scheduled' THEN
    INSERT INTO public.conversations(conversation_type, subject, organization_id, discovery_id, created_by)
    VALUES ('discovery', 'Discovery', NEW.organization_id, NEW.id, auth.uid()) RETURNING id INTO v_id;
    PERFORM public.seed_conversation_participants(v_id, NEW.organization_id);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER discoveries_auto_conversation AFTER UPDATE ON public.discoveries
  FOR EACH ROW EXECUTE FUNCTION public.auto_conv_for_discovery();

CREATE OR REPLACE FUNCTION public.auto_conv_for_project() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id UUID;
BEGIN
  INSERT INTO public.conversations(conversation_type, subject, organization_id, project_id, created_by)
  VALUES ('project', NEW.name, NEW.organization_id, NEW.id, COALESCE(NEW.created_by, auth.uid())) RETURNING id INTO v_id;
  PERFORM public.seed_conversation_participants(v_id, NEW.organization_id, NEW.id);
  RETURN NEW;
END $$;
CREATE TRIGGER organization_projects_auto_conversation AFTER INSERT ON public.organization_projects
  FOR EACH ROW EXECUTE FUNCTION public.auto_conv_for_project();

CREATE OR REPLACE FUNCTION public.auto_conv_for_pricing_request() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id UUID; v_cap TEXT;
BEGIN
  SELECT name INTO v_cap FROM public.capabilities WHERE id = NEW.capability_id;
  INSERT INTO public.conversations(conversation_type, subject, organization_id, pricing_request_id, created_by)
  VALUES ('pricing_request', 'Pricing: ' || COALESCE(v_cap,'capability'), NEW.organization_id, NEW.id, COALESCE(NEW.requested_by, auth.uid()))
  RETURNING id INTO v_id;
  PERFORM public.seed_conversation_participants(v_id, NEW.organization_id);
  RETURN NEW;
END $$;
CREATE TRIGGER pricing_requests_auto_conversation AFTER INSERT ON public.pricing_requests
  FOR EACH ROW EXECUTE FUNCTION public.auto_conv_for_pricing_request();

-- When new org member added, add them to existing org conversations
CREATE OR REPLACE FUNCTION public.add_member_to_org_conversations() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.conversation_participants(conversation_id, user_id, role)
  SELECT c.id, NEW.user_id, 'organization'::participant_role FROM public.conversations c
  WHERE c.organization_id = NEW.organization_id ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER organization_members_join_conversations AFTER INSERT ON public.organization_members
  FOR EACH ROW EXECUTE FUNCTION public.add_member_to_org_conversations();

-- When employee assigned to project, add to project conversation
CREATE OR REPLACE FUNCTION public.add_employee_to_project_conversations() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.conversation_participants(conversation_id, user_id, role)
  SELECT c.id, NEW.user_id, 'employee'::participant_role FROM public.conversations c
  WHERE c.project_id = NEW.project_id ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER project_employees_join_conversations AFTER INSERT ON public.project_employees
  FOR EACH ROW EXECUTE FUNCTION public.add_employee_to_project_conversations();
