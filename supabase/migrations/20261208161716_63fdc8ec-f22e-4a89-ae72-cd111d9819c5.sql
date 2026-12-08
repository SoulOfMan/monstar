ALTER TABLE public.content_entries DROP CONSTRAINT content_entries_kind_check;
ALTER TABLE public.content_entries ADD CONSTRAINT content_entries_kind_check CHECK (kind = ANY (ARRAY['tutorial','tip','motivation','testimonial','explore','credit','social','technique']));

CREATE TABLE public.mix_comparisons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
  detail text NOT NULL DEFAULT '' CHECK (char_length(detail) <= 600),
  before_path text CHECK (before_path IS NULL OR char_length(before_path) <= 400),
  after_path text CHECK (after_path IS NULL OR char_length(after_path) <= 400),
  published boolean NOT NULL DEFAULT false,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT mix_comparisons_live_needs_both CHECK (NOT published OR (before_path IS NOT NULL AND after_path IS NOT NULL))
);
CREATE INDEX mix_comparisons_position_idx ON public.mix_comparisons (position, created_at);
GRANT SELECT ON public.mix_comparisons TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mix_comparisons TO authenticated;
GRANT ALL ON public.mix_comparisons TO service_role;
ALTER TABLE public.mix_comparisons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published comparisons are visible" ON public.mix_comparisons FOR SELECT TO anon, authenticated USING (published = true);
CREATE POLICY "Admins manage comparisons" ON public.mix_comparisons FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE TRIGGER mix_comparisons_touch BEFORE UPDATE ON public.mix_comparisons FOR EACH ROW EXECUTE FUNCTION public.monstar_touch_updated_at();

INSERT INTO public.site_settings (key, value) VALUES
('mixing_eyebrow', 'Studio'),
('mixing_title', 'Mixing & Mastering'),
('mixing_intro', 'How MonStar takes a record from a rough session to a finished, release-ready master, and what that sounds like.'),
('mixing_techniques_heading', 'Techniques'),
('mixing_techniques_empty', 'Technique breakdowns are on the way.'),
('mixing_compare_heading', 'Before & after'),
('mixing_compare_intro', 'Press play, then switch between the two versions. The song keeps its place so you hear exactly what changed.'),
('mixing_compare_empty', 'Before and after tracks are on the way.'),
('mixing_before_label', 'Before'),
('mixing_after_label', 'After'),
('mixing_cta_heading', 'Want your track to sound like this?'),
('mixing_cta_text', 'Send your session or stems and get a mix and master built for release.'),
('mixing_cta_button', 'Get in touch'),
('seo_mixing_title', 'Mixing & Mastering — Techniques and Before/After | MonStar'),
('seo_mixing_description', 'Hear before and after mixes and masters by MonStar and learn the mixing and mastering techniques behind his Afrobeats records.')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.content_entries (kind, title, body, link, position)
SELECT 'explore', 'Mixing & Mastering', 'Techniques and before/after tracks.', '/mixing-mastering', COALESCE(MAX(position), -1) + 1
FROM public.content_entries WHERE kind = 'explore';