-- 1. Add referral columns to profiles
ALTER TABLE public.profiles ADD COLUMN referral_code TEXT UNIQUE;
ALTER TABLE public.profiles ADD COLUMN referred_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 2. Create Wallets Table
CREATE TABLE public.wallets (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  balance NUMERIC NOT NULL DEFAULT 0.00,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Create Wallet Transactions Table
CREATE TYPE public.wallet_tx_type AS ENUM ('referral_bonus', 'withdrawal', 'subscription_credit');
CREATE TYPE public.wallet_tx_status AS ENUM ('pending', 'completed', 'failed');

CREATE TABLE public.wallet_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id UUID NOT NULL REFERENCES public.wallets(user_id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  type public.wallet_tx_type NOT NULL,
  status public.wallet_tx_status NOT NULL DEFAULT 'pending',
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Create Withdrawals Table
CREATE TYPE public.withdrawal_method AS ENUM ('bank_account', 'crypto');

CREATE TABLE public.withdrawals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  method public.withdrawal_method NOT NULL,
  payout_details JSONB NOT NULL,
  status public.wallet_tx_status NOT NULL DEFAULT 'pending',
  transaction_id UUID REFERENCES public.wallet_transactions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Enable RLS
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own wallet" ON public.wallets
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY "Users can view own transactions" ON public.wallet_transactions
  FOR SELECT TO authenticated USING (wallet_id = auth.uid());

CREATE POLICY "Users can view own withdrawals" ON public.withdrawals
  FOR SELECT TO authenticated USING (user_id = auth.uid());
  
CREATE POLICY "Users can insert own withdrawals" ON public.withdrawals
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- 6. Modify the existing handle_new_user to handle referrals and wallet creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  generated_code TEXT;
  referrer_id UUID := NULL;
BEGIN
  generated_code := encode(gen_random_bytes(4), 'hex');
  
  -- Check if referred_by_code was passed in metadata
  IF NEW.raw_user_meta_data->>'referred_by_code' IS NOT NULL THEN
    SELECT id INTO referrer_id FROM public.profiles WHERE referral_code = NEW.raw_user_meta_data->>'referred_by_code';
  END IF;

  INSERT INTO public.profiles (id, email, full_name, referral_code, referred_by)
  VALUES (
    NEW.id, 
    NEW.email, 
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    generated_code,
    referrer_id
  );
  
  -- Create Wallet
  INSERT INTO public.wallets (user_id, balance) VALUES (NEW.id, 0.00);

  RETURN NEW;
END;
$$;

-- 7. Backfill existing profiles and wallets
DO $$
DECLARE
  prof RECORD;
BEGIN
  FOR prof IN SELECT id FROM public.profiles WHERE referral_code IS NULL LOOP
    UPDATE public.profiles SET referral_code = encode(gen_random_bytes(4), 'hex') WHERE id = prof.id;
    INSERT INTO public.wallets (user_id, balance) VALUES (prof.id, 0.00) ON CONFLICT DO NOTHING;
  END LOOP;
END;
$$;

-- 8. RPC to request withdrawal securely
CREATE OR REPLACE FUNCTION public.request_withdrawal(
  p_amount NUMERIC,
  p_method TEXT, -- 'bank_account' | 'crypto'
  p_details JSONB
)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_current_balance NUMERIC;
  v_tx_id UUID;
  v_withdrawal_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Lock wallet to prevent race conditions
  SELECT balance INTO v_current_balance FROM public.wallets WHERE user_id = v_user_id FOR UPDATE;
  
  IF v_current_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;

  -- Deduct balance
  UPDATE public.wallets SET balance = balance - p_amount WHERE user_id = v_user_id;

  -- Create Transaction
  INSERT INTO public.wallet_transactions (wallet_id, amount, type, status)
  VALUES (v_user_id, -p_amount, 'withdrawal', 'pending')
  RETURNING id INTO v_tx_id;

  -- Create Withdrawal Record
  INSERT INTO public.withdrawals (user_id, amount, method, payout_details, status, transaction_id)
  VALUES (v_user_id, p_amount, p_method::public.withdrawal_method, p_details, 'pending', v_tx_id)
  RETURNING id INTO v_withdrawal_id;

  RETURN v_withdrawal_id;
END;
$$;

-- 9. RPC to process referral bonus (called when subscription is paid)
-- Since subscription isn't fully implemented, we'll provide the helper
CREATE OR REPLACE FUNCTION public.process_referral_bonus(
  p_new_user_id UUID,
  p_subscription_amount NUMERIC
)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_referrer_id UUID;
  v_bonus NUMERIC;
BEGIN
  -- 20% commission
  v_bonus := p_subscription_amount * 0.20;

  SELECT referred_by INTO v_referrer_id FROM public.profiles WHERE id = p_new_user_id;
  
  IF v_referrer_id IS NOT NULL THEN
    -- Credit wallet
    UPDATE public.wallets SET balance = balance + v_bonus WHERE user_id = v_referrer_id;
    
    -- Record Transaction
    INSERT INTO public.wallet_transactions (wallet_id, amount, type, status, metadata)
    VALUES (
      v_referrer_id, 
      v_bonus, 
      'referral_bonus', 
      'completed', 
      jsonb_build_object('referred_user_id', p_new_user_id, 'subscription_amount', p_subscription_amount)
    );
  END IF;
END;
$$;
