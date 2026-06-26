
-- ============== ENUMS ==============
CREATE TYPE public.agreement_type AS ENUM (
  'discovery_agreement','build_transfer','build_relationship','maintenance','custom','other'
);
CREATE TYPE public.agreement_status AS ENUM (
  'draft','sent','viewed','accepted','declined','expired','cancelled'
);
CREATE TYPE public.relationship_model AS ENUM ('build_transfer','build_relationship','not_applicable');

CREATE TYPE public.invoice_status AS ENUM (
  'draft','sent','paid','partially_paid','overdue','cancelled','refunded'
);
CREATE TYPE public.payment_status AS ENUM (
  'pending','paid','failed','refunded','cancelled'
);
CREATE TYPE public.subscription_status AS ENUM (
  'active','past_due','cancelled','paused','trialing'
);
CREATE TYPE public.billing_provider AS ENUM ('manual','stripe','square','other');

-- Extend notification + timeline event enums
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'agreement_sent';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'agreement_accepted';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'agreement_declined';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'invoice_sent';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'invoice_paid';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'invoice_overdue';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'payment_recorded';

ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'agreement_created';
ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'agreement_sent';
ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'agreement_accepted';
ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'agreement_declined';
ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'invoice_created';
ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'invoice_sent';
ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'invoice_paid';
ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'payment_recorded';
ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'organization_activated';

-- ============== AGREEMENTS ==============
CREATE TABLE public.agreements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  agreement_type public.agreement_type NOT NULL DEFAULT 'custom',
  relationship_model public.relationship_model NOT NULL DEFAULT 'not_applicable',
  status public.agreement_status NOT NULL DEFAULT 'draft',
  summary TEXT,
  body TEXT,
  total_amount NUMERIC(12,2),
  currency TEXT NOT NULL DEFAULT 'USD',
  expires_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  viewed_at TIMESTAMPTZ,
  accepted_at TIMESTAMPTZ,
  declined_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  discovery_id UUID REFERENCES public.discoveries(id) ON DELETE SET NULL,
  roadmap_id UUID REFERENCES public.roadmaps(id) ON DELETE SET NULL,
  recommendation_id UUID REFERENCES public.recommendations(id) ON DELETE SET NULL,
  pricing_request_id UUID REFERENCES public.pricing_requests(id) ON DELETE SET NULL,
  project_id UUID REFERENCES public.organization_projects(id) ON DELETE SET NULL,
  capability_id UUID REFERENCES public.capabilities(id) ON DELETE SET NULL,
  internal_notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.agreements TO authenticated;
GRANT ALL ON public.agreements TO service_role;
ALTER TABLE public.agreements ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.agreement_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_id UUID NOT NULL REFERENCES public.agreements(id) ON DELETE CASCADE,
  position INT NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  description TEXT,
  quantity NUMERIC(12,2) NOT NULL DEFAULT 1,
  unit_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12,2) GENERATED ALWAYS AS (quantity * unit_amount) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.agreement_items TO authenticated;
