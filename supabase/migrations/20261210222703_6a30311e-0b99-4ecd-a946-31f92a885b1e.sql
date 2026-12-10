ALTER TABLE public.download_resources
  ADD COLUMN slug text NOT NULL DEFAULT '',
  ADD COLUMN rating_count integer NOT NULL DEFAULT 0 CHECK (rating_count >= 0),
  ADD COLUMN rating_sum integer NOT NULL DEFAULT 0 CHECK (rating_sum >= 0);

CREATE OR REPLACE FUNCTION public.download_slug_for(p_title text, p_id uuid)
RETURNS text LANGUAGE plpgsql SET search_path = public AS $$
DECLARE base text; candidate text; n integer := 1;
BEGIN
  base := trim(both '-' from left(trim(both '-' from regexp_replace(lower(coalesce(p_title, '')), '[^a-z0-9]+', '-', 'g')), 80));
  IF base = '' THEN base := 'download'; END IF;
  candidate := base;
  WHILE EXISTS (SELECT 1 FROM public.download_resources WHERE slug = candidate AND id <> p_id) LOOP
    n := n + 1;
    candidate := base || '-' || n;
  END LOOP;
  RETURN candidate;
END $$;

DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT id, title FROM public.download_resources ORDER BY created_at LOOP
    UPDATE public.download_resources SET slug = public.download_slug_for(r.title, r.id) WHERE id = r.id;
  END LOOP;
END $$;

CREATE UNIQUE INDEX download_resources_slug_key ON public.download_resources (slug);
ALTER TABLE public.download_resources
  ADD CONSTRAINT download_resources_slug_format CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

-- The address name always comes from the title and is frozen once the download is live, so shared links keep working.
CREATE OR REPLACE FUNCTION public.download_set_slug()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.slug := public.download_slug_for(NEW.title, NEW.id);
  ELSIF NEW.title IS DISTINCT FROM OLD.title AND NOT OLD.published THEN
    NEW.slug := public.download_slug_for(NEW.title, NEW.id);
  ELSE
    NEW.slug := OLD.slug;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER download_resources_slug BEFORE INSERT OR UPDATE ON public.download_resources
  FOR EACH ROW EXECUTE FUNCTION public.download_set_slug();

CREATE TABLE public.download_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_id uuid NOT NULL REFERENCES public.download_resources(id) ON DELETE CASCADE,
  voter_hash text NOT NULL CHECK (voter_hash ~ '^[0-9a-f]{64}$'),
  stars smallint NOT NULL CHECK (stars BETWEEN 1 AND 5),
  captcha_score numeric,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (resource_id, voter_hash)
);
GRANT SELECT ON public.download_ratings TO authenticated;
GRANT ALL ON public.download_ratings TO service_role;
ALTER TABLE public.download_ratings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read ratings" ON public.download_ratings FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE TRIGGER download_ratings_updated BEFORE UPDATE ON public.download_ratings
  FOR EACH ROW EXECUTE FUNCTION public.monstar_touch_updated_at();

-- Totals live on the download so public pages read them without touching individual ratings.
CREATE OR REPLACE FUNCTION public.download_ratings_total()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE rid uuid := COALESCE(NEW.resource_id, OLD.resource_id);
BEGIN
  UPDATE public.download_resources d SET rating_count = s.c, rating_sum = s.s
  FROM (SELECT count(*)::integer AS c, COALESCE(sum(stars), 0)::integer AS s FROM public.download_ratings WHERE resource_id = rid) s
  WHERE d.id = rid;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.download_ratings_total() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER download_ratings_total AFTER INSERT OR UPDATE OR DELETE ON public.download_ratings
  FOR EACH ROW EXECUTE FUNCTION public.download_ratings_total();

INSERT INTO public.site_settings (key, value) VALUES
  ('downloads_rating_heading', 'Rate this download'),
  ('downloads_rating_none', 'No ratings yet. Be the first.'),
  ('downloads_rating_summary', '{average} out of 5 from {count} ratings'),
  ('downloads_rating_thanks', 'Thanks for your rating.'),
  ('downloads_rating_error', 'Your rating could not be saved. Please try again.')
ON CONFLICT (key) DO NOTHING;