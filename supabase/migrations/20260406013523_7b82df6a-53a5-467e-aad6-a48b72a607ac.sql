
-- App Store Products (admin-managed)
CREATE TABLE public.app_store_products (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  price_credits INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.app_store_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active products" ON public.app_store_products FOR SELECT USING (true);
CREATE POLICY "Admins can manage products" ON public.app_store_products FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- App Store Purchases
CREATE TABLE public.app_store_purchases (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  product_id UUID NOT NULL REFERENCES public.app_store_products(id) ON DELETE CASCADE,
  credits_paid INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.app_store_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own purchases" ON public.app_store_purchases FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own purchases" ON public.app_store_purchases FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all purchases" ON public.app_store_purchases FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Notifications (admin broadcasts)
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone authenticated can view notifications" ON public.notifications FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage notifications" ON public.notifications FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- User notification reads
CREATE TABLE public.user_notification_reads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  notification_id UUID NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  read_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, notification_id)
);
ALTER TABLE public.user_notification_reads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own reads" ON public.user_notification_reads FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own reads" ON public.user_notification_reads FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Business Listings
CREATE TABLE public.business_listings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  business_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  description TEXT,
  location TEXT,
  contact_whatsapp TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  image_url TEXT,
  is_approved BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.business_listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view approved listings" ON public.business_listings FOR SELECT USING (is_approved = true AND is_active = true);
CREATE POLICY "Users can view own listings" ON public.business_listings FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own listings" ON public.business_listings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own listings" ON public.business_listings FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage all listings" ON public.business_listings FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Feature Toggles
CREATE TABLE public.feature_toggles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  feature_key TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT true
);
ALTER TABLE public.feature_toggles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view toggles" ON public.feature_toggles FOR SELECT USING (true);
CREATE POLICY "Admins can manage toggles" ON public.feature_toggles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Seed default feature toggles
INSERT INTO public.feature_toggles (feature_key, label, is_enabled) VALUES
  ('sales_page', 'Sales Page Builder', true),
  ('paystack', 'Paystack Payments', true),
  ('linktree', 'Link Tree Creator', true),
  ('ad_network', 'GGD Ad Network', true),
  ('chat', 'Chat System', true),
  ('vendors', 'Vendor Directory', true),
  ('business_listings', 'Business Listings', true),
  ('app_store', 'App Store', true),
  ('video_script', 'Video Script Generator', true),
  ('money_guide', 'Money Guide', true);

-- Storage bucket for general uploads (sliders, profile pics)
INSERT INTO storage.buckets (id, name, public) VALUES ('app-uploads', 'app-uploads', true);

CREATE POLICY "Anyone can view app uploads" ON storage.objects FOR SELECT USING (bucket_id = 'app-uploads');
CREATE POLICY "Authenticated users can upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'app-uploads');
CREATE POLICY "Users can update own uploads" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'app-uploads');
CREATE POLICY "Users can delete own uploads" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'app-uploads');

-- Triggers for updated_at
CREATE TRIGGER update_app_store_products_updated_at BEFORE UPDATE ON public.app_store_products FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_business_listings_updated_at BEFORE UPDATE ON public.business_listings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
