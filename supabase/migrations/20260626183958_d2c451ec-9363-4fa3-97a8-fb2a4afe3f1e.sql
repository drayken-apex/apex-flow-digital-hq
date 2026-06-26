
-- metric_snapshots
CREATE TABLE IF NOT EXISTS public.metric_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  metric_key text NOT NULL,
  value numeric NOT NULL DEFAULT 0,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.organization_projects(id) ON DELETE CASCADE,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  captured_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS metric_snapshots_cat_key_idx ON public.metric_snapshots(category, metric_key, captured_at DESC);
CREATE INDEX IF NOT EXISTS metric_snapshots_org_idx ON public.metric_snapshots(organization_id);
CREATE INDEX IF NOT EXISTS metric_snapshots_proj_idx ON public.metric_snapshots(project_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.metric_snapshots TO authenticated;
GRANT ALL ON public.metric_snapshots TO service_role;
ALTER TABLE public.metric_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage metric snapshots" ON public.metric_snapshots
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Leads
CREATE OR REPLACE VIEW public.lead_metrics_v WITH (security_invoker=true) AS
SELECT
  (SELECT count(*) FROM public.leads) AS total_leads,
  (SELECT count(*) FROM public.leads WHERE created_at >= now() - interval '7 days') AS new_leads_week,
  (SELECT count(*) FROM public.leads WHERE created_at >= now() - interval '30 days') AS new_leads_month,
  (SELECT count(*) FROM public.leads WHERE organization_id IS NOT NULL) AS converted_leads,
  CASE WHEN (SELECT count(*) FROM public.leads) > 0
    THEN ROUND(((SELECT count(*) FROM public.leads WHERE organization_id IS NOT NULL)::numeric
                / NULLIF((SELECT count(*) FROM public.leads),0)::numeric) * 100, 2)
    ELSE 0 END AS conversion_rate_pct,
  (SELECT AVG(EXTRACT(EPOCH FROM (updated_at - created_at))/86400)::numeric(10,2)
     FROM public.leads WHERE status = 'converted') AS avg_days_to_convert;

CREATE OR REPLACE VIEW public.lead_by_status_v WITH (security_invoker=true) AS
SELECT status::text AS status, count(*)::int AS count FROM public.leads GROUP BY status;

CREATE OR REPLACE VIEW public.lead_by_source_v WITH (security_invoker=true) AS
SELECT source::text AS source, count(*)::int AS count FROM public.leads GROUP BY source;

-- Organizations
CREATE OR REPLACE VIEW public.organization_metrics_v WITH (security_invoker=true) AS
SELECT
  (SELECT count(*) FROM public.organizations) AS total_organizations,
  (SELECT count(*) FROM public.organizations WHERE relationship_status = 'active') AS active_organizations,
  (SELECT count(*) FROM public.organizations WHERE created_at >= now() - interval '30 days') AS new_orgs_month;

CREATE OR REPLACE VIEW public.org_by_pillar_v WITH (security_invoker=true) AS
SELECT COALESCE(flow_pillar::text, 'unassigned') AS pillar, count(*)::int AS count
FROM public.organizations GROUP BY flow_pillar;

CREATE OR REPLACE VIEW public.org_by_relationship_v WITH (security_invoker=true) AS
SELECT relationship_status::text AS status, count(*)::int AS count
FROM public.organizations GROUP BY relationship_status;

-- Discovery
CREATE OR REPLACE VIEW public.discovery_metrics_v WITH (security_invoker=true) AS
SELECT
  (SELECT count(*) FROM public.discoveries WHERE status = 'scheduled') AS scheduled,
  (SELECT count(*) FROM public.discoveries WHERE status = 'completed') AS completed,
  (SELECT count(*) FROM public.discoveries) AS total,
  (SELECT count(*) FROM public.roadmaps) AS roadmaps_total,
  (SELECT count(*) FROM public.roadmaps WHERE created_at >= now() - interval '30 days') AS roadmaps_month,
  (SELECT count(*) FROM public.recommendations WHERE status = 'approved') AS recommendations_approved;

-- Projects
CREATE OR REPLACE VIEW public.project_metrics_v WITH (security_invoker=true) AS
SELECT
  (SELECT count(*) FROM public.organization_projects) AS total_projects,
  (SELECT count(*) FROM public.organization_projects
     WHERE status IN ('in_progress','discovery','review','waiting_on_organization','planned')) AS active_projects,
  (SELECT count(*) FROM public.organization_projects WHERE status = 'completed') AS completed_projects,
  (SELECT count(*) FROM public.organization_projects WHERE status = 'on_hold') AS stalled_projects,
  (SELECT count(*) FROM public.project_milestones
     WHERE status <> 'completed' AND due_date IS NOT NULL AND due_date < CURRENT_DATE) AS overdue_milestones;

CREATE OR REPLACE VIEW public.project_by_status_v WITH (security_invoker=true) AS
SELECT status::text AS status, count(*)::int AS count FROM public.organization_projects GROUP BY status;

-- Pricing requests
CREATE OR REPLACE VIEW public.pricing_request_metrics_v WITH (security_invoker=true) AS
SELECT
  (SELECT count(*) FROM public.pricing_requests WHERE status IN ('requested','reviewing')) AS open_requests,
  (SELECT count(*) FROM public.pricing_requests WHERE status = 'approved') AS approved_requests,
  (SELECT count(*) FROM public.pricing_requests WHERE status = 'declined') AS declined_requests,
  (SELECT count(*) FROM public.pricing_requests) AS total_requests;

-- Agreements
CREATE OR REPLACE VIEW public.agreement_metrics_v WITH (security_invoker=true) AS
SELECT
  (SELECT count(*) FROM public.agreements WHERE status = 'sent') AS sent,
  (SELECT count(*) FROM public.agreements WHERE status = 'accepted') AS accepted,
  (SELECT count(*) FROM public.agreements WHERE status = 'declined') AS declined,
  (SELECT count(*) FROM public.agreements WHERE status = 'draft') AS draft,
  (SELECT count(*) FROM public.agreements) AS total;

-- Revenue
CREATE OR REPLACE VIEW public.revenue_metrics_v WITH (security_invoker=true) AS
SELECT
  COALESCE((SELECT SUM(total) FROM public.invoices WHERE status <> 'cancelled'), 0) AS total_invoiced,
  COALESCE((SELECT SUM(amount_paid) FROM public.invoices), 0) AS total_paid,
  COALESCE((SELECT SUM(total - COALESCE(amount_paid,0)) FROM public.invoices
            WHERE status IN ('sent','partially_paid','overdue')), 0) AS unpaid_balance,
  COALESCE((SELECT SUM(total - COALESCE(amount_paid,0)) FROM public.invoices
            WHERE status = 'overdue'
               OR (status IN ('sent','partially_paid') AND due_date IS NOT NULL AND due_date < CURRENT_DATE)), 0) AS overdue_balance,
  (SELECT count(*) FROM public.invoices WHERE status = 'sent') AS invoices_sent,
  (SELECT count(*) FROM public.invoices WHERE status = 'paid') AS invoices_paid,
  (SELECT count(*) FROM public.invoices
     WHERE status = 'overdue'
        OR (status IN ('sent','partially_paid') AND due_date IS NOT NULL AND due_date < CURRENT_DATE)) AS invoices_overdue;

CREATE OR REPLACE VIEW public.revenue_by_org_v WITH (security_invoker=true) AS
SELECT o.id AS organization_id, o.name AS organization_name,
  COALESCE(SUM(i.total), 0) AS invoiced,
  COALESCE(SUM(i.amount_paid), 0) AS paid
FROM public.organizations o
LEFT JOIN public.invoices i ON i.organization_id = o.id AND i.status <> 'cancelled'
GROUP BY o.id, o.name;

CREATE OR REPLACE VIEW public.revenue_by_month_v WITH (security_invoker=true) AS
SELECT date_trunc('month', COALESCE(issued_at, created_at))::date AS month,
  COALESCE(SUM(total), 0) AS invoiced,
  COALESCE(SUM(amount_paid), 0) AS paid
FROM public.invoices WHERE status <> 'cancelled'
GROUP BY 1 ORDER BY 1 DESC;

-- Messaging
CREATE OR REPLACE VIEW public.message_metrics_v WITH (security_invoker=true) AS
SELECT
  (SELECT count(*) FROM public.messages) AS total_messages,
  (SELECT count(*) FROM public.conversations) AS total_conversations,
  (SELECT count(*) FROM public.messages WHERE NOT internal_only AND created_at >= now() - interval '14 days') AS recent_external_messages;

-- Automations
CREATE OR REPLACE VIEW public.automation_metrics_v WITH (security_invoker=true) AS
SELECT
  (SELECT count(*) FROM public.automation_runs WHERE status = 'failed') AS failed_runs,
  (SELECT count(*) FROM public.automation_runs WHERE status = 'partial') AS partial_runs,
  (SELECT count(*) FROM public.automation_runs WHERE status = 'success') AS success_runs,
  (SELECT count(*) FROM public.automation_runs WHERE created_at >= now() - interval '7 days') AS runs_week;

-- Integrations
CREATE OR REPLACE VIEW public.integration_metrics_v WITH (security_invoker=true) AS
SELECT
  (SELECT count(*) FROM public.integration_connections WHERE status = 'error') AS connections_error,
  (SELECT count(*) FROM public.integration_connections WHERE status = 'connected') AS connections_active,
  (SELECT count(*) FROM public.integration_sync_logs WHERE status = 'failed') AS sync_failures,
  (SELECT count(*) FROM public.integration_webhooks WHERE status = 'failed') AS webhook_failures,
  (SELECT count(*) FROM public.integration_events WHERE event_type = 'connection_error' AND created_at >= now() - interval '7 days') AS recent_errors;

-- Platform health rollup
CREATE OR REPLACE VIEW public.platform_health_metrics_v WITH (security_invoker=true) AS
SELECT
  (SELECT failed_runs FROM public.automation_metrics_v) AS failed_automations,
  (SELECT connections_error FROM public.integration_metrics_v) AS integration_errors,
  (SELECT webhook_failures FROM public.integration_metrics_v) AS webhook_failures,
  (SELECT sync_failures FROM public.integration_metrics_v) AS sync_failures,
  (SELECT invoices_overdue FROM public.revenue_metrics_v) AS overdue_invoices;

-- Organization Health
CREATE OR REPLACE FUNCTION public.compute_organization_health(_org_id uuid)
RETURNS TABLE(score int, label text, factors jsonb)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_score int := 100;
  v_rel text;
  v_active_projects int;
  v_overdue int;
  v_unread int;
  v_stalled int;
  v_recent_activity int;
  v_open_recs int;
  v_upcoming int;
  v_label text;
BEGIN
  SELECT relationship_status::text INTO v_rel FROM organizations WHERE id = _org_id;

  SELECT count(*) INTO v_active_projects FROM organization_projects
    WHERE organization_id = _org_id
      AND status IN ('in_progress','discovery','review','waiting_on_organization','planned');

  SELECT count(*) INTO v_overdue FROM invoices
    WHERE organization_id = _org_id
      AND (status = 'overdue'
        OR (status IN ('sent','partially_paid') AND due_date IS NOT NULL AND due_date < CURRENT_DATE));

  SELECT COALESCE(count(*),0) INTO v_unread FROM messages m
    JOIN conversations c ON c.id = m.conversation_id
    WHERE c.organization_id = _org_id AND NOT m.internal_only
      AND m.created_at >= now() - interval '14 days';

  SELECT count(*) INTO v_stalled FROM organization_projects
    WHERE organization_id = _org_id AND status = 'on_hold';

  SELECT count(*) INTO v_recent_activity FROM organization_timeline
    WHERE organization_id = _org_id AND created_at >= now() - interval '30 days';

  SELECT count(*) INTO v_open_recs FROM recommendations r
    WHERE r.organization_id = _org_id AND r.status IN ('draft','presented');

  SELECT count(*) INTO v_upcoming FROM discoveries
    WHERE organization_id = _org_id AND status = 'scheduled' AND scheduled_at >= now();

  IF v_rel IN ('former','inactive') THEN v_score := v_score - 40; END IF;
  IF v_rel = 'lead' THEN v_score := v_score - 10; END IF;
  v_score := v_score - LEAST(v_overdue * 10, 30);
  v_score := v_score - LEAST(v_stalled * 8, 16);
  IF v_recent_activity = 0 THEN v_score := v_score - 15; END IF;
  IF v_active_projects = 0 AND v_rel = 'active' THEN v_score := v_score - 10; END IF;
  IF v_upcoming > 0 THEN v_score := v_score + 5; END IF;
  IF v_open_recs > 5 THEN v_score := v_score - 5; END IF;

  v_score := GREATEST(0, LEAST(100, v_score));

  v_label := CASE
    WHEN v_score >= 80 THEN 'Healthy'
    WHEN v_score >= 60 THEN 'Watch'
    WHEN v_score >= 40 THEN 'Needs Attention'
    ELSE 'Critical' END;

  RETURN QUERY SELECT v_score, v_label, jsonb_build_object(
    'relationship_status', v_rel,
    'active_projects', v_active_projects,
    'overdue_invoices', v_overdue,
    'unread_messages', v_unread,
    'stalled_projects', v_stalled,
    'recent_activity_30d', v_recent_activity,
    'open_recommendations', v_open_recs,
    'upcoming_discoveries', v_upcoming
  );
END $$;

GRANT EXECUTE ON FUNCTION public.compute_organization_health(uuid) TO authenticated;

CREATE OR REPLACE VIEW public.organization_health_v WITH (security_invoker=true) AS
SELECT o.id AS organization_id, o.name, h.score, h.label, h.factors
FROM public.organizations o
CROSS JOIN LATERAL public.compute_organization_health(o.id) h;

-- Project Health
CREATE OR REPLACE FUNCTION public.compute_project_health(_project_id uuid)
RETURNS TABLE(score int, label text, factors jsonb)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_score int := 100;
  v_status text;
  v_overdue int;
  v_no_activity_days int;
  v_target_date date;
  v_unread int;
  v_label text;
BEGIN
  SELECT status::text, target_date INTO v_status, v_target_date
    FROM organization_projects WHERE id = _project_id;

  SELECT count(*) INTO v_overdue FROM project_milestones
    WHERE project_id = _project_id AND status <> 'completed'
      AND due_date IS NOT NULL AND due_date < CURRENT_DATE;

  SELECT COALESCE(EXTRACT(DAY FROM now() - MAX(created_at))::int, 999)
    INTO v_no_activity_days
    FROM project_timeline WHERE project_id = _project_id;

  SELECT count(*) INTO v_unread FROM messages m
    JOIN conversations c ON c.id = m.conversation_id
    WHERE c.project_id = _project_id AND NOT m.internal_only
      AND m.created_at >= now() - interval '14 days';

  IF v_status = 'on_hold' THEN v_score := v_score - 25; END IF;
  IF v_status = 'cancelled' THEN v_score := v_score - 60; END IF;
  IF v_status = 'waiting_on_organization' THEN v_score := v_score - 10; END IF;
  IF v_status = 'completed' THEN v_score := 100; END IF;

  v_score := v_score - LEAST(v_overdue * 12, 36);
  IF v_no_activity_days > 21 THEN v_score := v_score - 15;
  ELSIF v_no_activity_days > 14 THEN v_score := v_score - 8; END IF;

  IF v_target_date IS NOT NULL AND v_target_date < CURRENT_DATE
     AND v_status NOT IN ('completed','cancelled') THEN
    v_score := v_score - 15;
  END IF;

  v_score := GREATEST(0, LEAST(100, v_score));

  v_label := CASE
    WHEN v_score >= 80 THEN 'Healthy'
    WHEN v_score >= 60 THEN 'Watch'
    WHEN v_score >= 40 THEN 'Needs Attention'
    ELSE 'Critical' END;

  RETURN QUERY SELECT v_score, v_label, jsonb_build_object(
    'status', v_status,
    'overdue_milestones', v_overdue,
    'days_since_activity', v_no_activity_days,
    'target_date', v_target_date,
    'unread_messages', v_unread
  );
END $$;

GRANT EXECUTE ON FUNCTION public.compute_project_health(uuid) TO authenticated;

CREATE OR REPLACE VIEW public.project_health_v WITH (security_invoker=true) AS
SELECT p.id AS project_id, p.name, p.organization_id, h.score, h.label, h.factors
FROM public.organization_projects p
CROSS JOIN LATERAL public.compute_project_health(p.id) h;

-- View grants
DO $$
DECLARE v text;
BEGIN
  FOR v IN SELECT unnest(ARRAY[
    'lead_metrics_v','lead_by_status_v','lead_by_source_v',
    'organization_metrics_v','org_by_pillar_v','org_by_relationship_v',
    'discovery_metrics_v','project_metrics_v','project_by_status_v',
    'pricing_request_metrics_v','agreement_metrics_v',
    'revenue_metrics_v','revenue_by_org_v','revenue_by_month_v',
    'message_metrics_v','automation_metrics_v','integration_metrics_v',
    'platform_health_metrics_v','organization_health_v','project_health_v'
  ]) LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC', v);
    EXECUTE format('GRANT SELECT ON public.%I TO authenticated', v);
    EXECUTE format('GRANT SELECT ON public.%I TO service_role', v);
  END LOOP;
END $$;
