
-- 1. BOOKINGS: remove public access via NULL user_id; require auth on insert
DROP POLICY IF EXISTS "Users can view their own bookings" ON public.bookings;
CREATE POLICY "Users can view their own bookings"
ON public.bookings FOR SELECT
USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone can create bookings" ON public.bookings;
CREATE POLICY "Authenticated users can create bookings"
ON public.bookings FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- 2. BUSINESS_PROMOTIONS: restrict to authenticated
DROP POLICY IF EXISTS "Anyone can view active promotions" ON public.business_promotions;
CREATE POLICY "Authenticated users can view active promotions"
ON public.business_promotions FOR SELECT
TO authenticated
USING (
  is_active = true
  OR EXISTS (
    SELECT 1 FROM public.business_profiles bp
    WHERE bp.id = business_promotions.business_id AND bp.user_id = auth.uid()
  )
);

-- 3. BUSINESS_SERVICES: explicit split for active vs owner
DROP POLICY IF EXISTS "Public can view active services" ON public.business_services;
CREATE POLICY "Public can view active services"
ON public.business_services FOR SELECT
USING (status = 'active'::service_status);

CREATE POLICY "Owners can view their own services"
ON public.business_services FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.business_profiles bp
    WHERE bp.id = business_services.business_id AND bp.user_id = auth.uid()
  )
);

-- 4. BUSINESS_PROFILES: hide email/phone from public
DROP POLICY IF EXISTS "Public can view verified businesses" ON public.business_profiles;

CREATE POLICY "Owners can view their own business profile"
ON public.business_profiles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Safe public view excluding email/phone
CREATE OR REPLACE VIEW public.public_business_profiles
WITH (security_invoker = off) AS
SELECT
  id, business_name, business_type, description,
  logo_url, cover_image_url, website,
  address, city, country, latitude, longitude,
  verification_status, average_rating, total_reviews, total_bookings,
  operating_hours, social_links, featured, created_at
FROM public.business_profiles
WHERE verification_status IN ('basic'::verification_status, 'verified'::verification_status, 'premium'::verification_status);

GRANT SELECT ON public.public_business_profiles TO anon, authenticated;
