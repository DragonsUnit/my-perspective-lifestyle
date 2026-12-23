CREATE TABLE public.support_ticket_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  author_id uuid NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.support_ticket_messages TO authenticated;
GRANT ALL ON public.support_ticket_messages TO service_role;

ALTER TABLE public.support_ticket_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Ticket participants view replies"
ON public.support_ticket_messages
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.support_tickets AS ticket
    WHERE ticket.id = support_ticket_messages.ticket_id
      AND (
        ticket.user_id = (select auth.uid())
        OR (select public.has_role((select auth.uid()), 'admin'))
      )
  )
);

CREATE POLICY "Ticket participants add replies"
ON public.support_ticket_messages
FOR INSERT
TO authenticated
WITH CHECK (
  author_id = (select auth.uid())
  AND char_length(btrim(body)) BETWEEN 1 AND 5000
  AND EXISTS (
    SELECT 1
    FROM public.support_tickets AS ticket
    WHERE ticket.id = support_ticket_messages.ticket_id
      AND (
        (select public.has_role((select auth.uid()), 'admin'))
        OR (
          ticket.user_id = (select auth.uid())
          AND ticket.status <> 'closed'
        )
      )
  )
);

CREATE INDEX support_ticket_messages_ticket_created_idx
ON public.support_ticket_messages (ticket_id, created_at, id);

CREATE INDEX support_ticket_messages_author_idx
ON public.support_ticket_messages (author_id);

CREATE INDEX IF NOT EXISTS support_tickets_user_created_idx
ON public.support_tickets (user_id, created_at DESC, id);

CREATE INDEX IF NOT EXISTS support_tickets_status_created_idx
ON public.support_tickets (status, created_at DESC, id);