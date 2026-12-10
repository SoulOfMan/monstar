ALTER TABLE public.download_resources ADD COLUMN preview_path text;
ALTER TABLE public.download_resources
  ADD CONSTRAINT download_resources_preview_path_owned CHECK (preview_path IS NULL OR preview_path LIKE id::text || '/%');

INSERT INTO public.site_settings (key, value) VALUES
  ('downloads_item_preview', 'Listen to a preview')
ON CONFLICT (key) DO NOTHING;