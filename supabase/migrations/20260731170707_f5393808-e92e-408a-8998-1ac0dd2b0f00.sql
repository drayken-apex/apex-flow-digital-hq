CREATE OR REPLACE FUNCTION public.is_manager(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND _user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = 'manager'::app_role
  )
$$;
REVOKE ALL ON FUNCTION public.is_manager(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_manager(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.am_i_manager()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_manager(auth.uid())
$$;
REVOKE ALL ON FUNCTION public.am_i_manager() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.am_i_manager() TO authenticated;

-- Read access for managers
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['leads','organizations','organization_projects','discoveries','roadmaps','roadmap_items','pricing_requests','job_applications','testimonials','case_studies','notifications','project_milestones','organization_contacts']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Managers can view %1$s" ON public.%1$I', t);
    EXECUTE format('CREATE POLICY "Managers can view %1$s" ON public.%1$I FOR SELECT TO authenticated USING (public.am_i_manager())', t);
  END LOOP;
END $$;

-- Limited managerial write access
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['leads','job_applications','testimonials','case_studies','project_milestones']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Managers can update %1$s" ON public.%1$I', t);
    EXECUTE format('CREATE POLICY "Managers can update %1$s" ON public.%1$I FOR UPDATE TO authenticated USING (public.am_i_manager()) WITH CHECK (public.am_i_manager())', t);
  END LOOP;
END $$;

-- Default Manager permission grid
INSERT INTO public.role_permissions (role, permission_key, allowed, category, label, description)
VALUES
  ('manager','section.executive',true,'section','Executive','Executive KPI overview'),
  ('manager','section.leads',true,'section','Leads','Inbound submissions and lead pipeline'),
  ('manager','section.organizations',true,'section','Organizations','Organization records and members'),
  ('manager','section.projects',true,'section','Projects','Project delivery records'),
  ('manager','section.discovery',true,'section','Discovery','Discovery sessions and findings'),
  ('manager','section.roadmaps',true,'section','Roadmaps','Roadmaps and roadmap items'),
  ('manager','section.capabilities',false,'section','Capabilities','Capability catalog and pricing'),
  ('manager','section.pricing_requests',true,'section','Pricing Requests','Pricing access requests'),
  ('manager','section.agreements',false,'section','Agreements','Agreements and signatures'),
  ('manager','section.billing',false,'section','Billing','Invoices, payments and subscriptions'),
  ('manager','section.automations',false,'section','Automations','Automation rules and runs'),
  ('manager','section.integrations',false,'section','Integrations','Connected systems and sync logs'),
  ('manager','section.messages',true,'section','Messages','Conversations with organizations'),
  ('manager','section.workforce',true,'section','Workforce','Job applications and team'),
  ('manager','section.notifications',true,'section','Notifications','Platform notifications'),
  ('manager','section.content',true,'section','Content','Testimonials and case studies'),
  ('manager','section.security',false,'section','Security','Security checklist and launch readiness'),
  ('manager','action.convert_lead',true,'action','Convert leads','Turn a lead into an organization'),
  ('manager','action.manage_billing',false,'action','Manage billing','Create or change invoices and payments'),
  ('manager','action.manage_agreements',false,'action','Manage agreements','Create, send and void agreements'),
  ('manager','action.manage_automations',false,'action','Manage automations','Create, edit and retry automations'),
  ('manager','action.manage_integrations',false,'action','Manage integrations','Connect or disconnect external systems'),
  ('manager','action.manage_workforce',true,'action','Manage workforce','Review and decide job applications'),
  ('manager','action.publish_content',true,'action','Publish content','Publish testimonials and case studies'),
  ('manager','action.send_messages',true,'action','Send messages','Reply in organization conversations'),
  ('manager','action.delete_records',false,'action','Delete records','Permanently delete platform records'),
  ('manager','action.export_data',true,'action','Export data','Download platform data exports')
ON CONFLICT (role, permission_key) DO NOTHING;