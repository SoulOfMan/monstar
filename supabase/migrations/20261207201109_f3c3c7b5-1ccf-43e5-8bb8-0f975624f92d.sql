ALTER POLICY "Visitors may submit signups" ON public.community_signups WITH CHECK (
  char_length(btrim(name)) BETWEEN 1 AND 100
  AND char_length(email) BETWEEN 3 AND 254
  AND email = lower(btrim(email))
  AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  AND (audience IS NULL OR audience IN ('Artist','Producer','Fan'))
  AND (phone IS NULL OR char_length(phone) <= 40)
  AND (country IS NULL OR char_length(country) <= 100)
  AND (social IS NULL OR char_length(social) <= 300)
);
-- Exercise the actual anonymous access policy. Each successful test insert is rolled back.
SET LOCAL ROLE anon;
DO $$
BEGIN
  BEGIN
    INSERT INTO public.community_signups(name,email,audience,phone,country,social)
    VALUES ('Security policy test','security-policy-' || gen_random_uuid()::text || '@example.com','Producer','+2340000000000','Nigeria','@test');
    RAISE EXCEPTION USING ERRCODE='P0002', MESSAGE='rollback valid test';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;
  BEGIN
    INSERT INTO public.community_signups(name,email) VALUES('Security policy test','security-minimal-' || gen_random_uuid()::text || '@example.com');
    RAISE EXCEPTION USING ERRCODE='P0002', MESSAGE='rollback minimal test';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;
  BEGIN
    INSERT INTO public.community_signups(name,email) VALUES('Security policy test','invalid-email');
    RAISE EXCEPTION 'Invalid email was accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.community_signups(name,email) VALUES('   ','security-blank-' || gen_random_uuid()::text || '@example.com');
    RAISE EXCEPTION 'Blank name was accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.community_signups(name,email,phone) VALUES('Security policy test','security-phone-' || gen_random_uuid()::text || '@example.com',repeat('1',41));
    RAISE EXCEPTION 'Oversized phone was accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;