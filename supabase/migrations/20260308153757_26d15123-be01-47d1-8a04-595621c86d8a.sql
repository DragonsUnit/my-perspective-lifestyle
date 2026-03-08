
-- ============================================
-- HOTEL BOOKING PLATFORM SCHEMA (Booking.com-like)
-- ============================================

-- 1. HOTELS TABLE (main property listing)
CREATE TABLE public.hotels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES public.business_profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  slug TEXT UNIQUE,
  description TEXT,
  short_description TEXT,
  hotel_type TEXT NOT NULL DEFAULT 'hotel',
  star_rating INTEGER DEFAULT 0,
  
  -- Location
  address TEXT,
  city TEXT,
  country TEXT,
  latitude NUMERIC,
  longitude NUMERIC,
  
  -- Media
  cover_image TEXT,
  images JSONB DEFAULT '[]'::jsonb,
  virtual_tour_url TEXT,
  
  -- Contact
  phone TEXT,
  email TEXT,
  website TEXT,
  
  -- Policies
  check_in_time TEXT DEFAULT '14:00',
  check_out_time TEXT DEFAULT '11:00',
  cancellation_policy TEXT DEFAULT 'Free cancellation up to 24 hours before check-in',
  pet_policy TEXT,
  child_policy TEXT,
  
  -- Features
  amenities JSONB DEFAULT '[]'::jsonb,
  languages_spoken JSONB DEFAULT '[]'::jsonb,
  highlights JSONB DEFAULT '[]'::jsonb,
  mood_tags TEXT[] DEFAULT '{}',
  
  -- Stats
  average_rating NUMERIC DEFAULT 0,
  total_reviews INTEGER DEFAULT 0,
  total_bookings INTEGER DEFAULT 0,
  
  -- Status
  status TEXT NOT NULL DEFAULT 'draft',
  is_featured BOOLEAN DEFAULT false,
  is_hidden_gem BOOLEAN DEFAULT false,
  verified BOOLEAN DEFAULT false,
  
  -- Pricing
  currency TEXT DEFAULT 'USD',
  min_price_per_night NUMERIC DEFAULT 0,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. HOTEL ROOMS (room types)
