INSERT INTO public.site_settings (key, value) VALUES
  ('hero_music_enabled', 'on'),
  ('hero_music_path', ''),
  ('hero_music_mute', 'Mute music'),
  ('hero_music_unmute', 'Play music')
ON CONFLICT (key) DO NOTHING;