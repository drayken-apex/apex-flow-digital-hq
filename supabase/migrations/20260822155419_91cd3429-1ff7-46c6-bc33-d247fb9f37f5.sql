ALTER TABLE public.site_updates
  ADD COLUMN IF NOT EXISTS origin text NOT NULL DEFAULT 'owner',
  ADD COLUMN IF NOT EXISTS review_status text NOT NULL DEFAULT 'approved',
  ADD COLUMN IF NOT EXISTS submitted_by uuid,
  ADD COLUMN IF NOT EXISTS submitted_at timestamptz,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS review_note text,
  ADD COLUMN IF NOT EXISTS ai_model text,
  ADD COLUMN IF NOT EXISTS ai_prompt text;

ALTER TABLE public.site_updates
  DROP CONSTRAINT IF EXISTS site_updates_origin_check,
  DROP CONSTRAINT IF EXISTS site_updates_review_status_check;

ALTER TABLE public.site_updates
  ADD CONSTRAINT site_updates_origin_check CHECK (origin IN ('owner','ai')),
  ADD CONSTRAINT site_updates_review_status_check CHECK (review_status IN ('approved','pending','rejected'));

CREATE OR REPLACE FUNCTION public.enforce_site_update_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'published' AND NEW.review_status <> 'approved' THEN
    RAISE EXCEPTION 'This update must be approved by the owner before it can be published';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_site_update_approval ON public.site_updates;
CREATE TRIGGER trg_enforce_site_update_approval
BEFORE INSERT OR UPDATE ON public.site_updates
FOR EACH ROW EXECUTE FUNCTION public.enforce_site_update_approval();

DROP POLICY IF EXISTS "Anyone can read published updates" ON public.site_updates;
CREATE POLICY "Anyone can read published approved updates"
ON public.site_updates FOR SELECT TO anon, authenticated
USING (status = 'published' AND review_status = 'approved');

DROP POLICY IF EXISTS "Builders read their submitted updates" ON public.site_updates;
CREATE POLICY "Builders read their submitted updates"
ON public.site_updates FOR SELECT TO authenticated
USING (submitted_by = auth.uid());