
-- =================== DISCOVERIES ===================
CREATE TABLE public.discoveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  status public.discovery_status NOT NULL DEFAULT 'requested',
  scheduled_at timestamptz,
  completed_at timestamptz,
  assigned_employee_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  flow_pillar public.flow_pillar,
  goals text,
  challenges text,
  current_technology text,
  areas_of_improvement text,
  budget_range public.budget_range,
  timeline_preference public.timeline_preference,
  relationship_preference public.relationship_preference,
  internal_notes text,
  summary text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.discoveries TO authenticated;
GRANT ALL ON public.discoveries TO service_role;
ALTER TABLE public.discoveries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage discoveries" ON public.discoveries FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "org members read own discoveries" ON public.discoveries FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "assigned employee reads discovery" ON public.discoveries FOR SELECT TO authenticated
  USING (assigned_employee_id = auth.uid());
CREATE TRIGGER set_discoveries_updated_at BEFORE UPDATE ON public.discoveries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =================== ROADMAPS ===================
CREATE TABLE public.roadmaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  discovery_id uuid REFERENCES public.discoveries(id) ON DELETE SET NULL,
  title text NOT NULL,
  status public.roadmap_status NOT NULL DEFAULT 'draft',
  summary text,
  approved_at timestamptz,
  approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.roadmaps TO authenticated;
GRANT ALL ON public.roadmaps TO service_role;
ALTER TABLE public.roadmaps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage roadmaps" ON public.roadmaps FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "org members read presented roadmaps" ON public.roadmaps FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id) AND status <> 'draft');
CREATE TRIGGER set_roadmaps_updated_at BEFORE UPDATE ON public.roadmaps
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =================== ROADMAP ITEMS ===================
CREATE TABLE public.roadmap_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id uuid NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  area_of_improvement text,
  priority public.project_priority NOT NULL DEFAULT 'medium',
  recommended_project_type public.project_type,
  estimated_timeline text,
  estimated_investment text,
  status public.roadmap_item_status NOT NULL DEFAULT 'recommended',
  converted_project_id uuid REFERENCES public.organization_projects(id) ON DELETE SET NULL,
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.roadmap_items TO authenticated;
GRANT ALL ON public.roadmap_items TO service_role;
ALTER TABLE public.roadmap_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage roadmap items" ON public.roadmap_items FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "org members read items of presented roadmaps" ON public.roadmap_items FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id)
         AND EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_id AND r.status <> 'draft'));
CREATE TRIGGER set_roadmap_items_updated_at BEFORE UPDATE ON public.roadmap_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =================== RECOMMENDATIONS ===================
CREATE TABLE public.recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  discovery_id uuid REFERENCES public.discoveries(id) ON DELETE SET NULL,
  roadmap_id uuid REFERENCES public.roadmaps(id) ON DELETE SET NULL,
  area_of_improvement text,
  title text NOT NULL,
  summary text,
  reason text,
  priority public.project_priority NOT NULL DEFAULT 'medium',
  status public.recommendation_status NOT NULL DEFAULT 'draft',
  internal_notes text,
  converted_project_id uuid REFERENCES public.organization_projects(id) ON DELETE SET NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recommendations TO authenticated;
GRANT ALL ON public.recommendations TO service_role;
ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage recommendations" ON public.recommendations FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "org members read presented recommendations" ON public.recommendations FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id) AND status <> 'draft');
CREATE TRIGGER set_recommendations_updated_at BEFORE UPDATE ON public.recommendations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =================== TRIGGERS: TIMELINE LOGGING ===================
CREATE OR REPLACE FUNCTION public.log_discovery_changes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
    VALUES (NEW.organization_id, COALESCE(NEW.created_by, auth.uid()), 'discovery_created',
            'Discovery created', jsonb_build_object('discovery_id', NEW.id, 'status', NEW.status));
    RETURN NEW;
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
    VALUES (NEW.organization_id, auth.uid(), 'discovery_status_changed',
            'Discovery status: ' || OLD.status || ' → ' || NEW.status,
            jsonb_build_object('discovery_id', NEW.id, 'from', OLD.status, 'to', NEW.status));
    IF NEW.status = 'scheduled' AND OLD.status <> 'scheduled' THEN
      INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description)
      VALUES (NEW.organization_id, auth.uid(), 'discovery_scheduled', 'Discovery scheduled');
    END IF;
    IF NEW.status = 'completed' AND OLD.status <> 'completed' THEN
      NEW.completed_at := COALESCE(NEW.completed_at, now());
      INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description)
      VALUES (NEW.organization_id, auth.uid(), 'discovery_completed', 'Discovery completed');
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_log_discovery_ins AFTER INSERT ON public.discoveries
  FOR EACH ROW EXECUTE FUNCTION public.log_discovery_changes();
CREATE TRIGGER trg_log_discovery_upd BEFORE UPDATE ON public.discoveries
  FOR EACH ROW EXECUTE FUNCTION public.log_discovery_changes();

