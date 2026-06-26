
-- ENUMS
CREATE TYPE public.flow_pillar AS ENUM ('flow_foundation','flow_growth','flow_domination','flow_infinity','flow_international');
CREATE TYPE public.relationship_status AS ENUM ('lead','discovery','planning','active','growing','optimizing','inactive','former');
CREATE TYPE public.organization_type AS ENUM ('home_services','professional_services','retail','healthcare','hospitality','real_estate','trades','other');
CREATE TYPE public.timeline_event_type AS ENUM (
  'organization_created','lead_converted','discovery_scheduled','discovery_completed',
  'flow_pillar_changed','status_changed','consultation_completed','project_created',
  'document_uploaded','note_added','contact_added','employee_assigned','custom'
);

-- shared updated_at fn (reuse public.set_updated_at if present, otherwise create)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- ORGANIZATIONS
CREATE TABLE public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  legal_name TEXT,
  organization_type public.organization_type NOT NULL DEFAULT 'other',
  industry TEXT,
  website TEXT,
  email TEXT,
  phone TEXT,
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,
  country TEXT,
  flow_pillar public.flow_pillar,
  relationship_status public.relationship_status NOT NULL DEFAULT 'lead',
  areas_of_improvement TEXT,
  current_technology TEXT,
  summary TEXT,
  source_lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organizations TO authenticated;
GRANT ALL ON public.organizations TO service_role;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage organizations" ON public.organizations FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER organizations_set_updated_at BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE INDEX organizations_status_idx ON public.organizations(relationship_status);
CREATE INDEX organizations_pillar_idx ON public.organizations(flow_pillar);
CREATE INDEX organizations_type_idx ON public.organizations(organization_type);

-- CONTACTS
CREATE TABLE public.organization_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  title TEXT,
  email TEXT,
  phone TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organization_contacts TO authenticated;
GRANT ALL ON public.organization_contacts TO service_role;
ALTER TABLE public.organization_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage contacts" ON public.organization_contacts FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER contacts_set_updated_at BEFORE UPDATE ON public.organization_contacts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE INDEX contacts_org_idx ON public.organization_contacts(organization_id);

-- EMPLOYEES (Apex staff assigned to orgs)
CREATE TABLE public.organization_employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role_label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organization_employees TO authenticated;
GRANT ALL ON public.organization_employees TO service_role;
ALTER TABLE public.organization_employees ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage employees" ON public.organization_employees FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE INDEX employees_org_idx ON public.organization_employees(organization_id);

-- PROJECTS
CREATE TABLE public.organization_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'planned',
  start_date DATE,
  target_date DATE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organization_projects TO authenticated;
GRANT ALL ON public.organization_projects TO service_role;
ALTER TABLE public.organization_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage projects" ON public.organization_projects FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER projects_set_updated_at BEFORE UPDATE ON public.organization_projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE INDEX projects_org_idx ON public.organization_projects(organization_id);

-- CONSULTATIONS
CREATE TABLE public.organization_consultations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title TEXT,
  scheduled_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  summary TEXT,
  outcome TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organization_consultations TO authenticated;
GRANT ALL ON public.organization_consultations TO service_role;
ALTER TABLE public.organization_consultations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage consultations" ON public.organization_consultations FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER consultations_set_updated_at BEFORE UPDATE ON public.organization_consultations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE INDEX consultations_org_idx ON public.organization_consultations(organization_id);

-- DOCUMENTS
CREATE TABLE public.organization_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  file_url TEXT,
  file_type TEXT,
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organization_documents TO authenticated;
GRANT ALL ON public.organization_documents TO service_role;
ALTER TABLE public.organization_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage documents" ON public.organization_documents FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE INDEX documents_org_idx ON public.organization_documents(organization_id);

-- NOTES
CREATE TABLE public.organization_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organization_notes TO authenticated;
GRANT ALL ON public.organization_notes TO service_role;
ALTER TABLE public.organization_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage notes" ON public.organization_notes FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE INDEX notes_org_idx ON public.organization_notes(organization_id);

