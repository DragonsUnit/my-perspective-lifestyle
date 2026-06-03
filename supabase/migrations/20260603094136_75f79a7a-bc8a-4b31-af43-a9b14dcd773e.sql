
-- ============ REWARDS SYSTEM ============

CREATE TABLE public.user_points (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  balance INTEGER NOT NULL DEFAULT 0,
  lifetime_earned INTEGER NOT NULL DEFAULT 0,
  lifetime_redeemed INTEGER NOT NULL DEFAULT 0,
  tier TEXT NOT NULL DEFAULT 'bronze',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.user_points TO authenticated;
GRANT ALL ON public.user_points TO service_role;
ALTER TABLE public.user_points ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own wallet" ON public.user_points
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins view all wallets" ON public.user_points
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.point_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  amount INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('earn','redeem','adjust')),
  reason TEXT NOT NULL,
  reference_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.point_transactions TO authenticated;
GRANT ALL ON public.point_transactions TO service_role;
ALTER TABLE public.point_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own tx" ON public.point_transactions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins view all tx" ON public.point_transactions
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.rewards_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  cost_points INTEGER NOT NULL CHECK (cost_points > 0),
  category TEXT NOT NULL DEFAULT 'perk',
  image_url TEXT,
  stock INTEGER,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.rewards_catalog TO anon;
GRANT SELECT ON public.rewards_catalog TO authenticated;
GRANT ALL ON public.rewards_catalog TO service_role;
ALTER TABLE public.rewards_catalog ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Catalog public read" ON public.rewards_catalog
  FOR SELECT USING (active = true OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage catalog" ON public.rewards_catalog
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.reward_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  reward_id UUID NOT NULL REFERENCES public.rewards_catalog(id) ON DELETE RESTRICT,
  cost_points INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','fulfilled','cancelled')),
  redemption_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.reward_redemptions TO authenticated;
GRANT ALL ON public.reward_redemptions TO service_role;
ALTER TABLE public.reward_redemptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own redemptions" ON public.reward_redemptions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users create own redemptions" ON public.reward_redemptions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins manage redemptions" ON public.reward_redemptions
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Atomic redeem function (server-authoritative point deduction)
CREATE OR REPLACE FUNCTION public.redeem_reward(_reward_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid UUID := auth.uid();
  _cost INTEGER;
  _bal INTEGER;
  _stock INTEGER;
  _active BOOLEAN;
  _redemption_id UUID;
  _code TEXT;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;

  SELECT cost_points, stock, active INTO _cost, _stock, _active
  FROM public.rewards_catalog WHERE id = _reward_id FOR UPDATE;
  IF NOT FOUND OR NOT _active THEN RAISE EXCEPTION 'Reward unavailable'; END IF;
  IF _stock IS NOT NULL AND _stock <= 0 THEN RAISE EXCEPTION 'Out of stock'; END IF;

  INSERT INTO public.user_points (user_id) VALUES (_uid)
    ON CONFLICT (user_id) DO NOTHING;
  SELECT balance INTO _bal FROM public.user_points WHERE user_id = _uid FOR UPDATE;
  IF _bal < _cost THEN RAISE EXCEPTION 'Insufficient points'; END IF;

  _code := 'RW-' || upper(substring(gen_random_uuid()::text, 1, 8));

  UPDATE public.user_points
    SET balance = balance - _cost,
        lifetime_redeemed = lifetime_redeemed + _cost,
        updated_at = now()
    WHERE user_id = _uid;

  IF _stock IS NOT NULL THEN
    UPDATE public.rewards_catalog SET stock = stock - 1 WHERE id = _reward_id;
  END IF;

  INSERT INTO public.reward_redemptions (user_id, reward_id, cost_points, redemption_code)
    VALUES (_uid, _reward_id, _cost, _code) RETURNING id INTO _redemption_id;

  INSERT INTO public.point_transactions (user_id, amount, kind, reason, reference_id)
    VALUES (_uid, -_cost, 'redeem', 'Reward redemption', _redemption_id::text);

  RETURN _redemption_id;
END;
$$;

-- Award points helper (callable by authenticated via RLS-bypassing definer; gated by reason whitelist)
CREATE OR REPLACE FUNCTION public.award_points(_amount INTEGER, _reason TEXT, _reference TEXT DEFAULT NULL)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _uid UUID := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _amount <= 0 OR _amount > 500 THEN RAISE EXCEPTION 'Invalid amount'; END IF;
  IF _reason NOT IN ('daily_checkin','eco_action','share','profile_complete') THEN
    RAISE EXCEPTION 'Reason not allowed';
  END IF;

  -- Daily check-in: at most once per UTC day
  IF _reason = 'daily_checkin' THEN
    IF EXISTS (
      SELECT 1 FROM public.point_transactions
      WHERE user_id = _uid AND reason = 'daily_checkin'
        AND created_at::date = (now() AT TIME ZONE 'UTC')::date
    ) THEN
      RAISE EXCEPTION 'Already checked in today';
    END IF;
  END IF;

  INSERT INTO public.user_points (user_id, balance, lifetime_earned)
    VALUES (_uid, _amount, _amount)
    ON CONFLICT (user_id) DO UPDATE
      SET balance = public.user_points.balance + _amount,
          lifetime_earned = public.user_points.lifetime_earned + _amount,
          updated_at = now();

  INSERT INTO public.point_transactions (user_id, amount, kind, reason, reference_id)
    VALUES (_uid, _amount, 'earn', _reason, _reference);
END;
$$;

CREATE TRIGGER trg_user_points_updated BEFORE UPDATE ON public.user_points
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_rewards_catalog_updated BEFORE UPDATE ON public.rewards_catalog
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_reward_redemptions_updated BEFORE UPDATE ON public.reward_redemptions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed catalog
INSERT INTO public.rewards_catalog (title, description, cost_points, category) VALUES
  ('5% off next hotel booking', 'Apply at checkout for any hotel stay', 500, 'discount'),
  ('Free airport lounge pass', 'One-time access to partner lounges', 1500, 'travel'),
  ('Premium soundscape pack', 'Unlock the curated calm collection', 300, 'perk'),
  ('AR city tour voucher', 'One free AR-guided neighborhood walk', 800, 'experience'),
  ('Priority ride upgrade', 'Skip the queue on your next ride', 200, 'travel'),
  ('Plant a tree in your name', 'We plant 1 tree via our eco partner', 400, 'eco');

-- ============ ADMIN ACCOUNT SEED ============
DO $$
DECLARE _admin_id UUID;
BEGIN
  SELECT id INTO _admin_id FROM auth.users WHERE email = 'admin@aero.local';
  IF _admin_id IS NULL THEN
    _admin_id := gen_random_uuid();
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000', _admin_id, 'authenticated', 'authenticated',
      'admin@aero.local', crypt('123455678', gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Platform Admin"}'::jsonb,
      now(), now(), '', '', '', ''
    );
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (gen_random_uuid(), _admin_id,
      jsonb_build_object('sub', _admin_id::text, 'email', 'admin@aero.local'),
      'email', _admin_id::text, now(), now(), now());
  END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (_admin_id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
END $$;
