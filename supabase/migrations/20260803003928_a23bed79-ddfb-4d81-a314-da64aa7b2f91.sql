-- Niches
CREATE TABLE public.owner_niches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'active',
  priority int NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.owner_niches TO authenticated;
GRANT ALL ON public.owner_niches TO service_role;
ALTER TABLE public.owner_niches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages niches" ON public.owner_niches FOR ALL TO authenticated
  USING (public.is_platform_owner(auth.uid())) WITH CHECK (public.is_platform_owner(auth.uid()));

-- Designations (org chart)
CREATE TABLE public.org_designations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  department text,
  level text NOT NULL DEFAULT 'staff',
  reports_to_id uuid REFERENCES public.org_designations(id) ON DELETE SET NULL,
  description text,
  sort_order int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.org_designations TO authenticated;
GRANT ALL ON public.org_designations TO service_role;
ALTER TABLE public.org_designations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages designations" ON public.org_designations FOR ALL TO authenticated
  USING (public.is_platform_owner(auth.uid())) WITH CHECK (public.is_platform_owner(auth.uid()));

-- Prospect companies
CREATE TABLE public.prospect_companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  website text,
  industry text,
  niche text,
  location text,
  company_size text,
  contact_name text,
  contact_email text,
  phone text,
  fit_score int,
  fit_reason text,
  status text NOT NULL DEFAULT 'new',
  source text NOT NULL DEFAULT 'manual',
  notes text,
  last_contacted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.prospect_companies TO authenticated;
GRANT ALL ON public.prospect_companies TO service_role;
ALTER TABLE public.prospect_companies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages prospects" ON public.prospect_companies FOR ALL TO authenticated
  USING (public.is_platform_owner(auth.uid())) WITH CHECK (public.is_platform_owner(auth.uid()));

-- Outreach campaigns
CREATE TABLE public.outreach_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  niche text,
  status text NOT NULL DEFAULT 'draft',
  recipient_count int NOT NULL DEFAULT 0,
  sent_count int NOT NULL DEFAULT 0,
  failed_count int NOT NULL DEFAULT 0,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.outreach_campaigns TO authenticated;
GRANT ALL ON public.outreach_campaigns TO service_role;
ALTER TABLE public.outreach_campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages campaigns" ON public.outreach_campaigns FOR ALL TO authenticated
  USING (public.is_platform_owner(auth.uid())) WITH CHECK (public.is_platform_owner(auth.uid()));

