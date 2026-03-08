
-- Food Restaurants (linked to business_profiles)
CREATE TABLE public.food_restaurants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id UUID REFERENCES public.business_profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  cuisine_type TEXT[] NOT NULL DEFAULT '{}',
  cover_image TEXT,
  logo_image TEXT,
  address TEXT,
  city TEXT,
  country TEXT,
  latitude NUMERIC,
  longitude NUMERIC,
  phone TEXT,
  opening_hours JSONB DEFAULT '{}',
  delivery_available BOOLEAN NOT NULL DEFAULT false,
  pickup_available BOOLEAN NOT NULL DEFAULT true,
  delivery_fee NUMERIC NOT NULL DEFAULT 0,
  delivery_radius_km NUMERIC DEFAULT 5,
  min_order_amount NUMERIC DEFAULT 0,
  avg_prep_time_minutes INTEGER DEFAULT 30,
  average_rating NUMERIC DEFAULT 0,
  total_reviews INTEGER NOT NULL DEFAULT 0,
  total_orders INTEGER NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_hidden_gem BOOLEAN NOT NULL DEFAULT false,
  tags TEXT[] DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.food_restaurants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active restaurants" ON public.food_restaurants
  FOR SELECT USING (status = 'active');

CREATE POLICY "Business owners can manage their restaurants" ON public.food_restaurants
  FOR ALL USING (EXISTS (SELECT 1 FROM business_profiles bp WHERE bp.id = food_restaurants.business_id AND bp.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM business_profiles bp WHERE bp.id = food_restaurants.business_id AND bp.user_id = auth.uid()));

-- Food Menu Categories
CREATE TABLE public.food_menu_categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID REFERENCES public.food_restaurants(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.food_menu_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active categories" ON public.food_menu_categories
  FOR SELECT USING (is_active = true);

CREATE POLICY "Business owners can manage categories" ON public.food_menu_categories
  FOR ALL USING (EXISTS (
    SELECT 1 FROM food_restaurants fr JOIN business_profiles bp ON bp.id = fr.business_id
    WHERE fr.id = food_menu_categories.restaurant_id AND bp.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM food_restaurants fr JOIN business_profiles bp ON bp.id = fr.business_id
    WHERE fr.id = food_menu_categories.restaurant_id AND bp.user_id = auth.uid()
  ));

-- Food Menu Items
CREATE TABLE public.food_menu_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID REFERENCES public.food_restaurants(id) ON DELETE CASCADE NOT NULL,
  category_id UUID REFERENCES public.food_menu_categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  image_url TEXT,
  is_available BOOLEAN NOT NULL DEFAULT true,
  is_popular BOOLEAN NOT NULL DEFAULT false,
  is_spicy BOOLEAN NOT NULL DEFAULT false,
  spice_level INTEGER DEFAULT 0,
  calories INTEGER,
  prep_time_minutes INTEGER,
  allergens TEXT[] DEFAULT '{}',
  dietary_tags TEXT[] DEFAULT '{}',
  mood_tags TEXT[] DEFAULT '{}',
  energy_level TEXT DEFAULT 'medium',
  sort_order INTEGER NOT NULL DEFAULT 0,
  total_orders INTEGER NOT NULL DEFAULT 0,
  average_rating NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.food_menu_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view available items" ON public.food_menu_items
  FOR SELECT USING (is_available = true);

CREATE POLICY "Business owners can manage menu items" ON public.food_menu_items
  FOR ALL USING (EXISTS (
    SELECT 1 FROM food_restaurants fr JOIN business_profiles bp ON bp.id = fr.business_id
    WHERE fr.id = food_menu_items.restaurant_id AND bp.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM food_restaurants fr JOIN business_profiles bp ON bp.id = fr.business_id
    WHERE fr.id = food_menu_items.restaurant_id AND bp.user_id = auth.uid()
  ));

-- Food Orders
CREATE TABLE public.food_orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  restaurant_id UUID REFERENCES public.food_restaurants(id) NOT NULL,
  order_number TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  order_type TEXT NOT NULL DEFAULT 'pickup',
  subtotal NUMERIC NOT NULL DEFAULT 0,
  delivery_fee NUMERIC NOT NULL DEFAULT 0,
  total NUMERIC NOT NULL DEFAULT 0,
  special_instructions TEXT,
  delivery_address TEXT,
  delivery_latitude NUMERIC,
  delivery_longitude NUMERIC,
  estimated_ready_at TIMESTAMPTZ,
  confirmed_at TIMESTAMPTZ,
  preparing_at TIMESTAMPTZ,
  ready_at TIMESTAMPTZ,
  picked_up_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT,
  mood_at_order TEXT,
  energy_at_order INTEGER,
  payment_status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.food_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own orders" ON public.food_orders
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create orders" ON public.food_orders
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Business owners can view restaurant orders" ON public.food_orders
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM food_restaurants fr JOIN business_profiles bp ON bp.id = fr.business_id
    WHERE fr.id = food_orders.restaurant_id AND bp.user_id = auth.uid()
  ));

