
ALTER TABLE public.community_posts ADD COLUMN IF NOT EXISTS image_url text;

ALTER TABLE public.sales_pages
  ADD COLUMN IF NOT EXISTS content_blocks jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS mockup_images text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS proof_screenshots text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS reviewer_avatars jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS secondary_youtube_url text;

ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS is_admin_message boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.get_support_admin_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT user_id FROM public.user_roles WHERE role = 'admin'::app_role ORDER BY id LIMIT 1
$$;
