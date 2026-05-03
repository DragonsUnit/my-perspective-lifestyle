
GRANT SELECT (email, phone) ON public.business_profiles TO authenticated;
DROP FUNCTION IF EXISTS public.get_business_contact(uuid);