CREATE TABLE public.outreach_sends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.outreach_campaigns(id) ON DELETE CASCADE,
  prospect_id uuid REFERENCES public.prospect_companies(id) ON DELETE SET NULL,
  recipient_email text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX outreach_sends_campaign_idx ON public.outreach_sends(campaign_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.outreach_sends TO authenticated;
GRANT ALL ON public.outreach_sends TO service_role;
ALTER TABLE public.outreach_sends ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages campaign sends" ON public.outreach_sends FOR ALL TO authenticated
  USING (public.is_platform_owner(auth.uid())) WITH CHECK (public.is_platform_owner(auth.uid()));

-- Initiatives / coming soon board
CREATE TABLE public.owner_initiatives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  category text,
  status text NOT NULL DEFAULT 'idea',
  target_date date,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.owner_initiatives TO authenticated;
GRANT ALL ON public.owner_initiatives TO service_role;
ALTER TABLE public.owner_initiatives ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages initiatives" ON public.owner_initiatives FOR ALL TO authenticated
  USING (public.is_platform_owner(auth.uid())) WITH CHECK (public.is_platform_owner(auth.uid()));

-- Revenue entries
CREATE TABLE public.revenue_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source text NOT NULL DEFAULT 'manual',
  external_id text,
  amount_cents bigint NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'USD',
  occurred_at timestamptz NOT NULL DEFAULT now(),
  description text,
  customer_name text,
  status text NOT NULL DEFAULT 'completed',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX revenue_entries_source_external_idx
  ON public.revenue_entries(source, external_id) WHERE external_id IS NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.revenue_entries TO authenticated;
GRANT ALL ON public.revenue_entries TO service_role;
ALTER TABLE public.revenue_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages revenue" ON public.revenue_entries FOR ALL TO authenticated
  USING (public.is_platform_owner(auth.uid())) WITH CHECK (public.is_platform_owner(auth.uid()));

CREATE TRIGGER owner_niches_updated BEFORE UPDATE ON public.owner_niches FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER org_designations_updated BEFORE UPDATE ON public.org_designations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER prospect_companies_updated BEFORE UPDATE ON public.prospect_companies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER outreach_campaigns_updated BEFORE UPDATE ON public.outreach_campaigns FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER owner_initiatives_updated BEFORE UPDATE ON public.owner_initiatives FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER revenue_entries_updated BEFORE UPDATE ON public.revenue_entries FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.org_designations (title, department, level, description, sort_order) VALUES
  ('Owner / Chief Executive Officer', 'Executive', 'executive', 'Final authority on strategy, pricing and hiring.', 10),
  ('Chief Financial Officer (CFO)', 'Finance', 'executive', 'Owns revenue, invoicing, payroll and financial reporting.', 20),
  ('Chief Operating Officer (COO)', 'Operations', 'executive', 'Owns delivery, staffing and day-to-day operations.', 30),
  ('Chief Technology Officer (CTO)', 'Technology', 'executive', 'Owns platform, automations and integrations.', 40),
  ('Director of Revenue', 'Growth', 'director', 'Leads the lead generation and outreach team.', 50),
  ('Lead Generation Manager', 'Growth', 'manager', 'Manages lead generators, prospect lists and campaign output.', 60),
  ('Lead Generator', 'Growth', 'staff', 'Builds prospect lists and runs first-touch outreach.', 70),
  ('Service Manager', 'Operations', 'manager', 'Schedules technicians and owns job completion quality.', 80),
  ('Technician', 'Operations', 'staff', 'Performs field or implementation work on assigned jobs.', 90),
  ('Implementation Specialist', 'Technology', 'staff', 'Configures automations and integrations for clients.', 100),
  ('Account Manager', 'Client Success', 'staff', 'Primary relationship owner for assigned organizations.', 110),
  ('Bookkeeper / Accounting', 'Finance', 'staff', 'Records revenue and reconciles Square and invoices.', 120),
  ('Administrative Assistant', 'Operations', 'staff', 'Supports scheduling, documents and inbound requests.', 130);

UPDATE public.org_designations d SET reports_to_id = o.id
FROM public.org_designations o
WHERE o.title = 'Owner / Chief Executive Officer' AND d.level = 'executive' AND d.title <> o.title;

UPDATE public.org_designations d SET reports_to_id = o.id
FROM public.org_designations o
WHERE o.title = 'Chief Financial Officer (CFO)' AND d.title IN ('Bookkeeper / Accounting');

UPDATE public.org_designations d SET reports_to_id = o.id
FROM public.org_designations o
WHERE o.title = 'Director of Revenue' AND d.title IN ('Lead Generation Manager');

UPDATE public.org_designations d SET reports_to_id = o.id
FROM public.org_designations o
WHERE o.title = 'Lead Generation Manager' AND d.title IN ('Lead Generator');

UPDATE public.org_designations d SET reports_to_id = o.id
FROM public.org_designations o
WHERE o.title = 'Chief Operating Officer (COO)' AND d.title IN ('Service Manager', 'Account Manager', 'Administrative Assistant');

UPDATE public.org_designations d SET reports_to_id = o.id
FROM public.org_designations o
WHERE o.title = 'Service Manager' AND d.title IN ('Technician');

UPDATE public.org_designations d SET reports_to_id = o.id
FROM public.org_designations o
WHERE o.title = 'Chief Technology Officer (CTO)' AND d.title IN ('Implementation Specialist');