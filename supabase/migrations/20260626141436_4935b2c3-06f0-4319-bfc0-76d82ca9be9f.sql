
-- 1. Enums --------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.project_status AS ENUM (
    'planned','discovery','in_progress','waiting_on_organization','review','completed','on_hold','cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.project_priority AS ENUM ('low','medium','high','critical');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.project_type AS ENUM (
    'website','ai_receptionist','communications','automation','crm','strategy','analytics','seo','custom_development','other'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Add 'employee' to app_role
DO $$ BEGIN
  ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'employee';
EXCEPTION WHEN others THEN NULL; END $$;

-- Add new timeline event types
DO $$ BEGIN ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'project_status_changed'; EXCEPTION WHEN others THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'project_completed'; EXCEPTION WHEN others THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'project_assigned'; EXCEPTION WHEN others THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'milestone_added'; EXCEPTION WHEN others THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'milestone_completed'; EXCEPTION WHEN others THEN NULL; END $$;

-- 2. Extend organization_projects --------------------------------------
ALTER TABLE public.organization_projects
  ALTER COLUMN status DROP DEFAULT;

-- Convert status to enum
ALTER TABLE public.organization_projects
  ALTER COLUMN status TYPE public.project_status
  USING (
    CASE lower(status)
      WHEN 'planned' THEN 'planned'
      WHEN 'discovery' THEN 'discovery'
      WHEN 'in_progress' THEN 'in_progress'
      WHEN 'in progress' THEN 'in_progress'
      WHEN 'review' THEN 'review'
      WHEN 'completed' THEN 'completed'
      WHEN 'on_hold' THEN 'on_hold'
      WHEN 'on hold' THEN 'on_hold'
      WHEN 'cancelled' THEN 'cancelled'
      ELSE 'planned'
    END
  )::public.project_status;

ALTER TABLE public.organization_projects
  ALTER COLUMN status SET DEFAULT 'planned';

ALTER TABLE public.organization_projects
  ADD COLUMN IF NOT EXISTS priority public.project_priority NOT NULL DEFAULT 'medium',
  ADD COLUMN IF NOT EXISTS project_type public.project_type NOT NULL DEFAULT 'other',
  ADD COLUMN IF NOT EXISTS flow_pillar public.flow_pillar,
  ADD COLUMN IF NOT EXISTS internal_notes TEXT,
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- 3. New tables --------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.organization_projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'pending',
  assigned_employee_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.project_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.organization_projects(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  document_kind TEXT NOT NULL DEFAULT 'deliverable',
  file_url TEXT,
  file_type TEXT,
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.project_employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.organization_projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role_label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(project_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.project_areas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.organization_projects(id) ON DELETE CASCADE,
  area TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(project_id, area)
);

CREATE TABLE IF NOT EXISTS public.project_timeline (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.organization_projects(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type public.timeline_event_type NOT NULL,
  description TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  member_role TEXT NOT NULL DEFAULT 'owner',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(organization_id, user_id)
);

-- 4. Grants ------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_milestones TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_documents TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_employees TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_areas TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_timeline TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organization_members TO authenticated;
GRANT ALL ON public.project_milestones, public.project_documents, public.project_employees,
            public.project_areas, public.project_timeline, public.organization_members TO service_role;

-- 5. RLS ---------------------------------------------------------------
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_timeline ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;

-- Helper functions
CREATE OR REPLACE FUNCTION public.is_org_member(_user_id UUID, _organization_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.organization_members
                 WHERE user_id = _user_id AND organization_id = _organization_id);
$$;

CREATE OR REPLACE FUNCTION public.is_assigned_employee(_user_id UUID, _project_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.project_employees
                 WHERE user_id = _user_id AND project_id = _project_id);
$$;

CREATE OR REPLACE FUNCTION public.project_org(_project_id UUID)
RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT organization_id FROM public.organization_projects WHERE id = _project_id;
$$;

-- organization_projects RLS (extend; drop existing all-admin if present to recreate)
DROP POLICY IF EXISTS "Admins manage projects" ON public.organization_projects;
DROP POLICY IF EXISTS "Members read projects" ON public.organization_projects;
DROP POLICY IF EXISTS "Employees read assigned" ON public.organization_projects;

CREATE POLICY "Admins manage projects" ON public.organization_projects
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE POLICY "Members read projects" ON public.organization_projects
  FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Employees read assigned" ON public.organization_projects
  FOR SELECT TO authenticated
  USING (public.is_assigned_employee(auth.uid(), id));

-- project_milestones
CREATE POLICY "Admins manage milestones" ON public.project_milestones
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Members read milestones" ON public.project_milestones
  FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), public.project_org(project_id)));
