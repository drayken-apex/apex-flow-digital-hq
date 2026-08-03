CREATE TABLE public.account_email_templates (
  name text PRIMARY KEY,
  subject text NOT NULL,
  heading text NOT NULL,
  intro text NOT NULL,
  button_label text NOT NULL,
  closing text NOT NULL,
  signoff text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);

GRANT SELECT, INSERT, UPDATE ON public.account_email_templates TO authenticated;
GRANT ALL ON public.account_email_templates TO service_role;

ALTER TABLE public.account_email_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner can read account email templates"
ON public.account_email_templates FOR SELECT TO authenticated
USING (public.is_platform_owner(auth.uid()));

CREATE POLICY "Owner can create account email templates"
ON public.account_email_templates FOR INSERT TO authenticated
WITH CHECK (public.is_platform_owner(auth.uid()));

CREATE POLICY "Owner can update account email templates"
ON public.account_email_templates FOR UPDATE TO authenticated
USING (public.is_platform_owner(auth.uid()))
WITH CHECK (public.is_platform_owner(auth.uid()));