-- Create business role enum
CREATE TYPE public.business_type AS ENUM ('hotel', 'tour_guide', 'transport', 'agency', 'merchant');
CREATE TYPE public.verification_status AS ENUM ('pending', 'basic', 'verified', 'premium');
CREATE TYPE public.booking_status AS ENUM ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'refunded');
CREATE TYPE public.service_status AS ENUM ('draft', 'active', 'paused', 'archived');

-- Create user_roles table for role-based access
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user', 'business');

CREATE TABLE public.user_roles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- RLS policies for user_roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own role"
ON public.user_roles FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Business profiles table
CREATE TABLE public.business_profiles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
    business_name text NOT NULL,
    business_type business_type NOT NULL,
    description text,
    logo_url text,
    cover_image_url text,
    phone text,
    email text NOT NULL,
    website text,
    address text,
    city text,
    country text,
    latitude numeric,
    longitude numeric,
    verification_status verification_status NOT NULL DEFAULT 'pending',
    verification_documents jsonb DEFAULT '[]'::jsonb,
    commission_rate numeric NOT NULL DEFAULT 10.0,
    total_revenue numeric NOT NULL DEFAULT 0,
    total_bookings integer NOT NULL DEFAULT 0,
    average_rating numeric DEFAULT 0,
    total_reviews integer NOT NULL DEFAULT 0,
    operating_hours jsonb,
    social_links jsonb,
    featured boolean NOT NULL DEFAULT false,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.business_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view verified businesses"
ON public.business_profiles FOR SELECT
USING (verification_status IN ('basic', 'verified', 'premium') OR auth.uid() = user_id);

CREATE POLICY "Business owners can insert their profile"
ON public.business_profiles FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Business owners can update their profile"
ON public.business_profiles FOR UPDATE
USING (auth.uid() = user_id);

