-- Direct conversations between two users (pair stored canonically: user_a < user_b)
CREATE TABLE public.direct_conversations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_a UUID NOT NULL,
  user_b UUID NOT NULL,
  last_message TEXT,
  last_message_at TIMESTAMPTZ,
  last_sender_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT direct_conversations_pair_unique UNIQUE (user_a, user_b),
  CONSTRAINT direct_conversations_pair_order CHECK (user_a < user_b)
);

CREATE INDEX idx_direct_conversations_user_a ON public.direct_conversations(user_a);
CREATE INDEX idx_direct_conversations_user_b ON public.direct_conversations(user_b);
CREATE INDEX idx_direct_conversations_last_msg ON public.direct_conversations(last_message_at DESC);

ALTER TABLE public.direct_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can view their conversations"
ON public.direct_conversations FOR SELECT
USING (auth.uid() = user_a OR auth.uid() = user_b);

CREATE POLICY "Authenticated users can create conversations they belong to"
ON public.direct_conversations FOR INSERT
WITH CHECK (auth.uid() = user_a OR auth.uid() = user_b);

CREATE POLICY "Participants can update their conversations"
ON public.direct_conversations FOR UPDATE
USING (auth.uid() = user_a OR auth.uid() = user_b);

-- Messages
CREATE TABLE public.direct_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES public.direct_conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL,
  receiver_id UUID NOT NULL,
  content TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_direct_messages_conversation ON public.direct_messages(conversation_id, created_at);
CREATE INDEX idx_direct_messages_receiver_unread ON public.direct_messages(receiver_id) WHERE is_read = false;

ALTER TABLE public.direct_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can view messages in their conversations"
ON public.direct_messages FOR SELECT
USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Senders can insert their own messages"
ON public.direct_messages FOR INSERT
WITH CHECK (
  auth.uid() = sender_id
  AND EXISTS (
    SELECT 1 FROM public.direct_conversations c
    WHERE c.id = conversation_id
      AND (c.user_a = auth.uid() OR c.user_b = auth.uid())
      AND (c.user_a = receiver_id OR c.user_b = receiver_id)
      AND receiver_id <> auth.uid()
  )
);

CREATE POLICY "Receivers can mark messages as read"
ON public.direct_messages FOR UPDATE
USING (auth.uid() = receiver_id);

-- Trigger: keep conversation last_message in sync
CREATE OR REPLACE FUNCTION public.update_direct_conversation_on_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.direct_conversations
  SET last_message = NEW.content,
      last_message_at = NEW.created_at,
      last_sender_id = NEW.sender_id,
      updated_at = now()
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_direct_messages_update_conversation
AFTER INSERT ON public.direct_messages
FOR EACH ROW EXECUTE FUNCTION public.update_direct_conversation_on_message();

CREATE TRIGGER trg_direct_conversations_updated_at
BEFORE UPDATE ON public.direct_conversations
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Helper to get-or-create a 1:1 conversation, callable by either participant
CREATE OR REPLACE FUNCTION public.get_or_create_direct_conversation(_other_user UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _me UUID := auth.uid();
  _a UUID;
  _b UUID;
  _id UUID;
BEGIN
  IF _me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF _other_user = _me THEN
    RAISE EXCEPTION 'Cannot create a conversation with yourself';
  END IF;

  IF _me < _other_user THEN
    _a := _me; _b := _other_user;
  ELSE
    _a := _other_user; _b := _me;
  END IF;

  SELECT id INTO _id FROM public.direct_conversations WHERE user_a = _a AND user_b = _b;
  IF _id IS NULL THEN
    INSERT INTO public.direct_conversations (user_a, user_b) VALUES (_a, _b) RETURNING id INTO _id;
  END IF;

  RETURN _id;
END;
$$;

-- Realtime
ALTER TABLE public.direct_messages REPLICA IDENTITY FULL;
ALTER TABLE public.direct_conversations REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.direct_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.direct_conversations;