ALTER TABLE public.sales_pages
ADD COLUMN is_digital_product boolean NOT NULL DEFAULT false,
ADD COLUMN paystack_public_key text,
ADD COLUMN product_access_link text;