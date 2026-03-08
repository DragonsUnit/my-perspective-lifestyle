
-- Video call sessions for WebRTC signaling
CREATE TABLE public.video_call_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  caller_id uuid NOT NULL,
  callee_id uuid NOT NULL,
  assignment_id uuid REFERENCES public.delivery_assignments(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'ringing',
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.video_call_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can view their calls"
  ON public.video_call_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = caller_id OR auth.uid() = callee_id);

CREATE POLICY "Authenticated users can create calls"
  ON public.video_call_sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = caller_id);

CREATE POLICY "Participants can update their calls"
  ON public.video_call_sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() = caller_id OR auth.uid() = callee_id);

-- Signaling messages for WebRTC (offer, answer, ICE candidates)
CREATE TABLE public.video_call_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.video_call_sessions(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  signal_type text NOT NULL,
  signal_data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.video_call_signals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can view signals"
  ON public.video_call_signals FOR SELECT
  TO authenticated
  USING (session_id IN (
    SELECT id FROM public.video_call_sessions
    WHERE caller_id = auth.uid() OR callee_id = auth.uid()
  ));

CREATE POLICY "Participants can insert signals"
  ON public.video_call_signals FOR INSERT
  TO authenticated
  WITH CHECK (session_id IN (
    SELECT id FROM public.video_call_sessions
    WHERE caller_id = auth.uid() OR callee_id = auth.uid()
  ));

-- Enable realtime for signaling
ALTER PUBLICATION supabase_realtime ADD TABLE public.video_call_signals;
ALTER PUBLICATION supabase_realtime ADD TABLE public.video_call_sessions;
