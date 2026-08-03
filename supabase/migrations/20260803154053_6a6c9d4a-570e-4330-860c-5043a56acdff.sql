-- 1. Column-level lockdown of internal_notes for the Data API roles.
REVOKE SELECT, INSERT, UPDATE ON public.capability_pricing FROM authenticated, anon;
GRANT SELECT (id, capability_id, pricing_type, starting_price, monthly_price, setup_price, custom_required, build_transfer_available, build_relationship_available, notes, created_at, updated_at),
      INSERT (id, capability_id, pricing_type, starting_price, monthly_price, setup_price, custom_required, build_transfer_available, build_relationship_available, notes, created_at, updated_at),
      UPDATE (id, capability_id, pricing_type, starting_price, monthly_price, setup_price, custom_required, build_transfer_available, build_relationship_available, notes, created_at, updated_at)
  ON public.capability_pricing TO authenticated;

REVOKE SELECT, INSERT, UPDATE ON public.discoveries FROM authenticated, anon;
GRANT SELECT (id, organization_id, status, scheduled_at, completed_at, assigned_employee_id, flow_pillar, goals, challenges, current_technology, areas_of_improvement, budget_range, timeline_preference, relationship_preference, summary, created_by, created_at, updated_at),
      INSERT (id, organization_id, status, scheduled_at, completed_at, assigned_employee_id, flow_pillar, goals, challenges, current_technology, areas_of_improvement, budget_range, timeline_preference, relationship_preference, summary, created_by, created_at, updated_at),
      UPDATE (id, organization_id, status, scheduled_at, completed_at, assigned_employee_id, flow_pillar, goals, challenges, current_technology, areas_of_improvement, budget_range, timeline_preference, relationship_preference, summary, created_by, created_at, updated_at)
  ON public.discoveries TO authenticated;

REVOKE SELECT, INSERT, UPDATE ON public.organization_projects FROM authenticated, anon;
GRANT SELECT (id, organization_id, name, description, status, start_date, target_date, completed_at, created_at, updated_at, priority, project_type, flow_pillar, created_by),
      INSERT (id, organization_id, name, description, status, start_date, target_date, completed_at, created_at, updated_at, priority, project_type, flow_pillar, created_by),
      UPDATE (id, organization_id, name, description, status, start_date, target_date, completed_at, created_at, updated_at, priority, project_type, flow_pillar, created_by)
  ON public.organization_projects TO authenticated;

REVOKE SELECT, INSERT, UPDATE ON public.pricing_requests FROM authenticated, anon;
GRANT SELECT (id, organization_id, capability_id, status, message, converted_project_id, requested_by, created_at, updated_at),
      INSERT (id, organization_id, capability_id, status, message, converted_project_id, requested_by, created_at, updated_at),
      UPDATE (id, organization_id, capability_id, status, message, converted_project_id, requested_by, created_at, updated_at)
  ON public.pricing_requests TO authenticated;

REVOKE SELECT, INSERT, UPDATE ON public.recommendations FROM authenticated, anon;
GRANT SELECT (id, organization_id, discovery_id, roadmap_id, area_of_improvement, title, summary, reason, priority, status, converted_project_id, created_by, created_at, updated_at),
      INSERT (id, organization_id, discovery_id, roadmap_id, area_of_improvement, title, summary, reason, priority, status, converted_project_id, created_by, created_at, updated_at),
      UPDATE (id, organization_id, discovery_id, roadmap_id, area_of_improvement, title, summary, reason, priority, status, converted_project_id, created_by, created_at, updated_at)
  ON public.recommendations TO authenticated;

GRANT ALL ON public.capability_pricing, public.discoveries, public.organization_projects, public.pricing_requests, public.recommendations TO service_role;

-- 2. Staff-only accessors for internal notes.
CREATE OR REPLACE FUNCTION public.staff_get_internal_notes(_table text, _id uuid)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF NOT (public.has_role(auth.uid(), 'admin')
          OR public.is_platform_owner(auth.uid())
          OR public.is_manager(auth.uid())) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;
  IF _table NOT IN ('capability_pricing','discoveries','organization_projects','pricing_requests','recommendations') THEN
    RAISE EXCEPTION 'Unsupported record type';
  END IF;
  EXECUTE format('SELECT internal_notes FROM public.%I WHERE id = $1', _table) INTO v USING _id;
  RETURN v;
END;
$$;

CREATE OR REPLACE FUNCTION public.staff_set_internal_notes(_table text, _id uuid, _notes text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF NOT (public.has_role(auth.uid(), 'admin') OR public.is_platform_owner(auth.uid())) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;
  IF _table NOT IN ('capability_pricing','discoveries','organization_projects','pricing_requests','recommendations') THEN
    RAISE EXCEPTION 'Unsupported record type';
  END IF;
  EXECUTE format('UPDATE public.%I SET internal_notes = $2 WHERE id = $1', _table) USING _id, _notes;
END;
$$;

REVOKE ALL ON FUNCTION public.staff_get_internal_notes(text, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.staff_set_internal_notes(text, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.staff_get_internal_notes(text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.staff_set_internal_notes(text, uuid, text) TO authenticated;

-- 3. Narrow the customer-side agreement update policy (column changes already
--    blocked by trigger trg_enforce_agreement_member_update).
DROP POLICY IF EXISTS "Org members update sign metadata" ON public.agreements;
CREATE POLICY "Org members update sign metadata"
ON public.agreements
FOR UPDATE
TO authenticated
USING (
  is_org_member(auth.uid(), organization_id)
  AND status = ANY (ARRAY['sent'::agreement_status,'viewed'::agreement_status,'accepted'::agreement_status,'declined'::agreement_status])
)
WITH CHECK (
  is_org_member(auth.uid(), organization_id)
  AND status = ANY (ARRAY['viewed'::agreement_status,'accepted'::agreement_status,'declined'::agreement_status,'sent'::agreement_status])
);