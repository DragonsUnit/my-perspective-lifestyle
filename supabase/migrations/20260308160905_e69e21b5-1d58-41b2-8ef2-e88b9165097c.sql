
-- =============================================
-- RIDE-HAILING MODULE: Database Schema
-- =============================================

-- Ride drivers table (independent from delivery_riders)
CREATE TABLE public.ride_drivers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  full_name text NOT NULL,
  phone text,
  avatar_url text,
  vehicle_type text NOT NULL DEFAULT 'sedan',
  vehicle_make text,
  vehicle_model text,
  vehicle_color text,
  license_plate text,
  vehicle_year integer,
  -- Driver personality/preferences for mood matching
  music_preference text[] DEFAULT '{}',
  driving_style text DEFAULT 'balanced', -- calm, balanced, sporty
  languages text[] DEFAULT '{English}',
  bio text,
  -- Status
  is_active boolean DEFAULT false,
  is_available boolean DEFAULT false,
  is_verified boolean DEFAULT false,
  -- Location
  current_latitude numeric,
  current_longitude numeric,
  current_heading numeric,
  last_location_update timestamptz,
  -- Stats
  total_rides integer DEFAULT 0,
  average_rating numeric DEFAULT 5.0,
  total_earnings numeric DEFAULT 0,
  -- Preferences
  preferred_zones text[] DEFAULT '{}',
  max_distance_km numeric DEFAULT 50,
  accepts_pets boolean DEFAULT false,
  child_seat_available boolean DEFAULT false,
  wheelchair_accessible boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Ride bookings
CREATE TABLE public.ride_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  driver_id uuid REFERENCES public.ride_drivers(id),
  booking_reference text NOT NULL DEFAULT '',
  -- Ride details
  status text NOT NULL DEFAULT 'searching', -- searching, driver_assigned, driver_en_route, arrived, in_progress, completed, cancelled
  ride_type text NOT NULL DEFAULT 'standard', -- standard, comfort, scenic, quiet, premium
  -- Pickup
  pickup_address text NOT NULL,
  pickup_latitude numeric NOT NULL,
  pickup_longitude numeric NOT NULL,
  pickup_name text,
  -- Dropoff
  dropoff_address text NOT NULL,
  dropoff_latitude numeric NOT NULL,
  dropoff_longitude numeric NOT NULL,
  dropoff_name text,
  -- Route preferences (mood-aware)
  route_preference text DEFAULT 'balanced', -- fastest, scenic, avoid_highways, balanced
  mood_at_booking text,
  energy_at_booking integer,
  music_preference text,
  conversation_preference text DEFAULT 'friendly', -- quiet, friendly, guide_mode
  special_requests text,
  -- Scheduling
  scheduled_for timestamptz,
  is_scheduled boolean DEFAULT false,
  -- Pricing
  estimated_fare numeric,
  actual_fare numeric,
  surge_multiplier numeric DEFAULT 1.0,
  currency text DEFAULT 'USD',
  payment_method text DEFAULT 'card',
  payment_status text DEFAULT 'pending',
  tip_amount numeric DEFAULT 0,
  -- Timing
  driver_accepted_at timestamptz,
  driver_arrived_at timestamptz,
  ride_started_at timestamptz,
  ride_completed_at timestamptz,
  cancelled_at timestamptz,
  cancellation_reason text,
  -- Distance/Duration
  estimated_distance_km numeric,
  actual_distance_km numeric,
  estimated_duration_minutes integer,
  actual_duration_minutes integer,
  -- Route data (GeoJSON from Mapbox)
  route_geometry jsonb,
  -- Rating
  user_rating integer,
  user_feedback text,
  driver_rating integer,
  driver_feedback text,
  -- AI companion integration
  companion_notes jsonb DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Ride location tracking (real-time GPS pings during active rides)
CREATE TABLE public.ride_location_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ride_id uuid NOT NULL REFERENCES public.ride_bookings(id) ON DELETE CASCADE,
  driver_id uuid NOT NULL REFERENCES public.ride_drivers(id),
  latitude numeric NOT NULL,
  longitude numeric NOT NULL,
  heading numeric,
  speed numeric,
  accuracy numeric,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Generate booking reference trigger
CREATE OR REPLACE FUNCTION public.generate_ride_booking_reference()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  NEW.booking_reference := 'RD' || TO_CHAR(NOW(), 'YYMMDD') || '-' || UPPER(SUBSTRING(NEW.id::text, 1, 6));
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_ride_booking_reference
  BEFORE INSERT ON public.ride_bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_ride_booking_reference();

