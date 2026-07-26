
CREATE TABLE public.shared_trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  destination TEXT NOT NULL,
  start_date DATE,
  end_date DATE,
  cover_emoji TEXT DEFAULT '✈️',
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','live','completed')),
  privacy TEXT NOT NULL DEFAULT 'friends' CHECK (privacy IN ('public','friends','private')),
  mood TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.trip_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.shared_trips(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  image_url TEXT,
  location TEXT,
  mood TEXT,
  weather TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.trip_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  update_id UUID NOT NULL REFERENCES public.trip_updates(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL DEFAULT '❤️',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (update_id, user_id, emoji)
);

CREATE TABLE public.trip_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  update_id UUID NOT NULL REFERENCES public.trip_updates(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name TEXT,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.trip_followers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.shared_trips(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (trip_id, user_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.shared_trips TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trip_updates TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trip_reactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trip_comments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trip_followers TO authenticated;
GRANT ALL ON public.shared_trips, public.trip_updates, public.trip_reactions, public.trip_comments, public.trip_followers TO service_role;

ALTER TABLE public.shared_trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_followers ENABLE ROW LEVEL SECURITY;

-- shared_trips policies
CREATE POLICY "read public or own or followed trips" ON public.shared_trips
  FOR SELECT TO authenticated
  USING (
    privacy = 'public'
    OR user_id = auth.uid()
    OR (privacy = 'friends' AND EXISTS (
      SELECT 1 FROM public.trip_followers f WHERE f.trip_id = shared_trips.id AND f.user_id = auth.uid()
    ))
  );
CREATE POLICY "insert own trip" ON public.shared_trips
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "update own trip" ON public.shared_trips
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "delete own trip" ON public.shared_trips
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- trip_updates policies
CREATE POLICY "read updates of visible trips" ON public.trip_updates
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.shared_trips t
    WHERE t.id = trip_updates.trip_id
      AND (
        t.privacy = 'public'
        OR t.user_id = auth.uid()
        OR (t.privacy = 'friends' AND EXISTS (
          SELECT 1 FROM public.trip_followers f WHERE f.trip_id = t.id AND f.user_id = auth.uid()
        ))
      )
  ));
CREATE POLICY "owner posts updates" ON public.trip_updates
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.shared_trips t WHERE t.id = trip_id AND t.user_id = auth.uid()
  ));
CREATE POLICY "owner deletes updates" ON public.trip_updates
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- reactions
CREATE POLICY "read reactions" ON public.trip_reactions FOR SELECT TO authenticated USING (true);
CREATE POLICY "react as self" ON public.trip_reactions FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "remove own reaction" ON public.trip_reactions FOR DELETE TO authenticated USING (user_id = auth.uid());

-- comments
CREATE POLICY "read comments" ON public.trip_comments FOR SELECT TO authenticated USING (true);
CREATE POLICY "comment as self" ON public.trip_comments FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "delete own comment" ON public.trip_comments FOR DELETE TO authenticated USING (user_id = auth.uid());

-- followers
CREATE POLICY "read followers" ON public.trip_followers FOR SELECT TO authenticated USING (true);
CREATE POLICY "follow as self" ON public.trip_followers FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "unfollow as self" ON public.trip_followers FOR DELETE TO authenticated USING (user_id = auth.uid());

-- realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.trip_updates;
ALTER PUBLICATION supabase_realtime ADD TABLE public.trip_reactions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.trip_comments;