GRANT ALL ON public.agreement_items TO service_role;
ALTER TABLE public.agreement_items ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.agreement_signatures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_id UUID NOT NULL REFERENCES public.agreements(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  typed_name TEXT NOT NULL,
  signed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip_address TEXT,
  user_agent TEXT
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.agreement_signatures TO authenticated;
GRANT ALL ON public.agreement_signatures TO service_role;
ALTER TABLE public.agreement_signatures ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.agreement_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_id UUID NOT NULL REFERENCES public.agreements(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  description TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.agreement_events TO authenticated;
GRANT ALL ON public.agreement_events TO service_role;
ALTER TABLE public.agreement_events ENABLE ROW LEVEL SECURITY;

-- ============== BILLING ==============
CREATE TABLE public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  invoice_number TEXT,
  status public.invoice_status NOT NULL DEFAULT 'draft',
  currency TEXT NOT NULL DEFAULT 'USD',
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
  tax NUMERIC(12,2) NOT NULL DEFAULT 0,
  total NUMERIC(12,2) NOT NULL DEFAULT 0,
  amount_paid NUMERIC(12,2) NOT NULL DEFAULT 0,
  due_date DATE,
  issued_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  notes TEXT,
  internal_notes TEXT,
  agreement_id UUID REFERENCES public.agreements(id) ON DELETE SET NULL,
  project_id UUID REFERENCES public.organization_projects(id) ON DELETE SET NULL,
  provider public.billing_provider NOT NULL DEFAULT 'manual',
  provider_customer_id TEXT,
  provider_invoice_id TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoices TO authenticated;
GRANT ALL ON public.invoices TO service_role;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  position INT NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  description TEXT,
  quantity NUMERIC(12,2) NOT NULL DEFAULT 1,
  unit_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12,2) GENERATED ALWAYS AS (quantity * unit_amount) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoice_items TO authenticated;
GRANT ALL ON public.invoice_items TO service_role;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
  amount NUMERIC(12,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  status public.payment_status NOT NULL DEFAULT 'paid',
  method TEXT,
  reference TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT,
  provider public.billing_provider NOT NULL DEFAULT 'manual',
  provider_payment_id TEXT,
  recorded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  brand TEXT,
  last4 TEXT,
  exp_month INT,
  exp_year INT,
  is_default BOOLEAN NOT NULL DEFAULT false,
  provider public.billing_provider NOT NULL DEFAULT 'manual',
  provider_customer_id TEXT,
  provider_payment_method_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_methods TO authenticated;
GRANT ALL ON public.payment_methods TO service_role;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  status public.subscription_status NOT NULL DEFAULT 'active',
  amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  interval TEXT NOT NULL DEFAULT 'month',
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  current_period_end TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  agreement_id UUID REFERENCES public.agreements(id) ON DELETE SET NULL,
  capability_id UUID REFERENCES public.capabilities(id) ON DELETE SET NULL,
  provider public.billing_provider NOT NULL DEFAULT 'manual',
  provider_customer_id TEXT,
  provider_subscription_id TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- ============== RLS ==============
-- agreements
CREATE POLICY "Admins manage agreements" ON public.agreements FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Org members read agreements" ON public.agreements FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id) AND status <> 'draft');
CREATE POLICY "Org members update sign metadata" ON public.agreements FOR UPDATE TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id) AND status IN ('sent','viewed'))
  WITH CHECK (public.is_org_member(auth.uid(), organization_id));

-- agreement_items
CREATE POLICY "Admins manage agreement items" ON public.agreement_items FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Org members read agreement items" ON public.agreement_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.agreements a WHERE a.id = agreement_id
                 AND public.is_org_member(auth.uid(), a.organization_id) AND a.status <> 'draft'));

-- agreement_signatures
CREATE POLICY "Admins manage agreement signatures" ON public.agreement_signatures FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Org members read own signatures" ON public.agreement_signatures FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.agreements a WHERE a.id = agreement_id
                 AND public.is_org_member(auth.uid(), a.organization_id)));
CREATE POLICY "Org members sign their agreement" ON public.agreement_signatures FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.agreements a WHERE a.id = agreement_id
                AND public.is_org_member(auth.uid(), a.organization_id)
                AND a.status IN ('sent','viewed'))
  );

-- agreement_events
CREATE POLICY "Admins manage agreement events" ON public.agreement_events FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Org members read agreement events" ON public.agreement_events FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.agreements a WHERE a.id = agreement_id
                 AND public.is_org_member(auth.uid(), a.organization_id) AND a.status <> 'draft'));

-- invoices
CREATE POLICY "Admins manage invoices" ON public.invoices FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Org members read invoices" ON public.invoices FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id) AND status <> 'draft');

-- invoice_items
CREATE POLICY "Admins manage invoice items" ON public.invoice_items FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Org members read invoice items" ON public.invoice_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.invoices i WHERE i.id = invoice_id
                 AND public.is_org_member(auth.uid(), i.organization_id) AND i.status <> 'draft'));

-- payments
CREATE POLICY "Admins manage payments" ON public.payments FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Org members read payments" ON public.payments FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));

-- payment_methods
CREATE POLICY "Admins manage payment methods" ON public.payment_methods FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Org members read payment methods" ON public.payment_methods FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));

-- subscriptions
CREATE POLICY "Admins manage subscriptions" ON public.subscriptions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Org members read subscriptions" ON public.subscriptions FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));