-- Updated_at triggers
CREATE TRIGGER set_ride_drivers_updated_at
  BEFORE UPDATE ON public.ride_drivers
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER set_ride_bookings_updated_at
  BEFORE UPDATE ON public.ride_bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Enable RLS
ALTER TABLE public.ride_drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ride_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ride_location_updates ENABLE ROW LEVEL SECURITY;

-- RLS: ride_drivers
CREATE POLICY "Public can view active drivers" ON public.ride_drivers
  FOR SELECT USING (is_active = true AND is_verified = true);

CREATE POLICY "Drivers can manage their own profile" ON public.ride_drivers
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can view all drivers" ON public.ride_drivers
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'));

-- RLS: ride_bookings
CREATE POLICY "Users can create ride bookings" ON public.ride_bookings
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own bookings" ON public.ride_bookings
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own bookings" ON public.ride_bookings
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Drivers can view assigned bookings" ON public.ride_bookings
  FOR SELECT TO authenticated
  USING (driver_id IN (SELECT id FROM ride_drivers WHERE user_id = auth.uid()));

CREATE POLICY "Drivers can update assigned bookings" ON public.ride_bookings
  FOR UPDATE TO authenticated
  USING (driver_id IN (SELECT id FROM ride_drivers WHERE user_id = auth.uid()));

-- RLS: ride_location_updates
CREATE POLICY "Ride participants can view tracking" ON public.ride_location_updates
  FOR SELECT TO authenticated
  USING (
    ride_id IN (SELECT id FROM ride_bookings WHERE user_id = auth.uid())
    OR driver_id IN (SELECT id FROM ride_drivers WHERE user_id = auth.uid())
  );

CREATE POLICY "Drivers can insert tracking" ON public.ride_location_updates
  FOR INSERT TO authenticated
  WITH CHECK (driver_id IN (SELECT id FROM ride_drivers WHERE user_id = auth.uid()));

-- Enable realtime for live tracking
ALTER PUBLICATION supabase_realtime ADD TABLE public.ride_location_updates;
ALTER PUBLICATION supabase_realtime ADD TABLE public.ride_bookings;

-- Seed mock drivers for demo
INSERT INTO public.ride_drivers (user_id, full_name, phone, vehicle_type, vehicle_make, vehicle_model, vehicle_color, license_plate, music_preference, driving_style, languages, bio, is_active, is_verified, is_available, current_latitude, current_longitude, average_rating, total_rides) VALUES
('00000000-0000-0000-0000-000000000001', 'Marco Silva', '+94771234567', 'sedan', 'Toyota', 'Camry', 'Silver', 'WP-CAB-1234', '{soft_jazz,classical,ambient}', 'calm', '{English,Portuguese}', 'Been driving for 8 years. I love showing travelers the scenic coastal roads.', true, true, true, 6.9271, 79.8612, 4.9, 342),
('00000000-0000-0000-0000-000000000002', 'Priya Kumari', '+94772345678', 'suv', 'Nissan', 'X-Trail', 'White', 'WP-SUV-5678', '{bollywood,pop,silence}', 'balanced', '{English,Tamil,Sinhala}', 'Family-friendly driver with child seats. Know all the hidden gems!', true, true, true, 6.9320, 79.8490, 4.8, 521),
('00000000-0000-0000-0000-000000000003', 'Rajesh Fernando', '+94773456789', 'luxury', 'Mercedes', 'E-Class', 'Black', 'WP-LUX-9012', '{classical,jazz,lounge}', 'calm', '{English,Sinhala}', 'Premium chauffeur experience. Former hotel concierge — I know every 5-star spot.', true, true, true, 6.9180, 79.8700, 4.95, 189),
('00000000-0000-0000-0000-000000000004', 'Amara Jayasinghe', '+94774567890', 'tuk_tuk', 'Bajaj', 'RE', 'Yellow', 'WP-TK-3456', '{reggae,local_radio,silence}', 'sporty', '{English,Sinhala}', 'Best tuk-tuk experience in Colombo! Fun, fast, and full of stories.', true, true, true, 6.9350, 79.8550, 4.7, 876),
('00000000-0000-0000-0000-000000000005', 'Nina Perera', '+94775678901', 'comfort', 'Honda', 'Civic', 'Blue', 'WP-CMF-7890', '{ambient,lo_fi,nature_sounds}', 'calm', '{English,Sinhala,French}', 'Quiet, mindful driver. Essential oils in the car, noise-cancelling vibes.', true, true, true, 6.9220, 79.8650, 4.85, 234);
