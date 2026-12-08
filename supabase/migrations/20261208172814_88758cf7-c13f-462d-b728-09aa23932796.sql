ALTER TABLE public.community_signups ADD COLUMN captcha_score numeric(3,2) CHECK (captcha_score IS NULL OR (captcha_score >= 0 AND captcha_score <= 1));
ALTER TABLE public.download_events ADD COLUMN captcha_score numeric(3,2) CHECK (captcha_score IS NULL OR (captcha_score >= 0 AND captcha_score <= 1));

DROP POLICY "Visitors may submit signups" ON public.community_signups;
CREATE POLICY "Visitors may submit signups" ON public.community_signups FOR INSERT TO anon, authenticated
WITH CHECK (
  char_length(btrim(name)) >= 1 AND char_length(btrim(name)) <= 100
  AND char_length(email) >= 3 AND char_length(email) <= 254
  AND email = lower(btrim(email))
  AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  AND (audience IS NULL OR audience = ANY (ARRAY['Artist'::text, 'Producer'::text, 'Fan'::text]))
  AND (phone IS NULL OR char_length(phone) <= 40)
  AND (country IS NULL OR char_length(country) <= 100)
  AND (social IS NULL OR char_length(social) <= 300)
  -- The score is written only by the server after Google verifies the visitor.
  AND captcha_score IS NULL
);