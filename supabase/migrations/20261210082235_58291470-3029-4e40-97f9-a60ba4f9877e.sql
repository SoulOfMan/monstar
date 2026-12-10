CREATE TABLE public.download_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  resource_id uuid NOT NULL REFERENCES public.download_resources(id) ON DELETE CASCADE,
  code_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  captcha_score numeric(3,2),
  expires_at timestamptz NOT NULL,
  last_sent_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (email, resource_id)
);
GRANT ALL ON public.download_codes TO service_role;
ALTER TABLE public.download_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service manages download codes" ON public.download_codes FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE TRIGGER download_codes_touch BEFORE UPDATE ON public.download_codes FOR EACH ROW EXECUTE FUNCTION public.monstar_touch_updated_at();