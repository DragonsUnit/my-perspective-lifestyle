
-- 1) user_roles: remove self-insert; only admins may grant
DROP POLICY IF EXISTS "Users can insert their own role" ON public.user_roles;
CREATE POLICY "Admins can insert roles" ON public.user_roles
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete roles" ON public.user_roles
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- 2) ride_drivers: revoke phone from anon
REVOKE SELECT (phone) ON public.ride_drivers FROM anon;

-- 3) business_profiles: revoke contact fields from anon
REVOKE SELECT (email, phone) ON public.business_profiles FROM anon;

-- 4) memory-media: owner-only delete (and update)
DROP POLICY IF EXISTS "Users can delete their memory media" ON storage.objects;
CREATE POLICY "Users can delete their memory media" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'memory-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Also tighten insert to user's own folder
DROP POLICY IF EXISTS "Users can upload memory media" ON storage.objects;
CREATE POLICY "Users can upload memory media" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'memory-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 5) service-images: restrict INSERT/UPDATE/DELETE to the owning business
DROP POLICY IF EXISTS "Business owners can upload service images" ON storage.objects;
DROP POLICY IF EXISTS "Business owners can update their service images" ON storage.objects;
DROP POLICY IF EXISTS "Business owners can delete their service images" ON storage.objects;

CREATE POLICY "Business owners can upload service images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'service-images'
    AND EXISTS (
      SELECT 1 FROM public.business_profiles bp
      WHERE bp.user_id = auth.uid()
        AND bp.id::text = (storage.foldername(name))[1]
    )
  );

CREATE POLICY "Business owners can update their service images" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'service-images'
    AND EXISTS (
      SELECT 1 FROM public.business_profiles bp
      WHERE bp.user_id = auth.uid()
        AND bp.id::text = (storage.foldername(name))[1]
    )
  );

CREATE POLICY "Business owners can delete their service images" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'service-images'
    AND EXISTS (
      SELECT 1 FROM public.business_profiles bp
      WHERE bp.user_id = auth.uid()
        AND bp.id::text = (storage.foldername(name))[1]
    )
  );
