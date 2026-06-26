-- ENUMS
DO $$ BEGIN CREATE TYPE public.integration_provider AS ENUM (
  'gohighlevel','stripe','square','google_calendar','microsoft_outlook',
  'google_workspace','microsoft_365','resend','sendgrid','twilio',
  'hubspot','salesforce','quickbooks','zapier','make','custom_webhook','other'
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE public.integration_category AS ENUM (
  'crm','payments','calendar','email','sms_voice','accounting','automation','storage','analytics','other'
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE public.integration_connection_status AS ENUM (
  'not_connected','pending','connected','error','disabled','expired'
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE public.integration_event_type AS ENUM (
  'connection_created','connection_connected','connection_error','connection_disabled',
  'sync_started','sync_completed','sync_failed','webhook_received','webhook_processed'
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE public.integration_sync_direction AS ENUM ('inbound','outbound','bidirectional');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE public.integration_sync_status AS ENUM ('pending','running','success','failed','partial');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE public.integration_webhook_status AS ENUM ('received','processing','processed','failed','ignored');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN ALTER TYPE public.automation_trigger_type ADD VALUE IF NOT EXISTS 'integration_event';
EXCEPTION WHEN others THEN NULL; END $$;

-- TABLES
CREATE TABLE IF NOT EXISTS public.integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider public.integration_provider NOT NULL UNIQUE,
  category public.integration_category NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  docs_url TEXT,
  is_enabled BOOLEAN NOT NULL DEFAULT false,
  is_admin_only BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.integrations TO authenticated;
GRANT ALL ON public.integrations TO service_role;
ALTER TABLE public.integrations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage integrations catalog" ON public.integrations
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Authenticated read integrations catalog" ON public.integrations
  FOR SELECT TO authenticated USING (true);

CREATE TABLE IF NOT EXISTS public.integration_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id UUID NOT NULL REFERENCES public.integrations(id) ON DELETE CASCADE,
  provider public.integration_provider NOT NULL,
  category public.integration_category NOT NULL,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  status public.integration_connection_status NOT NULL DEFAULT 'not_connected',
  external_account_id TEXT,
  display_name TEXT,
  scopes TEXT[] NOT NULL DEFAULT '{}',
  last_synced_at TIMESTAMPTZ,
  connected_by UUID REFERENCES auth.users(id),
  error_message TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.integration_connections TO authenticated;
GRANT ALL ON public.integration_connections TO service_role;
ALTER TABLE public.integration_connections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage connections" ON public.integration_connections
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Org members read their connections" ON public.integration_connections
  FOR SELECT TO authenticated USING (
    organization_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.organization_members om
      WHERE om.organization_id = integration_connections.organization_id AND om.user_id = auth.uid()
    )
  );
CREATE INDEX IF NOT EXISTS idx_integration_connections_org ON public.integration_connections(organization_id);
CREATE INDEX IF NOT EXISTS idx_integration_connections_provider ON public.integration_connections(provider);

CREATE TABLE IF NOT EXISTS public.integration_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id UUID REFERENCES public.integration_connections(id) ON DELETE CASCADE,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  provider public.integration_provider NOT NULL,
  event_type public.integration_event_type NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.integration_events TO authenticated;
GRANT ALL ON public.integration_events TO service_role;
ALTER TABLE public.integration_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage integration events" ON public.integration_events
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Org members read their integration events" ON public.integration_events
  FOR SELECT TO authenticated USING (
    organization_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.organization_members om
      WHERE om.organization_id = integration_events.organization_id AND om.user_id = auth.uid()
    )
  );
CREATE INDEX IF NOT EXISTS idx_integration_events_conn ON public.integration_events(connection_id);
CREATE INDEX IF NOT EXISTS idx_integration_events_org ON public.integration_events(organization_id);

CREATE TABLE IF NOT EXISTS public.integration_sync_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id UUID REFERENCES public.integration_connections(id) ON DELETE CASCADE,
  provider public.integration_provider NOT NULL,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  related_record_type TEXT,
  related_record_id UUID,
  direction public.integration_sync_direction NOT NULL DEFAULT 'inbound',
  status public.integration_sync_status NOT NULL DEFAULT 'pending',
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  records_processed INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.integration_sync_logs TO authenticated;
GRANT ALL ON public.integration_sync_logs TO service_role;
ALTER TABLE public.integration_sync_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage sync logs" ON public.integration_sync_logs
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Org members read their sync logs" ON public.integration_sync_logs
  FOR SELECT TO authenticated USING (
    organization_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.organization_members om
      WHERE om.organization_id = integration_sync_logs.organization_id AND om.user_id = auth.uid()
    )
  );
CREATE INDEX IF NOT EXISTS idx_integration_sync_logs_conn ON public.integration_sync_logs(connection_id);
CREATE INDEX IF NOT EXISTS idx_integration_sync_logs_org ON public.integration_sync_logs(organization_id);

CREATE TABLE IF NOT EXISTS public.integration_webhooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id UUID REFERENCES public.integration_connections(id) ON DELETE SET NULL,
  provider public.integration_provider NOT NULL,
  event_type TEXT NOT NULL,
  payload_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  status public.integration_webhook_status NOT NULL DEFAULT 'received',
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ,
  error_message TEXT
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.integration_webhooks TO authenticated;
GRANT ALL ON public.integration_webhooks TO service_role;
ALTER TABLE public.integration_webhooks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage webhooks" ON public.integration_webhooks
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE INDEX IF NOT EXISTS idx_integration_webhooks_conn ON public.integration_webhooks(connection_id);

CREATE TABLE IF NOT EXISTS public.integration_credentials_metadata (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id UUID NOT NULL REFERENCES public.integration_connections(id) ON DELETE CASCADE,
  credential_key TEXT NOT NULL,
  storage_location TEXT,
  has_value BOOLEAN NOT NULL DEFAULT false,
  last_rotated_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (connection_id, credential_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.integration_credentials_metadata TO authenticated;
GRANT ALL ON public.integration_credentials_metadata TO service_role;
ALTER TABLE public.integration_credentials_metadata ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage credentials metadata" ON public.integration_credentials_metadata
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- updated_at triggers (use existing set_updated_at)
CREATE TRIGGER trg_integrations_touch BEFORE UPDATE ON public.integrations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_integration_connections_touch BEFORE UPDATE ON public.integration_connections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_integration_credentials_touch BEFORE UPDATE ON public.integration_credentials_metadata
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper: log event + fire automation
CREATE OR REPLACE FUNCTION public.log_integration_event(
  _connection_id UUID,
  _event_type public.integration_event_type,
  _details JSONB DEFAULT '{}'::jsonb
) RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_event_id UUID; v_conn RECORD;
BEGIN
  SELECT id, provider, organization_id INTO v_conn
  FROM public.integration_connections WHERE id = _connection_id;
  IF v_conn.id IS NULL THEN RETURN NULL; END IF;

  INSERT INTO public.integration_events (connection_id, organization_id, provider, event_type, details, created_by)
  VALUES (v_conn.id, v_conn.organization_id, v_conn.provider, _event_type, COALESCE(_details, '{}'::jsonb), auth.uid())
  RETURNING id INTO v_event_id;

  BEGIN
    PERFORM public.run_automations_for_event(
      'integration_event'::public.automation_trigger_type,
      jsonb_build_object(
        'connection_id', v_conn.id,
        'organization_id', v_conn.organization_id,
        'provider', v_conn.provider,
        'event_type', _event_type,
        'details', COALESCE(_details,'{}'::jsonb)
      )
    );
  EXCEPTION WHEN OTHERS THEN NULL; END;

  RETURN v_event_id;
END $$;
GRANT EXECUTE ON FUNCTION public.log_integration_event(UUID, public.integration_event_type, JSONB) TO authenticated;

CREATE OR REPLACE FUNCTION public.tg_integration_connection_events()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.log_integration_event(NEW.id, 'connection_created', '{}'::jsonb);
    RETURN NEW;
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'connected' THEN
      PERFORM public.log_integration_event(NEW.id, 'connection_connected', jsonb_build_object('from', OLD.status));
    ELSIF NEW.status = 'error' THEN
      PERFORM public.log_integration_event(NEW.id, 'connection_error', jsonb_build_object('error', NEW.error_message));
    ELSIF NEW.status = 'disabled' THEN
      PERFORM public.log_integration_event(NEW.id, 'connection_disabled', '{}'::jsonb);
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER trg_integration_connection_events
AFTER INSERT OR UPDATE ON public.integration_connections
FOR EACH ROW EXECUTE FUNCTION public.tg_integration_connection_events();

-- Seed catalog
INSERT INTO public.integrations (provider, category, name, description, is_enabled, is_admin_only) VALUES
  ('gohighlevel','crm','GoHighLevel','Lead, contact, and pipeline sync from GHL.',false,true),
  ('stripe','payments','Stripe','Billing, invoices, and subscriptions via Stripe.',false,true),
  ('square','payments','Square','Billing and POS payments via Square.',false,true),
  ('google_calendar','calendar','Google Calendar','Discovery and consultation scheduling.',false,true),
  ('microsoft_outlook','calendar','Microsoft Outlook','Discovery and consultation scheduling.',false,true),
  ('google_workspace','email','Google Workspace','Workspace identity and email.',false,true),
  ('microsoft_365','email','Microsoft 365','Microsoft identity and email.',false,true),
  ('resend','email','Resend','Transactional email delivery.',false,true),
  ('sendgrid','email','SendGrid','Transactional and marketing email.',false,true),
  ('twilio','sms_voice','Twilio','SMS and voice for AI phone.',false,true),
  ('hubspot','crm','HubSpot','CRM contact and deal sync.',false,true),
  ('salesforce','crm','Salesforce','Enterprise CRM sync.',false,true),
  ('quickbooks','accounting','QuickBooks','Accounting and invoice sync.',false,true),
  ('zapier','automation','Zapier','Automation hub.',false,true),
  ('make','automation','Make','Visual automation hub.',false,true),
  ('custom_webhook','other','Custom Webhook','Generic webhook in/out.',false,true)
ON CONFLICT (provider) DO NOTHING;

-- Seed prepared (template) connection rows — admin-only, disabled
INSERT INTO public.integration_connections (integration_id, provider, category, status, display_name, is_active, admin_notes)
SELECT i.id, i.provider, i.category, 'not_connected'::public.integration_connection_status,
       i.name || ' (template)', false, 'Prepared template — configure to activate.'
FROM public.integrations i
WHERE i.provider IN (
  'gohighlevel','stripe','square','google_calendar','microsoft_outlook','resend','twilio','quickbooks','custom_webhook'
)
AND NOT EXISTS (
  SELECT 1 FROM public.integration_connections c
  WHERE c.integration_id = i.id AND c.organization_id IS NULL
);
