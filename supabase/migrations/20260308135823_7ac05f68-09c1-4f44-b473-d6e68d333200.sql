
-- Welcome Rituals table for Energy Ritual Builder
CREATE TABLE public.welcome_rituals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  mood_trigger TEXT[] NOT NULL DEFAULT '{}',
  energy_min INTEGER NOT NULL DEFAULT 0,
  energy_max INTEGER NOT NULL DEFAULT 100,
  ritual_items JSONB NOT NULL DEFAULT '[]',
  welcome_message TEXT,
  branding_voice TEXT DEFAULT 'warm',
  is_active BOOLEAN NOT NULL DEFAULT true,
  usage_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.welcome_rituals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Business owners can manage their rituals"
  ON public.welcome_rituals FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM business_profiles bp WHERE bp.id = welcome_rituals.business_id AND bp.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM business_profiles bp WHERE bp.id = welcome_rituals.business_id AND bp.user_id = auth.uid()));

-- Guest Feedback Loops table for Voice Thank-You
CREATE TABLE public.guest_feedback_loops (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.business_bookings(id),
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  feedback_text TEXT NOT NULL,
  sentiment TEXT NOT NULL DEFAULT 'positive',
  sentiment_score NUMERIC DEFAULT 0.8,
  thank_you_message TEXT,
  partner_reply TEXT,
  co_creation_invited BOOLEAN NOT NULL DEFAULT false,
  co_creation_status TEXT DEFAULT 'none',
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.guest_feedback_loops ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Business owners can manage feedback loops"
  ON public.guest_feedback_loops FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM business_profiles bp WHERE bp.id = guest_feedback_loops.business_id AND bp.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM business_profiles bp WHERE bp.id = guest_feedback_loops.business_id AND bp.user_id = auth.uid()));

-- Emotion pulse snapshots for aggregated mood data
CREATE TABLE public.emotion_pulse_snapshots (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  snapshot_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  radius_km NUMERIC NOT NULL DEFAULT 5,
  total_checkins INTEGER NOT NULL DEFAULT 0,
  mood_distribution JSONB NOT NULL DEFAULT '{}',
  avg_energy NUMERIC DEFAULT 50,
  dominant_mood TEXT,
  suggested_action TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.emotion_pulse_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Business owners can manage their snapshots"
  ON public.emotion_pulse_snapshots FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM business_profiles bp WHERE bp.id = emotion_pulse_snapshots.business_id AND bp.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM business_profiles bp WHERE bp.id = emotion_pulse_snapshots.business_id AND bp.user_id = auth.uid()));
