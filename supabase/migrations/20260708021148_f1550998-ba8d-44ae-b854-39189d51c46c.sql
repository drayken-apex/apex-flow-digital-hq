
-- 1) Lock down internal email queue helpers (service_role only)
REVOKE EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.delete_email(text, bigint) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.email_queue_dispatch() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.email_queue_wake() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.delete_email(text, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.email_queue_dispatch() TO service_role;
GRANT EXECUTE ON FUNCTION public.email_queue_wake() TO service_role;

-- 2) Pin search_path on the queue functions
ALTER FUNCTION public.enqueue_email(text, jsonb) SET search_path = pgmq, public;
ALTER FUNCTION public.delete_email(text, bigint) SET search_path = pgmq, public;
ALTER FUNCTION public.read_email_batch(text, integer, integer) SET search_path = pgmq, public;
ALTER FUNCTION public.move_to_dlq(text, text, bigint, jsonb) SET search_path = pgmq, public;

-- 3) Revoke anon EXECUTE on user-facing SECURITY DEFINER helpers.
--    These are RLS/policy helpers called on behalf of signed-in users;
--    unauthenticated callers have no legitimate reason to invoke them directly.
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_org_member(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_conversation_participant(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_assigned_employee(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.project_org(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.user_has_pricing_access(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.sign_agreement(uuid, text) FROM anon;

-- 4) Member SELECT policies for organization_documents and organization_notes
CREATE POLICY "Members read organization documents"
  ON public.organization_documents
  FOR SELECT
  TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Members read organization notes"
  ON public.organization_notes
  FOR SELECT
  TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));

-- 5) Tighten agreements "Org members update sign metadata" WITH CHECK.
--    Column-level immutability is enforced by trg_enforce_agreement_member_update;
--    this restricts the resulting status to signing outcomes as defense in depth.
DROP POLICY IF EXISTS "Org members update sign metadata" ON public.agreements;
CREATE POLICY "Org members update sign metadata"
  ON public.agreements
  FOR UPDATE
  TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id))
  WITH CHECK (
    public.is_org_member(auth.uid(), organization_id)
    AND status IN ('sent'::agreement_status, 'viewed'::agreement_status, 'accepted'::agreement_status, 'declined'::agreement_status)
  );

-- 6) Tighten public job_applications INSERT so applicants cannot self-elevate
--    (status/admin_notes must stay at defaults) and must supply valid inputs.
DROP POLICY IF EXISTS "Anyone can submit an application" ON public.job_applications;
CREATE POLICY "Anyone can submit an application"
  ON public.job_applications
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    full_name IS NOT NULL AND length(btrim(full_name)) BETWEEN 2 AND 200
    AND email IS NOT NULL AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' AND length(email) <= 320
    AND role_interest IS NOT NULL AND length(btrim(role_interest)) BETWEEN 2 AND 200
    AND status = 'new'::job_application_status
    AND admin_notes IS NULL
  );
