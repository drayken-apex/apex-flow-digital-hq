CREATE TABLE public.role_permissions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  role public.app_role NOT NULL,
  permission_key text NOT NULL,
  allowed boolean NOT NULL DEFAULT false,
  category text NOT NULL DEFAULT 'section',
  label text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (role, permission_key)
);

GRANT SELECT ON public.role_permissions TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.role_permissions TO authenticated;
GRANT ALL ON public.role_permissions TO service_role;

ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Signed-in users can read permissions"
  ON public.role_permissions FOR SELECT TO authenticated USING (true);

CREATE POLICY "Only platform owners can manage permissions"
  ON public.role_permissions FOR ALL TO authenticated
  USING (public.is_platform_owner(auth.uid()))
  WITH CHECK (public.is_platform_owner(auth.uid()));

CREATE TRIGGER role_permissions_set_updated_at
  BEFORE UPDATE ON public.role_permissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.has_permission(_user_id uuid, _permission_key text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    CASE
      WHEN _user_id IS NULL OR _user_id <> auth.uid() THEN false
      WHEN public.is_platform_owner(_user_id) THEN true
      ELSE EXISTS (
        SELECT 1
        FROM public.user_roles ur
        JOIN public.role_permissions rp
          ON rp.role = ur.role
         AND rp.permission_key = _permission_key
        WHERE ur.user_id = _user_id
          AND rp.allowed
      )
    END
$$;

REVOKE ALL ON FUNCTION public.has_permission(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_permission(uuid, text) TO authenticated, service_role;

INSERT INTO public.role_permissions (role, permission_key, allowed, category, label, description)
VALUES
  ('admin','section.executive',true,'section','Executive','Executive KPI overview'),
  ('admin','section.leads',true,'section','Leads','Inbound submissions and lead pipeline'),
  ('admin','section.organizations',true,'section','Organizations','Organization records and members'),
  ('admin','section.projects',true,'section','Projects','Project delivery records'),
  ('admin','section.discovery',true,'section','Discovery','Discovery sessions and findings'),
  ('admin','section.roadmaps',true,'section','Roadmaps','Roadmaps and roadmap items'),
  ('admin','section.capabilities',true,'section','Capabilities','Capability catalog and pricing'),
  ('admin','section.pricing_requests',true,'section','Pricing Requests','Pricing access requests'),
  ('admin','section.agreements',true,'section','Agreements','Agreements and signatures'),
  ('admin','section.billing',true,'section','Billing','Invoices, payments and subscriptions'),
  ('admin','section.automations',true,'section','Automations','Automation rules and runs'),
  ('admin','section.integrations',true,'section','Integrations','Connected systems and sync logs'),
  ('admin','section.messages',true,'section','Messages','Conversations with organizations'),
  ('admin','section.workforce',true,'section','Workforce','Job applications and team'),
  ('admin','section.notifications',true,'section','Notifications','Platform notifications'),
  ('admin','section.content',true,'section','Content','Testimonials and case studies'),
  ('admin','section.security',true,'section','Security','Security checklist and launch readiness'),
  ('admin','action.convert_lead',true,'action','Convert leads','Turn a lead into an organization'),
  ('admin','action.manage_billing',false,'action','Manage billing','Create or change invoices and payments'),
  ('admin','action.manage_agreements',true,'action','Manage agreements','Create, send and void agreements'),
  ('admin','action.manage_automations',true,'action','Manage automations','Create, edit and retry automations'),
  ('admin','action.manage_integrations',false,'action','Manage integrations','Connect or disconnect external systems'),
  ('admin','action.manage_workforce',true,'action','Manage workforce','Review and decide job applications'),
  ('admin','action.publish_content',true,'action','Publish content','Publish testimonials and case studies'),
  ('admin','action.send_messages',true,'action','Send messages','Reply in organization conversations'),
  ('admin','action.delete_records',false,'action','Delete records','Permanently delete platform records'),
  ('admin','action.export_data',false,'action','Export data','Download platform data exports'),

  ('employee','section.projects',true,'section','Projects','Project delivery records'),
  ('employee','section.discovery',true,'section','Discovery','Discovery sessions and findings'),
  ('employee','section.roadmaps',true,'section','Roadmaps','Roadmaps and roadmap items'),
  ('employee','section.messages',true,'section','Messages','Conversations with organizations'),
  ('employee','section.notifications',true,'section','Notifications','Platform notifications'),
  ('employee','section.organizations',false,'section','Organizations','Organization records and members'),
  ('employee','section.leads',false,'section','Leads','Inbound submissions and lead pipeline'),
  ('employee','section.billing',false,'section','Billing','Invoices, payments and subscriptions'),
  ('employee','section.workforce',false,'section','Workforce','Job applications and team'),
  ('employee','section.content',false,'section','Content','Testimonials and case studies'),
  ('employee','action.send_messages',true,'action','Send messages','Reply in organization conversations'),
  ('employee','action.convert_lead',false,'action','Convert leads','Turn a lead into an organization'),
  ('employee','action.manage_billing',false,'action','Manage billing','Create or change invoices and payments'),
  ('employee','action.delete_records',false,'action','Delete records','Permanently delete platform records'),
  ('employee','action.export_data',false,'action','Export data','Download platform data exports'),

  ('partner','section.projects',true,'section','Projects','Project delivery records'),
  ('partner','section.messages',true,'section','Messages','Conversations with organizations'),
  ('partner','section.notifications',true,'section','Notifications','Platform notifications'),
  ('partner','action.send_messages',true,'action','Send messages','Reply in organization conversations'),
  ('partner','action.export_data',false,'action','Export data','Download platform data exports'),
  ('partner','action.delete_records',false,'action','Delete records','Permanently delete platform records'),

  ('customer','section.projects',true,'section','Projects','Project delivery records'),
  ('customer','section.billing',true,'section','Billing','Invoices, payments and subscriptions'),
  ('customer','section.agreements',true,'section','Agreements','Agreements and signatures'),
  ('customer','section.messages',true,'section','Messages','Conversations with organizations'),
  ('customer','section.notifications',true,'section','Notifications','Platform notifications'),
  ('customer','action.send_messages',true,'action','Send messages','Reply in organization conversations'),
  ('customer','action.export_data',false,'action','Export data','Download platform data exports'),
  ('customer','action.delete_records',false,'action','Delete records','Permanently delete platform records');
