-- Owner approvals require a verified owner session and a trusted source IP.
-- Core is the only writer; browser roles receive no direct access to these rows.

CREATE TABLE IF NOT EXISTS public.apex_owner_ip_allowlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  network_cidr cidr NOT NULL,
  label text NOT NULL CHECK (length(label) BETWEEN 1 AND 80),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  UNIQUE (owner_id, network_cidr)
);
CREATE INDEX IF NOT EXISTS apex_owner_ip_allowlist_owner_idx
  ON public.apex_owner_ip_allowlist (owner_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.apex_owner_ip_enrollment_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  detected_ip inet NOT NULL,
  network_cidr cidr NOT NULL,
  label text NOT NULL CHECK (length(label) BETWEEN 1 AND 80),
  expires_at timestamptz,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','APPROVED','REJECTED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  acted_at timestamptz,
  acted_by uuid,
  action_id text
);
CREATE INDEX IF NOT EXISTS apex_owner_ip_requests_owner_idx
  ON public.apex_owner_ip_enrollment_requests (owner_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.apex_owner_ip_bootstrap (
  owner_id uuid PRIMARY KEY,
  entry_id uuid NOT NULL REFERENCES public.apex_owner_ip_allowlist(id),
  used_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.apex_owner_ip_allowlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.apex_owner_ip_enrollment_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.apex_owner_ip_bootstrap ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.apex_owner_ip_allowlist FROM PUBLIC;
REVOKE ALL ON public.apex_owner_ip_enrollment_requests FROM PUBLIC;
REVOKE ALL ON public.apex_owner_ip_bootstrap FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON public.apex_owner_ip_allowlist FROM authenticated';
    EXECUTE 'REVOKE ALL ON public.apex_owner_ip_enrollment_requests FROM authenticated';
    EXECUTE 'REVOKE ALL ON public.apex_owner_ip_bootstrap FROM authenticated';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON public.apex_owner_ip_allowlist FROM anon';
    EXECUTE 'REVOKE ALL ON public.apex_owner_ip_enrollment_requests FROM anon';
    EXECUTE 'REVOKE ALL ON public.apex_owner_ip_bootstrap FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    EXECUTE 'GRANT ALL ON public.apex_owner_ip_allowlist TO service_role';
    EXECUTE 'GRANT ALL ON public.apex_owner_ip_enrollment_requests TO service_role';
    EXECUTE 'GRANT ALL ON public.apex_owner_ip_bootstrap TO service_role';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.apex_owner_ip_bootstrap(uuid, inet, text, jsonb, text) TO service_role';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.apex_owner_ip_approve_request(uuid, uuid, inet, uuid, jsonb, text) TO service_role';
  END IF;
END $$;

-- One-time bootstrap can only seed the actual loopback peer of the Core host.
CREATE OR REPLACE FUNCTION public.apex_owner_ip_bootstrap(
  p_owner_id uuid,
  p_source_ip inet,
  p_label text,
  p_identity jsonb,
  p_action_id text
)
RETURNS TABLE (allowed boolean, reason text, entry_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_entry_id uuid;
  v_allowed boolean := false;
  v_reason text := 'bootstrap_already_used_or_allowlist_not_empty';
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_owner_id::text, 0));
  IF NOT (p_source_ip <<= '127.0.0.0/8'::cidr OR p_source_ip = '::1'::inet OR p_source_ip <<= '::ffff:127.0.0.0/104'::cidr) THEN
    v_reason := 'local_source_required';
  ELSIF EXISTS (SELECT 1 FROM apex_owner_ip_allowlist WHERE owner_id = p_owner_id)
     OR EXISTS (SELECT 1 FROM apex_owner_ip_bootstrap WHERE owner_id = p_owner_id) THEN
    v_reason := 'bootstrap_already_used_or_allowlist_not_empty';
  ELSE
    INSERT INTO apex_owner_ip_allowlist (owner_id, network_cidr, label)
    VALUES (p_owner_id, network(p_source_ip), left(trim(p_label), 80))
    RETURNING id INTO v_entry_id;
    INSERT INTO apex_owner_ip_bootstrap (owner_id, entry_id) VALUES (p_owner_id, v_entry_id);
    v_allowed := true;
    v_reason := 'initial_local_bootstrap';
  END IF;
  INSERT INTO apex_audit_events (actor_id, actor_kind, action, target, permission_level, outcome, detail)
  VALUES (
    p_owner_id, 'user', 'owner.ip.bootstrap', p_action_id, 'OWNER_ONLY',
    CASE WHEN v_allowed THEN 'ok' ELSE 'denied' END,
    jsonb_build_object('identity', p_identity, 'source_ip', host(p_source_ip), 'allowed', v_allowed, 'reason', v_reason, 'action_id', p_action_id)
  );
  RETURN QUERY SELECT v_allowed, v_reason, v_entry_id;
END;
$$;

-- The request is only applied after a second authenticated owner action from a
-- currently trusted address. The allowlist check and write are one transaction.
CREATE OR REPLACE FUNCTION public.apex_owner_ip_approve_request(
  p_owner_id uuid,
  p_request_id uuid,
  p_source_ip inet,
  p_actor_id uuid,
  p_identity jsonb,
  p_action_id text
)
RETURNS TABLE (allowed boolean, reason text, entry_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request apex_owner_ip_enrollment_requests%ROWTYPE;
  v_entry_id uuid;
  v_allowed boolean := false;
  v_reason text;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_owner_id::text, 0));
  SELECT * INTO v_request
    FROM apex_owner_ip_enrollment_requests
   WHERE id = p_request_id AND owner_id = p_owner_id
   FOR UPDATE;

  IF NOT FOUND THEN
    v_reason := 'enrollment_request_not_found';
  ELSIF v_request.status <> 'PENDING' THEN
    v_reason := 'enrollment_request_not_pending';
  ELSIF v_request.expires_at IS NOT NULL AND v_request.expires_at <= now() THEN
    v_reason := 'enrollment_request_expired';
  ELSIF NOT EXISTS (
    SELECT 1 FROM apex_owner_ip_allowlist
     WHERE owner_id = p_owner_id
       AND p_source_ip <<= network_cidr
       AND (expires_at IS NULL OR expires_at > now())
  ) THEN
    v_reason := CASE WHEN EXISTS (SELECT 1 FROM apex_owner_ip_allowlist WHERE owner_id = p_owner_id AND expires_at <= now())
      THEN 'allowlist_expired' ELSE 'new_network' END;
  ELSE
    INSERT INTO apex_owner_ip_allowlist (owner_id, network_cidr, label, expires_at)
    VALUES (p_owner_id, v_request.network_cidr, v_request.label, v_request.expires_at)
    ON CONFLICT (owner_id, network_cidr) DO UPDATE
      SET label = EXCLUDED.label, expires_at = EXCLUDED.expires_at
    RETURNING id INTO v_entry_id;
    UPDATE apex_owner_ip_enrollment_requests
       SET status = 'APPROVED', acted_at = now(), acted_by = p_actor_id, action_id = p_action_id
     WHERE id = p_request_id;
    v_allowed := true;
    v_reason := 'trusted_owner_ip_approved_enrollment';
  END IF;

  INSERT INTO apex_audit_events (actor_id, actor_kind, action, target, permission_level, outcome, detail)
  VALUES (
    p_actor_id, 'user', 'owner.ip.enrollment.approval', p_action_id, 'OWNER_ONLY',
    CASE WHEN v_allowed THEN 'ok' ELSE 'denied' END,
    jsonb_build_object('identity', p_identity, 'source_ip', host(p_source_ip), 'allowed', v_allowed, 'reason', v_reason, 'action_id', p_action_id, 'request_id', p_request_id)
  );
  RETURN QUERY SELECT v_allowed, v_reason, v_entry_id;
END;
$$;

REVOKE ALL ON FUNCTION public.apex_owner_ip_bootstrap(uuid, inet, text, jsonb, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.apex_owner_ip_approve_request(uuid, uuid, inet, uuid, jsonb, text) FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.apex_owner_ip_bootstrap(uuid, inet, text, jsonb, text) TO service_role';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.apex_owner_ip_approve_request(uuid, uuid, inet, uuid, jsonb, text) TO service_role';
  END IF;
END $$;
