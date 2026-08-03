ALTER TABLE public.account_email_templates
  ADD COLUMN IF NOT EXISTS variant text NOT NULL DEFAULT 'default';

ALTER TABLE public.account_email_templates
  DROP CONSTRAINT IF EXISTS account_email_templates_pkey;

ALTER TABLE public.account_email_templates
  ADD CONSTRAINT account_email_templates_pkey PRIMARY KEY (name, variant);

ALTER TABLE public.account_email_templates
  ADD CONSTRAINT account_email_templates_variant_chk
  CHECK (variant IN ('default','client','worker','role:admin','role:manager','role:employee','role:partner','role:customer'));

ALTER TABLE public.account_email_templates
  ALTER COLUMN heading DROP NOT NULL,
  ALTER COLUMN intro DROP NOT NULL,
  ALTER COLUMN button_label DROP NOT NULL,
  ALTER COLUMN closing DROP NOT NULL,
  ALTER COLUMN signoff DROP NOT NULL,
  ALTER COLUMN subject DROP NOT NULL;