
-- Vendor wallet + bank + price
ALTER TABLE public.credit_vendors
  ADD COLUMN IF NOT EXISTS credit_stock integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS price_per_credit numeric(10,2) DEFAULT 100,
  ADD COLUMN IF NOT EXISTS currency text DEFAULT 'NGN',
  ADD COLUMN IF NOT EXISTS bank_name text,
  ADD COLUMN IF NOT EXISTS bank_account_name text,
  ADD COLUMN IF NOT EXISTS bank_account_number text;

-- Stock grant on vendor upgrade
ALTER TABLE public.vendor_upgrade_settings
  ADD COLUMN IF NOT EXISTS stock_grant integer NOT NULL DEFAULT 100;

-- Ban flag on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_banned boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS banned_reason text;

-- Allow admins to update profiles (for ban)
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
CREATE POLICY "Admins can update all profiles" ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- Business collaborations
CREATE TABLE IF NOT EXISTS public.business_collaborations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  business_listing_id uuid REFERENCES public.business_listings(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text NOT NULL,
  looking_for text,
  category text NOT NULL DEFAULT 'General',
  budget text,
  location text,
  status text NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_collaborations TO authenticated;
GRANT ALL ON public.business_collaborations TO service_role;
GRANT SELECT ON public.business_collaborations TO anon;

ALTER TABLE public.business_collaborations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view collabs" ON public.business_collaborations;
CREATE POLICY "Anyone can view collabs" ON public.business_collaborations
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can insert own collabs" ON public.business_collaborations;
CREATE POLICY "Users can insert own collabs" ON public.business_collaborations
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

DROP POLICY IF EXISTS "Users can update own collabs" ON public.business_collaborations;
CREATE POLICY "Users can update own collabs" ON public.business_collaborations
  FOR UPDATE USING (auth.uid() = creator_id) WITH CHECK (auth.uid() = creator_id);

DROP POLICY IF EXISTS "Users can delete own collabs" ON public.business_collaborations;
CREATE POLICY "Users can delete own collabs" ON public.business_collaborations
  FOR DELETE USING (auth.uid() = creator_id);

DROP POLICY IF EXISTS "Admins manage collabs" ON public.business_collaborations;
CREATE POLICY "Admins manage collabs" ON public.business_collaborations
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

DROP TRIGGER IF EXISTS trg_collabs_updated ON public.business_collaborations;
CREATE TRIGGER trg_collabs_updated
  BEFORE UPDATE ON public.business_collaborations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Ensure business_collab feature toggle exists
INSERT INTO public.feature_toggles (feature_key, label, is_enabled)
VALUES ('business_collab', 'B2B Collaborations', true)
ON CONFLICT (feature_key) DO NOTHING;
