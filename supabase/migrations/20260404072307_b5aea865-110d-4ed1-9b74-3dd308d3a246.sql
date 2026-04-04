
-- Vendors can view all profiles
CREATE POLICY "Vendors can view all profiles" ON public.profiles
FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'vendor'::app_role));

-- Vendors can view all wallets
CREATE POLICY "Vendors can view all wallets" ON public.credit_wallets
FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'vendor'::app_role));

-- Vendors can update all wallets (to credit users)
CREATE POLICY "Vendors can update all wallets" ON public.credit_wallets
FOR UPDATE TO authenticated
USING (has_role(auth.uid(), 'vendor'::app_role));