-- ============== UPDATED_AT TRIGGERS ==============
CREATE TRIGGER agreements_set_updated_at BEFORE UPDATE ON public.agreements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER invoices_set_updated_at BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER payment_methods_set_updated_at BEFORE UPDATE ON public.payment_methods
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER subscriptions_set_updated_at BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============== TIMELINE + NOTIFICATION TRIGGERS ==============
CREATE OR REPLACE FUNCTION public.log_agreement_changes() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.agreement_events(agreement_id, actor_id, event_type, description)
    VALUES (NEW.id, COALESCE(NEW.created_by, auth.uid()), 'created', 'Agreement created: ' || NEW.title);
    INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
    VALUES (NEW.organization_id, COALESCE(NEW.created_by, auth.uid()), 'agreement_created',
            'Agreement created: ' || NEW.title, jsonb_build_object('agreement_id', NEW.id));
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'sent' THEN
      NEW.sent_at := COALESCE(NEW.sent_at, now());
      INSERT INTO public.agreement_events(agreement_id, actor_id, event_type, description)
      VALUES (NEW.id, auth.uid(), 'sent', 'Agreement sent');
      INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
      VALUES (NEW.organization_id, auth.uid(), 'agreement_sent',
              'Agreement sent: ' || NEW.title, jsonb_build_object('agreement_id', NEW.id));
      PERFORM public.notify_org_members(NEW.organization_id, 'agreement_sent',
        'Agreement to review: ' || NEW.title, NEW.summary, jsonb_build_object('agreement_id', NEW.id));
    ELSIF NEW.status = 'accepted' THEN
      NEW.accepted_at := COALESCE(NEW.accepted_at, now());
      INSERT INTO public.agreement_events(agreement_id, actor_id, event_type, description)
      VALUES (NEW.id, auth.uid(), 'accepted', 'Agreement accepted');
      INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
      VALUES (NEW.organization_id, auth.uid(), 'agreement_accepted',
              'Agreement accepted: ' || NEW.title, jsonb_build_object('agreement_id', NEW.id));
      PERFORM public.notify_admins('agreement_accepted', 'Agreement accepted: ' || NEW.title,
        NULL, jsonb_build_object('agreement_id', NEW.id), NEW.organization_id);
    ELSIF NEW.status = 'declined' THEN
      NEW.declined_at := COALESCE(NEW.declined_at, now());
      INSERT INTO public.agreement_events(agreement_id, actor_id, event_type, description)
      VALUES (NEW.id, auth.uid(), 'declined', 'Agreement declined');
      INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
      VALUES (NEW.organization_id, auth.uid(), 'agreement_declined',
              'Agreement declined: ' || NEW.title, jsonb_build_object('agreement_id', NEW.id));
      PERFORM public.notify_admins('agreement_declined', 'Agreement declined: ' || NEW.title,
        NULL, jsonb_build_object('agreement_id', NEW.id), NEW.organization_id);
    ELSIF NEW.status = 'cancelled' THEN
      NEW.cancelled_at := COALESCE(NEW.cancelled_at, now());
      INSERT INTO public.agreement_events(agreement_id, actor_id, event_type, description)
      VALUES (NEW.id, auth.uid(), 'cancelled', 'Agreement cancelled');
    ELSIF NEW.status = 'viewed' THEN
      NEW.viewed_at := COALESCE(NEW.viewed_at, now());
      INSERT INTO public.agreement_events(agreement_id, actor_id, event_type, description)
      VALUES (NEW.id, auth.uid(), 'viewed', 'Agreement viewed');
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER agreements_log BEFORE INSERT OR UPDATE ON public.agreements
  FOR EACH ROW EXECUTE FUNCTION public.log_agreement_changes();

