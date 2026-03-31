
CREATE TABLE public.linktree_pages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL DEFAULT '',
  bio TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  template TEXT NOT NULL DEFAULT 'minimal',
  links JSONB NOT NULL DEFAULT '[]'::jsonb,
  social_links JSONB NOT NULL DEFAULT '{}'::jsonb,
  theme_color TEXT DEFAULT '#e63946',
  is_published BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.linktree_pages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own linktree" ON public.linktree_pages FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own linktree" ON public.linktree_pages FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view own linktree" ON public.linktree_pages FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own linktree" ON public.linktree_pages FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Published linktree pages are public" ON public.linktree_pages FOR SELECT TO anon USING (is_published = true);
CREATE POLICY "Published linktree viewable by authenticated" ON public.linktree_pages FOR SELECT TO authenticated USING (is_published = true);