-- Services/Listings table
CREATE TABLE public.business_services (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id uuid REFERENCES public.business_profiles(id) ON DELETE CASCADE NOT NULL,
    title text NOT NULL,
    description text,
    short_description text,
    category text NOT NULL,
    subcategory text,
    base_price numeric NOT NULL,
    currency text NOT NULL DEFAULT 'USD',
    price_per text NOT NULL DEFAULT 'night',
    max_capacity integer,
    duration_minutes integer,
    images jsonb DEFAULT '[]'::jsonb,
    amenities jsonb DEFAULT '[]'::jsonb,
    inclusions jsonb DEFAULT '[]'::jsonb,
    exclusions jsonb DEFAULT '[]'::jsonb,
    cancellation_policy text,
    location text,
    latitude numeric,
    longitude numeric,
    status service_status NOT NULL DEFAULT 'draft',
    availability_rules jsonb,
    dynamic_pricing_enabled boolean NOT NULL DEFAULT false,
    base_occupancy integer DEFAULT 1,
    extra_person_charge numeric DEFAULT 0,
    average_rating numeric DEFAULT 0,
    total_reviews integer NOT NULL DEFAULT 0,
    total_bookings integer NOT NULL DEFAULT 0,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.business_services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active services"
ON public.business_services FOR SELECT
USING (status = 'active' OR EXISTS (
    SELECT 1 FROM public.business_profiles bp 
    WHERE bp.id = business_id AND bp.user_id = auth.uid()
));

CREATE POLICY "Business owners can manage their services"
ON public.business_services FOR INSERT
WITH CHECK (EXISTS (
    SELECT 1 FROM public.business_profiles bp 
    WHERE bp.id = business_id AND bp.user_id = auth.uid()
));

CREATE POLICY "Business owners can update their services"
ON public.business_services FOR UPDATE
USING (EXISTS (
    SELECT 1 FROM public.business_profiles bp 
    WHERE bp.id = business_id AND bp.user_id = auth.uid()
));

CREATE POLICY "Business owners can delete their services"
ON public.business_services FOR DELETE
USING (EXISTS (
    SELECT 1 FROM public.business_profiles bp 
    WHERE bp.id = business_id AND bp.user_id = auth.uid()
));

-- Service availability/calendar
CREATE TABLE public.service_availability (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id uuid REFERENCES public.business_services(id) ON DELETE CASCADE NOT NULL,
    date date NOT NULL,
    available_slots integer NOT NULL DEFAULT 1,
    booked_slots integer NOT NULL DEFAULT 0,
    custom_price numeric,
    is_blocked boolean NOT NULL DEFAULT false,
    notes text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    UNIQUE(service_id, date)
);

ALTER TABLE public.service_availability ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view availability"
ON public.service_availability FOR SELECT
USING (true);

CREATE POLICY "Business owners can manage availability"
ON public.service_availability FOR ALL
USING (EXISTS (
    SELECT 1 FROM public.business_services bs
    JOIN public.business_profiles bp ON bp.id = bs.business_id
    WHERE bs.id = service_id AND bp.user_id = auth.uid()
));

-- Business bookings (orders received by businesses)
CREATE TABLE public.business_bookings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_reference text NOT NULL UNIQUE,
    service_id uuid REFERENCES public.business_services(id) ON DELETE SET NULL,
    business_id uuid REFERENCES public.business_profiles(id) ON DELETE CASCADE NOT NULL,
    customer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
    customer_name text NOT NULL,
    customer_email text NOT NULL,
    customer_phone text,
    booking_date date NOT NULL,
    end_date date,
    time_slot text,
    guests integer NOT NULL DEFAULT 1,
    adults integer NOT NULL DEFAULT 1,
    children integer NOT NULL DEFAULT 0,
    subtotal numeric NOT NULL,
    extras_total numeric NOT NULL DEFAULT 0,
    discount_amount numeric NOT NULL DEFAULT 0,
    commission_amount numeric NOT NULL DEFAULT 0,
    total_amount numeric NOT NULL,
    net_amount numeric NOT NULL,
    currency text NOT NULL DEFAULT 'USD',
    status booking_status NOT NULL DEFAULT 'pending',
    payment_status text NOT NULL DEFAULT 'pending',
    special_requests text,
    extras jsonb DEFAULT '[]'::jsonb,
    internal_notes text,
    cancelled_at timestamp with time zone,
    cancellation_reason text,
    completed_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.business_bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Businesses can view their bookings"
ON public.business_bookings FOR SELECT
USING (EXISTS (
    SELECT 1 FROM public.business_profiles bp 
    WHERE bp.id = business_id AND bp.user_id = auth.uid()
) OR customer_id = auth.uid());

CREATE POLICY "Anyone can create bookings"
ON public.business_bookings FOR INSERT
WITH CHECK (true);

CREATE POLICY "Businesses can update their bookings"
ON public.business_bookings FOR UPDATE
USING (EXISTS (
    SELECT 1 FROM public.business_profiles bp 
    WHERE bp.id = business_id AND bp.user_id = auth.uid()
));

-- Business reviews
CREATE TABLE public.business_reviews (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id uuid REFERENCES public.business_services(id) ON DELETE CASCADE,
    business_id uuid REFERENCES public.business_profiles(id) ON DELETE CASCADE NOT NULL,
    booking_id uuid REFERENCES public.business_bookings(id) ON DELETE SET NULL,
    customer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
    customer_name text NOT NULL,
    rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
    title text,
    content text,
    images jsonb DEFAULT '[]'::jsonb,
    business_response text,
    response_date timestamp with time zone,
    is_verified boolean NOT NULL DEFAULT false,
    helpful_count integer NOT NULL DEFAULT 0,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.business_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view reviews"
ON public.business_reviews FOR SELECT
USING (true);

CREATE POLICY "Customers can create reviews"
ON public.business_reviews FOR INSERT
WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Businesses can respond to reviews"
ON public.business_reviews FOR UPDATE
USING (EXISTS (
    SELECT 1 FROM public.business_profiles bp 
    WHERE bp.id = business_id AND bp.user_id = auth.uid()
));

-- Messages/Communication
CREATE TABLE public.business_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id uuid NOT NULL,
    business_id uuid REFERENCES public.business_profiles(id) ON DELETE CASCADE NOT NULL,
    customer_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    booking_id uuid REFERENCES public.business_bookings(id) ON DELETE SET NULL,
    sender_type text NOT NULL CHECK (sender_type IN ('business', 'customer')),
    message text NOT NULL,
    attachments jsonb DEFAULT '[]'::jsonb,
    is_read boolean NOT NULL DEFAULT false,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.business_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can view messages"
ON public.business_messages FOR SELECT
USING (
    customer_id = auth.uid() OR 
    EXISTS (
        SELECT 1 FROM public.business_profiles bp 
        WHERE bp.id = business_id AND bp.user_id = auth.uid()
    )
);

CREATE POLICY "Participants can send messages"
ON public.business_messages FOR INSERT
WITH CHECK (
    customer_id = auth.uid() OR 
    EXISTS (
        SELECT 1 FROM public.business_profiles bp 
        WHERE bp.id = business_id AND bp.user_id = auth.uid()
    )
);

-- Business notifications
CREATE TABLE public.business_notifications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id uuid REFERENCES public.business_profiles(id) ON DELETE CASCADE NOT NULL,
    type text NOT NULL,
    title text NOT NULL,
    message text NOT NULL,
    data jsonb,
    is_read boolean NOT NULL DEFAULT false,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.business_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Businesses can view their notifications"
ON public.business_notifications FOR SELECT
USING (EXISTS (
    SELECT 1 FROM public.business_profiles bp 
    WHERE bp.id = business_id AND bp.user_id = auth.uid()
));

CREATE POLICY "Businesses can update their notifications"
ON public.business_notifications FOR UPDATE
USING (EXISTS (
    SELECT 1 FROM public.business_profiles bp 
    WHERE bp.id = business_id AND bp.user_id = auth.uid()
));

-- Promotions/Marketing
CREATE TABLE public.business_promotions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id uuid REFERENCES public.business_profiles(id) ON DELETE CASCADE NOT NULL,
    service_id uuid REFERENCES public.business_services(id) ON DELETE CASCADE,
    name text NOT NULL,
    description text,
    discount_type text NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
    discount_value numeric NOT NULL,
    code text,
    min_booking_value numeric,
    max_uses integer,
    used_count integer NOT NULL DEFAULT 0,
    valid_from timestamp with time zone NOT NULL,
    valid_until timestamp with time zone NOT NULL,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.business_promotions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active promotions"
ON public.business_promotions FOR SELECT
USING (is_active = true OR EXISTS (
    SELECT 1 FROM public.business_profiles bp 
    WHERE bp.id = business_id AND bp.user_id = auth.uid()
));

CREATE POLICY "Businesses can manage promotions"
ON public.business_promotions FOR ALL
USING (EXISTS (
    SELECT 1 FROM public.business_profiles bp 
    WHERE bp.id = business_id AND bp.user_id = auth.uid()
));

-- Revenue/Payout tracking
CREATE TABLE public.business_payouts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id uuid REFERENCES public.business_profiles(id) ON DELETE CASCADE NOT NULL,
    period_start date NOT NULL,
    period_end date NOT NULL,
    gross_revenue numeric NOT NULL,
    commission_amount numeric NOT NULL,
    net_amount numeric NOT NULL,
    bookings_count integer NOT NULL,
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    payout_method text,
    payout_reference text,
    processed_at timestamp with time zone,
    notes text,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.business_payouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Businesses can view their payouts"
ON public.business_payouts FOR SELECT
USING (EXISTS (
    SELECT 1 FROM public.business_profiles bp 
    WHERE bp.id = business_id AND bp.user_id = auth.uid()
));

-- AI pricing suggestions log
CREATE TABLE public.ai_pricing_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id uuid REFERENCES public.business_services(id) ON DELETE CASCADE NOT NULL,
    suggested_price numeric NOT NULL,
    current_price numeric NOT NULL,
    demand_score numeric,
    competitor_avg numeric,
    reasoning text,
    was_applied boolean NOT NULL DEFAULT false,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_pricing_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Businesses can view their pricing logs"
ON public.ai_pricing_logs FOR SELECT
USING (EXISTS (
    SELECT 1 FROM public.business_services bs
    JOIN public.business_profiles bp ON bp.id = bs.business_id
    WHERE bs.id = service_id AND bp.user_id = auth.uid()
));

-- Triggers for updated_at
CREATE TRIGGER update_business_profiles_updated_at
    BEFORE UPDATE ON public.business_profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_business_services_updated_at
    BEFORE UPDATE ON public.business_services
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_business_bookings_updated_at
    BEFORE UPDATE ON public.business_bookings
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_business_reviews_updated_at
    BEFORE UPDATE ON public.business_reviews
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for bookings and messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.business_bookings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.business_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.business_notifications;

-- Generate booking reference function
CREATE OR REPLACE FUNCTION public.generate_booking_reference()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    NEW.booking_reference := 'BK' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || UPPER(SUBSTRING(NEW.id::text, 1, 6));
    RETURN NEW;
END;
$$;

CREATE TRIGGER set_booking_reference
    BEFORE INSERT ON public.business_bookings
    FOR EACH ROW
    EXECUTE FUNCTION public.generate_booking_reference();