CREATE TABLE public.hotel_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hotel_id UUID REFERENCES public.hotels(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  room_type TEXT NOT NULL DEFAULT 'standard',
  
  -- Capacity
  max_guests INTEGER NOT NULL DEFAULT 2,
  max_adults INTEGER NOT NULL DEFAULT 2,
  max_children INTEGER DEFAULT 0,
  bed_type TEXT DEFAULT 'double',
  bed_count INTEGER DEFAULT 1,
  room_size_sqm NUMERIC,
  
  -- Pricing
  base_price_per_night NUMERIC NOT NULL DEFAULT 0,
  extra_person_charge NUMERIC DEFAULT 0,
  currency TEXT DEFAULT 'USD',
  
  -- Media
  images JSONB DEFAULT '[]'::jsonb,
  
  -- Features
  amenities JSONB DEFAULT '[]'::jsonb,
  view_type TEXT,
  floor_level TEXT,
  is_accessible BOOLEAN DEFAULT false,
  
  -- Availability
  total_units INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active',
  sort_order INTEGER DEFAULT 0,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. ROOM AVAILABILITY & DYNAMIC PRICING (per date)
CREATE TABLE public.hotel_room_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES public.hotel_rooms(id) ON DELETE CASCADE NOT NULL,
  hotel_id UUID REFERENCES public.hotels(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  
  available_units INTEGER NOT NULL DEFAULT 1,
  booked_units INTEGER NOT NULL DEFAULT 0,
  custom_price NUMERIC,
  is_blocked BOOLEAN DEFAULT false,
  
  min_stay_nights INTEGER DEFAULT 1,
  notes TEXT,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  UNIQUE(room_id, date)
);

-- 4. HOTEL BOOKINGS
CREATE TABLE public.hotel_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_reference TEXT NOT NULL UNIQUE,
  
  hotel_id UUID REFERENCES public.hotels(id) ON DELETE SET NULL NOT NULL,
  room_id UUID REFERENCES public.hotel_rooms(id) ON DELETE SET NULL NOT NULL,
  user_id UUID NOT NULL,
  
  -- Guest info
  guest_name TEXT NOT NULL,
  guest_email TEXT NOT NULL,
  guest_phone TEXT,
  guests_adults INTEGER NOT NULL DEFAULT 1,
  guests_children INTEGER DEFAULT 0,
  special_requests TEXT,
  
  -- Dates
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  nights INTEGER NOT NULL DEFAULT 1,
  
  -- Pricing
  room_price_per_night NUMERIC NOT NULL,
  extra_charges NUMERIC DEFAULT 0,
  taxes NUMERIC DEFAULT 0,
  discount_amount NUMERIC DEFAULT 0,
  total_amount NUMERIC NOT NULL,
  currency TEXT DEFAULT 'USD',
  
  -- Payment
  payment_status TEXT NOT NULL DEFAULT 'pending',
  payment_method TEXT,
  stripe_session_id TEXT,
  paid_at TIMESTAMPTZ,
  
  -- Status
  status TEXT NOT NULL DEFAULT 'pending',
  confirmed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT,
  
  -- Mood context
  mood_at_booking TEXT,
  energy_at_booking INTEGER,
  
  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. HOTEL REVIEWS
CREATE TABLE public.hotel_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hotel_id UUID REFERENCES public.hotels(id) ON DELETE CASCADE NOT NULL,
  booking_id UUID REFERENCES public.hotel_bookings(id) ON DELETE SET NULL,
  user_id UUID NOT NULL,
  
  guest_name TEXT NOT NULL,
  
  -- Ratings (1-10 like Booking.com)
  overall_rating NUMERIC NOT NULL,
  cleanliness_rating NUMERIC,
  comfort_rating NUMERIC,
  location_rating NUMERIC,
  facilities_rating NUMERIC,
  staff_rating NUMERIC,
  value_rating NUMERIC,
  
  -- Content
  title TEXT,
  positive_comment TEXT,
  negative_comment TEXT,
  
  -- Response
  hotel_response TEXT,
  response_date TIMESTAMPTZ,
  
  -- Meta
  trip_type TEXT,
  is_verified BOOLEAN DEFAULT false,
  helpful_count INTEGER DEFAULT 0,
  images JSONB DEFAULT '[]'::jsonb,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. HOTEL SAVED / WISHLISTS
CREATE TABLE public.hotel_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  hotel_id UUID REFERENCES public.hotels(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, hotel_id)
);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX idx_hotels_business ON public.hotels(business_id);
CREATE INDEX idx_hotels_city ON public.hotels(city);
CREATE INDEX idx_hotels_status ON public.hotels(status);
CREATE INDEX idx_hotels_type ON public.hotels(hotel_type);
CREATE INDEX idx_hotels_mood_tags ON public.hotels USING GIN(mood_tags);
CREATE INDEX idx_hotel_rooms_hotel ON public.hotel_rooms(hotel_id);
CREATE INDEX idx_hotel_room_avail_room_date ON public.hotel_room_availability(room_id, date);
CREATE INDEX idx_hotel_bookings_user ON public.hotel_bookings(user_id);
CREATE INDEX idx_hotel_bookings_hotel ON public.hotel_bookings(hotel_id);
CREATE INDEX idx_hotel_bookings_dates ON public.hotel_bookings(check_in, check_out);
CREATE INDEX idx_hotel_reviews_hotel ON public.hotel_reviews(hotel_id);
CREATE INDEX idx_hotel_favorites_user ON public.hotel_favorites(user_id);

-- ============================================
-- TRIGGERS
-- ============================================

-- Auto-update updated_at
CREATE TRIGGER update_hotels_updated_at BEFORE UPDATE ON public.hotels
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_hotel_rooms_updated_at BEFORE UPDATE ON public.hotel_rooms
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_hotel_bookings_updated_at BEFORE UPDATE ON public.hotel_bookings
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_hotel_reviews_updated_at BEFORE UPDATE ON public.hotel_reviews
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Auto-generate booking reference
CREATE OR REPLACE FUNCTION public.generate_hotel_booking_reference()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  NEW.booking_reference := 'HB' || TO_CHAR(NOW(), 'YYMMDD') || '-' || UPPER(SUBSTRING(NEW.id::text, 1, 6));
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_hotel_booking_reference BEFORE INSERT ON public.hotel_bookings
FOR EACH ROW EXECUTE FUNCTION generate_hotel_booking_reference();

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE public.hotels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_room_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_favorites ENABLE ROW LEVEL SECURITY;

-- HOTELS: Public can view active, owners can manage
CREATE POLICY "Public can view active hotels" ON public.hotels FOR SELECT
  USING (status = 'active' OR EXISTS (
    SELECT 1 FROM business_profiles bp WHERE bp.id = hotels.business_id AND bp.user_id = auth.uid()
  ));

