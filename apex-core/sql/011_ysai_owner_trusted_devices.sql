-- YSAI Owner Vault: trusted Windows device grants a short owner session only
-- after explicit two-factor enrollment. Random bearer is hashed, expires,
-- can be revoked, and rotates on each successful use.
CREATE TABLE IF NOT EXISTS public.ysai_owner_vault_devices (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 token_hash text UNIQUE NOT NULL CHECK(char_length(token_hash)=64),
 display_name text NOT NULL CHECK(char_length(display_name) BETWEEN 1 AND 100),
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 last_used_at timestamptz,
 revoked_at timestamptz,
 CHECK(expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS idx_ysai_owner_devices_expiry
 ON public.ysai_owner_vault_devices(expires_at);
REVOKE ALL ON public.ysai_owner_vault_devices FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
   REVOKE ALL ON public.ysai_owner_vault_devices FROM anon;
 END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
   REVOKE ALL ON public.ysai_owner_vault_devices FROM authenticated;
 END IF;
END $$;
