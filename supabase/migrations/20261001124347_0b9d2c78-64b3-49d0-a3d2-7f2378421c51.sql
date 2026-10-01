ALTER TABLE public.credit_wallets ADD COLUMN IF NOT EXISTS daily_balance INTEGER NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.handle_new_user_wallet()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _daily INTEGER := 5;
BEGIN
  SELECT COALESCE((value->>'credits')::INTEGER, 5) INTO _daily
  FROM public.platform_settings WHERE key = 'daily_credit_amount';
  INSERT INTO public.credit_wallets (user_id, balance, daily_balance, last_daily_reset)
  VALUES (NEW.id, 0, GREATEST(_daily, 0), CURRENT_DATE)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.refresh_daily_credits()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid UUID := auth.uid();
  _daily INTEGER := 5;
  _wallet public.credit_wallets%ROWTYPE;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Please sign in.'; END IF;
  SELECT COALESCE((value->>'credits')::INTEGER, 5) INTO _daily
  FROM public.platform_settings WHERE key = 'daily_credit_amount';
  _daily := GREATEST(COALESCE(_daily, 5), 0);
  INSERT INTO public.credit_wallets (user_id, balance, daily_balance, last_daily_reset)
  VALUES (_uid, 0, _daily, CURRENT_DATE)
  ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO _wallet FROM public.credit_wallets WHERE user_id = _uid FOR UPDATE;
  IF _wallet.last_daily_reset IS DISTINCT FROM CURRENT_DATE THEN
    UPDATE public.credit_wallets
    SET daily_balance = _daily, last_daily_reset = CURRENT_DATE, updated_at = now()
    WHERE user_id = _uid RETURNING * INTO _wallet;
  END IF;
  RETURN jsonb_build_object('daily_balance', _wallet.daily_balance, 'funded_balance', _wallet.balance,
    'total_balance', _wallet.balance + _wallet.daily_balance, 'last_daily_reset', _wallet.last_daily_reset);
END;
$$;

