-- Create wishlist table for saving destinations
CREATE TABLE public.wishlist (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  destination_name TEXT NOT NULL,
  destination_image TEXT,
  rating NUMERIC DEFAULT 4.5,
  price_from NUMERIC DEFAULT 0,
  location TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.wishlist ENABLE ROW LEVEL SECURITY;

-- RLS policies for wishlist
CREATE POLICY "Users can view their own wishlist"
ON public.wishlist
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can add to their wishlist"
ON public.wishlist
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove from their wishlist"
ON public.wishlist
FOR DELETE
USING (auth.uid() = user_id);

-- Add unique constraint to prevent duplicates
ALTER TABLE public.wishlist ADD CONSTRAINT unique_user_destination UNIQUE (user_id, destination_name);