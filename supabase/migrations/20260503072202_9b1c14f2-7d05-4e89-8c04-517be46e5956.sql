
DROP VIEW IF EXISTS public.public_business_profiles;
CREATE VIEW public.public_business_profiles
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
