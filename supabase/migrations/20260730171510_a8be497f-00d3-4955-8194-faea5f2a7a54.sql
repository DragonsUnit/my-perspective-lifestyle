ALTER TABLE public.shared_trips
  ADD COLUMN IF NOT EXISTS cover_media_url TEXT,
  ADD COLUMN IF NOT EXISTS cover_media_type TEXT;

ALTER TABLE public.trip_updates
  ADD COLUMN IF NOT EXISTS media_type TEXT,
  ADD COLUMN IF NOT EXISTS media_urls TEXT[] NOT NULL DEFAULT '{}';