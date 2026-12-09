CREATE TABLE public.signup_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  code_hash text NOT NULL,
  profile jsonb NOT NULL,
  pin jsonb,
  attempts integer NOT NULL DEFAULT 0,
  captcha_score numeric(3,2),
  expires_at timestamptz NOT NULL,
  last_sent_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX signup_codes_expires_at_idx ON public.signup_codes (expires_at);
GRANT ALL ON public.signup_codes TO service_role;
ALTER TABLE public.signup_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service manages signup codes" ON public.signup_codes FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE TRIGGER signup_codes_touch BEFORE UPDATE ON public.signup_codes FOR EACH ROW EXECUTE FUNCTION public.monstar_touch_updated_at();