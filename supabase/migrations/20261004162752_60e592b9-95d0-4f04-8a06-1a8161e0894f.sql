CREATE OR REPLACE FUNCTION public.refresh_daily_credits()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  _uid UUID := auth.uid();
  _daily INTEGER := 5;
  _wallet public.credit_wallets%ROWTYPE;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Please sign in.'; END IF;
  SELECT COALESCE((value->>'credits')::INTEGER, 5) INTO _daily FROM public.platform_settings WHERE key = 'daily_credit_amount';
  _daily := GREATEST(COALESCE(_daily, 5), 0);
  INSERT INTO public.credit_wallets (user_id, balance, daily_balance, last_daily_reset) VALUES (_uid, 0, _daily, CURRENT_DATE) ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO _wallet FROM public.credit_wallets WHERE user_id = _uid FOR UPDATE;
  IF _wallet.last_daily_reset IS DISTINCT FROM CURRENT_DATE THEN
    UPDATE public.credit_wallets SET daily_balance = _daily, last_daily_reset = CURRENT_DATE, updated_at = now() WHERE user_id = _uid RETURNING * INTO _wallet;
  END IF;
  RETURN jsonb_build_object('daily_balance', _wallet.daily_balance, 'funded_balance', _wallet.balance, 'total_balance', _wallet.balance + _wallet.daily_balance, 'last_daily_reset', _wallet.last_daily_reset);
END;
$$;

CREATE OR REPLACE FUNCTION public.spend_credits(_amount INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  _uid UUID := auth.uid();
  _daily INTEGER := 5;
  _wallet public.credit_wallets%ROWTYPE;
  _from_daily INTEGER;
  _from_funded INTEGER;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Please sign in.'; END IF;
  IF _amount IS NULL OR _amount < 1 THEN RAISE EXCEPTION 'Enter a valid credit amount.'; END IF;
  SELECT COALESCE((value->>'credits')::INTEGER, 5) INTO _daily FROM public.platform_settings WHERE key = 'daily_credit_amount';
  _daily := GREATEST(COALESCE(_daily, 5), 0);
  INSERT INTO public.credit_wallets (user_id, balance, daily_balance, last_daily_reset) VALUES (_uid, 0, _daily, CURRENT_DATE) ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO _wallet FROM public.credit_wallets WHERE user_id = _uid FOR UPDATE;
  IF _wallet.last_daily_reset IS DISTINCT FROM CURRENT_DATE THEN
    UPDATE public.credit_wallets SET daily_balance = _daily, last_daily_reset = CURRENT_DATE WHERE user_id = _uid RETURNING * INTO _wallet;
  END IF;
  IF _wallet.daily_balance + _wallet.balance < _amount THEN RAISE EXCEPTION 'Insufficient credits.'; END IF;
  _from_daily := LEAST(_wallet.daily_balance, _amount);
  _from_funded := _amount - _from_daily;
  UPDATE public.credit_wallets SET daily_balance = daily_balance - _from_daily, balance = balance - _from_funded, updated_at = now() WHERE user_id = _uid;
  RETURN jsonb_build_object('ok', true, 'daily_balance', _wallet.daily_balance - _from_daily, 'funded_balance', _wallet.balance - _from_funded, 'total_balance', _wallet.daily_balance + _wallet.balance - _amount);
END;
$$;

REVOKE ALL ON FUNCTION public.refresh_daily_credits() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.refresh_daily_credits() TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.spend_credits(INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.spend_credits(INTEGER) TO authenticated, service_role;
DROP FUNCTION IF EXISTS public.transfer_credits(TEXT, INTEGER);