
-- 1. Cancellation policy columns
ALTER TABLE public.hotel_rooms
  ADD COLUMN IF NOT EXISTS cancellation_policy JSONB
  DEFAULT '{"free_until_hours": 48, "partial_refund_until_hours": 24, "partial_refund_percent": 50, "non_refundable_after_hours": 0}'::jsonb;

ALTER TABLE public.business_services
  ADD COLUMN IF NOT EXISTS cancellation_policy JSONB
  DEFAULT '{"free_until_hours": 24, "partial_refund_until_hours": 12, "partial_refund_percent": 50, "non_refundable_after_hours": 0}'::jsonb;

-- 2. User preferences
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS preferred_currency TEXT NOT NULL DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS preferred_locale TEXT NOT NULL DEFAULT 'en';

-- 3. Verified reviews enforcement
-- Drop existing permissive insert policies on hotel_reviews
DO $$
DECLARE p RECORD;
BEGIN
  FOR p IN
    SELECT policyname FROM pg_policies
    WHERE schemaname='public' AND tablename='hotel_reviews' AND cmd='INSERT'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.hotel_reviews', p.policyname);
  END LOOP;
END $$;

CREATE POLICY "Verified guests only can post reviews"
  ON public.hotel_reviews
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.hotel_bookings hb
      WHERE hb.user_id = auth.uid()
        AND hb.hotel_id = hotel_reviews.hotel_id
        AND hb.status IN ('completed','checked_out','confirmed')
    )
  );

-- 4. Hotel price history (for "lowest price in 30 days")
CREATE TABLE IF NOT EXISTS public.hotel_price_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hotel_id UUID NOT NULL REFERENCES public.hotels(id) ON DELETE CASCADE,
  room_id UUID REFERENCES public.hotel_rooms(id) ON DELETE CASCADE,
  price NUMERIC NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  snapshot_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.hotel_price_history TO anon, authenticated;
GRANT ALL ON public.hotel_price_history TO service_role;

ALTER TABLE public.hotel_price_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read price history"
  ON public.hotel_price_history FOR SELECT
  USING (true);

CREATE INDEX IF NOT EXISTS idx_price_history_hotel_date
  ON public.hotel_price_history(hotel_id, snapshot_date DESC);

-- 5. Full-text search on hotels
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS idx_hotels_name_trgm  ON public.hotels USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_hotels_city_trgm  ON public.hotels USING gin (city gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_hotels_country_trgm ON public.hotels USING gin (country gin_trgm_ops);
