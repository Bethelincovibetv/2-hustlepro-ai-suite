-- Weekly Challenges
CREATE TABLE public.weekly_challenges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  goal_type TEXT NOT NULL DEFAULT 'tasks_completed',
  target_value INTEGER NOT NULL DEFAULT 10,
  reward_credits INTEGER NOT NULL DEFAULT 5,
  starts_on DATE NOT NULL DEFAULT CURRENT_DATE,
  ends_on DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '7 days'),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.weekly_challenges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view challenges"
ON public.weekly_challenges FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins manage challenges"
ON public.weekly_challenges FOR ALL TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_weekly_challenges_updated_at
BEFORE UPDATE ON public.weekly_challenges
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Challenge Participants
CREATE TABLE public.challenge_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  challenge_id UUID NOT NULL REFERENCES public.weekly_challenges(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  progress INTEGER NOT NULL DEFAULT 0,
  completed BOOLEAN NOT NULL DEFAULT false,
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (challenge_id, user_id)
);

ALTER TABLE public.challenge_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view participants"
ON public.challenge_participants FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users join challenges"
ON public.challenge_participants FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own progress"
ON public.challenge_participants FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users leave own"
ON public.challenge_participants FOR DELETE TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins manage participation"
ON public.challenge_participants FOR ALL TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_challenge_participants_updated_at
BEFORE UPDATE ON public.challenge_participants
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Top earners opt-in on profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS opt_in_top_earners BOOLEAN NOT NULL DEFAULT false;