
-- Ad campaigns table for the GGD Ad Network
CREATE TABLE public.ad_campaigns (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  banner_url TEXT NOT NULL,
  target_link TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'paused', 'expired', 'rejected')),
  credits_charged INTEGER NOT NULL DEFAULT 0,
  duration_days INTEGER NOT NULL DEFAULT 1,
  starts_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE,
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Ad pricing config (admin-managed)
CREATE TABLE public.ad_pricing (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  duration_days INTEGER NOT NULL UNIQUE,
  credit_cost INTEGER NOT NULL,
  label TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true
);

-- Insert default pricing
INSERT INTO public.ad_pricing (duration_days, credit_cost, label) VALUES
  (1, 5, '1 Day'),
  (2, 8, '2 Days'),
  (5, 18, '5 Days'),
  (7, 22, '7 Days'),
  (14, 40, '14 Days'),
  (30, 70, '30 Days');

-- RLS for ad_campaigns
ALTER TABLE public.ad_campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own campaigns" ON public.ad_campaigns
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own campaigns" ON public.ad_campaigns
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own campaigns" ON public.ad_campaigns
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all campaigns" ON public.ad_campaigns
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update all campaigns" ON public.ad_campaigns
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Active ads are public" ON public.ad_campaigns
  FOR SELECT TO anon
  USING (status = 'active' AND expires_at > now());

-- RLS for ad_pricing (public read, admin write)
ALTER TABLE public.ad_pricing ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view pricing" ON public.ad_pricing
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage pricing" ON public.ad_pricing
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Updated_at trigger for ad_campaigns
CREATE TRIGGER update_ad_campaigns_updated_at
  BEFORE UPDATE ON public.ad_campaigns
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Storage bucket for ad banners
INSERT INTO storage.buckets (id, name, public) VALUES ('ad-banners', 'ad-banners', true);

-- Storage RLS for ad banners
CREATE POLICY "Anyone can view ad banners" ON storage.objects
  FOR SELECT USING (bucket_id = 'ad-banners');

CREATE POLICY "Authenticated users can upload ad banners" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'ad-banners');
