-- Fix the overly permissive RLS policies
-- For business_bookings INSERT: Allow either authenticated users or require customer details
DROP POLICY IF EXISTS "Anyone can create bookings" ON public.business_bookings;
CREATE POLICY "Authenticated users can create bookings"
ON public.business_bookings FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

-- For service_availability: The ALL policy is too broad, replace with specific policies
DROP POLICY IF EXISTS "Business owners can manage availability" ON public.service_availability;

CREATE POLICY "Business owners can insert availability"
ON public.service_availability FOR INSERT
WITH CHECK (EXISTS (
    SELECT 1 FROM public.business_services bs
    JOIN public.business_profiles bp ON bp.id = bs.business_id
    WHERE bs.id = service_id AND bp.user_id = auth.uid()
));

CREATE POLICY "Business owners can update availability"
ON public.service_availability FOR UPDATE
USING (EXISTS (
    SELECT 1 FROM public.business_services bs
    JOIN public.business_profiles bp ON bp.id = bs.business_id
    WHERE bs.id = service_id AND bp.user_id = auth.uid()
));

CREATE POLICY "Business owners can delete availability"
ON public.service_availability FOR DELETE
USING (EXISTS (
    SELECT 1 FROM public.business_services bs
    JOIN public.business_profiles bp ON bp.id = bs.business_id
    WHERE bs.id = service_id AND bp.user_id = auth.uid()
));