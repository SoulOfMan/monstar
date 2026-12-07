CREATE TYPE public.app_role AS ENUM ('admin');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read their own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE TABLE public.admin_allowlist (
  email text PRIMARY KEY CHECK (email = lower(btrim(email))),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.admin_allowlist TO service_role;
ALTER TABLE public.admin_allowlist ENABLE ROW LEVEL SECURITY;
INSERT INTO public.admin_allowlist (email) VALUES ('monstar@giantbeats.com.ng');

CREATE OR REPLACE FUNCTION public.monstar_grant_admin()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL
     AND EXISTS (SELECT 1 FROM public.admin_allowlist WHERE email = lower(NEW.email)) THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.monstar_grant_admin() FROM public, anon, authenticated;
CREATE TRIGGER monstar_grant_admin AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.monstar_grant_admin();
INSERT INTO public.user_roles (user_id, role)
  SELECT u.id, 'admin' FROM auth.users u JOIN public.admin_allowlist a ON a.email = lower(u.email)
  WHERE u.email_confirmed_at IS NOT NULL ON CONFLICT DO NOTHING;

CREATE TABLE public.content_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('tutorial','tip','motivation')),
  section text CHECK (section IS NULL OR section IN ('music','recording','creating','networking')),
  label text CHECK (label IS NULL OR char_length(label) <= 40),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 2000),
  steps text[] NOT NULL DEFAULT '{}',
  link text CHECK (link IS NULL OR char_length(link) <= 500),
  published boolean NOT NULL DEFAULT true,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX content_entries_kind_idx ON public.content_entries (kind, position, created_at);
GRANT SELECT ON public.content_entries TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.content_entries TO authenticated;
GRANT ALL ON public.content_entries TO service_role;
ALTER TABLE public.content_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published entries are visible" ON public.content_entries FOR SELECT TO anon, authenticated USING (published = true);
CREATE POLICY "Admins manage entries" ON public.content_entries FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER content_entries_updated BEFORE UPDATE ON public.content_entries FOR EACH ROW EXECUTE FUNCTION public.monstar_touch_updated_at();

GRANT INSERT, UPDATE, DELETE ON public.download_resources TO authenticated;
CREATE POLICY "Admins manage downloads" ON public.download_resources FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.download_files TO authenticated;
CREATE POLICY "Admins manage private files" ON public.download_files FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

GRANT SELECT ON public.download_events TO authenticated;
CREATE POLICY "Admins read download events" ON public.download_events FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
ALTER TABLE public.download_events DROP CONSTRAINT download_events_resource_id_fkey;
ALTER TABLE public.download_events ADD CONSTRAINT download_events_resource_id_fkey
  FOREIGN KEY (resource_id) REFERENCES public.download_resources(id) ON DELETE CASCADE;

GRANT SELECT ON public.community_signups TO authenticated;
CREATE POLICY "Admins read signups" ON public.community_signups FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.content_entries (kind, section, label, title, body, steps, position) VALUES
('tutorial', NULL, 'Beginner', 'Build an Afrobeats drum groove', '', ARRAY['Set the tempo between 95 and 115 BPM.','Place the kick on beat one and add a syncopated kick before beat three.','Put a rim or snare on beat three, then add shakers on the off-beats.','Layer a log drum or percussion fill at the end of every fourth bar.','Nudge a few hits slightly off the grid so the groove swings.']::text[], 0),
('tutorial', NULL, 'Beginner', 'Record a clean lead vocal at home', '', ARRAY['Pick the quietest, softest room you have and face away from bare walls.','Set the mic level so the loudest line peaks around -10 dB.','Record the full song three times without stopping.','Comp the best lines into one take, then record doubles for the hook.','Clean breaths and clicks before adding any effects.']::text[], 1),
('tutorial', NULL, 'Intermediate', 'Get a mix ready for mastering', '', ARRAY['Balance levels with faders only before reaching for plug-ins.','High-pass anything that does not need low end to clear space for kick and bass.','Check the mix in mono and on a phone speaker.','Leave the master peaking around -6 dB with no limiter.','Export a WAV at the session''s sample rate and bit depth.']::text[], 2),
('tip', 'music', NULL, 'Reference constantly', 'Keep one finished song you love in the session and compare level, low end and brightness as you work.', '{}'::text[], 0),
('tip', 'music', NULL, 'Finish more than you start', 'A finished average song teaches more than ten perfect eight-bar loops.', '{}'::text[], 1),
('tip', 'music', NULL, 'Leave space', 'If every sound plays all the time, nothing stands out. Mute parts until the hook feels bigger.', '{}'::text[], 2),
('tip', 'music', NULL, 'Rest your ears', 'Take ten minutes away every hour. Decisions made on tired ears rarely survive the next morning.', '{}'::text[], 3),
('tip', 'recording', NULL, 'Leave headroom', 'Aim for peaks around -12 to -6 dB. A clipped take cannot be repaired later.', '{}'::text[], 0),
('tip', 'recording', NULL, 'Treat the room first', 'Blankets, a duvet or a wardrobe of clothes behind the singer beats an expensive mic in an echoey room.', '{}'::text[], 1),
('tip', 'recording', NULL, 'Use a pop filter and distance', 'A hand''s width from the filter keeps plosives and boominess under control.', '{}'::text[], 2),
('tip', 'recording', NULL, 'Record more takes than you need', 'Three full passes plus ad-libs and doubles gives you choices when comping.', '{}'::text[], 3),
('tip', 'creating', NULL, 'Start with the groove', 'Lock the drums and bass first. If the head nods with two elements, the rest is decoration.', '{}'::text[], 0),
('tip', 'creating', NULL, 'Set a timer', 'Give yourself twenty minutes for a first idea. Limits push you past overthinking.', '{}'::text[], 1),
('tip', 'creating', NULL, 'Hum before you play', 'A melody you can sing is one listeners can remember.', '{}'::text[], 2),
('tip', 'creating', NULL, 'Save versions', 'Save a new project file at each big change so you can always go back to the idea that worked.', '{}'::text[], 3),
('tip', 'networking', NULL, 'Lead with the work', 'Send one strong song or beat with a short note, not a folder of twenty.', '{}'::text[], 0),
('tip', 'networking', NULL, 'Give before you ask', 'Share, credit and support other people''s releases. It gets remembered.', '{}'::text[], 1),
('tip', 'networking', NULL, 'Show up', 'Studio sessions, open mics and listening parties build relationships that messages cannot.', '{}'::text[], 2),
('tip', 'networking', NULL, 'Agree splits early', 'Talk credits and percentages before the song is finished, and write them down.', '{}'::text[], 3),
('motivation', NULL, NULL, 'Nobody hears the songs you never finish.', 'Release beats perfection. Put it out, learn, make the next one.', '{}'::text[], 0),
('motivation', NULL, NULL, 'Your sound is the sum of your choices.', 'Stop chasing the plug-in. Start trusting your taste.', '{}'::text[], 1),
('motivation', NULL, NULL, 'Slow progress is still progress.', 'One idea a day is three hundred and sixty-five ideas a year.', '{}'::text[], 2),
('motivation', NULL, NULL, 'Every great producer has a folder of bad beats.', 'The bad ones are the price of the good ones.', '{}'::text[], 3),
('motivation', NULL, NULL, 'Stay a student.', 'The moment you think you know it all is the moment your music stops growing.', '{}'::text[], 4),
('motivation', NULL, NULL, 'Be easy to work with.', 'Talent opens the door. Reliability keeps you in the room.', '{}'::text[], 5);