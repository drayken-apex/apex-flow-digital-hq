CREATE POLICY "Org members read org contacts"
  ON public.organization_contacts
  FOR SELECT
  TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org members read org timeline"
  ON public.organization_timeline
  FOR SELECT
  TO authenticated
  USING (public.is_org_member(auth.uid(), organization_id));