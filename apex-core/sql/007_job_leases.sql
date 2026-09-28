ALTER TABLE public.apex_jobs ADD COLUMN IF NOT EXISTS lease_token uuid;
ALTER TABLE public.apex_jobs ADD COLUMN IF NOT EXISTS lease_until timestamptz;
CREATE INDEX IF NOT EXISTS apex_jobs_lease_idx ON public.apex_jobs (lease_until) WHERE status = 'running';
