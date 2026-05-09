
-- user_websites
CREATE TABLE public.user_websites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  business_name TEXT NOT NULL,
  tagline TEXT,
  about TEXT,
  hero_image_url TEXT,
  theme JSONB NOT NULL DEFAULT '{"primary":"#DC2626","accent":"#F59E0B","font":"Inter"}'::jsonb,
  sections JSONB NOT NULL DEFAULT '[]'::jsonb,
  contact JSONB NOT NULL DEFAULT '{}'::jsonb,
  seo_title TEXT,
  seo_description TEXT,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.user_websites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage own website" ON public.user_websites FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Published websites public" ON public.user_websites FOR SELECT TO anon USING (is_published = true);
CREATE POLICY "Published websites authenticated" ON public.user_websites FOR SELECT TO authenticated USING (is_published = true OR auth.uid() = user_id);
CREATE TRIGGER trg_user_websites_updated BEFORE UPDATE ON public.user_websites FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- products
CREATE TABLE public.website_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  website_id UUID NOT NULL REFERENCES public.user_websites(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC NOT NULL DEFAULT 0,
  image_url TEXT,
  stock INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.website_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manage products" ON public.website_products FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_websites w WHERE w.id = website_id AND w.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.user_websites w WHERE w.id = website_id AND w.user_id = auth.uid()));
CREATE POLICY "Active products public" ON public.website_products FOR SELECT TO anon
  USING (is_active = true AND EXISTS (SELECT 1 FROM public.user_websites w WHERE w.id = website_id AND w.is_published = true));
CREATE POLICY "Active products authenticated" ON public.website_products FOR SELECT TO authenticated
  USING (is_active = true AND EXISTS (SELECT 1 FROM public.user_websites w WHERE w.id = website_id AND w.is_published = true));
CREATE TRIGGER trg_website_products_updated BEFORE UPDATE ON public.website_products FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- services
CREATE TABLE public.website_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  website_id UUID NOT NULL REFERENCES public.user_websites(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC NOT NULL DEFAULT 0,
  duration_mins INTEGER NOT NULL DEFAULT 60,
  image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.website_services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manage services" ON public.website_services FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_websites w WHERE w.id = website_id AND w.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.user_websites w WHERE w.id = website_id AND w.user_id = auth.uid()));
CREATE POLICY "Active services public" ON public.website_services FOR SELECT TO anon
  USING (is_active = true AND EXISTS (SELECT 1 FROM public.user_websites w WHERE w.id = website_id AND w.is_published = true));
CREATE POLICY "Active services authenticated" ON public.website_services FOR SELECT TO authenticated
  USING (is_active = true AND EXISTS (SELECT 1 FROM public.user_websites w WHERE w.id = website_id AND w.is_published = true));
CREATE TRIGGER trg_website_services_updated BEFORE UPDATE ON public.website_services FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- orders
CREATE TABLE public.website_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  website_id UUID NOT NULL REFERENCES public.user_websites(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.website_products(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  customer_email TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  total NUMERIC NOT NULL DEFAULT 0,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.website_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner view orders" ON public.website_orders FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_websites w WHERE w.id = website_id AND w.user_id = auth.uid()));
CREATE POLICY "Owner update orders" ON public.website_orders FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_websites w WHERE w.id = website_id AND w.user_id = auth.uid()));
CREATE POLICY "Anyone place order" ON public.website_orders FOR INSERT TO anon
  WITH CHECK (EXISTS (SELECT 1 FROM public.user_websites w WHERE w.id = website_id AND w.is_published = true));
CREATE POLICY "Auth users place order" ON public.website_orders FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.user_websites w WHERE w.id = website_id AND w.is_published = true));
CREATE TRIGGER trg_website_orders_updated BEFORE UPDATE ON public.website_orders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- bookings
CREATE TABLE public.website_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  website_id UUID NOT NULL REFERENCES public.user_websites(id) ON DELETE CASCADE,
  service_id UUID REFERENCES public.website_services(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  customer_email TEXT,
  scheduled_for TIMESTAMPTZ NOT NULL,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.website_bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner view bookings" ON public.website_bookings FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_websites w WHERE w.id = website_id AND w.user_id = auth.uid()));
CREATE POLICY "Owner update bookings" ON public.website_bookings FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_websites w WHERE w.id = website_id AND w.user_id = auth.uid()));
CREATE POLICY "Anyone book service" ON public.website_bookings FOR INSERT TO anon
  WITH CHECK (EXISTS (SELECT 1 FROM public.user_websites w WHERE w.id = website_id AND w.is_published = true));
CREATE POLICY "Auth users book service" ON public.website_bookings FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.user_websites w WHERE w.id = website_id AND w.is_published = true));
CREATE TRIGGER trg_website_bookings_updated BEFORE UPDATE ON public.website_bookings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_website_products_website ON public.website_products(website_id);
CREATE INDEX idx_website_services_website ON public.website_services(website_id);
CREATE INDEX idx_website_orders_website ON public.website_orders(website_id);
CREATE INDEX idx_website_bookings_website ON public.website_bookings(website_id);
