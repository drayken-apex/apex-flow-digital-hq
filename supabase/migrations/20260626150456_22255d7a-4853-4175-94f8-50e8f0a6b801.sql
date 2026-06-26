
DO $$ BEGIN
  CREATE TYPE public.capability_category AS ENUM (
    'business_presence','business_communications','business_operations',
    'business_strategy','business_intelligence','custom_development',
    'apex_core','other'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.pricing_type AS ENUM (
    'one_time','monthly','setup_plus_monthly','custom','consultation_based'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.pricing_request_status AS ENUM (
    'requested','reviewing','approved','declined','converted'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'capability_requested';
EXCEPTION WHEN others THEN NULL; END $$;
DO $$ BEGIN
  ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'pricing_request_status_changed';
EXCEPTION WHEN others THEN NULL; END $$;
DO $$ BEGIN
  ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'pricing_request_converted';
EXCEPTION WHEN others THEN NULL; END $$;
DO $$ BEGIN
  ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'pricing_access_granted';
EXCEPTION WHEN others THEN NULL; END $$;

-- CAPABILITIES
CREATE TABLE IF NOT EXISTS public.capabilities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category public.capability_category NOT NULL DEFAULT 'other',
  short_description TEXT,
  full_description TEXT,
  recommended_pillar_min public.flow_pillar,
  is_active BOOLEAN NOT NULL DEFAULT false,
  is_public_preview BOOLEAN NOT NULL DEFAULT false,
  build_transfer_available BOOLEAN NOT NULL DEFAULT false,
  build_relationship_available BOOLEAN NOT NULL DEFAULT false,
  display_order INT NOT NULL DEFAULT 100,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.capabilities TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.capabilities TO authenticated;
GRANT ALL ON public.capabilities TO service_role;
ALTER TABLE public.capabilities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "capabilities admin all" ON public.capabilities FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "capabilities public preview" ON public.capabilities FOR SELECT TO anon
  USING (is_active AND is_public_preview);
CREATE POLICY "capabilities authed read active" ON public.capabilities FOR SELECT TO authenticated
  USING (is_active);
CREATE TRIGGER capabilities_set_updated_at BEFORE UPDATE ON public.capabilities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ORGANIZATION PRICING ACCESS (must exist before user_has_pricing_access)
CREATE TABLE IF NOT EXISTS public.organization_pricing_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL UNIQUE REFERENCES public.organizations(id) ON DELETE CASCADE,
  enabled BOOLEAN NOT NULL DEFAULT false,
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  granted_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organization_pricing_access TO authenticated;
GRANT ALL ON public.organization_pricing_access TO service_role;
ALTER TABLE public.organization_pricing_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pricing access admin all" ON public.organization_pricing_access FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "pricing access org read own" ON public.organization_pricing_access FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));
CREATE TRIGGER pricing_access_set_updated_at BEFORE UPDATE ON public.organization_pricing_access
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.user_has_pricing_access(_user_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members m
    JOIN public.organizations o ON o.id = m.organization_id
    JOIN public.organization_pricing_access a ON a.organization_id = o.id
    WHERE m.user_id = _user_id
      AND a.enabled = true
      AND o.relationship_status IN ('discovery','planning','active','growing','optimizing')
  );
$$;

-- CAPABILITY PRICING
CREATE TABLE IF NOT EXISTS public.capability_pricing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  capability_id UUID NOT NULL REFERENCES public.capabilities(id) ON DELETE CASCADE,
  pricing_type public.pricing_type NOT NULL DEFAULT 'custom',
  starting_price NUMERIC(12,2),
  monthly_price NUMERIC(12,2),
  setup_price NUMERIC(12,2),
  custom_required BOOLEAN NOT NULL DEFAULT false,
  build_transfer_available BOOLEAN NOT NULL DEFAULT false,
  build_relationship_available BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  internal_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.capability_pricing TO authenticated;
GRANT ALL ON public.capability_pricing TO service_role;
ALTER TABLE public.capability_pricing ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pricing admin all" ON public.capability_pricing FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "pricing org member read" ON public.capability_pricing FOR SELECT TO authenticated
  USING (public.user_has_pricing_access(auth.uid()));
CREATE TRIGGER capability_pricing_set_updated_at BEFORE UPDATE ON public.capability_pricing
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- PRICING REQUESTS
CREATE TABLE IF NOT EXISTS public.pricing_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  capability_id UUID NOT NULL REFERENCES public.capabilities(id) ON DELETE RESTRICT,
  status public.pricing_request_status NOT NULL DEFAULT 'requested',
  message TEXT,
  internal_notes TEXT,
  converted_project_id UUID REFERENCES public.organization_projects(id) ON DELETE SET NULL,
  requested_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pricing_requests TO authenticated;
GRANT ALL ON public.pricing_requests TO service_role;
ALTER TABLE public.pricing_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pricing requests admin all" ON public.pricing_requests FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "pricing requests org read own" ON public.pricing_requests FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "pricing requests org insert own" ON public.pricing_requests FOR INSERT TO authenticated
  WITH CHECK (
    public.is_org_member(auth.uid(), organization_id)
    AND public.user_has_pricing_access(auth.uid())
    AND requested_by = auth.uid()
  );
CREATE TRIGGER pricing_requests_set_updated_at BEFORE UPDATE ON public.pricing_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.log_pricing_request_changes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_cap TEXT;
BEGIN
  SELECT name INTO v_cap FROM public.capabilities WHERE id = COALESCE(NEW.capability_id, OLD.capability_id);
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
    VALUES (NEW.organization_id, COALESCE(NEW.requested_by, auth.uid()), 'capability_requested',
            'Capability requested: ' || COALESCE(v_cap,'(unknown)'),
            jsonb_build_object('pricing_request_id', NEW.id, 'capability_id', NEW.capability_id));
    RETURN NEW;
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
    VALUES (NEW.organization_id, auth.uid(), 'pricing_request_status_changed',
            'Pricing request status: ' || OLD.status || ' → ' || NEW.status,
            jsonb_build_object('pricing_request_id', NEW.id, 'capability_id', NEW.capability_id,
                               'from', OLD.status, 'to', NEW.status));
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS pricing_requests_log ON public.pricing_requests;
CREATE TRIGGER pricing_requests_log AFTER INSERT OR UPDATE ON public.pricing_requests
  FOR EACH ROW EXECUTE FUNCTION public.log_pricing_request_changes();

CREATE OR REPLACE FUNCTION public.log_pricing_access_changes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.enabled) OR
     (TG_OP = 'UPDATE' AND NEW.enabled AND NOT OLD.enabled) THEN
    NEW.granted_at := COALESCE(NEW.granted_at, now());
    NEW.granted_by := COALESCE(NEW.granted_by, auth.uid());
    INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description)
    VALUES (NEW.organization_id, auth.uid(), 'pricing_access_granted', 'Private pricing access granted');
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS pricing_access_log ON public.organization_pricing_access;
CREATE TRIGGER pricing_access_log BEFORE INSERT OR UPDATE ON public.organization_pricing_access
  FOR EACH ROW EXECUTE FUNCTION public.log_pricing_access_changes();

CREATE OR REPLACE FUNCTION public.convert_pricing_request_to_project(_request_id UUID)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_req public.pricing_requests%ROWTYPE;
  v_cap public.capabilities%ROWTYPE;
  v_project_id UUID;
  v_type public.project_type;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  SELECT * INTO v_req FROM public.pricing_requests WHERE id = _request_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'pricing request not found'; END IF;
  IF v_req.converted_project_id IS NOT NULL THEN RETURN v_req.converted_project_id; END IF;
  SELECT * INTO v_cap FROM public.capabilities WHERE id = v_req.capability_id;
  v_type := CASE v_cap.category
    WHEN 'business_presence' THEN 'website'::project_type
    WHEN 'business_communications' THEN 'communications'::project_type
    WHEN 'business_operations' THEN 'automation'::project_type
    WHEN 'business_strategy' THEN 'strategy'::project_type
    WHEN 'business_intelligence' THEN 'analytics'::project_type
    WHEN 'custom_development' THEN 'custom_development'::project_type
    WHEN 'apex_core' THEN 'custom_development'::project_type
    ELSE 'other'::project_type
  END;
  INSERT INTO public.organization_projects(
    organization_id, name, description, status, priority, project_type, created_by
  ) VALUES (
    v_req.organization_id, v_cap.name, COALESCE(v_req.message, v_cap.short_description),
    'planned', 'medium', v_type, auth.uid()
  ) RETURNING id INTO v_project_id;
  UPDATE public.pricing_requests SET status = 'converted', converted_project_id = v_project_id WHERE id = _request_id;
  INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
  VALUES (v_req.organization_id, auth.uid(), 'pricing_request_converted',
          'Pricing request converted to project: ' || v_cap.name,
          jsonb_build_object('pricing_request_id', _request_id, 'project_id', v_project_id));
  RETURN v_project_id;
END $$;

INSERT INTO public.capabilities (name, slug, category, short_description, recommended_pillar_min, is_active, is_public_preview, display_order) VALUES
  ('Website Development','website-development','business_presence','Premium custom websites engineered for conversion.','flow_foundation', false, false, 10),
  ('Website Modernization','website-modernization','business_presence','Rebuild and elevate aging sites into modern, fast platforms.','flow_foundation', false, false, 20),
  ('Landing Pages','landing-pages','business_presence','Focused campaign pages designed to convert.','flow_foundation', false, false, 30),
  ('SEO Setup','seo-setup','business_presence','Foundational technical SEO and content structuring.','flow_growth', false, false, 40),
  ('AI Receptionist','ai-receptionist','business_communications','24/7 AI phone agent that books, qualifies, and routes.','flow_foundation', false, false, 50),
  ('SMS Automation','sms-automation','business_communications','Automated SMS sequences for leads and customers.','flow_growth', false, false, 60),
  ('Email Automation','email-automation','business_communications','Lifecycle email flows tied to your CRM.','flow_growth', false, false, 70),
  ('CRM Setup','crm-setup','business_operations','CRM architecture, fields, pipelines, and rollout.','flow_foundation', false, false, 80),
  ('Workflow Automation','workflow-automation','business_operations','Custom workflows that remove manual ops work.','flow_growth', false, false, 90),
  ('Discovery Strategy','discovery-strategy','business_strategy','Structured discovery to define the Apex roadmap.','flow_foundation', false, false, 100),
  ('Organization Roadmap','organization-roadmap','business_strategy','12-month strategic roadmap with priorities.','flow_growth', false, false, 110),
  ('Analytics Dashboard','analytics-dashboard','business_intelligence','Unified dashboard across marketing, sales, and ops.','flow_growth', false, false, 120),
  ('Executive Reporting','executive-reporting','business_intelligence','Monthly executive reporting and insight deliverables.','flow_domination', false, false, 130),
  ('Custom Software','custom-software','custom_development','Custom apps and internal tools built for your business.','flow_domination', false, false, 140),
  ('Organization Portal','organization-portal','apex_core','Private client portal: discovery, roadmap, projects.','flow_foundation', false, false, 150),
  ('Employee Platform','employee-platform','apex_core','Apex employee console for delivery and project ops.','flow_domination', false, false, 160)
ON CONFLICT (slug) DO NOTHING;
