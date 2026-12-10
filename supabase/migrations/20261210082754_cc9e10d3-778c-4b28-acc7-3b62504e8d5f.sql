CREATE OR REPLACE FUNCTION public.reserve_download_code(_id uuid, _email text, _resource_id uuid, _hash text, _score numeric DEFAULT NULL)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE reserved uuid;
BEGIN
 INSERT INTO public.download_codes(id,email,resource_id,code_hash,captcha_score,expires_at,last_sent_at)
 VALUES (_id,_email,_resource_id,_hash,_score,now()+interval '10 minutes',now())
 ON CONFLICT (email,resource_id) DO UPDATE SET id=EXCLUDED.id, code_hash=EXCLUDED.code_hash, attempts=0, captcha_score=EXCLUDED.captcha_score, expires_at=EXCLUDED.expires_at,last_sent_at=EXCLUDED.last_sent_at
 WHERE download_codes.last_sent_at <= now()-interval '60 seconds'
 RETURNING id INTO reserved;
 RETURN reserved IS NOT NULL;
END $$;
REVOKE ALL ON FUNCTION public.reserve_download_code(uuid,text,uuid,text,numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_download_code(uuid,text,uuid,text,numeric) TO service_role;