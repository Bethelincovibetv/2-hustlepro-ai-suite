
-- Add template column to sales_pages
ALTER TABLE public.sales_pages ADD COLUMN IF NOT EXISTS template text NOT NULL DEFAULT 'modern';

-- Add product_images array column to app_store_products for multiple images
ALTER TABLE public.app_store_products ADD COLUMN IF NOT EXISTS product_images text[] DEFAULT '{}';