CREATE POLICY "Employees read milestones" ON public.project_milestones
  FOR SELECT TO authenticated
  USING (public.is_assigned_employee(auth.uid(), project_id));

-- project_documents
CREATE POLICY "Admins manage project documents" ON public.project_documents
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Members read project documents" ON public.project_documents
  FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "Employees read project documents" ON public.project_documents
  FOR SELECT TO authenticated
  USING (public.is_assigned_employee(auth.uid(), project_id));

-- project_employees
CREATE POLICY "Admins manage project assignees" ON public.project_employees
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Employee read own assignments" ON public.project_employees
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "Members read project assignees" ON public.project_employees
  FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), public.project_org(project_id)));

-- project_areas
CREATE POLICY "Admins manage project areas" ON public.project_areas
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Members read project areas" ON public.project_areas
  FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), public.project_org(project_id)));
CREATE POLICY "Employees read project areas" ON public.project_areas
  FOR SELECT TO authenticated
  USING (public.is_assigned_employee(auth.uid(), project_id));

-- project_timeline (read-only for members/employees; admins manage; triggers also insert)
CREATE POLICY "Admins manage project timeline" ON public.project_timeline
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Members read project timeline" ON public.project_timeline
  FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "Employees read project timeline" ON public.project_timeline
  FOR SELECT TO authenticated
  USING (public.is_assigned_employee(auth.uid(), project_id));

-- organization_members
CREATE POLICY "Admins manage members" ON public.organization_members
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Members read own membership" ON public.organization_members
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- 6. updated_at triggers ----------------------------------------------
DROP TRIGGER IF EXISTS set_milestones_updated_at ON public.project_milestones;
CREATE TRIGGER set_milestones_updated_at BEFORE UPDATE ON public.project_milestones
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. Timeline log triggers --------------------------------------------
CREATE OR REPLACE FUNCTION public.log_project_changes()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  desc_text TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.project_timeline(project_id, organization_id, actor_id, event_type, description, metadata)
    VALUES (NEW.id, NEW.organization_id, COALESCE(NEW.created_by, auth.uid()),
            'project_created', 'Project created: ' || NEW.name,
            jsonb_build_object('status', NEW.status, 'priority', NEW.priority, 'type', NEW.project_type));
    INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
    VALUES (NEW.organization_id, COALESCE(NEW.created_by, auth.uid()),
            'project_created', 'Project created: ' || NEW.name,
            jsonb_build_object('project_id', NEW.id));
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    desc_text := 'Status changed from ' || OLD.status || ' to ' || NEW.status;
    INSERT INTO public.project_timeline(project_id, organization_id, actor_id, event_type, description, metadata)
    VALUES (NEW.id, NEW.organization_id, auth.uid(),
            'project_status_changed', desc_text,
            jsonb_build_object('from', OLD.status, 'to', NEW.status));

    IF NEW.status = 'completed' AND OLD.status <> 'completed' THEN
      NEW.completed_at := COALESCE(NEW.completed_at, now());
      INSERT INTO public.project_timeline(project_id, organization_id, actor_id, event_type, description)
      VALUES (NEW.id, NEW.organization_id, auth.uid(), 'project_completed', 'Project completed: ' || NEW.name);
      INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
      VALUES (NEW.organization_id, auth.uid(), 'project_completed', 'Project completed: ' || NEW.name,
              jsonb_build_object('project_id', NEW.id));
    END IF;
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS log_project_changes_ins ON public.organization_projects;
CREATE TRIGGER log_project_changes_ins AFTER INSERT ON public.organization_projects
  FOR EACH ROW EXECUTE FUNCTION public.log_project_changes();
