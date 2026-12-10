CREATE INDEX download_codes_resource_idx ON public.download_codes(resource_id);
CREATE FUNCTION public.consume_download_code(_id uuid, _email text, _resource_id uuid, _hash text)
RETURNS text LANGUAGE plpgsql SET search_path = public AS $$
DECLARE pending public.download_codes%ROWTYPE;
BEGIN
 SELECT * INTO pending FROM public.download_codes WHERE id = _id AND email = _email AND resource_id = _resource_id FOR UPDATE;
 IF NOT FOUND THEN RETURN 'invalid'; END IF;
 IF pending.expires_at <= now() OR pending.attempts >= 5 THEN
   DELETE FROM public.download_codes WHERE id = pending.id;
   RETURN 'expired';
 END IF;
 IF pending.code_hash <> _hash THEN
   UPDATE public.download_codes SET attempts = attempts + 1 WHERE id = pending.id;
   RETURN 'invalid';
 END IF;
 DELETE FROM public.download_codes WHERE id = pending.id;
 RETURN 'ok';
END $$;
REVOKE ALL ON FUNCTION public.consume_download_code(uuid,text,uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_download_code(uuid,text,uuid,text) TO service_role;