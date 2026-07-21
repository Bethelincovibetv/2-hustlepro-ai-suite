INSERT INTO public.feature_toggles (feature_key, label, is_enabled)
VALUES 
  ('ai_onboarding', 'AI Conversational Onboarding', false),
  ('business_collab', 'B2B Collaboration Suggestions', true)
ON CONFLICT (feature_key) DO NOTHING;