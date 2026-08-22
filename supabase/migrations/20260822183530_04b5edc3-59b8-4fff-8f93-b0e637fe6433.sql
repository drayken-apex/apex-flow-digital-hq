CREATE OR REPLACE FUNCTION public.prospect_outcome_learning_admin()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result jsonb;
BEGIN
  WITH labeled AS (
    SELECT c.id, c.niche, c.industry, c.outcome,
           (c.outcome IN ('replied','interested','meeting','won')) AS positive,
           (c.outcome IN ('bounced','ignored','declined','unsubscribed')) AS negative
      FROM public.prospect_companies c
     WHERE c.outcome IS NOT NULL
  ),
  by_niche AS (
    SELECT COALESCE(NULLIF(btrim(niche), ''), 'Unspecified') AS key,
           count(*) AS labeled, count(*) FILTER (WHERE positive) AS wins
      FROM labeled GROUP BY 1
  ),
  by_industry AS (
    SELECT COALESCE(NULLIF(btrim(industry), ''), 'Unspecified') AS key,
           count(*) AS labeled, count(*) FILTER (WHERE positive) AS wins
      FROM labeled GROUP BY 1
  ),
  by_service AS (
    SELECT s.service AS key, count(*) AS labeled, count(*) FILTER (WHERE l.positive) AS wins
      FROM labeled l JOIN public.prospect_demand_signals s ON s.prospect_id = l.id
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

REVOKE ALL ON FUNCTION public.prospect_outcome_learning_admin() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prospect_outcome_learning_admin() TO service_role;