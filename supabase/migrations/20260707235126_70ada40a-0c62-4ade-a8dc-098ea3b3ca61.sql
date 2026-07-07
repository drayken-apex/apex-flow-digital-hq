
CREATE TYPE public.job_application_status AS ENUM (
  'new','reviewing','interview','offered','hired','rejected'
);

CREATE TABLE public.job_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  location TEXT,
  role_interest TEXT NOT NULL,
  experience_years INTEGER,
  work_eligibility TEXT,
  earliest_start TEXT,
  desired_pay TEXT,
  resume_url TEXT,
  portfolio_url TEXT,
  linkedin_url TEXT,
  referral_source TEXT,
  cover_letter TEXT,
  status public.job_application_status NOT NULL DEFAULT 'new',
  admin_notes TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  user_agent TEXT,
  referrer_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT INSERT ON public.job_applications TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.job_applications TO authenticated;
GRANT ALL ON public.job_applications TO service_role;

ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit an application"
  ON public.job_applications
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Admins read applications"
  ON public.job_applications
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.is_platform_owner(auth.uid()));

CREATE POLICY "Admins update applications"
  ON public.job_applications
  FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.is_platform_owner(auth.uid()))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.is_platform_owner(auth.uid()));

CREATE POLICY "Admins delete applications"
  ON public.job_applications
  FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.is_platform_owner(auth.uid()));

CREATE OR REPLACE FUNCTION public.set_job_applications_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.set_job_applications_updated_at() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_job_applications_updated_at
BEFORE UPDATE ON public.job_applications
FOR EACH ROW EXECUTE FUNCTION public.set_job_applications_updated_at();

CREATE INDEX job_applications_status_idx ON public.job_applications(status);
CREATE INDEX job_applications_created_idx ON public.job_applications(created_at DESC);
