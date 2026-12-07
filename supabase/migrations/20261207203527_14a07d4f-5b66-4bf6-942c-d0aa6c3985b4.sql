CREATE TABLE public.site_settings (
  key text PRIMARY KEY CHECK (key ~ '^[a-z][a-z0-9_]{1,59}$'),
  value text NOT NULL DEFAULT '' CHECK (char_length(value) <= 600),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Site text is public" ON public.site_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins add site text" ON public.site_settings FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins edit site text" ON public.site_settings FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins remove site text" ON public.site_settings FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER site_settings_updated BEFORE UPDATE ON public.site_settings FOR EACH ROW EXECUTE FUNCTION public.monstar_touch_updated_at();

ALTER TABLE public.content_entries DROP CONSTRAINT content_entries_kind_check;
ALTER TABLE public.content_entries ADD CONSTRAINT content_entries_kind_check
  CHECK (kind IN ('tutorial','tip','motivation','testimonial','explore','credit','social'));
ALTER TABLE public.content_entries DROP CONSTRAINT content_entries_label_check;
ALTER TABLE public.content_entries ADD CONSTRAINT content_entries_label_check CHECK (label IS NULL OR char_length(label) <= 80);

INSERT INTO public.site_settings (key, value) VALUES
('seo_title', 'MonStar — Afrobeats Artist, Producer & Mix/Master Engineer'),
('seo_description', 'MonStar is an independent Afrobeats artist, producer and mix and master engineer whose credits span Fireboy DML, Davido, Wande Coal and more.'),
('hero_role', 'Producer · Songwriter'),
('hero_title', 'MONSTAR'),
('hero_button', 'Explore sound kits'),
('hero_tagline', 'The city is the'),
('hero_tagline_accent', 'instrument.'),
('latest_beat_url', ''),
('about_eyebrow', 'Music'),
('about_heading', 'About'),
('about_lead', 'MonStar is an independent Afrobeats artist, producer, and mix and master engineer.'),
('about_credits_intro', 'His production and recording credits span well-known Nigerian acts, including'),
('explore_eyebrow', 'For artists, producers & fans'),
('explore_heading', 'Explore'),
('explore_button', 'Join the community'),
('testimonials_eyebrow', 'Word from the studio'),
('testimonials_heading', 'Testimonials'),
('contact_eyebrow', 'Bookings & collaborations'),
('contact_heading', 'Let''s make noise.'),
('contact_email', 'hello@monstar.music'),
('footer_text', '© 2026 MonStar'),
('bio_title', 'MonStar'),
('bio_intro', 'Independent Afrobeats artist, producer, and mix and master engineer.'),
('bio_lead', 'His production and recording credits span well-known Nigerian acts.'),
('downloads_intro', 'Beats and instrumentals for artists. Packs, samples and presets for producers.'),
('downloads_beats_description', 'Finished beats ready to write and record to.'),
('downloads_instrumentals_description', 'Instrumental versions to perform, freestyle or just listen to.'),
('downloads_packs_description', 'Drum kits and loop packs to build your own records.'),
('downloads_samples_description', 'One-shots, melodies and textures to chop and flip.'),
('downloads_presets_description', 'Synth and vocal-chain presets to get a sound fast.'),
('tutorials_intro', 'Short, step-by-step walkthroughs you can follow in one session.'),
('tips_intro', 'Practical advice on making music, recording, creating and meeting the right people.'),
('tips_music_intro', 'Habits that make every record better.'),
('tips_recording_intro', 'Get it right at the microphone and the mix gets easy.'),
('tips_creating_intro', 'Ways to start, and ways to keep going.'),
('tips_networking_intro', 'Music moves through people.'),
('motivation_intro', 'For the days the session will not open and the idea will not come.'),
('join_intro', 'Tell us who you are and be first to hear about new beats, packs and tutorials.');

INSERT INTO public.content_entries (kind, label, title, body, link, position) VALUES
('testimonial', 'Artist, Lagos', 'Tobi A.', 'He heard the record before I finished humming it. The beat was done the same night.', NULL, 0),
('testimonial', 'Singer-songwriter', 'Kemi O.', 'My vocals finally sit where they should. The mix made the whole song feel expensive.', NULL, 1),
('testimonial', 'Producer', 'Dre Sounds', 'The drum pack changed my bounce overnight. Every kick is ready to use.', NULL, 2),
('explore', NULL, 'Beats', 'For artists — ready to write to.', '/downloads#beats', 0),
('explore', NULL, 'Instrumentals', 'Perform, freestyle or listen.', '/downloads#instrumentals', 1),
('explore', NULL, 'Producer packs', 'Drum kits and loop packs.', '/downloads#packs', 2),
('explore', NULL, 'Samples', 'One-shots, melodies and textures.', '/downloads#samples', 3),
('explore', NULL, 'Presets', 'Synth and vocal-chain sounds.', '/downloads#presets', 4),
('explore', NULL, 'Tutorials', 'Step-by-step walkthroughs.', '/tutorials', 5),
('explore', NULL, 'Music tips', 'Habits that lift every record.', '/tips#music', 6),
('explore', NULL, 'Recording tips', 'Get it right at the mic.', '/tips#recording', 7),
('explore', NULL, 'Creating tips', 'Start ideas and finish them.', '/tips#creating', 8),
('explore', NULL, 'Networking', 'Music moves through people.', '/tips#networking', 9),
('explore', NULL, 'Music motivation', 'For the hard studio days.', '/motivation', 10),
('explore', NULL, 'Bio', 'Who MonStar is and his credits.', '/bio', 11),
('credit', NULL, 'Fireboy DML', '', NULL, 0),
('credit', NULL, 'Davido', '', NULL, 1),
('credit', NULL, 'Reminisce', '', NULL, 2),
('credit', NULL, 'Wande Coal', '', NULL, 3),
('credit', NULL, 'Peruzzi', '', NULL, 4),
('credit', NULL, '9ice', '', NULL, 5),
('credit', NULL, 'Terry Apala', '', NULL, 6),
('credit', NULL, 'Zinoleesky', '', NULL, 7),
('credit', NULL, 'Portable', '', NULL, 8);