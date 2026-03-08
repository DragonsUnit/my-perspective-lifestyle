
-- Trip memories (each trip/collection)
CREATE TABLE public.trip_memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  destination TEXT,
  start_date DATE,
  end_date DATE,
  cover_image_url TEXT,
  ai_summary TEXT,
  ai_highlights JSONB DEFAULT '[]'::jsonb,
  mood_snapshot TEXT,
  tags TEXT[] DEFAULT '{}',
  is_favorite BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Individual memory entries (photos, voice notes, text)
CREATE TABLE public.memory_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_id UUID NOT NULL REFERENCES public.trip_memories(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  entry_type TEXT NOT NULL DEFAULT 'text', -- text, photo, voice, highlight
  content TEXT,
  media_url TEXT,
  location TEXT,
  mood TEXT,
  energy_level INTEGER,
  ai_caption TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  entry_date TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_trip_memories_user ON public.trip_memories(user_id);
CREATE INDEX idx_trip_memories_destination ON public.trip_memories(destination);
CREATE INDEX idx_memory_entries_memory ON public.memory_entries(memory_id);
CREATE INDEX idx_memory_entries_user ON public.memory_entries(user_id);
CREATE INDEX idx_memory_entries_type ON public.memory_entries(entry_type);

-- RLS
ALTER TABLE public.trip_memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memory_entries ENABLE ROW LEVEL SECURITY;

-- Trip memories policies
CREATE POLICY "Users can view their own memories" ON public.trip_memories FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own memories" ON public.trip_memories FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own memories" ON public.trip_memories FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own memories" ON public.trip_memories FOR DELETE USING (auth.uid() = user_id);

-- Memory entries policies
CREATE POLICY "Users can view their own entries" ON public.memory_entries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own entries" ON public.memory_entries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own entries" ON public.memory_entries FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own entries" ON public.memory_entries FOR DELETE USING (auth.uid() = user_id);

-- Updated_at trigger
CREATE TRIGGER update_trip_memories_updated_at BEFORE UPDATE ON public.trip_memories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Storage bucket for memory media
INSERT INTO storage.buckets (id, name, public) VALUES ('memory-media', 'memory-media', true);

-- Storage RLS
CREATE POLICY "Users can upload memory media" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'memory-media' AND auth.uid() IS NOT NULL);
CREATE POLICY "Anyone can view memory media" ON storage.objects FOR SELECT USING (bucket_id = 'memory-media');
CREATE POLICY "Users can delete their memory media" ON storage.objects FOR DELETE USING (bucket_id = 'memory-media' AND auth.uid() IS NOT NULL);
