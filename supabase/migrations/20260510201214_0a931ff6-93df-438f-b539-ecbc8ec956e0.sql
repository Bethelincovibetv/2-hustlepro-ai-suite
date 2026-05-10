ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS push_opted_in BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS push_opted_in_at TIMESTAMPTZ;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS image_url TEXT;