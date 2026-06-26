
-- v12: Production hardening helpers

-- 1) Demo data flags so we can safely seed and purge
ALTER TABLE public.testimonials ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
ALTER TABLE public.case_studies ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;

-- 2) Launch readiness checklist
CREATE TYPE public.launch_status AS ENUM ('not_started','in_progress','blocked','complete','not_applicable');

CREATE TABLE public.launch_checklist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section text NOT NULL,
  title text NOT NULL,
  description text,
  status public.launch_status NOT NULL DEFAULT 'not_started',
  owner text,
  notes text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_checklist_items TO authenticated;
GRANT ALL ON public.launch_checklist_items TO service_role;
ALTER TABLE public.launch_checklist_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage launch checklist" ON public.launch_checklist_items
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER launch_checklist_items_updated
  BEFORE UPDATE ON public.launch_checklist_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3) Admin role grant helper (admin-only; never public)
CREATE OR REPLACE FUNCTION public.grant_admin_role(_email text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can grant admin role';
  END IF;
  SELECT id INTO _uid FROM auth.users WHERE lower(email) = lower(_email) LIMIT 1;
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'User with email % not found', _email;
  END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (_uid, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  RETURN _uid;
END;
$$;
REVOKE ALL ON FUNCTION public.grant_admin_role(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.grant_admin_role(text) TO authenticated;

-- 4) Demo data purge (admin only) — removes anything tagged is_demo
CREATE OR REPLACE FUNCTION public.purge_demo_data()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  t int; c int; o int; l int;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can purge demo data';
  END IF;
  DELETE FROM public.testimonials WHERE is_demo = true;
  GET DIAGNOSTICS t = ROW_COUNT;
  DELETE FROM public.case_studies WHERE is_demo = true;
  GET DIAGNOSTICS c = ROW_COUNT;
  DELETE FROM public.organizations WHERE is_demo = true;
  GET DIAGNOSTICS o = ROW_COUNT;
  DELETE FROM public.leads WHERE is_demo = true;
  GET DIAGNOSTICS l = ROW_COUNT;
  RETURN jsonb_build_object('testimonials',t,'case_studies',c,'organizations',o,'leads',l);
END;
$$;
REVOKE ALL ON FUNCTION public.purge_demo_data() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.purge_demo_data() TO authenticated;

-- 5) Demo data seed (admin only) — internal-only, never published
CREATE OR REPLACE FUNCTION public.seed_demo_data()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  inserted int := 0;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can seed demo data';
  END IF;

  INSERT INTO public.testimonials (author_name, author_title, company, industry, quote, rating, is_published, is_demo)
  VALUES
    ('Demo: Jane Doe','Owner','Acme HVAC','HVAC','Apex transformed our intake.',5,false,true),
    ('Demo: John Roe','GM','Riverside Plumbing','Plumbing','The AI phone caught calls we used to lose.',5,false,true)
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS inserted = ROW_COUNT;

  INSERT INTO public.case_studies (slug, title, client_name, industry, summary, is_published, is_demo)
  VALUES
    ('demo-acme','Demo: Acme HVAC overhaul','Acme HVAC','HVAC','Internal demo case study.',false,true)
  ON CONFLICT (slug) DO NOTHING;

  INSERT INTO public.leads (full_name, email, source, status, message, is_demo)
  VALUES
    ('Demo Lead','demo+lead@apex.test','demo','new','Internal demo lead',true)
  ON CONFLICT DO NOTHING;

  RETURN jsonb_build_object('ok',true);
END;
$$;
REVOKE ALL ON FUNCTION public.seed_demo_data() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.seed_demo_data() TO authenticated;

-- 6) Security summary view (admin-readable; no RLS — exposed via SECURITY DEFINER function)
CREATE OR REPLACE FUNCTION public.security_summary()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE r jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'admin only';
  END IF;
  SELECT jsonb_build_object(
    'admin_count', (SELECT count(*) FROM public.user_roles WHERE role='admin'),
    'tables_total', (SELECT count(*) FROM pg_tables WHERE schemaname='public'),
    'tables_rls_enabled', (SELECT count(*) FROM pg_tables t
        JOIN pg_class c ON c.relname=t.tablename AND c.relnamespace = 'public'::regnamespace
        WHERE t.schemaname='public' AND c.relrowsecurity),
    'tables_without_policies', (
      SELECT count(*) FROM pg_tables t
      WHERE t.schemaname='public'
        AND NOT EXISTS (SELECT 1 FROM pg_policies p WHERE p.schemaname='public' AND p.tablename=t.tablename)
    ),
    'failed_automations_7d', (SELECT count(*) FROM public.automation_runs WHERE status='failed' AND created_at > now() - interval '7 days'),
    'integration_errors', (SELECT count(*) FROM public.integration_connections WHERE status='error'),
    'demo_records', jsonb_build_object(
      'testimonials',(SELECT count(*) FROM public.testimonials WHERE is_demo),
      'case_studies',(SELECT count(*) FROM public.case_studies WHERE is_demo),
      'organizations',(SELECT count(*) FROM public.organizations WHERE is_demo),
      'leads',(SELECT count(*) FROM public.leads WHERE is_demo)
    ),
    'published_content', jsonb_build_object(
      'testimonials',(SELECT count(*) FROM public.testimonials WHERE is_published),
      'case_studies',(SELECT count(*) FROM public.case_studies WHERE is_published)
    )
  ) INTO r;
  RETURN r;
END;
$$;
REVOKE ALL ON FUNCTION public.security_summary() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.security_summary() TO authenticated;

-- 7) Seed default launch checklist
INSERT INTO public.launch_checklist_items (section, title, sort_order) VALUES
  ('Foundation systems','Leads, orgs, projects, discovery, roadmaps live',10),
  ('Foundation systems','Messaging + notifications verified',20),
  ('Public website','Marketing pages reviewed',30),
  ('Public website','SEO titles/descriptions on every route',40),
  ('Public website','Favicon, OG image, robots.txt, sitemap',50),
  ('Auth','Email + Google sign-in tested',60),
  ('Auth','Password reset flow verified',70),
  ('Admin','All admin pages load + guarded',80),
  ('Admin','Admin role assigned to founder accounts only',90),
  ('Portal','Portal pages load for org member',100),
  ('Portal','Internal notes never leak to portal',110),
  ('Employee','Employee console restricted to staff',120),
  ('Data','RLS audit complete',130),
  ('Data','Demo data purged',140),
  ('Security','Security checklist reviewed',150),
  ('Security','Secrets rotated; service role unused in client',160),
  ('Billing','Agreements + invoices end-to-end tested',170),
  ('Integrations','Prepared connections marked admin-only',180),
  ('Automations','Starter rules reviewed; no failing runs',190),
  ('Analytics','Executive dashboard reviewed',200),
  ('Content/proof','Real testimonials + case studies published',210),
  ('Final domain publish','Custom domain configured + verified',220)
ON CONFLICT DO NOTHING;
