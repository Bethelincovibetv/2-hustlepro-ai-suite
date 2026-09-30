DROP FUNCTION IF EXISTS public.transfer_credits(TEXT, INTEGER);

CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.transfer_credits(_sender UUID, _recipient_identifier TEXT, _amount INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
DECLARE
  _receiver UUID;
  _recipient_name TEXT;
  _sender_balance INTEGER;
  _receiver_balance INTEGER;
  _identifier TEXT := lower(trim(_recipient_identifier));
  _wallet_id UUID;
  _match_count INTEGER;
  _wallet RECORD;
BEGIN
  IF _sender IS NULL THEN RAISE EXCEPTION 'Sender is required.'; END IF;
  IF _amount IS NULL OR _amount < 1 THEN RAISE EXCEPTION 'Enter a valid credit amount.'; END IF;
  IF _identifier IS NULL OR length(_identifier) < 3 OR length(_identifier) > 320 THEN RAISE EXCEPTION 'Enter a recipient email, name, or wallet ID.'; END IF;

  BEGIN
    _wallet_id := _recipient_identifier::UUID;
  EXCEPTION WHEN invalid_text_representation THEN
    _wallet_id := NULL;
  END;

  IF _wallet_id IS NOT NULL THEN
    SELECT user_id INTO _receiver FROM public.credit_wallets WHERE user_id = _wallet_id;
  END IF;

  IF _receiver IS NULL THEN
    SELECT COUNT(*) INTO _match_count
    FROM auth.users au
    LEFT JOIN public.profiles p ON p.user_id = au.id
    WHERE lower(au.email) = _identifier OR lower(COALESCE(p.display_name, '')) = _identifier;

    IF _match_count = 0 THEN RAISE EXCEPTION 'Recipient not found. Check the email, name, or wallet ID.'; END IF;
    IF _match_count > 1 THEN RAISE EXCEPTION 'That name matches more than one user. Use their email or wallet ID.'; END IF;

    SELECT au.id INTO _receiver
    FROM auth.users au
    LEFT JOIN public.profiles p ON p.user_id = au.id
    WHERE lower(au.email) = _identifier OR lower(COALESCE(p.display_name, '')) = _identifier
    LIMIT 1;
  END IF;

  IF _receiver IS NULL THEN RAISE EXCEPTION 'Recipient wallet was not found.'; END IF;
  IF _receiver = _sender THEN RAISE EXCEPTION 'You cannot transfer credits to yourself.'; END IF;

  FOR _wallet IN
    SELECT user_id FROM public.credit_wallets
    WHERE user_id IN (_sender, _receiver)
    ORDER BY user_id
    FOR UPDATE
  LOOP
    NULL;
  END LOOP;

  SELECT balance INTO _sender_balance FROM public.credit_wallets WHERE user_id = _sender;
  IF _sender_balance IS NULL OR _sender_balance < _amount THEN RAISE EXCEPTION 'Insufficient credits.'; END IF;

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

REVOKE ALL ON FUNCTION private.transfer_credits(UUID, TEXT, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.transfer_credits(UUID, TEXT, INTEGER) FROM anon;
REVOKE ALL ON FUNCTION private.transfer_credits(UUID, TEXT, INTEGER) FROM authenticated;
GRANT EXECUTE ON FUNCTION private.transfer_credits(UUID, TEXT, INTEGER) TO service_role;