-- Priority demand alerts ------------------------------------------------------

CREATE TABLE public.demand_alert_settings (
  id boolean PRIMARY KEY DEFAULT true,
  in_app_enabled boolean NOT NULL DEFAULT true,
  email_enabled boolean NOT NULL DEFAULT true,
  min_confidence integer NOT NULL DEFAULT 70,
  priority_services text[] NOT NULL DEFAULT '{}',
  recipients text[] NOT NULL DEFAULT '{}',
  email_subject text NOT NULL DEFAULT 'Priority request: {{company}} needs {{service}}',
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT demand_alert_settings_singleton CHECK (id)
);

GRANT SELECT, INSERT, UPDATE ON public.demand_alert_settings TO authenticated;
GRANT ALL ON public.demand_alert_settings TO service_role;
ALTER TABLE public.demand_alert_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages demand alert settings"
ON public.demand_alert_settings FOR ALL TO authenticated
USING (public.is_platform_owner(auth.uid()))
WITH CHECK (public.is_platform_owner(auth.uid()));
CREATE TRIGGER demand_alert_settings_updated BEFORE UPDATE ON public.demand_alert_settings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.demand_alert_settings (id, recipients)
VALUES (true, ARRAY['drayken@apexflowsolutions.org']);

CREATE TABLE public.demand_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  signal_id uuid REFERENCES public.prospect_demand_signals(id) ON DELETE CASCADE,
  prospect_id uuid REFERENCES public.prospect_companies(id) ON DELETE CASCADE,
  company_name text NOT NULL,
  service text NOT NULL,
  confidence integer,
  reason text NOT NULL,
  summary text,
  contact_email text,
  contact_phone text,
  in_app_sent boolean NOT NULL DEFAULT false,
  email_status text NOT NULL DEFAULT 'pending',
  attempts integer NOT NULL DEFAULT 0,
  error text,
  sent_at timestamptz,
  acknowledged_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX demand_alerts_signal_idx ON public.demand_alerts(signal_id) WHERE signal_id IS NOT NULL;
CREATE INDEX demand_alerts_queue_idx ON public.demand_alerts(email_status, created_at);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.demand_alerts TO authenticated;
GRANT ALL ON public.demand_alerts TO service_role;
ALTER TABLE public.demand_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages demand alerts"
ON public.demand_alerts FOR ALL TO authenticated
USING (public.is_platform_owner(auth.uid()))
WITH CHECK (public.is_platform_owner(auth.uid()));
CREATE TRIGGER demand_alerts_updated BEFORE UPDATE ON public.demand_alerts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Raises an in-app notification and queues the team email when an open request
-- clears the priority bar (confidence threshold or a watched service).
CREATE OR REPLACE FUNCTION public.alert_priority_demand_signal()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  s record;
  p record;
  _reason text;
  _service_label text;
  _title text;
  _body text;
BEGIN
  IF NEW.status <> 'open' THEN
    RETURN NEW;
  END IF;

  SELECT * INTO s FROM public.demand_alert_settings WHERE id;
  IF s IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.service = ANY (s.priority_services) THEN
    _reason := 'Watched service';
  ELSIF coalesce(NEW.confidence, 0) >= s.min_confidence THEN
    _reason := 'Confidence ' || coalesce(NEW.confidence, 0)::text || '% at or above the ' || s.min_confidence::text || '% bar';
  ELSE
    RETURN NEW;
  END IF;

  IF EXISTS (SELECT 1 FROM public.demand_alerts WHERE signal_id = NEW.id) THEN
    RETURN NEW;
  END IF;

  SELECT * INTO p FROM public.prospect_companies WHERE id = NEW.prospect_id;
  _service_label := replace(NEW.service, '_', ' ');
  _title := 'Priority request: ' || coalesce(p.name, 'a company') || ' needs ' || _service_label;
  _body := coalesce(nullif(NEW.summary, ''), 'Open request logged with no summary yet.')
           || ' (' || _reason || ')';

  INSERT INTO public.demand_alerts
    (signal_id, prospect_id, company_name, service, confidence, reason, summary,
     contact_email, contact_phone, in_app_sent, email_status)
  VALUES (
    NEW.id, NEW.prospect_id, coalesce(p.name, 'Unknown company'), NEW.service,
    NEW.confidence, _reason, NEW.summary,
    nullif(trim(coalesce(p.contact_email, p.owner_email, '')), ''),
    nullif(trim(coalesce(p.phone, p.owner_phone, '')), ''),
    s.in_app_enabled,
    CASE WHEN s.email_enabled THEN 'pending' ELSE 'skipped' END
  )
  ON CONFLICT DO NOTHING;

  IF s.in_app_enabled THEN
    INSERT INTO public.notifications (user_id, notification_type, title, body, metadata)
    SELECT ur.user_id, 'demand_signal_priority', _title, _body,
      jsonb_build_object(
        'signal_id', NEW.id,
        'prospect_id', NEW.prospect_id,
        'company', coalesce(p.name, 'Unknown company'),
        'service', NEW.service,
        'confidence', NEW.confidence,
        'reason', _reason,
        'link', '/admin/prospects'
      )
    FROM public.user_roles ur
    WHERE ur.role = 'admin';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER prospect_demand_signal_priority_alert
AFTER INSERT OR UPDATE OF status, confidence, summary ON public.prospect_demand_signals
FOR EACH ROW EXECUTE FUNCTION public.alert_priority_demand_signal();