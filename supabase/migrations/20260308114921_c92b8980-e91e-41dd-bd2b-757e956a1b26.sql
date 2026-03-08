
-- Guest Mood Predictions
CREATE TABLE public.guest_mood_predictions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.business_bookings(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  arrival_date DATE NOT NULL,
  predicted_mood TEXT NOT NULL DEFAULT 'neutral',
  predicted_energy INTEGER NOT NULL DEFAULT 50,
  confidence_score NUMERIC NOT NULL DEFAULT 0.5,
  factors JSONB NOT NULL DEFAULT '[]'::jsonb,
  suggested_welcome TEXT,
  status TEXT NOT NULL DEFAULT 'upcoming',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.guest_mood_predictions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Business owners can manage predictions" ON public.guest_mood_predictions FOR ALL USING (
  EXISTS (SELECT 1 FROM business_profiles bp WHERE bp.id = guest_mood_predictions.business_id AND bp.user_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM business_profiles bp WHERE bp.id = guest_mood_predictions.business_id AND bp.user_id = auth.uid())
);

-- Micro Packages
CREATE TABLE public.micro_packages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  service_id UUID REFERENCES public.business_services(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  mood_trigger TEXT[] NOT NULL DEFAULT '{}'::text[],
  energy_range INT4RANGE,
  price NUMERIC NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  duration_minutes INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT true,
  suggested_script TEXT,
  total_impressions INTEGER NOT NULL DEFAULT 0,
  total_conversions INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.micro_packages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Business owners can manage micro packages" ON public.micro_packages FOR ALL USING (
  EXISTS (SELECT 1 FROM business_profiles bp WHERE bp.id = micro_packages.business_id AND bp.user_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM business_profiles bp WHERE bp.id = micro_packages.business_id AND bp.user_id = auth.uid())
);
CREATE POLICY "Public can view active micro packages" ON public.micro_packages FOR SELECT USING (is_active = true);

-- Micro Package Conversions
CREATE TABLE public.micro_package_conversions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  package_id UUID NOT NULL REFERENCES public.micro_packages(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  user_id UUID,
  mood_at_trigger TEXT,
  energy_at_trigger INTEGER,
  action TEXT NOT NULL DEFAULT 'impression',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.micro_package_conversions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Business owners can view conversions" ON public.micro_package_conversions FOR SELECT USING (
  EXISTS (SELECT 1 FROM business_profiles bp WHERE bp.id = micro_package_conversions.business_id AND bp.user_id = auth.uid())
);
CREATE POLICY "System can insert conversions" ON public.micro_package_conversions FOR INSERT WITH CHECK (true);

-- Partner Badges
CREATE TABLE public.partner_badges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  badge_type TEXT NOT NULL,
  badge_label TEXT NOT NULL,
  badge_icon TEXT NOT NULL DEFAULT 'award',
  score NUMERIC NOT NULL DEFAULT 0,
  criteria JSONB NOT NULL DEFAULT '{}'::jsonb,
  earned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.partner_badges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Business owners can view their badges" ON public.partner_badges FOR SELECT USING (
  EXISTS (SELECT 1 FROM business_profiles bp WHERE bp.id = partner_badges.business_id AND bp.user_id = auth.uid())
);
CREATE POLICY "Public can view active badges" ON public.partner_badges FOR SELECT USING (is_active = true);

-- Content Collaborations
CREATE TABLE public.content_collaborations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  traveler_id UUID NOT NULL,
  traveler_name TEXT,
  trigger_message TEXT,
  content_type TEXT NOT NULL DEFAULT 'video',
  status TEXT NOT NULL DEFAULT 'pending',
  media_ids UUID[] DEFAULT '{}'::uuid[],
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.content_collaborations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Business owners can manage collaborations" ON public.content_collaborations FOR ALL USING (
  EXISTS (SELECT 1 FROM business_profiles bp WHERE bp.id = content_collaborations.business_id AND bp.user_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM business_profiles bp WHERE bp.id = content_collaborations.business_id AND bp.user_id = auth.uid())
);
CREATE POLICY "Travelers can view their collaborations" ON public.content_collaborations FOR SELECT USING (traveler_id = auth.uid());
CREATE POLICY "Travelers can create collaborations" ON public.content_collaborations FOR INSERT WITH CHECK (traveler_id = auth.uid());
