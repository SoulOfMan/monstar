ALTER TABLE public.content_entries
  ADD COLUMN image_url text
  CONSTRAINT content_entries_image_url_check CHECK (image_url IS NULL OR (image_url ~ '^https://' AND char_length(image_url) <= 500));