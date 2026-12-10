INSERT INTO public.site_settings (key, value) VALUES
  ('launch_enabled', ''),
  ('launch_date', ''),
  ('launch_join_enabled', 'on'),
  ('launch_eyebrow', 'Coming soon'),
  ('launch_heading', 'Something big is loading'),
  ('launch_message', 'The new MonStar site is almost here: beats, packs, tutorials and more. Join now to be first in when the doors open.'),
  ('launch_join_button', 'Join the community'),
  ('launch_days', 'Days'),
  ('launch_hours', 'Hours'),
  ('launch_minutes', 'Minutes'),
  ('launch_seconds', 'Seconds')
ON CONFLICT (key) DO NOTHING;