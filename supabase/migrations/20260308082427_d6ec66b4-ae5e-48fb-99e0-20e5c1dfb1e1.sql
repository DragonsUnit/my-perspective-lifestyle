
CREATE TABLE public.studio_media (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  prompt TEXT NOT NULL,
  media_type TEXT NOT NULL DEFAULT 'image',
  media_url TEXT,
  thumbnail_url TEXT,
  mood_tags TEXT[] DEFAULT '{}',
  is_verified BOOLEAN DEFAULT false,
  title TEXT,
  description TEXT,
  text_overlay TEXT,
  metadata JSONB DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'generating',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.studio_media ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Business owners can manage their media"
  ON public.studio_media FOR ALL
  USING (EXISTS (
    SELECT 1 FROM business_profiles bp
    WHERE bp.id = studio_media.business_id AND bp.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM business_profiles bp
    WHERE bp.id = studio_media.business_id AND bp.user_id = auth.uid()
  ));

CREATE POLICY "Public can view verified media"
  ON public.studio_media FOR SELECT
  USING (is_verified = true AND status = 'completed');

-- Usage tracking table for freemium
CREATE TABLE public.studio_usage (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  month TEXT NOT NULL,
  image_count INTEGER NOT NULL DEFAULT 0,
  video_count INTEGER NOT NULL DEFAULT 0,
  tier TEXT NOT NULL DEFAULT 'free',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(business_id, month)
);

ALTER TABLE public.studio_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Business owners can view their usage"
  ON public.studio_usage FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM business_profiles bp
    WHERE bp.id = studio_usage.business_id AND bp.user_id = auth.uid()
  ));

CREATE POLICY "Business owners can upsert their usage"
  ON public.studio_usage FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM business_profiles bp
    WHERE bp.id = studio_usage.business_id AND bp.user_id = auth.uid()
  ));

CREATE POLICY "Business owners can update their usage"
  ON public.studio_usage FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM business_profiles bp
    WHERE bp.id = studio_usage.business_id AND bp.user_id = auth.uid()
  ));
