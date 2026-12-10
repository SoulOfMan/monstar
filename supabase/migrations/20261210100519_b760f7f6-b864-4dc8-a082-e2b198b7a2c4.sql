ALTER TABLE public.download_resources
  ADD COLUMN description text NOT NULL DEFAULT '',
  ADD COLUMN thumbnail_path text;

ALTER TABLE public.download_resources
  ADD CONSTRAINT download_resources_description_length CHECK (char_length(description) <= 4000),
  ADD CONSTRAINT download_resources_thumbnail_path_owned CHECK (thumbnail_path IS NULL OR thumbnail_path LIKE id::text || '/%');

INSERT INTO public.site_settings (key, value) VALUES
  ('downloads_item_button', 'Download'),
  ('downloads_item_view', 'View details'),
  ('downloads_item_back', 'Back to'),
  ('downloads_item_about', 'About this download'),
  ('downloads_item_member', 'Free for community members. Confirm your email and the file is yours.')
ON CONFLICT (key) DO NOTHING;