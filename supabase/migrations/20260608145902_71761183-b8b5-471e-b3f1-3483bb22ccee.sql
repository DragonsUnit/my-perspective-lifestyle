
CREATE TABLE public.external_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('hotelbeds','duffel','ratehawk')),
  booking_type TEXT NOT NULL CHECK (booking_type IN ('hotel','flight')),
  provider_reference TEXT,
  provider_booking_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','cancelled','failed')),
  currency TEXT NOT NULL DEFAULT 'USD',
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  check_in DATE,
  check_out DATE,
  travel_date DATE,
  guest_name TEXT,
  guest_email TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  cancellation_policy JSONB,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.external_bookings TO authenticated;
GRANT ALL ON public.external_bookings TO service_role;

ALTER TABLE public.external_bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own external bookings"
  ON public.external_bookings FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users create own external bookings"
  ON public.external_bookings FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own external bookings"
  ON public.external_bookings FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_external_bookings_updated_at
  BEFORE UPDATE ON public.external_bookings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_external_bookings_user ON public.external_bookings(user_id);
CREATE INDEX idx_external_bookings_provider ON public.external_bookings(provider, status);
