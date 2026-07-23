
-- 1. platform_settings (key/value)
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.platform_settings TO anon, authenticated;
GRANT ALL ON public.platform_settings TO service_role;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "platform_settings public read" ON public.platform_settings FOR SELECT USING (true);
CREATE POLICY "platform_settings admin write" ON public.platform_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

INSERT INTO public.platform_settings (key, value) VALUES
  ('daily_credit_amount', '{"credits": 5}'::jsonb),
  ('feature_listing', '{"credits": 20, "naira": 2000, "days": 7}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 2. tool_credit_costs
CREATE TABLE IF NOT EXISTS public.tool_credit_costs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tool_key TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  cost INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.tool_credit_costs TO anon, authenticated;
GRANT ALL ON public.tool_credit_costs TO service_role;
ALTER TABLE public.tool_credit_costs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tool_costs public read" ON public.tool_credit_costs FOR SELECT USING (true);
CREATE POLICY "tool_costs admin write" ON public.tool_credit_costs FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

INSERT INTO public.tool_credit_costs (tool_key, label, cost) VALUES
  ('ad-copy', 'Ad Copy Generator', 1),
  ('business-ideas', 'Business Ideas', 1),
  ('proposal', 'Proposal Writer', 1),
  ('email', 'Email Marketing', 1),
  ('captions', 'Social Captions', 1),
  ('strategy', 'Marketing Strategy', 1),
  ('sales-page', 'Sales Page Builder', 2),
  ('video-script', 'Video Script', 1),
  ('money-guide', 'Money Guide', 1),
  ('graphic-design', 'Graphic Design (AI)', 2),
  ('linktree', 'Linktree Builder', 1),
  ('website-design', 'Website Design', 3),
  ('pricing', 'Pricing Calculator', 0)
ON CONFLICT (tool_key) DO NOTHING;

-- 3. featured listing columns
ALTER TABLE public.business_listings
  ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS featured_until TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS featured_via TEXT;

CREATE INDEX IF NOT EXISTS idx_business_listings_featured
  ON public.business_listings (is_featured, featured_until DESC);

-- 4. website menu feature toggle
INSERT INTO public.feature_toggles (feature_key, label, is_enabled)
VALUES ('website_menu', 'User Website Multi-Page Menu', true)
ON CONFLICT (feature_key) DO NOTHING;

-- 5. update new user wallet to use platform_settings
CREATE OR REPLACE FUNCTION public.handle_new_user_wallet()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  daily INTEGER := 5;
BEGIN
  SELECT COALESCE((value->>'credits')::int, 5) INTO daily
  FROM public.platform_settings WHERE key = 'daily_credit_amount';
  INSERT INTO public.credit_wallets (user_id, balance) VALUES (NEW.id, daily);
  RETURN NEW;
END;
$function$;
