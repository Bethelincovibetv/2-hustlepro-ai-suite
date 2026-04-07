
ALTER TABLE public.app_store_products
  ADD COLUMN IF NOT EXISTS product_access_link text,
  ADD COLUMN IF NOT EXISTS is_free boolean NOT NULL DEFAULT false;
