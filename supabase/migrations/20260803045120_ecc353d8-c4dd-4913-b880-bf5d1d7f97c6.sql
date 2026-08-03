CREATE TABLE public.collab_agreements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  collab_id UUID REFERENCES public.business_collaborations(id) ON DELETE CASCADE,
  proposer_id UUID NOT NULL,
  partner_id UUID NOT NULL,
  title TEXT NOT NULL,
  terms TEXT NOT NULL,
  deliverables TEXT,
  budget TEXT,
  timeline TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  proposer_signed_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  partner_signed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.collab_agreements TO authenticated;
GRANT ALL ON public.collab_agreements TO service_role;

ALTER TABLE public.collab_agreements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Parties can view their agreements" ON public.collab_agreements
FOR SELECT TO authenticated
USING (auth.uid() = proposer_id OR auth.uid() = partner_id);

CREATE POLICY "Proposer can create agreements" ON public.collab_agreements
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = proposer_id AND proposer_id <> partner_id);

CREATE POLICY "Parties can update their agreements" ON public.collab_agreements
FOR UPDATE TO authenticated
USING (auth.uid() = proposer_id OR auth.uid() = partner_id)
WITH CHECK (auth.uid() = proposer_id OR auth.uid() = partner_id);

CREATE POLICY "Proposer can delete pending agreements" ON public.collab_agreements
FOR DELETE TO authenticated
USING (auth.uid() = proposer_id AND status = 'pending');

CREATE TRIGGER update_collab_agreements_updated_at
BEFORE UPDATE ON public.collab_agreements
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.send_community_tip(_post_id UUID, _amount INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _tipper UUID := auth.uid();
  _receiver UUID;
  _tipper_balance INTEGER;
  _tipper_name TEXT;
BEGIN
  IF _tipper IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _amount IS NULL OR _amount < 1 THEN RAISE EXCEPTION 'Invalid amount'; END IF;

  SELECT user_id INTO _receiver FROM public.community_posts WHERE id = _post_id;
  IF _receiver IS NULL THEN RAISE EXCEPTION 'Post not found'; END IF;
  IF _receiver = _tipper THEN RAISE EXCEPTION 'You cannot tip yourself'; END IF;

  SELECT balance INTO _tipper_balance FROM public.credit_wallets WHERE user_id = _tipper FOR UPDATE;
  IF _tipper_balance IS NULL OR _tipper_balance < _amount THEN RAISE EXCEPTION 'Insufficient credits'; END IF;

  UPDATE public.credit_wallets SET balance = balance - _amount, updated_at = now() WHERE user_id = _tipper;

  INSERT INTO public.credit_wallets (user_id, balance)
  VALUES (_receiver, _amount)
  ON CONFLICT (user_id) DO UPDATE SET balance = public.credit_wallets.balance + _amount, updated_at = now();

  INSERT INTO public.community_tips (post_id, tipper_id, receiver_id, amount)
  VALUES (_post_id, _tipper, _receiver, _amount);

  UPDATE public.community_posts SET tips_received = tips_received + _amount WHERE id = _post_id;

  SELECT COALESCE(display_name, 'A community member') INTO _tipper_name FROM public.profiles WHERE user_id = _tipper;

  INSERT INTO public.chat_messages (sender_id, receiver_id, message)
  VALUES (_tipper, _receiver,
    COALESCE(_tipper_name, 'A community member') || ' tipped you ' || _amount || ' credit' ||
    CASE WHEN _amount > 1 THEN 's' ELSE '' END || ' for your community post. The credits are now in your wallet.');

  RETURN jsonb_build_object('ok', true, 'amount', _amount, 'receiver', _receiver);
END;
$$;