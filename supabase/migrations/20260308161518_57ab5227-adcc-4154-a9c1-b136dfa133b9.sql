
-- Ride messages for chat between traveler and driver/business
CREATE TABLE public.ride_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ride_id uuid NOT NULL REFERENCES public.ride_bookings(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  sender_type text NOT NULL DEFAULT 'traveler' CHECK (sender_type IN ('traveler', 'driver', 'system')),
  message text NOT NULL,
  message_type text NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'location', 'safety_alert', 'system')),
  metadata jsonb DEFAULT '{}'::jsonb,
  is_read boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ride_messages ENABLE ROW LEVEL SECURITY;

-- Travelers can view/send messages for their rides
CREATE POLICY "Travelers can view ride messages" ON public.ride_messages
  FOR SELECT USING (
    ride_id IN (SELECT id FROM ride_bookings WHERE user_id = auth.uid())
    OR sender_id IN (SELECT id FROM ride_drivers WHERE user_id = auth.uid())
  );

CREATE POLICY "Travelers can send ride messages" ON public.ride_messages
  FOR INSERT WITH CHECK (
    (auth.uid() = sender_id AND sender_type = 'traveler' AND ride_id IN (SELECT id FROM ride_bookings WHERE user_id = auth.uid()))
    OR (sender_type = 'driver' AND sender_id IN (SELECT id FROM ride_drivers WHERE user_id = auth.uid()))
  );

-- Enable realtime for ride messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.ride_messages;

-- Driver safety ratings & security scores
CREATE TABLE public.driver_safety_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id uuid NOT NULL REFERENCES public.ride_drivers(id) ON DELETE CASCADE,
  ride_id uuid REFERENCES public.ride_bookings(id) ON DELETE SET NULL,
  rated_by uuid NOT NULL,
  overall_score integer NOT NULL CHECK (overall_score >= 1 AND overall_score <= 5),
  driving_safety integer CHECK (driving_safety >= 1 AND driving_safety <= 5),
  vehicle_condition integer CHECK (vehicle_condition >= 1 AND vehicle_condition <= 5),
  route_adherence integer CHECK (route_adherence >= 1 AND route_adherence <= 5),
  communication integer CHECK (communication >= 1 AND communication <= 5),
  comfort_level integer CHECK (comfort_level >= 1 AND comfort_level <= 5),
  feedback text,
  safety_concerns text[] DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.driver_safety_ratings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can rate drivers" ON public.driver_safety_ratings
  FOR INSERT WITH CHECK (auth.uid() = rated_by);

CREATE POLICY "Public can view ratings" ON public.driver_safety_ratings
  FOR SELECT USING (true);

-- Add safety_score to ride_drivers
ALTER TABLE public.ride_drivers 
  ADD COLUMN IF NOT EXISTS safety_score numeric DEFAULT 5.0,
  ADD COLUMN IF NOT EXISTS total_safety_ratings integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS verification_level text DEFAULT 'basic' CHECK (verification_level IN ('basic', 'verified', 'premium', 'elite')),
  ADD COLUMN IF NOT EXISTS background_check_date date,
  ADD COLUMN IF NOT EXISTS vehicle_inspection_date date,
  ADD COLUMN IF NOT EXISTS safety_badges text[] DEFAULT '{}';
