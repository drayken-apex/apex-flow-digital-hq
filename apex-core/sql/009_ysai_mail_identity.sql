-- Scoped, explicitly enrolled owner identities. Possession of an address
-- alone never grants admin access; requires bootstrap + a live verified token.
CREATE TABLE IF NOT EXISTS public.ysai_mail_identity_links (
  user_id uuid PRIMARY KEY,
  issuer text NOT NULL CHECK (char_length(issuer) BETWEEN 8 AND 300),
  subject text NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 240),
  email text NOT NULL CHECK (char_length(email) BETWEEN 5 AND 320),
  owner_granted_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (issuer, subject)
);
REVOKE ALL ON public.ysai_mail_identity_links FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
    REVOKE ALL ON public.ysai_mail_identity_links FROM anon;
  END IF;
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
    REVOKE ALL ON public.ysai_mail_identity_links FROM authenticated;
  END IF;
END $$;
