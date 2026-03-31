
-- Sales pages table
CREATE TABLE public.sales_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  product_name text NOT NULL,
  description text NOT NULL,
  price text,
  checkout_link text,
  whatsapp_link text,
  youtube_url text,
  hero_headline text,
  hero_subheadline text,
  features jsonb DEFAULT '[]'::jsonb,
  problem_text text,
  solution_text text,
  testimonials jsonb DEFAULT '[]'::jsonb,
  faq jsonb DEFAULT '[]'::jsonb,
  cta_text text DEFAULT 'Buy Now',
  product_images text[] DEFAULT '{}',
  generated_content text,
  is_published boolean DEFAULT false,
  slug text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sales_pages ENABLE ROW LEVEL SECURITY;

-- Users can manage their own pages
CREATE POLICY "Users can insert own sales pages" ON public.sales_pages FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own sales pages" ON public.sales_pages FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view own sales pages" ON public.sales_pages FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own sales pages" ON public.sales_pages FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Published pages are public
CREATE POLICY "Published pages are public" ON public.sales_pages FOR SELECT TO anon USING (is_published = true);
CREATE POLICY "Published pages viewable by authenticated" ON public.sales_pages FOR SELECT TO authenticated USING (is_published = true);

-- Admins see all
CREATE POLICY "Admins can view all sales pages" ON public.sales_pages FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Storage bucket for product images
INSERT INTO storage.buckets (id, name, public) VALUES ('product-images', 'product-images', true);

-- Storage policies
CREATE POLICY "Users can upload product images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-images');
CREATE POLICY "Product images are public" ON storage.objects FOR SELECT TO public USING (bucket_id = 'product-images');
CREATE POLICY "Users can delete own product images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'product-images' AND (storage.foldername(name))[1] = auth.uid()::text);
