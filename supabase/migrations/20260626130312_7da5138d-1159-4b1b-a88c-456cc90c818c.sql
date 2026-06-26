
ALTER TYPE public.lead_status ADD VALUE IF NOT EXISTS 'consultation_scheduled';

ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS admin_notes text;
