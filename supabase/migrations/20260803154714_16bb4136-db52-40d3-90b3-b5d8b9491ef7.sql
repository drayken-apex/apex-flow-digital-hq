CREATE OR REPLACE FUNCTION public.enforce_agreement_member_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  is_admin boolean;
BEGIN
  is_admin := public.has_role(auth.uid(), 'admin')
           OR public.is_platform_owner(auth.uid());
  IF is_admin THEN
    RETURN NEW;
  END IF;

  -- Whitelist: only signing metadata may change for non-admins.
  IF NEW.id                  IS DISTINCT FROM OLD.id
   OR NEW.organization_id    IS DISTINCT FROM OLD.organization_id
   OR NEW.title              IS DISTINCT FROM OLD.title
   OR NEW.agreement_type     IS DISTINCT FROM OLD.agreement_type
   OR NEW.relationship_model IS DISTINCT FROM OLD.relationship_model
   OR NEW.summary            IS DISTINCT FROM OLD.summary
   OR NEW.body               IS DISTINCT FROM OLD.body
   OR NEW.total_amount       IS DISTINCT FROM OLD.total_amount
   OR NEW.currency           IS DISTINCT FROM OLD.currency
   OR NEW.expires_at         IS DISTINCT FROM OLD.expires_at
   OR NEW.sent_at            IS DISTINCT FROM OLD.sent_at
   OR NEW.cancelled_at       IS DISTINCT FROM OLD.cancelled_at
   OR NEW.discovery_id       IS DISTINCT FROM OLD.discovery_id
   OR NEW.roadmap_id         IS DISTINCT FROM OLD.roadmap_id
   OR NEW.recommendation_id  IS DISTINCT FROM OLD.recommendation_id
   OR NEW.pricing_request_id IS DISTINCT FROM OLD.pricing_request_id
   OR NEW.project_id         IS DISTINCT FROM OLD.project_id
   OR NEW.capability_id      IS DISTINCT FROM OLD.capability_id
   OR NEW.internal_notes     IS DISTINCT FROM OLD.internal_notes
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
$function$;

CREATE OR REPLACE FUNCTION public.enforce_participant_self_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF public.has_role(auth.uid(), 'admin') OR public.is_platform_owner(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF NEW.id              IS DISTINCT FROM OLD.id
   OR NEW.conversation_id IS DISTINCT FROM OLD.conversation_id
   OR NEW.user_id         IS DISTINCT FROM OLD.user_id
   OR NEW.role            IS DISTINCT FROM OLD.role
   OR NEW.created_at      IS DISTINCT FROM OLD.created_at
  THEN
    RAISE EXCEPTION 'Participants may only update their own last_read_at';
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_enforce_participant_self_update ON public.conversation_participants;
CREATE TRIGGER trg_enforce_participant_self_update
BEFORE UPDATE ON public.conversation_participants
FOR EACH ROW EXECUTE FUNCTION public.enforce_participant_self_update();