CREATE OR REPLACE FUNCTION public.spend_credits(_amount INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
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
  SELECT COALESCE((value->>'credits')::INTEGER, 5) INTO _daily
  FROM public.platform_settings WHERE key = 'daily_credit_amount';
  _daily := GREATEST(COALESCE(_daily, 5), 0);
  INSERT INTO public.credit_wallets (user_id, balance, daily_balance, last_daily_reset)
  VALUES (_uid, 0, _daily, CURRENT_DATE)
  ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO _wallet FROM public.credit_wallets WHERE user_id = _uid FOR UPDATE;
  IF _wallet.last_daily_reset IS DISTINCT FROM CURRENT_DATE THEN
    UPDATE public.credit_wallets SET daily_balance = _daily, last_daily_reset = CURRENT_DATE
    WHERE user_id = _uid RETURNING * INTO _wallet;
  END IF;
  IF _wallet.daily_balance + _wallet.balance < _amount THEN RAISE EXCEPTION 'Insufficient credits.'; END IF;
  _from_daily := LEAST(_wallet.daily_balance, _amount);
  _from_funded := _amount - _from_daily;
  UPDATE public.credit_wallets
  SET daily_balance = daily_balance - _from_daily,
      balance = balance - _from_funded,
      updated_at = now()
  WHERE user_id = _uid;
  RETURN jsonb_build_object('ok', true, 'daily_balance', _wallet.daily_balance - _from_daily,
    'funded_balance', _wallet.balance - _from_funded,
    'total_balance', _wallet.daily_balance + _wallet.balance - _amount);
END;
$$;

CREATE OR REPLACE FUNCTION public.transfer_credits(_recipient_identifier TEXT, _amount INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _sender UUID := auth.uid();
  _receiver UUID;
  _recipient_name TEXT;
  _sender_balance INTEGER;
  _receiver_balance INTEGER;
  _identifier TEXT := lower(trim(_recipient_identifier));
  _wallet_id UUID;
  _match_count INTEGER;
  _wallet RECORD;
BEGIN
  IF _sender IS NULL THEN RAISE EXCEPTION 'Please sign in.'; END IF;
  IF _amount IS NULL OR _amount < 1 THEN RAISE EXCEPTION 'Enter a valid credit amount.'; END IF;
  IF _identifier IS NULL OR length(_identifier) < 3 OR length(_identifier) > 320 THEN RAISE EXCEPTION 'Enter a recipient email, name, or wallet ID.'; END IF;
  BEGIN _wallet_id := _recipient_identifier::UUID;
  EXCEPTION WHEN invalid_text_representation THEN _wallet_id := NULL; END;
  IF _wallet_id IS NOT NULL THEN
    SELECT user_id INTO _receiver FROM public.credit_wallets WHERE user_id = _wallet_id;
  END IF;
  IF _receiver IS NULL THEN
    SELECT COUNT(*) INTO _match_count
    FROM auth.users au LEFT JOIN public.profiles p ON p.user_id = au.id
    WHERE lower(au.email) = _identifier OR lower(COALESCE(p.display_name, '')) = _identifier;
    IF _match_count = 0 THEN RAISE EXCEPTION 'Recipient not found. Check the email, name, or wallet ID.'; END IF;
    IF _match_count > 1 THEN RAISE EXCEPTION 'That name matches more than one user. Use their email or wallet ID.'; END IF;
    SELECT au.id INTO _receiver FROM auth.users au LEFT JOIN public.profiles p ON p.user_id = au.id
    WHERE lower(au.email) = _identifier OR lower(COALESCE(p.display_name, '')) = _identifier LIMIT 1;
  END IF;
  IF _receiver IS NULL THEN RAISE EXCEPTION 'Recipient wallet was not found.'; END IF;
  IF _receiver = _sender THEN RAISE EXCEPTION 'You cannot transfer credits to yourself.'; END IF;
  FOR _wallet IN SELECT user_id FROM public.credit_wallets WHERE user_id IN (_sender, _receiver) ORDER BY user_id FOR UPDATE LOOP NULL; END LOOP;
  SELECT balance INTO _sender_balance FROM public.credit_wallets WHERE user_id = _sender;
  IF _sender_balance IS NULL OR _sender_balance < _amount THEN RAISE EXCEPTION 'Insufficient funded credits. Daily free credits cannot be transferred.'; END IF;
  SELECT balance INTO _receiver_balance FROM public.credit_wallets WHERE user_id = _receiver;
  IF _receiver_balance IS NULL THEN RAISE EXCEPTION 'Recipient wallet was not found.'; END IF;
  UPDATE public.credit_wallets SET balance = balance - _amount, updated_at = now() WHERE user_id = _sender;
  UPDATE public.credit_wallets SET balance = balance + _amount, updated_at = now() WHERE user_id = _receiver;
  SELECT COALESCE(display_name, 'A HustlePro user') INTO _recipient_name FROM public.profiles WHERE user_id = _receiver;
  INSERT INTO public.chat_messages (sender_id, receiver_id, message)
  VALUES (_sender, _receiver, 'You received ' || _amount || ' credit' || CASE WHEN _amount > 1 THEN 's' ELSE '' END || ' from another HustlePro user.');
  RETURN jsonb_build_object('ok', true, 'amount', _amount, 'receiver', _receiver, 'recipient_name', COALESCE(_recipient_name, 'HustlePro user'));
END;
$$;

REVOKE ALL ON FUNCTION public.refresh_daily_credits() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.refresh_daily_credits() TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.spend_credits(INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.spend_credits(INTEGER) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.transfer_credits(TEXT, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transfer_credits(TEXT, INTEGER) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.send_community_tip(_post_id UUID, _amount INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _tipper UUID := auth.uid();
  _receiver UUID;
  _amount_daily INTEGER;
  _amount_funded INTEGER;
  _tipper_name TEXT;
  _wallet public.credit_wallets%ROWTYPE;
  _daily INTEGER := 5;
BEGIN
  IF _tipper IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _amount IS NULL OR _amount < 1 THEN RAISE EXCEPTION 'Invalid amount'; END IF;
  SELECT user_id INTO _receiver FROM public.community_posts WHERE id = _post_id;
  IF _receiver IS NULL THEN RAISE EXCEPTION 'Post not found'; END IF;
  IF _receiver = _tipper THEN RAISE EXCEPTION 'You cannot tip yourself'; END IF;
  SELECT COALESCE((value->>'credits')::INTEGER, 5) INTO _daily FROM public.platform_settings WHERE key = 'daily_credit_amount';
  _daily := GREATEST(COALESCE(_daily, 5), 0);
  INSERT INTO public.credit_wallets (user_id, balance, daily_balance, last_daily_reset) VALUES (_tipper, 0, _daily, CURRENT_DATE) ON CONFLICT (user_id) DO NOTHING;
  INSERT INTO public.credit_wallets (user_id, balance, daily_balance, last_daily_reset) VALUES (_receiver, 0, 0, CURRENT_DATE) ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO _wallet FROM public.credit_wallets WHERE user_id = _tipper FOR UPDATE;
  IF _wallet.last_daily_reset IS DISTINCT FROM CURRENT_DATE THEN
    UPDATE public.credit_wallets SET daily_balance = _daily, last_daily_reset = CURRENT_DATE WHERE user_id = _tipper RETURNING * INTO _wallet;
  END IF;
  IF _wallet.balance + _wallet.daily_balance < _amount THEN RAISE EXCEPTION 'Insufficient credits'; END IF;
  _amount_daily := LEAST(_wallet.daily_balance, _amount);
  _amount_funded := _amount - _amount_daily;
  UPDATE public.credit_wallets SET daily_balance = daily_balance - _amount_daily, balance = balance - _amount_funded, updated_at = now() WHERE user_id = _tipper;
  UPDATE public.credit_wallets SET balance = balance + _amount, updated_at = now() WHERE user_id = _receiver;
  INSERT INTO public.community_tips (post_id, tipper_id, receiver_id, amount) VALUES (_post_id, _tipper, _receiver, _amount);
  UPDATE public.community_posts SET tips_received = tips_received + _amount WHERE id = _post_id;
  SELECT COALESCE(display_name, 'A community member') INTO _tipper_name FROM public.profiles WHERE user_id = _tipper;
  INSERT INTO public.chat_messages (sender_id, receiver_id, message) VALUES (_tipper, _receiver, COALESCE(_tipper_name, 'A community member') || ' tipped you ' || _amount || ' credit' || CASE WHEN _amount > 1 THEN 's' ELSE '' END || ' for your community post. The credits are now in your wallet.');
  RETURN jsonb_build_object('ok', true, 'amount', _amount, 'receiver', _receiver);
END;
$$;

REVOKE ALL ON FUNCTION public.send_community_tip(UUID, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_community_tip(UUID, INTEGER) TO authenticated, service_role;