ALTER TABLE public.prospect_companies
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS owner_name text,
  ADD COLUMN IF NOT EXISTS owner_email text,
  ADD COLUMN IF NOT EXISTS owner_phone text,
  ADD COLUMN IF NOT EXISTS owner_title text,
  ADD COLUMN IF NOT EXISTS managers jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS call_status text NOT NULL DEFAULT 'not_called',
  ADD COLUMN IF NOT EXISTS called_at timestamptz,
  ADD COLUMN IF NOT EXISTS call_notes text,
  ADD COLUMN IF NOT EXISTS distance_miles double precision;

ALTER TABLE public.prospect_companies
  DROP CONSTRAINT IF EXISTS prospect_companies_call_status_check;
ALTER TABLE public.prospect_companies
  ADD CONSTRAINT prospect_companies_call_status_check
  CHECK (call_status IN ('not_called','called','accepted','declined','no_answer','follow_up'));

CREATE INDEX IF NOT EXISTS prospect_companies_geo_idx
  ON public.prospect_companies (latitude, longitude);
CREATE INDEX IF NOT EXISTS prospect_companies_call_status_idx
  ON public.prospect_companies (call_status);