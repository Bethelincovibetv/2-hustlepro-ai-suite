
CREATE TABLE public.brand_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  business_name TEXT,
  logo_url TEXT,
  primary_color TEXT,
  secondary_color TEXT,
  font_style TEXT,
  personality TEXT,
  writing_style TEXT,
  target_audience TEXT,
  preferred_layouts TEXT,
  offer_summary TEXT,
  notes TEXT,
  previous_designs JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.brand_profiles TO authenticated;
GRANT ALL ON public.brand_profiles TO service_role;
ALTER TABLE public.brand_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own brand" ON public.brand_profiles FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER trg_brand_profiles_updated BEFORE UPDATE ON public.brand_profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.executor_pricing (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  label TEXT NOT NULL,
  duration_days INTEGER NOT NULL,
  credit_cost INTEGER NOT NULL,
  daily_action_limit INTEGER NOT NULL DEFAULT 8,
  allow_renewal BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.executor_pricing TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.executor_pricing TO authenticated;
GRANT ALL ON public.executor_pricing TO service_role;
ALTER TABLE public.executor_pricing ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view executor pricing" ON public.executor_pricing FOR SELECT USING (true);
CREATE POLICY "Admins manage executor pricing" ON public.executor_pricing FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER trg_executor_pricing_updated BEFORE UPDATE ON public.executor_pricing FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.executor_subscriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  plan_label TEXT NOT NULL,
  pricing_id UUID REFERENCES public.executor_pricing(id) ON DELETE SET NULL,
  credits_paid INTEGER NOT NULL DEFAULT 0,
  daily_action_limit INTEGER NOT NULL DEFAULT 8,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  auto_renew BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.executor_subscriptions TO authenticated;
GRANT ALL ON public.executor_subscriptions TO service_role;
ALTER TABLE public.executor_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own executor subscription" ON public.executor_subscriptions FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins view all executor subscriptions" ON public.executor_subscriptions FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER trg_executor_subs_updated BEFORE UPDATE ON public.executor_subscriptions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.executor_plans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  plan_date DATE NOT NULL DEFAULT CURRENT_DATE,
  mission TEXT NOT NULL,
  focus TEXT,
  goal_snapshot JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, plan_date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.executor_plans TO authenticated;
GRANT ALL ON public.executor_plans TO service_role;
ALTER TABLE public.executor_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own executor plans" ON public.executor_plans FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER trg_executor_plans_updated BEFORE UPDATE ON public.executor_plans FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.executor_actions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  plan_id UUID NOT NULL REFERENCES public.executor_plans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  category TEXT NOT NULL DEFAULT 'priority',
  title TEXT NOT NULL,
  why TEXT,
  priority INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'pending',
  assets JSONB NOT NULL DEFAULT '{}'::jsonb,
  flyer_url TEXT,
  suggested_time TEXT,
  scheduled_for TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.executor_actions TO authenticated;
GRANT ALL ON public.executor_actions TO service_role;
ALTER TABLE public.executor_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own executor actions" ON public.executor_actions FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER trg_executor_actions_updated BEFORE UPDATE ON public.executor_actions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.executor_pricing (label, duration_days, credit_cost, daily_action_limit, sort_order) VALUES
  ('1 Week', 7, 25, 8, 1),
  ('2 Weeks', 14, 45, 8, 2),
  ('1 Month', 30, 80, 10, 3);
