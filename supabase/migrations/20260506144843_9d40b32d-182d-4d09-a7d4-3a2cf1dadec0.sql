
-- Trip state intelligence
CREATE TYPE public.trip_phase AS ENUM ('planning','booked','traveling','completed');

CREATE TABLE public.user_trip_state (
  user_id UUID PRIMARY KEY,
  phase trip_phase NOT NULL DEFAULT 'planning',
  current_destination TEXT,
  current_lat NUMERIC,
  current_lng NUMERIC,
  trip_start_date DATE,
  trip_end_date DATE,
  context JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.user_trip_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own trip state select" ON public.user_trip_state FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own trip state upsert" ON public.user_trip_state FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own trip state update" ON public.user_trip_state FOR UPDATE USING (auth.uid() = user_id);

-- AI memory: preferences + behavior
CREATE TABLE public.user_memory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  kind TEXT NOT NULL, -- 'preference' | 'behavior' | 'fact'
  key TEXT NOT NULL,
  value JSONB NOT NULL,
  weight NUMERIC NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, kind, key)
);
ALTER TABLE public.user_memory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own memory all" ON public.user_memory FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Authenticity / confidence scores per listing
CREATE TABLE public.listing_confidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_type TEXT NOT NULL, -- 'hotel' | 'service' | 'restaurant'
  listing_id UUID NOT NULL,
  score NUMERIC NOT NULL DEFAULT 0, -- 0..100
  signals JSONB NOT NULL DEFAULT '{}'::jsonb,
  computed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (listing_type, listing_id)
);
ALTER TABLE public.listing_confidence ENABLE ROW LEVEL SECURITY;
CREATE POLICY "confidence public read" ON public.listing_confidence FOR SELECT USING (true);

-- Proactive smart alerts
CREATE TABLE public.smart_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  kind TEXT NOT NULL, -- weather|traffic|nearby|reminder|safety
  title TEXT NOT NULL,
  body TEXT,
  action_label TEXT,
  action_url TEXT,
  priority INT NOT NULL DEFAULT 1,
  is_read BOOLEAN NOT NULL DEFAULT false,
  is_dismissed BOOLEAN NOT NULL DEFAULT false,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.smart_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own alerts select" ON public.smart_alerts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own alerts update" ON public.smart_alerts FOR UPDATE USING (auth.uid() = user_id);

-- Companion chat conversations and messages
CREATE TABLE public.companion_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.companion_conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own conv all" ON public.companion_conversations FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.companion_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.companion_conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT NOT NULL, -- user|assistant|system
  content TEXT NOT NULL,
  cards JSONB NOT NULL DEFAULT '[]'::jsonb, -- inline result cards
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.companion_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own msgs all" ON public.companion_messages FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_companion_msgs_conv ON public.companion_messages(conversation_id, created_at);
CREATE INDEX idx_smart_alerts_user ON public.smart_alerts(user_id, created_at DESC) WHERE is_dismissed = false;
