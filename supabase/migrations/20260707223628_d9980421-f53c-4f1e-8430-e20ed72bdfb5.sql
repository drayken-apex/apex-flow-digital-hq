-- 1. Exclude internal conversations from the org-member SELECT policy so
--    non-admin org members cannot see subject/metadata of staff-only threads.
DROP POLICY IF EXISTS "Org members read org conversations" ON public.conversations;
CREATE POLICY "Org members read org conversations"
  ON public.conversations
  FOR SELECT
  TO authenticated
  USING (
    organization_id IS NOT NULL
    AND is_org_member(auth.uid(), organization_id)
    AND COALESCE(is_internal, false) = false
  );

-- 2. Lock down user_roles: only admins may INSERT / UPDATE / DELETE. Regular
--    users cannot mutate their own roles (prevents privilege escalation).
CREATE POLICY "Admins insert roles"
  ON public.user_roles
  FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins update roles"
  ON public.user_roles
  FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins delete roles"
  ON public.user_roles
  FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- 3. Revoke default EXECUTE on SECURITY DEFINER helpers from PUBLIC and grant
--    only to the roles that must call them. handle_new_user is fired by an
--    auth trigger and does not need any client-callable grants.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Role check helpers: called from RLS as auth.uid(); only authenticated users
-- need EXECUTE. Revoke from anon/PUBLIC.
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_org_member(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_assigned_employee(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_conversation_participant(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.user_has_pricing_access(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.project_org(uuid) FROM PUBLIC, anon;

-- Admin-only maintenance functions: revoke from anon; authenticated is fine
-- because the function bodies themselves check has_role(admin) and raise.
REVOKE EXECUTE ON FUNCTION public.purge_demo_data() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.seed_demo_data() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.convert_pricing_request_to_project(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.convert_roadmap_item_to_project(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.convert_recommendation_to_project(uuid) FROM PUBLIC, anon;

-- Signature function: authenticated org members only.
REVOKE EXECUTE ON FUNCTION public.sign_agreement(uuid, text) FROM PUBLIC, anon;

-- Health-score readers used by admin/portal UIs.
REVOKE EXECUTE ON FUNCTION public.compute_project_health(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.compute_organization_health(uuid) FROM PUBLIC, anon;