CREATE OR REPLACE FUNCTION public.log_roadmap_changes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
    VALUES (NEW.organization_id, COALESCE(NEW.created_by, auth.uid()), 'roadmap_created',
            'Roadmap created: ' || NEW.title, jsonb_build_object('roadmap_id', NEW.id));
    RETURN NEW;
  END IF;
  IF NEW.status = 'approved' AND OLD.status <> 'approved' THEN
    NEW.approved_at := COALESCE(NEW.approved_at, now());
    NEW.approved_by := COALESCE(NEW.approved_by, auth.uid());
    INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
    VALUES (NEW.organization_id, auth.uid(), 'roadmap_approved',
            'Roadmap approved: ' || NEW.title, jsonb_build_object('roadmap_id', NEW.id));
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_log_roadmap_ins AFTER INSERT ON public.roadmaps
  FOR EACH ROW EXECUTE FUNCTION public.log_roadmap_changes();
CREATE TRIGGER trg_log_roadmap_upd BEFORE UPDATE ON public.roadmaps
  FOR EACH ROW EXECUTE FUNCTION public.log_roadmap_changes();

CREATE OR REPLACE FUNCTION public.log_roadmap_item_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
  VALUES (NEW.organization_id, auth.uid(), 'roadmap_item_added',
          'Roadmap item added: ' || NEW.title,
          jsonb_build_object('roadmap_id', NEW.roadmap_id, 'item_id', NEW.id));
  RETURN NEW;
END $$;
CREATE TRIGGER trg_log_roadmap_item_ins AFTER INSERT ON public.roadmap_items
  FOR EACH ROW EXECUTE FUNCTION public.log_roadmap_item_insert();

CREATE OR REPLACE FUNCTION public.log_recommendation_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
  VALUES (NEW.organization_id, COALESCE(NEW.created_by, auth.uid()), 'recommendation_created',
          'Recommendation created: ' || NEW.title,
          jsonb_build_object('recommendation_id', NEW.id));
  RETURN NEW;
END $$;
CREATE TRIGGER trg_log_rec_ins AFTER INSERT ON public.recommendations
  FOR EACH ROW EXECUTE FUNCTION public.log_recommendation_insert();

-- =================== CONVERSION RPCs ===================
CREATE OR REPLACE FUNCTION public.convert_roadmap_item_to_project(_item_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_item public.roadmap_items%ROWTYPE;
  v_project_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  SELECT * INTO v_item FROM public.roadmap_items WHERE id = _item_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'roadmap item not found'; END IF;
  IF v_item.converted_project_id IS NOT NULL THEN RETURN v_item.converted_project_id; END IF;

  INSERT INTO public.organization_projects(
    organization_id, name, description, status, priority, project_type, created_by
  ) VALUES (
    v_item.organization_id, v_item.title, v_item.description, 'planned',
    v_item.priority, COALESCE(v_item.recommended_project_type, 'other'::project_type), auth.uid()
  ) RETURNING id INTO v_project_id;

  UPDATE public.roadmap_items
     SET status = 'converted', converted_project_id = v_project_id
   WHERE id = _item_id;

  INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
  VALUES (v_item.organization_id, auth.uid(), 'roadmap_item_converted',
          'Roadmap item converted to project: ' || v_item.title,
          jsonb_build_object('item_id', _item_id, 'project_id', v_project_id));

  RETURN v_project_id;
END $$;

CREATE OR REPLACE FUNCTION public.convert_recommendation_to_project(_recommendation_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_rec public.recommendations%ROWTYPE;
  v_project_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  SELECT * INTO v_rec FROM public.recommendations WHERE id = _recommendation_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'recommendation not found'; END IF;
  IF v_rec.converted_project_id IS NOT NULL THEN RETURN v_rec.converted_project_id; END IF;

  INSERT INTO public.organization_projects(
    organization_id, name, description, status, priority, created_by
  ) VALUES (
    v_rec.organization_id, v_rec.title, COALESCE(v_rec.summary, v_rec.reason),
    'planned', v_rec.priority, auth.uid()
  ) RETURNING id INTO v_project_id;

  UPDATE public.recommendations
     SET status = 'converted', converted_project_id = v_project_id
   WHERE id = _recommendation_id;

  INSERT INTO public.organization_timeline(organization_id, actor_id, event_type, description, metadata)
  VALUES (v_rec.organization_id, auth.uid(), 'recommendation_converted',
          'Recommendation converted to project: ' || v_rec.title,
          jsonb_build_object('recommendation_id', _recommendation_id, 'project_id', v_project_id));

  RETURN v_project_id;
END $$;

REVOKE EXECUTE ON FUNCTION public.convert_roadmap_item_to_project(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.convert_recommendation_to_project(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.convert_roadmap_item_to_project(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.convert_recommendation_to_project(uuid) TO authenticated;