CREATE OR REPLACE FUNCTION public.log_invoice_changes() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
    VALUES (NEW.organization_id, COALESCE(NEW.created_by, auth.uid()), 'invoice_created',
            'Invoice created' || COALESCE(' #' || NEW.invoice_number, ''),
            jsonb_build_object('invoice_id', NEW.id, 'total', NEW.total));
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'sent' THEN
      NEW.issued_at := COALESCE(NEW.issued_at, now());
      INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
      VALUES (NEW.organization_id, auth.uid(), 'invoice_sent',
              'Invoice sent' || COALESCE(' #' || NEW.invoice_number, ''),
              jsonb_build_object('invoice_id', NEW.id));
      PERFORM public.notify_org_members(NEW.organization_id, 'invoice_sent',
        'New invoice' || COALESCE(' #' || NEW.invoice_number, ''), NULL,
        jsonb_build_object('invoice_id', NEW.id));
    ELSIF NEW.status = 'paid' THEN
      NEW.paid_at := COALESCE(NEW.paid_at, now());
      INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
      VALUES (NEW.organization_id, auth.uid(), 'invoice_paid',
              'Invoice paid' || COALESCE(' #' || NEW.invoice_number, ''),
              jsonb_build_object('invoice_id', NEW.id));
      PERFORM public.notify_admins('invoice_paid', 'Invoice paid' || COALESCE(' #' || NEW.invoice_number,''),
        NULL, jsonb_build_object('invoice_id', NEW.id), NEW.organization_id);
      PERFORM public.notify_org_members(NEW.organization_id, 'invoice_paid',
        'Payment confirmed' || COALESCE(' #' || NEW.invoice_number,''), NULL,
        jsonb_build_object('invoice_id', NEW.id));
    ELSIF NEW.status = 'overdue' THEN
      PERFORM public.notify_admins('invoice_overdue', 'Invoice overdue' || COALESCE(' #' || NEW.invoice_number,''),
        NULL, jsonb_build_object('invoice_id', NEW.id), NEW.organization_id);
      PERFORM public.notify_org_members(NEW.organization_id, 'invoice_overdue',
        'Invoice overdue' || COALESCE(' #' || NEW.invoice_number,''), NULL,
        jsonb_build_object('invoice_id', NEW.id));
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER invoices_log BEFORE INSERT OR UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.log_invoice_changes();

CREATE OR REPLACE FUNCTION public.log_payment_insert() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
  VALUES (NEW.organization_id, COALESCE(NEW.recorded_by, auth.uid()), 'payment_recorded',
          'Payment recorded: ' || NEW.amount::text || ' ' || NEW.currency,
          jsonb_build_object('payment_id', NEW.id, 'invoice_id', NEW.invoice_id));
  PERFORM public.notify_admins('payment_recorded',
    'Payment recorded: ' || NEW.amount::text || ' ' || NEW.currency, NULL,
    jsonb_build_object('payment_id', NEW.id), NEW.organization_id);

  -- Auto-update invoice amount_paid + status when fully paid
  IF NEW.invoice_id IS NOT NULL AND NEW.status = 'paid' THEN
    UPDATE public.invoices i
       SET amount_paid = i.amount_paid + NEW.amount,
           status = CASE
             WHEN i.amount_paid + NEW.amount >= i.total THEN 'paid'::invoice_status
             ELSE 'partially_paid'::invoice_status
           END
     WHERE i.id = NEW.invoice_id;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER payments_log AFTER INSERT ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.log_payment_insert();

-- ============== RPCs ==============
CREATE OR REPLACE FUNCTION public.sign_agreement(_agreement_id UUID, _typed_name TEXT)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_org UUID; v_sig UUID; v_status public.agreement_status;
BEGIN
  SELECT organization_id, status INTO v_org, v_status FROM public.agreements WHERE id = _agreement_id;
  IF v_org IS NULL THEN RAISE EXCEPTION 'agreement not found'; END IF;
  IF NOT public.is_org_member(auth.uid(), v_org) THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF v_status NOT IN ('sent','viewed') THEN RAISE EXCEPTION 'agreement not available for signing'; END IF;
  IF length(trim(_typed_name)) < 2 THEN RAISE EXCEPTION 'typed name required'; END IF;

  INSERT INTO public.agreement_signatures(agreement_id, user_id, typed_name)
  VALUES (_agreement_id, auth.uid(), trim(_typed_name)) RETURNING id INTO v_sig;

  UPDATE public.agreements SET status = 'accepted' WHERE id = _agreement_id;
  RETURN v_sig;
END $$;

CREATE OR REPLACE FUNCTION public.activate_organization(_organization_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  UPDATE public.organizations SET relationship_status = 'active'
   WHERE id = _organization_id AND relationship_status <> 'active';
  INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description)
  VALUES (_organization_id, auth.uid(), 'organization_activated', 'Organization activated');
END $$;

CREATE OR REPLACE FUNCTION public.start_project(_project_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  UPDATE public.organization_projects SET status = 'in_progress'
   WHERE id = _project_id AND status = 'planned';
END $$;
