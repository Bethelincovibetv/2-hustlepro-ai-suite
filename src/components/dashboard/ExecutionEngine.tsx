import { useEffect, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { isSupabaseConfigured } from "@/lib/backendConfig";
import { toast } from "@/hooks/use-toast";
import { Link } from "react-router-dom";
import {
  CheckCircle2, Clock, X, Sparkles, RefreshCw, ArrowRight,
  Target, Send, MessageSquare, ShoppingBag, DollarSign, Loader2, BrainCircuit, Mail,
} from "lucide-react";
import SendEmailDialog from "@/components/email/SendEmailDialog";
import { GOAL_TYPES, PLATFORMS, getRuleTasks } from "@/lib/taskTemplates";

type Task = {
  id: string;
  title: string;
  description: string | null;
  cta_label: string | null;
  cta_link: string | null;
  status: "pending" | "done" | "skipped" | "snoozed";
  snooze_until: string | null;
  source: string;
};

type Goal = {
  id: string;
  goal_type: string;
  business_type: string | null;
  budget: number | null;
  preferred_platform: string | null;
};

const today = () => new Date().toISOString().slice(0, 10);

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export default function ExecutionEngine() {
  const { user } = useAuth();
  const [goal, setGoal] = useState<Goal | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [regenLoading, setRegenLoading] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);

  // Setup form
  const [goalType, setGoalType] = useState<string>(GOAL_TYPES[0]);
  const [businessType, setBusinessType] = useState("");
  const [budget, setBudget] = useState<number>(0);
  const [platform, setPlatform] = useState<string>(PLATFORMS[0]);

  // Results form
  const [resOpen, setResOpen] = useState(false);
  const [messagesSent, setMessagesSent] = useState(0);
  const [replies, setReplies] = useState(0);
  const [sales, setSales] = useState(0);
  const [revenue, setRevenue] = useState(0);
  const [savedToday, setSavedToday] = useState<{ id: string; messages_sent: number; replies_received: number; sales_made: number; revenue: number } | null>(null);
  const [insights, setInsights] = useState<string | null>(null);
  const [insightLoading, setInsightLoading] = useState(false);

  // Email Action Dialog
  const [emailModal, setEmailModal] = useState<{ open: boolean; subject: string; body: string }>({
    open: false,
    subject: "",
    body: "",
  });

  useEffect(() => { void loadAll(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [user?.id]);

  async function loadAll() {
    if (!user) return;
    setLoading(true);
    try {
      if (!isSupabaseConfigured()) {
        const localGoal = readLocalJson<Goal | null>(`hp_exec_goal_${user.id}`, null);
        if (localGoal) {
          setGoal(localGoal);
          setGoalType(localGoal.goal_type);
          setBusinessType(localGoal.business_type || "");
          setBudget(localGoal.budget || 0);
          setPlatform(localGoal.preferred_platform || PLATFORMS[0]);
        }
        const storedTasks = readLocalJson<{ date: string; items: Task[] } | null>(`hp_exec_tasks_${user.id}`, null);
        let list = storedTasks && storedTasks.date === today() ? storedTasks.items : [];
        if (list.length === 0 && localGoal) {
          list = await seedRuleTasks(localGoal);
        }
        setTasks(list);

        const storedRes = readLocalJson<{ date: string; data: any } | null>(`hp_exec_results_${user.id}`, null);
        if (storedRes && storedRes.date === today() && storedRes.data) {
          setSavedToday(storedRes.data);
          setMessagesSent(storedRes.data.messages_sent);
          setReplies(storedRes.data.replies_received);
          setSales(storedRes.data.sales_made);
          setRevenue(Number(storedRes.data.revenue));
        }

        const storedFb = readLocalJson<{ date: string; insights: string } | null>(`hp_exec_feedback_${user.id}`, null);
        if (storedFb && storedFb.date === today()) {
          setInsights(storedFb.insights);
        }
        return;
      }

      const { data: goalRow } = await supabase
        .from("user_goals").select("*").eq("user_id", user.id).eq("is_active", true)
        .order("created_at", { ascending: false }).limit(1).maybeSingle();

      if (goalRow) {
        setGoal(goalRow as Goal);
        setGoalType(goalRow.goal_type);
        setBusinessType(goalRow.business_type || "");
        setBudget(goalRow.budget || 0);
        setPlatform(goalRow.preferred_platform || PLATFORMS[0]);
      }

      const { data: taskRows } = await supabase
        .from("daily_tasks").select("*").eq("user_id", user.id).eq("task_date", today())
        .order("created_at", { ascending: true });
      let list = (taskRows as Task[]) || [];

      if (list.length === 0 && goalRow) {
        list = await seedRuleTasks(goalRow as Goal);
      }
      setTasks(list);

      const { data: resRow } = await supabase
        .from("daily_results").select("*").eq("user_id", user.id).eq("result_date", today()).maybeSingle();
      if (resRow) {
        setSavedToday(resRow);
        setMessagesSent(resRow.messages_sent);
        setReplies(resRow.replies_received);
        setSales(resRow.sales_made);
        setRevenue(Number(resRow.revenue));
      }
      const { data: fbRow } = await supabase
        .from("daily_feedback").select("insights").eq("user_id", user.id).eq("feedback_date", today())
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (fbRow) setInsights(fbRow.insights);
    } catch (err) {
      console.warn("ExecutionEngine loadAll graceful recovery:", err);
      if (tasks.length === 0) {
        const fallbackTasks = getRuleTasks(goalType || "first_sale").map((t, idx) => ({
          id: `local-task-${idx}`,
          title: t.title,
          description: t.description,
          cta_label: t.cta_label,
          cta_link: t.cta_link,
          source: "rule",
          status: "pending" as const,
          snooze_until: null,
        }));
        setTasks(fallbackTasks);
      }
    } finally {
      setLoading(false);
    }
  }

  async function seedRuleTasks(g: Goal): Promise<Task[]> {
    if (!user) return [];
    const tpl = getRuleTasks(g.goal_type);
    if (!isSupabaseConfigured()) {
      const localTasks: Task[] = tpl.map((t, idx) => ({
        id: `local-task-${Date.now()}-${idx}`,
        title: t.title,
        description: t.description,
        cta_label: t.cta_label,
        cta_link: t.cta_link,
        source: "rule",
        status: "pending",
        snooze_until: null,
      }));
      writeLocalJson(`hp_exec_tasks_${user.id}`, { date: today(), items: localTasks });
      return localTasks;
    }
    const rows = tpl.map(t => ({
      user_id: user.id,
      task_date: today(),
      title: t.title,
      description: t.description,
      cta_label: t.cta_label,
      cta_link: t.cta_link,
      source: "rule",
    }));
    const { data, error } = await supabase.from("daily_tasks").insert(rows).select();
    if (error) { console.error(error); return []; }
    return (data as Task[]) || [];
  }

  async function saveGoal() {
    if (!user) return;
    if (!isSupabaseConfigured()) {
      const localGoal: Goal = {
        id: goal?.id || `local-goal-${Date.now()}`,
        goal_type: goalType,
        business_type: businessType || null,
        budget,
        preferred_platform: platform,
      };
      writeLocalJson(`hp_exec_goal_${user.id}`, localGoal);
      if (!goal || goal.goal_type !== localGoal.goal_type) {
        await seedRuleTasks(localGoal);
      }
      setGoal(localGoal);
      setSetupOpen(false);
      toast({ title: "Goal saved", description: "Your daily plan is ready." });
      await loadAll();
      return;
    }

    const payload = {
      user_id: user.id, goal_type: goalType,
      business_type: businessType || null, budget, preferred_platform: platform,
      is_active: true,
    };
    let saved: Goal | null = null;
    if (goal) {
      const { data } = await supabase.from("user_goals").update(payload).eq("id", goal.id).select().maybeSingle();
      saved = data as Goal;
    } else {
      const { data } = await supabase.from("user_goals").insert(payload).select().maybeSingle();
      saved = data as Goal;
      await supabase.from("daily_tasks").delete().eq("user_id", user.id).eq("task_date", today());
      if (saved) await seedRuleTasks(saved);
    }
    if (saved && goal && saved.goal_type !== goal.goal_type) {
      await supabase.from("daily_tasks").delete().eq("user_id", user.id).eq("task_date", today());
      await seedRuleTasks(saved);
    }
    setGoal(saved);
    setSetupOpen(false);
    toast({ title: "Goal saved", description: "Your daily plan is ready." });
    await loadAll();
  }

  async function updateTask(id: string, status: Task["status"], snoozeMinutes?: number) {
    const patch: any = { status };
    if (status === "snoozed" && snoozeMinutes) {
      patch.snooze_until = new Date(Date.now() + snoozeMinutes * 60_000).toISOString();
    }
    if (!isSupabaseConfigured()) {
      setTasks(prev => {
        const next = prev.map(t => t.id === id ? { ...t, ...patch } : t);
        if (user) writeLocalJson(`hp_exec_tasks_${user.id}`, { date: today(), items: next });
        return next;
      });
      return;
    }

    const { error } = await supabase.from("daily_tasks").update(patch).eq("id", id);
    if (error) { toast({ title: "Update failed", description: error.message, variant: "destructive" }); return; }
    setTasks(prev => prev.map(t => t.id === id ? { ...t, ...patch } : t));
    if (status === "done" && user) {
      try {
        const todayStr = new Date().toISOString().slice(0, 10);
        const { data: parts } = await supabase
          .from("challenge_participants")
          .select("id, challenge_id, progress, completed, weekly_challenges!inner(target_value, goal_type, ends_on, is_active, reward_credits)")
          .eq("user_id", user.id)
          .eq("completed", false);
        for (const p of (parts as any[]) || []) {
          const ch = p.weekly_challenges;
          if (!ch?.is_active || ch.goal_type !== "tasks_completed" || ch.ends_on < todayStr) continue;
          const newProgress = (p.progress || 0) + 1;
          const completed = newProgress >= ch.target_value;
          await supabase.from("challenge_participants").update({ progress: newProgress, completed } as any).eq("id", p.id);
          if (completed) {
            const reward = ch.reward_credits || 0;
            const { data: w } = await supabase.from("credit_wallets").select("balance").eq("user_id", user.id).maybeSingle();
            if (w) await supabase.from("credit_wallets").update({ balance: (w.balance || 0) + reward }).eq("user_id", user.id);
            toast({ title: "🏆 Challenge complete!", description: `+${reward} credits added to your wallet.` });
          }
        }
      } catch (e) {
        console.error("Challenge progress update failed", e);
      }
    }
  }

  async function regenerateAITasks() {
    if (!user || !goal) return;
    setRegenLoading(true);
    try {
      const response = await fetch("/api/ai/execution-engine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "tasks", goal }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data?.error) {
        throw new Error(data?.error || `AI task generation failed (${response.status})`);
      }
      const aiTasks: Array<{ title: string; description: string; cta_label: string; cta_link: string }> = data?.tasks || [];
      if (aiTasks.length === 0) throw new Error("AI returned no tasks");

      if (!isSupabaseConfigured()) {
        const localTasks: Task[] = aiTasks.map((t, idx) => ({
          id: `local-ai-task-${Date.now()}-${idx}`,
          title: t.title,
          description: t.description,
          cta_label: t.cta_label,
          cta_link: t.cta_link,
          source: "ai",
          status: "pending",
          snooze_until: null,
        }));
        writeLocalJson(`hp_exec_tasks_${user.id}`, { date: today(), items: localTasks });
        setTasks(localTasks);
        toast({ title: "Fresh tasks generated", description: "Personalized for your goal." });
        return;
      }

      await supabase.from("daily_tasks").delete().eq("user_id", user.id).eq("task_date", today());
      const rows = aiTasks.map(t => ({
        user_id: user.id, task_date: today(),
        title: t.title, description: t.description, cta_label: t.cta_label, cta_link: t.cta_link,
        source: "ai",
      }));
      const { data: inserted } = await supabase.from("daily_tasks").insert(rows).select();
      setTasks((inserted as Task[]) || []);
      toast({ title: "Fresh tasks generated", description: "Personalized for your goal." });
    } catch (e: any) {
      toast({ title: "Could not regenerate", description: e.message || "Try again later.", variant: "destructive" });
    } finally { setRegenLoading(false); }
  }

  async function saveResults() {
    if (!user) return;
    if (!isSupabaseConfigured()) {
      const localRes = {
        id: `local-res-${today()}`,
        messages_sent: messagesSent,
        replies_received: replies,
        sales_made: sales,
        revenue,
      };
      writeLocalJson(`hp_exec_results_${user.id}`, { date: today(), data: localRes });
      setSavedToday(localRes);
      toast({ title: "Results saved", description: "Get your AI feedback below." });
      setResOpen(false);
      if (!insights) await generateInsights();
      return;
    }

    const payload = {
      user_id: user.id, result_date: today(),
      messages_sent: messagesSent, replies_received: replies,
      sales_made: sales, revenue,
    };
    const { data, error } = await supabase.from("daily_results")
      .upsert(payload, { onConflict: "user_id,result_date" })
      .select().maybeSingle();
    if (error) { toast({ title: "Save failed", description: error.message, variant: "destructive" }); return; }
    setSavedToday(data);
    toast({ title: "Results saved", description: "Get your AI feedback below." });
    setResOpen(false);
    if (!insights) await generateInsights();
  }

  async function generateInsights() {
    if (!user || !goal) return;
    setInsightLoading(true);
    try {
      const results = savedToday || { messages_sent: messagesSent, replies_received: replies, sales_made: sales, revenue };
      const response = await fetch("/api/ai/execution-engine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "feedback", goal, results }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data?.error) {
        throw new Error(data?.error || `AI feedback failed (${response.status})`);
      }
      const text = data?.insights || "";
      setInsights(text);
      if (!isSupabaseConfigured()) {
        writeLocalJson(`hp_exec_feedback_${user.id}`, { date: today(), insights: text });
      } else {
        await supabase.from("daily_feedback").insert({ user_id: user.id, feedback_date: today(), insights: text });
      }
    } catch (e: any) {
      toast({ title: "Could not generate", description: e.message || "Try again.", variant: "destructive" });
    } finally { setInsightLoading(false); }
  }

  const completed = useMemo(() => tasks.filter(t => t.status === "done").length, [tasks]);
  const total = tasks.length;
  const pct = total ? Math.round((completed / total) * 100) : 0;
  const nextBest = tasks.find(t => t.status === "pending") || tasks.find(t => t.status === "snoozed");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl">Today's Tasks</h2>
          <p className="text-sm text-muted-foreground">
            {goal ? <>Goal: <span className="font-medium text-foreground">{goal.goal_type}</span>{goal.preferred_platform ? ` · ${goal.preferred_platform}` : ""}</> : "Set a goal to get your daily plan"}
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          {goal && (
            <Button size="sm" variant="outline" onClick={regenerateAITasks} disabled={regenLoading}>
              {regenLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              <span className="ml-1 hidden sm:inline">AI Regenerate</span>
            </Button>
          )}
          <Button size="sm" variant={goal ? "ghost" : "default"} onClick={() => setSetupOpen(true)}>
            <Target className="h-3.5 w-3.5" />
            <span className="ml-1">{goal ? "Edit Goal" : "Set Goal"}</span>
          </Button>
        </div>
      </div>

      {/* Progress */}
      {total > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">{completed} of {total} tasks completed today</span>
              <Badge variant={pct === 100 ? "default" : "secondary"}>{pct}%</Badge>
            </div>
            <Progress value={pct} className="h-2" />
          </CardContent>
        </Card>
      )}

      {/* Empty state */}
      {!loading && total === 0 && !goal && (
        <Card>
          <CardContent className="p-6 text-center space-y-3">
            <Target className="h-8 w-8 mx-auto text-primary" />
            <h3 className="font-semibold">Pick a goal to get today's action plan</h3>
            <p className="text-sm text-muted-foreground">We'll generate 5 specific income-producing tasks for today.</p>
            <Button onClick={() => setSetupOpen(true)}>Set My Goal <ArrowRight className="ml-1 h-4 w-4" /></Button>
          </CardContent>
        </Card>
      )}

      {/* Smart nudge */}
      {nextBest && (
        <Card className="border-accent/30 bg-gradient-to-br from-accent/10 to-transparent">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-accent/20 text-accent flex items-center justify-center shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-accent">Next best action</div>
              <div className="font-semibold text-sm truncate">{nextBest.title}</div>
            </div>
            {nextBest.cta_link && (
              <Link to={nextBest.cta_link}>
                <Button size="sm" variant="accent">Do it now</Button>
              </Link>
            )}
          </CardContent>
        </Card>
      )}

      {/* Task list */}
      <div className="space-y-2">
        {tasks.map((t) => (
          <Card key={t.id} className={t.status === "done" ? "opacity-60" : ""}>
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                  t.status === "done" ? "bg-green-500/15 text-green-500" :
                  t.status === "skipped" ? "bg-muted text-muted-foreground" :
                  t.status === "snoozed" ? "bg-blue-500/15 text-blue-500" :
                  "bg-primary/10 text-primary"
                }`}>
                  {t.status === "done" ? <CheckCircle2 className="h-5 w-5" /> :
                    t.status === "skipped" ? <X className="h-5 w-5" /> :
                    t.status === "snoozed" ? <Clock className="h-5 w-5" /> :
                    <Target className="h-5 w-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className={`font-semibold text-sm ${t.status === "done" ? "line-through" : ""}`}>{t.title}</h4>
                    {t.source === "ai" && <Badge variant="outline" className="text-[10px]">AI</Badge>}
                  </div>
                  {t.description && <p className="text-xs text-muted-foreground mt-1">{t.description}</p>}
                  <div className="flex flex-wrap gap-2 mt-3">
                    {t.cta_link && t.status !== "done" && (
                      <Link to={t.cta_link}>
                        <Button size="sm" variant="default">{t.cta_label || "Open"} <ArrowRight className="ml-1 h-3 w-3" /></Button>
                      </Link>
                    )}
                    {t.status !== "done" && (t.cta_link === "/tools/email" || t.title.toLowerCase().includes("email") || t.title.toLowerCase().includes("reach out") || t.title.toLowerCase().includes("message") || t.title.toLowerCase().includes("pitch")) && (
                      <Button
                        size="sm"
                        variant="hero"
                        onClick={() => setEmailModal({ open: true, subject: t.title, body: t.description || "" })}
                      >
                        <Mail className="h-3.5 w-3.5 mr-1" /> Send Email
                      </Button>
                    )}
                    {t.status !== "done" && (
                      <Button size="sm" variant="outline" onClick={() => updateTask(t.id, "done")}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Done
                      </Button>
                    )}
                    {t.status === "pending" && (
                      <>
                        <Button size="sm" variant="ghost" onClick={() => updateTask(t.id, "snoozed", 60)}>
                          <Clock className="h-3.5 w-3.5" /> 1h
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => updateTask(t.id, "skipped")}>
                          <X className="h-3.5 w-3.5" /> Skip
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Result tracker */}
      {goal && (
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <h3 className="font-display font-bold text-lg">Track Your Results</h3>
                <p className="text-xs text-muted-foreground">Two minutes. Real numbers. Real growth.</p>
              </div>
              <Button size="sm" onClick={() => setResOpen(true)}>
                {savedToday ? "Update" : "Log Today"} <ArrowRight className="ml-1 h-3 w-3" />
              </Button>
            </div>
            {savedToday && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <Stat icon={<Send className="h-3.5 w-3.5" />} label="Messages" value={savedToday.messages_sent} />
                <Stat icon={<MessageSquare className="h-3.5 w-3.5" />} label="Replies" value={savedToday.replies_received} />
                <Stat icon={<ShoppingBag className="h-3.5 w-3.5" />} label="Sales" value={savedToday.sales_made} />
                <Stat icon={<DollarSign className="h-3.5 w-3.5" />} label="Revenue" value={Number(savedToday.revenue).toLocaleString()} />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* AI Feedback */}
      {savedToday && (
        <Card className="border-blue-500/20">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <BrainCircuit className="h-5 w-5 text-blue-500" />
                <h3 className="font-display font-bold text-lg">AI Coach Feedback</h3>
              </div>
              <Button size="sm" variant="outline" onClick={generateInsights} disabled={insightLoading}>
                {insightLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                <span className="ml-1">{insights ? "Regenerate" : "Get Insights"}</span>
              </Button>
            </div>
            {insights ? (
              <div className="text-sm whitespace-pre-wrap leading-relaxed">{insights}</div>
            ) : (
              <p className="text-sm text-muted-foreground">Free 1x per day. Tap "Get Insights" once you've logged today's numbers.</p>
            )}
            {insights && (
              <div className="flex flex-wrap gap-2 mt-4">
                <Link to="/tools/strategy"><Button size="sm" variant="default">Improve My Strategy</Button></Link>
                <Button size="sm" variant="outline" onClick={generateInsights} disabled={insightLoading}>Regenerate Better Version</Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Goal setup dialog */}
      <Dialog open={setupOpen} onOpenChange={setSetupOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{goal ? "Edit your goal" : "Set your goal"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Goal</Label>
              <Select value={goalType} onValueChange={setGoalType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {GOAL_TYPES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Skill or business type</Label>
              <Input placeholder="e.g. Web design, Fashion brand, Coaching" value={businessType} onChange={e => setBusinessType(e.target.value)} />
            </div>
            <div>
              <Label>Daily budget (credits or USD)</Label>
              <Input type="number" min={0} value={budget} onChange={e => setBudget(parseInt(e.target.value || "0"))} />
            </div>
            <div>
              <Label>Preferred platform</Label>
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PLATFORMS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSetupOpen(false)}>Cancel</Button>
            <Button onClick={saveGoal}>Save Goal</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Results dialog */}
      <Dialog open={resOpen} onOpenChange={setResOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Track today's results</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Messages sent</Label><Input type="number" min={0} value={messagesSent} onChange={e => setMessagesSent(parseInt(e.target.value || "0"))} /></div>
            <div><Label>Replies received</Label><Input type="number" min={0} value={replies} onChange={e => setReplies(parseInt(e.target.value || "0"))} /></div>
            <div><Label>Sales made</Label><Input type="number" min={0} value={sales} onChange={e => setSales(parseInt(e.target.value || "0"))} /></div>
            <div><Label>Revenue (optional)</Label><Input type="number" min={0} value={revenue} onChange={e => setRevenue(parseFloat(e.target.value || "0"))} /></div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setResOpen(false)}>Cancel</Button>
            <Button onClick={saveResults}>Save Results</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Task Email Action Modal */}
      <SendEmailDialog
        open={emailModal.open}
        onOpenChange={(open) => setEmailModal((p) => ({ ...p, open }))}
        initialSubject={emailModal.subject}
        initialBody={emailModal.body}
      />
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number | string }) {
  return (
    <div className="rounded-lg border border-border bg-card/60 p-2">
      <div className="flex items-center justify-center gap-1 text-muted-foreground text-[10px] uppercase tracking-wide">{icon}{label}</div>
      <div className="font-display font-bold text-base mt-0.5">{value}</div>
    </div>
  );
}