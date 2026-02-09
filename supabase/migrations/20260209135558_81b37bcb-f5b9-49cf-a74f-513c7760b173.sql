
-- Create safety_signals table for crowdsourced safety alerts
CREATE TABLE public.safety_signals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  latitude NUMERIC NOT NULL,
  longitude NUMERIC NOT NULL,
  signal_type TEXT NOT NULL CHECK (signal_type IN ('warning', 'danger', 'safe', 'info')),
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  severity INTEGER NOT NULL DEFAULT 3 CHECK (severity BETWEEN 1 AND 5),
  upvotes INTEGER NOT NULL DEFAULT 0,
  downvotes INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.safety_signals ENABLE ROW LEVEL SECURITY;

-- Anyone can view active signals
CREATE POLICY "Anyone can view active safety signals"
ON public.safety_signals FOR SELECT
USING (is_active = true);

-- Authenticated users can create signals
CREATE POLICY "Authenticated users can create safety signals"
ON public.safety_signals FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own signals
CREATE POLICY "Users can update their own safety signals"
ON public.safety_signals FOR UPDATE
USING (auth.uid() = user_id);

-- Users can delete their own signals
CREATE POLICY "Users can delete their own safety signals"
ON public.safety_signals FOR DELETE
USING (auth.uid() = user_id);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.safety_signals;

-- Add trigger for updated_at
CREATE TRIGGER update_safety_signals_updated_at
BEFORE UPDATE ON public.safety_signals
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
