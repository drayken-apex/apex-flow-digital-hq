-- YSAI Owner Vault: explicit two-factor enrollment. Never assign an owner
-- role merely because a client supplies a Google email or phone number.
CREATE TABLE IF NOT EXISTS public.ysai_owner_vault_enrollment (
  id smallint PRIMARY KEY DEFAULT 1 CHECK(id=1),
  google_user_id uuid NOT NULL,
  google_email text NOT NULL CHECK(char_length(google_email) BETWEEN 5 AND 320),
  phone_user_id uuid NOT NULL,
  phone_e164 text NOT NULL CHECK(phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.ysai_owner_vault_sessions (
  token_hash text PRIMARY KEY CHECK(char_length(token_hash)=64),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  last_used_at timestamptz,
  CHECK(expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS idx_ysai_vault_session_expiration
ON public.ysai_owner_vault_sessions(expires_at);
CREATE TABLE IF NOT EXISTS public.ysai_owner_vault_used_sms_proofs (
  proof_hash text PRIMARY KEY CHECK(char_length(proof_hash)=64),
  accepted_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.ysai_owner_vault_enrollment FROM PUBLIC;
REVOKE ALL ON public.ysai_owner_vault_sessions FROM PUBLIC;
REVOKE ALL ON public.ysai_owner_vault_used_sms_proofs FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
    REVOKE ALL ON public.ysai_owner_vault_enrollment FROM anon;
    REVOKE ALL ON public.ysai_owner_vault_sessions FROM anon;
    REVOKE ALL ON public.ysai_owner_vault_used_sms_proofs FROM anon;
  END IF;
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
    REVOKE ALL ON public.ysai_owner_vault_enrollment FROM authenticated;
    REVOKE ALL ON public.ysai_owner_vault_sessions FROM authenticated;
    REVOKE ALL ON public.ysai_owner_vault_used_sms_proofs FROM authenticated;
  END IF;
END $$;
