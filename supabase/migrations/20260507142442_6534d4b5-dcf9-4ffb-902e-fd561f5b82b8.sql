
-- Travel DNA: evolving personal preference profile
CREATE TABLE public.travel_dna (
  user_id UUID PRIMARY KEY,
  room_pref JSONB NOT NULL DEFAULT '{}'::jsonb,
  noise_sensitivity INT NOT NULL DEFAULT 3,
  pillow_pref TEXT,
  bed_pref TEXT,
  temp_pref TEXT,
  food_pref JSONB NOT NULL DEFAULT '{}'::jsonb,
  driver_pref JSONB NOT NULL DEFAULT '{}'::jsonb,
  music_pref JSONB NOT NULL DEFAULT '{}'::jsonb,
  budget_band TEXT,
  pace TEXT,
  default_mood TEXT,
  loved_stays JSONB NOT NULL DEFAULT '[]'::jsonb,
  disliked JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.travel_dna ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own dna all" ON public.travel_dna FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- One-Flow trip plans
CREATE TABLE public.trip_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  destination TEXT NOT NULL,
  start_date DATE,
  end_date DATE,
  travelers INT NOT NULL DEFAULT 1,
  budget NUMERIC,
  status TEXT NOT NULL DEFAULT 'draft', -- draft | confirmed | active | completed | cancelled
  summary TEXT,
  total_estimate NUMERIC,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.trip_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own plans all" ON public.trip_plans FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Plan items with smart timing
CREATE TABLE public.trip_plan_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES public.trip_plans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  kind TEXT NOT NULL, -- flight | hotel | taxi | food | experience | gift
  title TEXT NOT NULL,
  description TEXT,
  scheduled_at TIMESTAMPTZ,
  duration_minutes INT,
  price NUMERIC,
  currency TEXT DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'suggested', -- suggested | accepted | booked | skipped
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.trip_plan_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own plan items all" ON public.trip_plan_items FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX idx_trip_items_plan ON public.trip_plan_items(plan_id, sort_order);

-- Cancellation assistant requests
CREATE TABLE public.cancellation_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  booking_type TEXT NOT NULL, -- hotel | ride | food | flight | experience
  booking_id UUID,
  booking_reference TEXT,
  reason TEXT,
  penalty_amount NUMERIC NOT NULL DEFAULT 0,
  refund_amount NUMERIC NOT NULL DEFAULT 0,
  currency TEXT DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'pending', -- pending | processing | refunded | rejected
  alternatives JSONB NOT NULL DEFAULT '[]'::jsonb,
  resolution_notes TEXT,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ
);
ALTER TABLE public.cancellation_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own cancellations all" ON public.cancellation_requests FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Guardian (post-booking live care) events
CREATE TABLE public.guardian_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  related_booking_type TEXT,
  related_booking_id UUID,
  event_kind TEXT NOT NULL, -- flight_delay | weather | driver_late | checkin_shift | reroute | health
  severity TEXT NOT NULL DEFAULT 'info', -- info | warn | critical
  title TEXT NOT NULL,
  body TEXT,
  suggested_action TEXT,
  action_taken TEXT,
  is_resolved BOOLEAN NOT NULL DEFAULT false,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ
);
ALTER TABLE public.guardian_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own guardian select" ON public.guardian_events FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own guardian insert" ON public.guardian_events FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own guardian update" ON public.guardian_events FOR UPDATE USING (auth.uid() = user_id);
CREATE INDEX idx_guardian_user ON public.guardian_events(user_id, created_at DESC) WHERE is_resolved = false;

-- Updated-at triggers
CREATE TRIGGER trg_travel_dna_updated BEFORE UPDATE ON public.travel_dna
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_trip_plans_updated BEFORE UPDATE ON public.trip_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
