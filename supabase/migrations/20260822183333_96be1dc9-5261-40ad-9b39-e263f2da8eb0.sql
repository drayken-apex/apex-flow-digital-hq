CREATE TABLE public.prospect_outcomes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES public.prospect_companies(id) ON DELETE CASCADE,
  signal_id uuid REFERENCES public.prospect_demand_signals(id) ON DELETE SET NULL,
  email_id uuid REFERENCES public.prospect_signal_emails(id) ON DELETE SET NULL,
  outcome text NOT NULL CHECK (outcome IN ('replied','interested','meeting','won','bounced','ignored','declined','unsubscribed')),
  channel text NOT NULL DEFAULT 'email',
  notes text,
  labeled_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.prospect_outcomes TO authenticated;
GRANT ALL ON public.prospect_outcomes TO service_role;

ALTER TABLE public.prospect_outcomes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner manages prospect outcomes" ON public.prospect_outcomes
  FOR ALL TO authenticated
  USING (public.is_platform_owner(auth.uid()))
  WITH CHECK (public.is_platform_owner(auth.uid()));

CREATE INDEX prospect_outcomes_prospect_idx ON public.prospect_outcomes (prospect_id, created_at DESC);

ALTER TABLE public.prospect_companies
  ADD COLUMN IF NOT EXISTS outcome text,
  ADD COLUMN IF NOT EXISTS outcome_at timestamptz,
  ADD COLUMN IF NOT EXISTS outcome_notes text;

CREATE OR REPLACE FUNCTION public.sync_prospect_outcome()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.prospect_companies
     SET outcome = NEW.outcome,
         outcome_at = NEW.created_at,
         outcome_notes = NEW.notes,
         updated_at = now()
   WHERE id = NEW.prospect_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER prospect_outcomes_sync
AFTER INSERT ON public.prospect_outcomes
FOR EACH ROW EXECUTE FUNCTION public.sync_prospect_outcome();

-- Aggregated learning: which segments actually respond, so future picking and
-- writing can lean toward what has worked.
CREATE OR REPLACE FUNCTION public.prospect_outcome_learning()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result jsonb;
BEGIN
  IF NOT (public.is_platform_owner(auth.uid()) OR public.is_manager(auth.uid())) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  WITH labeled AS (
    SELECT c.id,
           c.niche,
           c.industry,
           c.company_size,
           c.distance_miles,
           c.outcome,
           (c.outcome IN ('replied','interested','meeting','won')) AS positive,
           (c.outcome IN ('bounced','ignored','declined','unsubscribed')) AS negative
      FROM public.prospect_companies c
     WHERE c.outcome IS NOT NULL
  ),
  by_niche AS (
    SELECT COALESCE(NULLIF(btrim(niche), ''), 'Unspecified') AS key,
           count(*) AS labeled,
           count(*) FILTER (WHERE positive) AS wins
      FROM labeled GROUP BY 1
  ),
  by_industry AS (
    SELECT COALESCE(NULLIF(btrim(industry), ''), 'Unspecified') AS key,
           count(*) AS labeled,
           count(*) FILTER (WHERE positive) AS wins
      FROM labeled GROUP BY 1
  ),
  by_service AS (
    SELECT s.service AS key,
           count(*) AS labeled,
           count(*) FILTER (WHERE l.positive) AS wins
      FROM labeled l
      JOIN public.prospect_demand_signals s ON s.prospect_id = l.id
     GROUP BY 1
  )
  SELECT jsonb_build_object(
    'totals', (SELECT jsonb_build_object(
        'labeled', count(*),
        'positive', count(*) FILTER (WHERE positive),
        'negative', count(*) FILTER (WHERE negative),
        'bounced', count(*) FILTER (WHERE outcome = 'bounced'),
        'ignored', count(*) FILTER (WHERE outcome = 'ignored'),
        'replied', count(*) FILTER (WHERE outcome IN ('replied','interested','meeting','won'))
      ) FROM labeled),
    'by_niche', COALESCE((SELECT jsonb_agg(jsonb_build_object('key', key, 'labeled', labeled, 'wins', wins,
        'rate', round((wins::numeric / GREATEST(labeled,1)) * 100)) ORDER BY labeled DESC) FROM by_niche), '[]'::jsonb),
    'by_industry', COALESCE((SELECT jsonb_agg(jsonb_build_object('key', key, 'labeled', labeled, 'wins', wins,
        'rate', round((wins::numeric / GREATEST(labeled,1)) * 100)) ORDER BY labeled DESC) FROM by_industry), '[]'::jsonb),
    'by_service', COALESCE((SELECT jsonb_agg(jsonb_build_object('key', key, 'labeled', labeled, 'wins', wins,
        'rate', round((wins::numeric / GREATEST(labeled,1)) * 100)) ORDER BY labeled DESC) FROM by_service), '[]'::jsonb)
  ) INTO result;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.prospect_outcome_learning() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.prospect_outcome_learning() TO authenticated, service_role;