-- TIMELINE
CREATE TABLE public.organization_timeline (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type public.timeline_event_type NOT NULL,
  description TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organization_timeline TO authenticated;
GRANT ALL ON public.organization_timeline TO service_role;
ALTER TABLE public.organization_timeline ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage timeline" ON public.organization_timeline FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE INDEX timeline_org_idx ON public.organization_timeline(organization_id, occurred_at DESC);

-- Link leads → organization
ALTER TABLE public.leads ADD COLUMN organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL;

-- Auto-log status & pillar changes + creation
CREATE OR REPLACE FUNCTION public.log_organization_changes()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
    VALUES (NEW.id, NEW.created_by, 'organization_created',
            'Organization created: ' || NEW.name,
            jsonb_build_object('status', NEW.relationship_status, 'pillar', NEW.flow_pillar));
    RETURN NEW;
  END IF;

  IF NEW.relationship_status IS DISTINCT FROM OLD.relationship_status THEN
    INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
    VALUES (NEW.id, auth.uid(), 'status_changed',
            'Relationship status changed from ' || OLD.relationship_status || ' to ' || NEW.relationship_status,
            jsonb_build_object('from', OLD.relationship_status, 'to', NEW.relationship_status));
  END IF;

  IF NEW.flow_pillar IS DISTINCT FROM OLD.flow_pillar THEN
    INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
    VALUES (NEW.id, auth.uid(), 'flow_pillar_changed',
            'Flow Pillar changed from ' || COALESCE(OLD.flow_pillar::text,'none') || ' to ' || COALESCE(NEW.flow_pillar::text,'none'),
            jsonb_build_object('from', OLD.flow_pillar, 'to', NEW.flow_pillar));
  END IF;
  RETURN NEW;
END; $$;

CREATE TRIGGER organizations_log_changes
AFTER INSERT OR UPDATE ON public.organizations
FOR EACH ROW EXECUTE FUNCTION public.log_organization_changes();

-- Auto-log notes, documents, projects, consultations, contacts, employees
CREATE OR REPLACE FUNCTION public.log_org_child_insert()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ev public.timeline_event_type;
  desc_text TEXT;
BEGIN
  IF TG_TABLE_NAME = 'organization_notes' THEN
    ev := 'note_added'; desc_text := 'Internal note added';
  ELSIF TG_TABLE_NAME = 'organization_documents' THEN
    ev := 'document_uploaded'; desc_text := 'Document uploaded: ' || NEW.name;
  ELSIF TG_TABLE_NAME = 'organization_projects' THEN
    ev := 'project_created'; desc_text := 'Project created: ' || NEW.name;
  ELSIF TG_TABLE_NAME = 'organization_consultations' THEN
    ev := 'discovery_scheduled'; desc_text := 'Consultation scheduled' || COALESCE(': ' || NEW.title,'');
  ELSIF TG_TABLE_NAME = 'organization_contacts' THEN
    ev := 'contact_added'; desc_text := 'Contact added: ' || NEW.full_name;
  ELSIF TG_TABLE_NAME = 'organization_employees' THEN
    ev := 'employee_assigned'; desc_text := 'Employee assigned';
  ELSE
    RETURN NEW;
  END IF;

  INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description)
  VALUES (NEW.organization_id, auth.uid(), ev, desc_text);
  RETURN NEW;
END; $$;

CREATE TRIGGER notes_log AFTER INSERT ON public.organization_notes FOR EACH ROW EXECUTE FUNCTION public.log_org_child_insert();
CREATE TRIGGER documents_log AFTER INSERT ON public.organization_documents FOR EACH ROW EXECUTE FUNCTION public.log_org_child_insert();
CREATE TRIGGER projects_log AFTER INSERT ON public.organization_projects FOR EACH ROW EXECUTE FUNCTION public.log_org_child_insert();
CREATE TRIGGER consultations_log AFTER INSERT ON public.organization_consultations FOR EACH ROW EXECUTE FUNCTION public.log_org_child_insert();
CREATE TRIGGER contacts_log AFTER INSERT ON public.organization_contacts FOR EACH ROW EXECUTE FUNCTION public.log_org_child_insert();
CREATE TRIGGER employees_log AFTER INSERT ON public.organization_employees FOR EACH ROW EXECUTE FUNCTION public.log_org_child_insert();

-- Log consultation completion
CREATE OR REPLACE FUNCTION public.log_consultation_completed()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.completed_at IS NOT NULL AND (OLD.completed_at IS NULL) THEN
    INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description)
    VALUES (NEW.organization_id, auth.uid(), 'consultation_completed',
            'Consultation completed' || COALESCE(': ' || NEW.title,''));
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER consultations_log_complete AFTER UPDATE ON public.organization_consultations
  FOR EACH ROW EXECUTE FUNCTION public.log_consultation_completed();

-- Lead conversion RPC
CREATE OR REPLACE FUNCTION public.convert_lead_to_organization(
  _lead_id UUID,
  _flow_pillar public.flow_pillar DEFAULT NULL,
  _relationship_status public.relationship_status DEFAULT 'discovery',
  _organization_type public.organization_type DEFAULT 'other'
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_lead public.leads%ROWTYPE;
  v_org_id UUID;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT * INTO v_lead FROM public.leads WHERE id = _lead_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'lead not found'; END IF;
  IF v_lead.organization_id IS NOT NULL THEN
    RETURN v_lead.organization_id;
  END IF;

  INSERT INTO public.organizations(name, email, phone, organization_type, flow_pillar, relationship_status, source_lead_id, created_by, summary)
  VALUES (
    COALESCE(NULLIF(v_lead.business_name,''), v_lead.full_name),
    v_lead.email, v_lead.phone, _organization_type, _flow_pillar, _relationship_status, v_lead.id, auth.uid(), v_lead.message
  ) RETURNING id INTO v_org_id;

  INSERT INTO public.organization_contacts(organization_id, full_name, email, phone, is_primary)
  VALUES (v_org_id, v_lead.full_name, v_lead.email, v_lead.phone, true);

  UPDATE public.leads SET organization_id = v_org_id, status = 'converted' WHERE id = _lead_id;

  INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
  VALUES (v_org_id, auth.uid(), 'lead_converted',
          'Lead converted to organization',
          jsonb_build_object('lead_id', _lead_id));

  RETURN v_org_id;
END; $$;

GRANT EXECUTE ON FUNCTION public.convert_lead_to_organization(UUID, public.flow_pillar, public.relationship_status, public.organization_type) TO authenticated;
