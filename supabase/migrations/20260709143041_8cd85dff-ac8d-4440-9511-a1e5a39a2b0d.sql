ALTER TABLE public.bookings 
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS customer_phone text,
  ADD COLUMN IF NOT EXISTS cancellation_policy jsonb DEFAULT '{"free_until_hours":48,"partial_refund_until_hours":24,"partial_refund_percent":50,"non_refundable_after_hours":0}'::jsonb;