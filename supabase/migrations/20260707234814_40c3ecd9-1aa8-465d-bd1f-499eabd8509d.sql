
-- Fix: agreements_update_weak_check
DROP POLICY IF EXISTS "Org members update sign metadata" ON public.agreements;

CREATE OR REPLACE FUNCTION public.enforce_agreement_member_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  is_admin boolean;
BEGIN
  is_admin := public.has_role(auth.uid(), 'admin')
           OR public.is_platform_owner(auth.uid());
  IF is_admin THEN
    RETURN NEW;
  END IF;

  IF NEW.id                  IS DISTINCT FROM OLD.id
   OR NEW.organization_id    IS DISTINCT FROM OLD.organization_id
   OR NEW.title              IS DISTINCT FROM OLD.title
   OR NEW.summary            IS DISTINCT FROM OLD.summary
   OR NEW.body               IS DISTINCT FROM OLD.body
   OR NEW.agreement_type     IS DISTINCT FROM OLD.agreement_type
   OR NEW.relationship_model IS DISTINCT FROM OLD.relationship_model
   OR NEW.currency           IS DISTINCT FROM OLD.currency
   OR NEW.total_amount       IS DISTINCT FROM OLD.total_amount
   OR NEW.internal_notes     IS DISTINCT FROM OLD.internal_notes
   OR NEW.expires_at         IS DISTINCT FROM OLD.expires_at
   OR NEW.created_by         IS DISTINCT FROM OLD.created_by
   OR NEW.created_at         IS DISTINCT FROM OLD.created_at
  THEN
    RAISE EXCEPTION 'Customers may only update signing metadata on agreements';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status
     AND NEW.status NOT IN ('viewed','accepted','declined') THEN
    RAISE EXCEPTION 'Invalid status transition for customer update';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_agreement_member_update ON public.agreements;
CREATE TRIGGER trg_enforce_agreement_member_update
BEFORE UPDATE ON public.agreements
FOR EACH ROW EXECUTE FUNCTION public.enforce_agreement_member_update();

CREATE POLICY "Org members update sign metadata"
ON public.agreements
FOR UPDATE
TO authenticated
USING (public.is_org_member(auth.uid(), organization_id))
WITH CHECK (public.is_org_member(auth.uid(), organization_id));

-- Fix: platform_audit_logs_spoofable_actor
DROP POLICY IF EXISTS "any authed insert audit" ON public.platform_audit_logs;
CREATE POLICY "Authenticated users insert their own audit rows"
ON public.platform_audit_logs
FOR INSERT
TO authenticated
WITH CHECK (actor_id = auth.uid());

-- Fix: SUPA_authenticated_security_definer_function_executable
-- Revoke EXECUTE from anon/authenticated across every overload signature of
-- trigger-only and admin-only SECURITY DEFINER functions.
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prosecdef
      AND p.proname IN (
        -- trigger-only
        'log_agreement_changes','log_consultation_completed','log_discovery_changes',
        'log_integration_event','log_invoice_changes','log_milestone_changes',
        'log_org_child_insert','log_organization_changes','log_payment_insert',
        'log_pricing_access_changes','log_pricing_request_changes','log_project_assignment',
        'log_project_changes','log_project_document','log_recommendation_insert',
        'log_roadmap_changes','log_roadmap_item_insert',
        'notify_admins','notify_on_discovery_change','notify_on_lead_converted',
        'notify_on_lead_insert','notify_on_milestone_completed','notify_on_new_message',
        'notify_on_pricing_request_change','notify_on_project_change',
        'notify_on_project_document','notify_on_recommendation_insert',
        'notify_on_roadmap_insert','notify_org_members','notify_project_employees',
        't_auto_agreement','t_auto_discovery','t_auto_doc','t_auto_invoice',
        't_auto_lead','t_auto_message','t_auto_milestone','t_auto_org',
        't_auto_pricing_req','t_auto_project','t_auto_recommendation','t_auto_roadmap',
        'auto_conv_for_discovery','auto_conv_for_organization',
        'auto_conv_for_pricing_request','auto_conv_for_project',
        'add_employee_to_project_conversations','add_member_to_org_conversations',
        'tg_integration_connection_events','seed_conversation_participants',
        'handle_new_user','enforce_agreement_member_update',
        -- admin-only RPCs
        'grant_admin_role','purge_demo_data','seed_demo_data','activate_organization',
        'convert_lead_to_organization','convert_pricing_request_to_project',
        'convert_recommendation_to_project','convert_roadmap_item_to_project',
        'start_project','retry_automation_run','run_automations_for_event',
        'compute_organization_health','compute_project_health','security_summary'
      )
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.sig);
  END LOOP;
END $$;
