
-- Mood check-ins table
CREATE TABLE public.mood_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  mood TEXT NOT NULL,
  energy_level INTEGER NOT NULL DEFAULT 5,
  notes TEXT,
  context JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.mood_checkins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own mood checkins"
  ON public.mood_checkins FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own mood checkins"
  ON public.mood_checkins FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own mood checkins"
  ON public.mood_checkins FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Energy patterns table (aggregated insights)
CREATE TABLE public.energy_patterns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  pattern_type TEXT NOT NULL,
  pattern_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  trip_context JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.energy_patterns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own energy patterns"
  ON public.energy_patterns FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own energy patterns"
  ON public.energy_patterns FOR ALL
  TO authenticated
  USING (auth.uid() = user_id);