CREATE POLICY "Business owners can update restaurant orders" ON public.food_orders
  FOR UPDATE USING (EXISTS (
    SELECT 1 FROM food_restaurants fr JOIN business_profiles bp ON bp.id = fr.business_id
    WHERE fr.id = food_orders.restaurant_id AND bp.user_id = auth.uid()
  ));

-- Food Order Items
CREATE TABLE public.food_order_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.food_orders(id) ON DELETE CASCADE NOT NULL,
  menu_item_id UUID REFERENCES public.food_menu_items(id) NOT NULL,
  item_name TEXT NOT NULL,
  item_price NUMERIC NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  subtotal NUMERIC NOT NULL,
  special_instructions TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.food_order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their order items" ON public.food_order_items
  FOR SELECT USING (EXISTS (SELECT 1 FROM food_orders fo WHERE fo.id = food_order_items.order_id AND fo.user_id = auth.uid()));

CREATE POLICY "Users can create order items" ON public.food_order_items
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM food_orders fo WHERE fo.id = food_order_items.order_id AND fo.user_id = auth.uid()));

CREATE POLICY "Business owners can view order items" ON public.food_order_items
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM food_orders fo JOIN food_restaurants fr ON fr.id = fo.restaurant_id JOIN business_profiles bp ON bp.id = fr.business_id
    WHERE fo.id = food_order_items.order_id AND bp.user_id = auth.uid()
  ));

-- Food Favorites
CREATE TABLE public.food_favorites (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  restaurant_id UUID REFERENCES public.food_restaurants(id) ON DELETE CASCADE,
  menu_item_id UUID REFERENCES public.food_menu_items(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, restaurant_id, menu_item_id)
);

ALTER TABLE public.food_favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their favorites" ON public.food_favorites
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Food Reviews
CREATE TABLE public.food_reviews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  restaurant_id UUID REFERENCES public.food_restaurants(id) ON DELETE CASCADE NOT NULL,
  order_id UUID REFERENCES public.food_orders(id) ON DELETE SET NULL,
  menu_item_id UUID REFERENCES public.food_menu_items(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title TEXT,
  content TEXT,
  images JSONB DEFAULT '[]',
  is_verified BOOLEAN NOT NULL DEFAULT false,
  helpful_count INTEGER NOT NULL DEFAULT 0,
  owner_reply TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.food_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view reviews" ON public.food_reviews
  FOR SELECT USING (true);

CREATE POLICY "Users can create reviews" ON public.food_reviews
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own reviews" ON public.food_reviews
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Business owners can reply to reviews" ON public.food_reviews
  FOR UPDATE USING (EXISTS (
    SELECT 1 FROM food_restaurants fr JOIN business_profiles bp ON bp.id = fr.business_id
    WHERE fr.id = food_reviews.restaurant_id AND bp.user_id = auth.uid()
  ));

-- Generate order number trigger
CREATE OR REPLACE FUNCTION public.generate_food_order_number()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  NEW.order_number := 'FO' || TO_CHAR(NOW(), 'YYMMDD') || '-' || UPPER(SUBSTRING(NEW.id::text, 1, 6));
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_food_order_number BEFORE INSERT ON public.food_orders
  FOR EACH ROW EXECUTE FUNCTION public.generate_food_order_number();

-- Enable realtime for food_orders
ALTER PUBLICATION supabase_realtime ADD TABLE public.food_orders;
