-- USER GOALS
CREATE TABLE public.user_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  goal_type text NOT NULL,
  business_type text,
  budget integer DEFAULT 0,
  preferred_platform text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own goals" ON public.user_goals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own goals" ON public.user_goals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own goals" ON public.user_goals FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own goals" ON public.user_goals FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Admins view all goals" ON public.user_goals FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));
CREATE TRIGGER update_user_goals_updated_at BEFORE UPDATE ON public.user_goals FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- DAILY TASKS
CREATE TABLE public.daily_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  task_date date NOT NULL DEFAULT CURRENT_DATE,
  title text NOT NULL,
  description text,
  cta_label text,
  cta_link text,
  status text NOT NULL DEFAULT 'pending',
  snooze_until timestamptz,
  source text NOT NULL DEFAULT 'rule',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_daily_tasks_user_date ON public.daily_tasks(user_id, task_date);
ALTER TABLE public.daily_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own tasks" ON public.daily_tasks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own tasks" ON public.daily_tasks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own tasks" ON public.daily_tasks FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own tasks" ON public.daily_tasks FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Admins view all tasks" ON public.daily_tasks FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));
CREATE TRIGGER update_daily_tasks_updated_at BEFORE UPDATE ON public.daily_tasks FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- DAILY RESULTS
CREATE TABLE public.daily_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  result_date date NOT NULL DEFAULT CURRENT_DATE,
  messages_sent integer NOT NULL DEFAULT 0,
  replies_received integer NOT NULL DEFAULT 0,
  sales_made integer NOT NULL DEFAULT 0,
  revenue numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, result_date)
);
ALTER TABLE public.daily_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own results" ON public.daily_results FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own results" ON public.daily_results FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own results" ON public.daily_results FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins view all results" ON public.daily_results FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));
CREATE TRIGGER update_daily_results_updated_at BEFORE UPDATE ON public.daily_results FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- DAILY FEEDBACK
CREATE TABLE public.daily_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  feedback_date date NOT NULL DEFAULT CURRENT_DATE,
  insights text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_daily_feedback_user_date ON public.daily_feedback(user_id, feedback_date);
ALTER TABLE public.daily_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own feedback" ON public.daily_feedback FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own feedback" ON public.daily_feedback FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins view all feedback" ON public.daily_feedback FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));