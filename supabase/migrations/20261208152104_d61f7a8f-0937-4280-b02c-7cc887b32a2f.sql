UPDATE public.download_resources SET category = 'beats' WHERE category = 'instrumentals';
ALTER TABLE public.download_resources DROP CONSTRAINT download_resources_category_check;
ALTER TABLE public.download_resources ADD CONSTRAINT download_resources_category_check CHECK (category IN ('beats','packs','samples','presets'));
DELETE FROM public.content_entries WHERE kind = 'explore' AND link = '/downloads#instrumentals';
DELETE FROM public.site_settings WHERE key = 'downloads_instrumentals_description';
UPDATE public.site_settings SET value = 'Beats for artists. Packs, samples and presets for producers.' WHERE key = 'downloads_intro' AND value = 'Beats and instrumentals for artists. Packs, samples and presets for producers.';
UPDATE public.site_settings SET value = 'Free Afrobeats beats for artists, plus producer packs, samples and presets from MonStar. Leave your email and download.' WHERE key = 'seo_downloads_description' AND value = 'Free Afrobeats beats and instrumentals for artists, plus producer packs, samples and presets from MonStar. Leave your email and download.';