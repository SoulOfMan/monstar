CREATE TABLE public.fan_pins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city text CHECK (city IS NULL OR char_length(city) <= 120),
  country text NOT NULL CHECK (char_length(country) BETWEEN 1 AND 120),
  country_code text NOT NULL CHECK (country_code ~ '^[A-Z]{2}$'),
  latitude numeric(4,1) NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude numeric(4,1) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX fan_pins_place_idx ON public.fan_pins (latitude, longitude);
GRANT SELECT ON public.fan_pins TO anon;
GRANT SELECT, DELETE ON public.fan_pins TO authenticated;
GRANT ALL ON public.fan_pins TO service_role;
ALTER TABLE public.fan_pins ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Fan pins are public" ON public.fan_pins FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins remove fan pins" ON public.fan_pins FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER fan_pins_updated BEFORE UPDATE ON public.fan_pins FOR EACH ROW EXECUTE FUNCTION public.monstar_touch_updated_at();