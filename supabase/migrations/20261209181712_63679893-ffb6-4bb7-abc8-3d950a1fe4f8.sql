INSERT INTO public.site_settings (key, value) VALUES
  ('credits_eyebrow', 'Production & recording'),
  ('credits_heading', 'In good company')
ON CONFLICT (key) DO NOTHING;