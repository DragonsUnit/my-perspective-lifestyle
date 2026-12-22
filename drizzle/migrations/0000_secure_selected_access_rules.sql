-- Owner-bound inserts
DROP POLICY IF EXISTS "Authenticated users can create bookings" ON public.business_bookings;
CREATE POLICY "Authenticated users can create bookings"
ON public.business_bookings FOR INSERT TO authenticated
WITH CHECK (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Authenticated users can insert conversions" ON public.micro_package_conversions;
CREATE POLICY "Authenticated users can insert conversions"
ON public.micro_package_conversions FOR INSERT TO authenticated
WITH CHECK (user_id = (select auth.uid()));

-- Explicit visibility for feed and community posts
ALTER TABLE public.feed_posts ADD COLUMN IF NOT EXISTS visibility text NOT NULL DEFAULT 'public';
ALTER TABLE public.community_posts ADD COLUMN IF NOT EXISTS visibility text NOT NULL DEFAULT 'public';

CREATE INDEX IF NOT EXISTS feed_posts_visibility_idx ON public.feed_posts (visibility);
CREATE INDEX IF NOT EXISTS community_posts_visibility_idx ON public.community_posts (visibility);
CREATE INDEX IF NOT EXISTS feed_comments_post_id_idx ON public.feed_comments (post_id);
CREATE INDEX IF NOT EXISTS feed_likes_post_id_idx ON public.feed_likes (post_id);

DROP POLICY IF EXISTS "Anyone can view feed posts" ON public.feed_posts;
CREATE POLICY "Public can view public feed posts"
ON public.feed_posts FOR SELECT TO anon
USING (visibility = 'public');
CREATE POLICY "Authenticated users can view permitted feed posts"
ON public.feed_posts FOR SELECT TO authenticated
USING (
  visibility = 'public'
  OR user_id = (select auth.uid())
  OR (select public.has_role((select auth.uid()), 'admin'))
);

DROP POLICY IF EXISTS "Anyone can view posts" ON public.community_posts;
CREATE POLICY "Public can view public community posts"
ON public.community_posts FOR SELECT TO anon
USING (visibility = 'public');
CREATE POLICY "Authenticated users can view permitted community posts"
ON public.community_posts FOR SELECT TO authenticated
USING (
  visibility = 'public'
  OR user_id = (select auth.uid())
  OR (select public.has_role((select auth.uid()), 'admin'))
);

DROP POLICY IF EXISTS "Anyone can view comments" ON public.feed_comments;
CREATE POLICY "Public can view comments on public posts"
ON public.feed_comments FOR SELECT TO anon
USING (
  EXISTS (
    SELECT 1 FROM public.feed_posts fp
    WHERE fp.id::text = feed_comments.post_id AND fp.visibility = 'public'
  )
);
CREATE POLICY "Authenticated users can view permitted comments"
ON public.feed_comments FOR SELECT TO authenticated
USING (
  user_id = (select auth.uid())
  OR (select public.has_role((select auth.uid()), 'admin'))
  OR EXISTS (
    SELECT 1 FROM public.feed_posts fp
    WHERE fp.id::text = feed_comments.post_id
      AND (fp.visibility = 'public' OR fp.user_id = (select auth.uid()))
  )
);

DROP POLICY IF EXISTS "Anyone can view likes" ON public.feed_likes;
CREATE POLICY "Public can view likes on public posts"
ON public.feed_likes FOR SELECT TO anon
USING (
  EXISTS (
    SELECT 1 FROM public.feed_posts fp
    WHERE fp.id::text = feed_likes.post_id AND fp.visibility = 'public'
  )
);
CREATE POLICY "Authenticated users can view permitted likes"
ON public.feed_likes FOR SELECT TO authenticated
USING (
  user_id = (select auth.uid())
  OR (select public.has_role((select auth.uid()), 'admin'))
  OR EXISTS (
    SELECT 1 FROM public.feed_posts fp
    WHERE fp.id::text = feed_likes.post_id
      AND (fp.visibility = 'public' OR fp.user_id = (select auth.uid()))
  )
);

-- Reviews: verified reviews are public; authors, business owners and admins retain access
DROP POLICY IF EXISTS "Public can view reviews" ON public.hotel_reviews;
CREATE POLICY "Public can view verified hotel reviews"
ON public.hotel_reviews FOR SELECT TO anon
USING (is_verified = true);
CREATE POLICY "Authenticated users can view permitted hotel reviews"
ON public.hotel_reviews FOR SELECT TO authenticated
USING (
  is_verified = true
  OR user_id = (select auth.uid())
  OR (select public.has_role((select auth.uid()), 'admin'))
  OR EXISTS (
    SELECT 1 FROM public.hotels h
    JOIN public.business_profiles bp ON bp.id = h.business_id
    WHERE h.id = hotel_reviews.hotel_id AND bp.user_id = (select auth.uid())
  )
);

DROP POLICY IF EXISTS "Public can view reviews" ON public.food_reviews;
CREATE POLICY "Public can view verified food reviews"
ON public.food_reviews FOR SELECT TO anon
USING (is_verified = true);
CREATE POLICY "Authenticated users can view permitted food reviews"
ON public.food_reviews FOR SELECT TO authenticated
USING (
  is_verified = true
  OR user_id = (select auth.uid())
  OR (select public.has_role((select auth.uid()), 'admin'))
  OR EXISTS (
    SELECT 1 FROM public.food_restaurants fr
    JOIN public.business_profiles bp ON bp.id = fr.business_id
    WHERE fr.id = food_reviews.restaurant_id AND bp.user_id = (select auth.uid())
  )
);

DROP POLICY IF EXISTS "Anyone can view reviews" ON public.business_reviews;
CREATE POLICY "Public can view verified business reviews"
ON public.business_reviews FOR SELECT TO anon
USING (is_verified = true);
CREATE POLICY "Authenticated users can view permitted business reviews"
ON public.business_reviews FOR SELECT TO authenticated
USING (
  is_verified = true
  OR customer_id = (select auth.uid())
  OR (select public.has_role((select auth.uid()), 'admin'))
  OR EXISTS (
    SELECT 1 FROM public.business_profiles bp
    WHERE bp.id = business_reviews.business_id AND bp.user_id = (select auth.uid())
  )
);

-- Public pricing and availability only for active, bookable inventory
DROP POLICY IF EXISTS "Anyone can read price history" ON public.hotel_price_history;
CREATE POLICY "Public can read active hotel price history"
ON public.hotel_price_history FOR SELECT TO anon
USING (
  EXISTS (
    SELECT 1 FROM public.hotels h
    WHERE h.id = hotel_price_history.hotel_id AND h.status = 'active'
  )
);
CREATE POLICY "Authenticated users can read permitted price history"
ON public.hotel_price_history FOR SELECT TO authenticated
USING (
  (select public.has_role((select auth.uid()), 'admin'))
  OR EXISTS (
    SELECT 1 FROM public.hotels h
    WHERE h.id = hotel_price_history.hotel_id AND h.status = 'active'
  )
  OR EXISTS (
    SELECT 1 FROM public.hotels h
    JOIN public.business_profiles bp ON bp.id = h.business_id
    WHERE h.id = hotel_price_history.hotel_id AND bp.user_id = (select auth.uid())
  )
);

DROP POLICY IF EXISTS "Public can view availability" ON public.hotel_room_availability;
CREATE POLICY "Public can view bookable hotel availability"
ON public.hotel_room_availability FOR SELECT TO anon
USING (
  is_blocked = false
  AND EXISTS (
    SELECT 1 FROM public.hotels h
    WHERE h.id = hotel_room_availability.hotel_id AND h.status = 'active'
  )
);
CREATE POLICY "Authenticated users can view permitted hotel availability"
ON public.hotel_room_availability FOR SELECT TO authenticated
USING (
  (select public.has_role((select auth.uid()), 'admin'))
  OR (
    is_blocked = false
    AND EXISTS (
      SELECT 1 FROM public.hotels h
      WHERE h.id = hotel_room_availability.hotel_id AND h.status = 'active'
    )
  )
  OR EXISTS (
    SELECT 1 FROM public.hotels h
    JOIN public.business_profiles bp ON bp.id = h.business_id
    WHERE h.id = hotel_room_availability.hotel_id AND bp.user_id = (select auth.uid())
  )
);

DROP POLICY IF EXISTS "Anyone can view availability" ON public.service_availability;
CREATE POLICY "Public can view bookable service availability"
ON public.service_availability FOR SELECT TO anon
USING (
  is_blocked = false
  AND EXISTS (
    SELECT 1 FROM public.business_services bs
    WHERE bs.id = service_availability.service_id AND bs.status = 'active'
  )
);
CREATE POLICY "Authenticated users can view permitted service availability"
ON public.service_availability FOR SELECT TO authenticated
USING (
  (select public.has_role((select auth.uid()), 'admin'))
  OR (
    is_blocked = false
    AND EXISTS (
      SELECT 1 FROM public.business_services bs
      WHERE bs.id = service_availability.service_id AND bs.status = 'active'
    )
  )
  OR EXISTS (
    SELECT 1 FROM public.business_services bs
    JOIN public.business_profiles bp ON bp.id = bs.business_id
    WHERE bs.id = service_availability.service_id AND bp.user_id = (select auth.uid())
  )
);

-- Internal listing-confidence signals are admin-only
DROP POLICY IF EXISTS "confidence public read" ON public.listing_confidence;
CREATE POLICY "Admins can read listing confidence"
ON public.listing_confidence FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')));

-- Safety feedback is visible only to its author, the driver, and admins
DROP POLICY IF EXISTS "Public can view ratings" ON public.driver_safety_ratings;
CREATE POLICY "Participants can view driver safety ratings"
ON public.driver_safety_ratings FOR SELECT TO authenticated
USING (
  rated_by = (select auth.uid())
  OR (select public.has_role((select auth.uid()), 'admin'))
  OR EXISTS (
    SELECT 1 FROM public.ride_drivers rd
    WHERE rd.id = driver_safety_ratings.driver_id AND rd.user_id = (select auth.uid())
  )
);

-- Social trip activity follows the parent trip's privacy
DROP POLICY IF EXISTS "read reactions" ON public.trip_reactions;
CREATE POLICY "read reactions"
ON public.trip_reactions FOR SELECT TO authenticated
USING (
  user_id = (select auth.uid())
  OR (select public.has_role((select auth.uid()), 'admin'))
  OR EXISTS (
    SELECT 1 FROM public.trip_updates tu
    JOIN public.shared_trips st ON st.id = tu.trip_id
    WHERE tu.id = trip_reactions.update_id
      AND (
        st.privacy = 'public'
        OR st.user_id = (select auth.uid())
        OR (
          st.privacy = 'friends'
          AND EXISTS (
            SELECT 1 FROM public.trip_followers tf
            WHERE tf.trip_id = st.id AND tf.user_id = (select auth.uid())
          )
        )
      )
  )
);

DROP POLICY IF EXISTS "read comments" ON public.trip_comments;
CREATE POLICY "read comments"
ON public.trip_comments FOR SELECT TO authenticated
USING (
  user_id = (select auth.uid())
  OR (select public.has_role((select auth.uid()), 'admin'))
  OR EXISTS (
    SELECT 1 FROM public.trip_updates tu
    JOIN public.shared_trips st ON st.id = tu.trip_id
    WHERE tu.id = trip_comments.update_id
      AND (
        st.privacy = 'public'
        OR st.user_id = (select auth.uid())
        OR (
          st.privacy = 'friends'
          AND EXISTS (
            SELECT 1 FROM public.trip_followers tf
            WHERE tf.trip_id = st.id AND tf.user_id = (select auth.uid())
          )
        )
      )
  )
);

DROP POLICY IF EXISTS "read followers" ON public.trip_followers;
CREATE POLICY "read followers"
ON public.trip_followers FOR SELECT TO authenticated
USING (
  user_id = (select auth.uid())
  OR (select public.has_role((select auth.uid()), 'admin'))
  OR EXISTS (
    SELECT 1 FROM public.shared_trips st
    WHERE st.id = trip_followers.trip_id
      AND (st.privacy = 'public' OR st.user_id = (select auth.uid()))
  )
);

-- Owner-bound storage access
DROP POLICY IF EXISTS "Authenticated users can upload community images" ON storage.objects;
CREATE POLICY "Authenticated users can upload community images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'community-images'
  AND (storage.foldername(name))[1] = (select auth.uid()::text)
);

DROP POLICY IF EXISTS "Avatar images are publicly viewable" ON storage.objects;
CREATE POLICY "Users can view their own avatar"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'avatars'
  AND (
    (storage.foldername(name))[1] = (select auth.uid()::text)
    OR (select public.has_role((select auth.uid()), 'admin'))
  )
);