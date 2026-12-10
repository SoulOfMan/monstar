INSERT INTO public.site_settings (key, value) VALUES
  ('downloads_item_missing', 'This download is no longer available.')
ON CONFLICT (key) DO NOTHING;