DROP TRIGGER IF EXISTS log_project_changes_upd ON public.organization_projects;
CREATE TRIGGER log_project_changes_upd BEFORE UPDATE ON public.organization_projects
  FOR EACH ROW EXECUTE FUNCTION public.log_project_changes();

-- Milestone triggers
CREATE OR REPLACE FUNCTION public.log_milestone_changes()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_org UUID;
BEGIN
  SELECT organization_id INTO v_org FROM public.organization_projects WHERE id = COALESCE(NEW.project_id, OLD.project_id);

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.project_timeline(project_id, organization_id, actor_id, event_type, description)
    VALUES (NEW.project_id, v_org, auth.uid(), 'milestone_added', 'Milestone added: ' || NEW.title);
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF (NEW.status = 'completed' AND OLD.status <> 'completed') OR
       (NEW.completed_at IS NOT NULL AND OLD.completed_at IS NULL) THEN
      NEW.completed_at := COALESCE(NEW.completed_at, now());
      NEW.status := 'completed';
      INSERT INTO public.project_timeline(project_id, organization_id, actor_id, event_type, description)
      VALUES (NEW.project_id, v_org, auth.uid(), 'milestone_completed', 'Milestone completed: ' || NEW.title);
      INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
      VALUES (v_org, auth.uid(), 'milestone_completed', 'Milestone completed: ' || NEW.title,
              jsonb_build_object('project_id', NEW.project_id));
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS log_milestone_ins ON public.project_milestones;
CREATE TRIGGER log_milestone_ins AFTER INSERT ON public.project_milestones
  FOR EACH ROW EXECUTE FUNCTION public.log_milestone_changes();
DROP TRIGGER IF EXISTS log_milestone_upd ON public.project_milestones;
CREATE TRIGGER log_milestone_upd BEFORE UPDATE ON public.project_milestones
  FOR EACH ROW EXECUTE FUNCTION public.log_milestone_changes();

-- Document upload trigger
CREATE OR REPLACE FUNCTION public.log_project_document()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.project_timeline(project_id, organization_id, actor_id, event_type, description, metadata)
  VALUES (NEW.project_id, NEW.organization_id, auth.uid(), 'document_uploaded',
          'Document uploaded: ' || NEW.name, jsonb_build_object('kind', NEW.document_kind));
  INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
  VALUES (NEW.organization_id, auth.uid(), 'document_uploaded',
          'Project document uploaded: ' || NEW.name,
          jsonb_build_object('project_id', NEW.project_id));
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS log_project_document_ins ON public.project_documents;
CREATE TRIGGER log_project_document_ins AFTER INSERT ON public.project_documents
  FOR EACH ROW EXECUTE FUNCTION public.log_project_document();

-- Project employee assignment trigger
CREATE OR REPLACE FUNCTION public.log_project_assignment()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_org UUID;
BEGIN
  SELECT organization_id INTO v_org FROM public.organization_projects WHERE id = NEW.project_id;
  INSERT INTO public.project_timeline(project_id, organization_id, actor_id, event_type, description, metadata)
  VALUES (NEW.project_id, v_org, auth.uid(), 'project_assigned', 'Employee assigned to project',
          jsonb_build_object('user_id', NEW.user_id, 'role', NEW.role_label));
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS log_project_assignment_ins ON public.project_employees;
CREATE TRIGGER log_project_assignment_ins AFTER INSERT ON public.project_employees
  FOR EACH ROW EXECUTE FUNCTION public.log_project_assignment();
