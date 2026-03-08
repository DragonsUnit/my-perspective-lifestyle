
-- Delivery Riders table
CREATE TABLE public.delivery_riders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text,
  avatar_url text,
  vehicle_type text NOT NULL DEFAULT 'bicycle',
  license_plate text,
  is_active boolean NOT NULL DEFAULT false,
  is_available boolean NOT NULL DEFAULT true,
  current_latitude numeric,
  current_longitude numeric,
  rating numeric DEFAULT 5.0,
  total_deliveries integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE public.delivery_riders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Riders can manage own profile" ON public.delivery_riders FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Business owners can view active riders" ON public.delivery_riders FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage all riders" ON public.delivery_riders FOR ALL
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Delivery Assignments table
CREATE TABLE public.delivery_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.food_orders(id) ON DELETE CASCADE,
  rider_id uuid NOT NULL REFERENCES public.delivery_riders(id) ON DELETE CASCADE,
  restaurant_id uuid NOT NULL REFERENCES public.food_restaurants(id),
  assigned_by uuid REFERENCES auth.users(id),
  status text NOT NULL DEFAULT 'assigned',
  pickup_latitude numeric,
  pickup_longitude numeric,
  dropoff_latitude numeric,
  dropoff_longitude numeric,
  dropoff_address text,
  estimated_pickup_at timestamptz,
  actual_pickup_at timestamptz,
  estimated_delivery_at timestamptz,
  actual_delivery_at timestamptz,
  distance_km numeric,
  rider_earnings numeric DEFAULT 0,
  rider_notes text,
  customer_rating integer,
  customer_feedback text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.delivery_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Riders can view their assignments" ON public.delivery_assignments FOR SELECT
  USING (rider_id IN (SELECT id FROM public.delivery_riders WHERE user_id = auth.uid()));

CREATE POLICY "Riders can update their assignments" ON public.delivery_assignments FOR UPDATE
  USING (rider_id IN (SELECT id FROM public.delivery_riders WHERE user_id = auth.uid()));

CREATE POLICY "Business owners can manage assignments for their orders" ON public.delivery_assignments FOR ALL
  USING (EXISTS (
    SELECT 1 FROM food_restaurants fr
    JOIN business_profiles bp ON bp.id = fr.business_id
    WHERE fr.id = delivery_assignments.restaurant_id AND bp.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM food_restaurants fr
    JOIN business_profiles bp ON bp.id = fr.business_id
    WHERE fr.id = delivery_assignments.restaurant_id AND bp.user_id = auth.uid()
  ));

CREATE POLICY "Customers can view their delivery" ON public.delivery_assignments FOR SELECT
  USING (order_id IN (SELECT id FROM public.food_orders WHERE user_id = auth.uid()));

-- Delivery Location Updates (for live tracking)
CREATE TABLE public.delivery_location_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES public.delivery_assignments(id) ON DELETE CASCADE,
  rider_id uuid NOT NULL REFERENCES public.delivery_riders(id),
  latitude numeric NOT NULL,
  longitude numeric NOT NULL,
  accuracy numeric,
  heading numeric,
  speed numeric,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.delivery_location_updates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Riders can insert their location" ON public.delivery_location_updates FOR INSERT
  WITH CHECK (rider_id IN (SELECT id FROM public.delivery_riders WHERE user_id = auth.uid()));

CREATE POLICY "Participants can view location updates" ON public.delivery_location_updates FOR SELECT
  USING (
    assignment_id IN (
      SELECT da.id FROM delivery_assignments da
      LEFT JOIN food_orders fo ON fo.id = da.order_id
      LEFT JOIN delivery_riders dr ON dr.id = da.rider_id
      WHERE fo.user_id = auth.uid() OR dr.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM delivery_assignments da
      JOIN food_restaurants fr ON fr.id = da.restaurant_id
      JOIN business_profiles bp ON bp.id = fr.business_id
      WHERE da.id = delivery_location_updates.assignment_id AND bp.user_id = auth.uid()
    )
  );

-- Delivery Verifications (item-level verification by rider)
CREATE TABLE public.delivery_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES public.delivery_assignments(id) ON DELETE CASCADE,
  rider_id uuid NOT NULL REFERENCES public.delivery_riders(id),
  order_item_id uuid REFERENCES public.food_order_items(id),
  item_name text NOT NULL,
  is_verified boolean NOT NULL DEFAULT false,
  condition_notes text,
  packaging_ok boolean DEFAULT true,
  temperature_ok boolean DEFAULT true,
  photo_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.delivery_verifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Riders can manage verifications" ON public.delivery_verifications FOR ALL
  USING (rider_id IN (SELECT id FROM public.delivery_riders WHERE user_id = auth.uid()))
  WITH CHECK (rider_id IN (SELECT id FROM public.delivery_riders WHERE user_id = auth.uid()));

CREATE POLICY "Business and customer can view verifications" ON public.delivery_verifications FOR SELECT
  USING (
    assignment_id IN (
      SELECT da.id FROM delivery_assignments da
      LEFT JOIN food_orders fo ON fo.id = da.order_id
      WHERE fo.user_id = auth.uid()
    )
    OR assignment_id IN (
      SELECT da.id FROM delivery_assignments da
      JOIN food_restaurants fr ON fr.id = da.restaurant_id
      JOIN business_profiles bp ON bp.id = fr.business_id
      WHERE bp.user_id = auth.uid()
    )
  );

-- Enable realtime for live tracking
ALTER PUBLICATION supabase_realtime ADD TABLE public.delivery_assignments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.delivery_location_updates;

-- Triggers for updated_at
CREATE TRIGGER update_delivery_riders_updated_at BEFORE UPDATE ON public.delivery_riders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_delivery_assignments_updated_at BEFORE UPDATE ON public.delivery_assignments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