CREATE POLICY "Business owners can insert hotels" ON public.hotels FOR INSERT
  TO authenticated WITH CHECK (EXISTS (
    SELECT 1 FROM business_profiles bp WHERE bp.id = hotels.business_id AND bp.user_id = auth.uid()
  ));

CREATE POLICY "Business owners can update hotels" ON public.hotels FOR UPDATE
  TO authenticated USING (EXISTS (
    SELECT 1 FROM business_profiles bp WHERE bp.id = hotels.business_id AND bp.user_id = auth.uid()
  ));

CREATE POLICY "Business owners can delete hotels" ON public.hotels FOR DELETE
  TO authenticated USING (EXISTS (
    SELECT 1 FROM business_profiles bp WHERE bp.id = hotels.business_id AND bp.user_id = auth.uid()
  ));

-- Admins can view all hotels
CREATE POLICY "Admins can view all hotels" ON public.hotels FOR SELECT
  TO authenticated USING (has_role(auth.uid(), 'admin'));

-- HOTEL ROOMS: Public can view active, owners manage
CREATE POLICY "Public can view active rooms" ON public.hotel_rooms FOR SELECT
  USING (status = 'active' OR EXISTS (
    SELECT 1 FROM hotels h JOIN business_profiles bp ON bp.id = h.business_id
    WHERE h.id = hotel_rooms.hotel_id AND bp.user_id = auth.uid()
  ));

CREATE POLICY "Business owners can manage rooms" ON public.hotel_rooms FOR ALL
  TO authenticated USING (EXISTS (
    SELECT 1 FROM hotels h JOIN business_profiles bp ON bp.id = h.business_id
    WHERE h.id = hotel_rooms.hotel_id AND bp.user_id = auth.uid()
  )) WITH CHECK (EXISTS (
    SELECT 1 FROM hotels h JOIN business_profiles bp ON bp.id = h.business_id
    WHERE h.id = hotel_rooms.hotel_id AND bp.user_id = auth.uid()
  ));

-- AVAILABILITY: Public read, owner manage
CREATE POLICY "Public can view availability" ON public.hotel_room_availability FOR SELECT
  USING (true);

CREATE POLICY "Business owners can manage availability" ON public.hotel_room_availability FOR ALL
  TO authenticated USING (EXISTS (
    SELECT 1 FROM hotels h JOIN business_profiles bp ON bp.id = h.business_id
    WHERE h.id = hotel_room_availability.hotel_id AND bp.user_id = auth.uid()
  )) WITH CHECK (EXISTS (
    SELECT 1 FROM hotels h JOIN business_profiles bp ON bp.id = h.business_id
    WHERE h.id = hotel_room_availability.hotel_id AND bp.user_id = auth.uid()
  ));

-- BOOKINGS: Users see own, owners see their hotel's
CREATE POLICY "Users can view own bookings" ON public.hotel_bookings FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can create bookings" ON public.hotel_bookings FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own bookings" ON public.hotel_bookings FOR UPDATE
  TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Hotel owners can view their bookings" ON public.hotel_bookings FOR SELECT
  TO authenticated USING (EXISTS (
    SELECT 1 FROM hotels h JOIN business_profiles bp ON bp.id = h.business_id
    WHERE h.id = hotel_bookings.hotel_id AND bp.user_id = auth.uid()
  ));

CREATE POLICY "Hotel owners can update their bookings" ON public.hotel_bookings FOR UPDATE
  TO authenticated USING (EXISTS (
    SELECT 1 FROM hotels h JOIN business_profiles bp ON bp.id = h.business_id
    WHERE h.id = hotel_bookings.hotel_id AND bp.user_id = auth.uid()
  ));

-- REVIEWS: Public read, users create own, owners respond
CREATE POLICY "Public can view reviews" ON public.hotel_reviews FOR SELECT USING (true);

CREATE POLICY "Users can create reviews" ON public.hotel_reviews FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own reviews" ON public.hotel_reviews FOR UPDATE
  TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Hotel owners can respond to reviews" ON public.hotel_reviews FOR UPDATE
  TO authenticated USING (EXISTS (
    SELECT 1 FROM hotels h JOIN business_profiles bp ON bp.id = h.business_id
    WHERE h.id = hotel_reviews.hotel_id AND bp.user_id = auth.uid()
  ));

-- FAVORITES: Users manage own
CREATE POLICY "Users can manage own favorites" ON public.hotel_favorites FOR ALL
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Enable realtime for bookings
ALTER PUBLICATION supabase_realtime ADD TABLE public.hotel_bookings;
