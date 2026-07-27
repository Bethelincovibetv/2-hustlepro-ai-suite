-- Notification click-through URL
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS link_url TEXT;

-- AI-generated custom template config for user websites
ALTER TABLE public.user_websites ADD COLUMN IF NOT EXISTS ai_template_config JSONB;

-- Ensure "explore tools" is optional (nothing to migrate)
-- Feature toggles for AdSense + AI template builder
INSERT INTO public.feature_toggles (feature_key, label, is_enabled)
VALUES
  ('adsense_on_sites', 'AdSense on user websites', false),
  ('ai_website_templates', 'AI-generated website templates', true)
ON CONFLICT (feature_key) DO NOTHING;

-- Extra pre-built website template rows are handled in code; nothing to migrate here.

-- Seed useful notification link defaults are handled in code.