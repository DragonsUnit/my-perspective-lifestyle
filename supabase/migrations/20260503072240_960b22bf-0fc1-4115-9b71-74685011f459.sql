
-- Restore public read for verified businesses
CREATE POLICY "Public can view verified businesses"
ON public.business_profiles FOR SELECT
USING (
  verification_status IN ('basic'::verification_status, 'verified'::verification_status, 'premium'::verification_status)
);

-- Hide sensitive contact columns from anon + authenticated.
-- Owners and admins read via dedicated owner/admin policies which use
-- the same table; column privileges apply to all roles, so we instead
-- enforce contact-info hiding via a SECURITY DEFINER helper view for
-- owners/admins and column-level grants for the public.
REVOKE SELECT (email, phone) ON public.business_profiles FROM anon, authenticated;

-- Owners and admins still need email/phone for their own dashboards.
-- Provide a SECURITY INVOKER function gated by ownership/role.
CREATE OR REPLACE FUNCTION public.get_business_contact(_business_id uuid)
RETURNS TABLE (email text, phone text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT bp.email, bp.phone
  FROM public.business_profiles bp
  WHERE bp.id = _business_id
    AND (bp.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));
$$;

REVOKE EXECUTE ON FUNCTION public.get_business_contact(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_business_contact(uuid) TO authenticated;

DROP VIEW IF EXISTS public.public_business_profiles;
