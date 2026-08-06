import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Target, CheckCircle2, Circle, Trophy, ArrowRight, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Helmet } from "react-helmet-async";

type Template = {
  id: string; title: string; objective: string; category: string;
  difficulty: string; reward_credits: number; tasks: any;
};
type Mission = {
  id: string; title: string; objective: string; category: string;
  reward_credits: number; status: string; progress: number; template_id: string | null;
};
type Task = {
  id: string; mission_id: string; title: string; detail: string | null;
  tool_key: string | null; status: string; sort_order: number;
};

export default function MissionsPage() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [routes, setRoutes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const [t, m, tk, reg] = await Promise.all([
      supabase.from("mission_templates").select("*").eq("is_active", true).order("sort_order"),
      user ? supabase.from("user_missions").select("*").eq("user_id", user.id).order("created_at", { ascending: false }) : Promise.resolve({ data: [] } as any),
      user ? supabase.from("mission_tasks").select("*").eq("user_id", user.id).order("sort_order") : Promise.resolve({ data: [] } as any),
      supabase.from("tool_registry").select("tool_key, route").eq("is_active", true),
    ]);
    setTemplates((t.data || []) as Template[]);
    setMissions((m.data || []) as Mission[]);
    setTasks((tk.data || []) as Task[]);
    const map: Record<string, string> = {};
    (reg.data || []).forEach((r: any) => { if (r.route) map[r.tool_key] = r.route; });
    setRoutes(map);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user]);

  const startMission = async (tpl: Template) => {
    if (!user) { toast.error("Sign in to start a mission"); return; }
    setBusy(tpl.id);
    const { data: mission, error } = await supabase
      .from("user_missions")
      .insert({
        user_id: user.id, template_id: tpl.id, title: tpl.title,
        objective: tpl.objective, category: tpl.category,
        reward_credits: tpl.reward_credits, source: "template",
      })
      .select("*").single();
    if (error || !mission) { setBusy(null); toast.error("Could not start this mission"); return; }
    const rows = (Array.isArray(tpl.tasks) ? tpl.tasks : []).map((t: any, i: number) => ({
      mission_id: mission.id, user_id: user.id, title: t.title,
      detail: t.detail ?? null, tool_key: t.tool_key && t.tool_key !== "none" ? t.tool_key : null,
      sort_order: i,
    }));
    if (rows.length) await supabase.from("mission_tasks").insert(rows);
    setBusy(null);
    toast.success("Mission started");
    load();
  };

  const completeTask = async (task: Task) => {
    setBusy(task.id);
    const { error } = await supabase.from("mission_tasks").update({ status: "done" }).eq("id", task.id);
    if (error) { setBusy(null); toast.error("Could not update the task"); return; }
    const siblings = tasks.filter((t) => t.mission_id === task.mission_id);
    const doneCount = siblings.filter((t) => t.id === task.id || t.status === "done").length;
    const progress = Math.round((doneCount / Math.max(1, siblings.length)) * 100);
    const mission = missions.find((m) => m.id === task.mission_id);
    const finished = progress >= 100;
    await supabase.from("user_missions").update({
      progress,
      status: finished ? "completed" : "active",
      completed_at: finished ? new Date().toISOString() : null,
    }).eq("id", task.mission_id);

    if (finished && mission && user && mission.status !== "completed") {
      const { data: wallet } = await supabase.from("credit_wallets").select("balance").eq("user_id", user.id).maybeSingle();
      if (wallet) {
        await supabase.from("credit_wallets")
          .update({ balance: wallet.balance + mission.reward_credits })
          .eq("user_id", user.id);
      }
      toast.success(`Mission complete. ${mission.reward_credits} credits added to your wallet.`);
    } else {
      toast.success("Task done");
    }
    setBusy(null);
    load();
  };

  const activeMissions = missions.filter((m) => m.status !== "completed");
  const doneMissions = missions.filter((m) => m.status === "completed");
  const startedTemplateIds = new Set(missions.map((m) => m.template_id).filter(Boolean) as string[]);

  return (
    <AppLayout>
      <Helmet>
        <title>Business Missions | HustlePro AI</title>
        <meta name="description" content="Guided business missions that walk you from idea to your first paying customer, step by step." />
      </Helmet>

      <div className="space-y-6">
        <header className="rounded-2xl border bg-gradient-to-br from-primary/10 to-accent/10 p-5">
          <div className="flex items-center gap-2 text-primary">
            <Target className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Missions</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold">Finish missions, earn credits</h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Each mission is a short, guided path with real tasks. Complete every task and the reward lands in your wallet.
          </p>
        </header>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : (
          <>
            {activeMissions.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-lg font-semibold">In progress</h2>
                {activeMissions.map((m) => {
                  const mTasks = tasks.filter((t) => t.mission_id === m.id);
                  return (
                    <Card key={m.id}>
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <CardTitle className="text-base">{m.title}</CardTitle>
                            <p className="mt-1 text-sm text-muted-foreground">{m.objective}</p>
                          </div>
                          <Badge variant="secondary">{m.reward_credits} credits</Badge>
                        </div>
                        <Progress value={m.progress} className="mt-3 h-2" />
                      </CardHeader>
                      <CardContent className="space-y-2">
                        {mTasks.map((t) => (
                          <div key={t.id} className="flex items-center gap-3 rounded-lg border p-3">
                            <button onClick={() => t.status !== "done" && completeTask(t)} disabled={busy === t.id} aria-label="Complete task">
                              {t.status === "done"
                                ? <CheckCircle2 className="h-5 w-5 text-primary" />
                                : <Circle className="h-5 w-5 text-muted-foreground" />}
                            </button>
                            <div className="min-w-0 flex-1">
                              <p className={`text-sm font-medium ${t.status === "done" ? "line-through text-muted-foreground" : ""}`}>{t.title}</p>
                              {t.detail && <p className="text-xs text-muted-foreground">{t.detail}</p>}
                            </div>
                            {t.tool_key && routes[t.tool_key] && (
                              <Link to={routes[t.tool_key]}>
                                <Button size="sm" variant="outline">Open <ArrowRight className="ml-1 h-3.5 w-3.5" /></Button>
                              </Link>
                            )}
                          </div>
                        ))}
                        {!mTasks.length && <p className="text-sm text-muted-foreground">No tasks on this mission yet.</p>}
                      </CardContent>
                    </Card>
                  );
                })}
              </section>
            )}

            <section className="space-y-3">
              <h2 className="font-display text-lg font-semibold">Available missions</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {templates.map((tpl) => (
                  <Card key={tpl.id} className="flex flex-col">
                    <CardHeader className="pb-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="capitalize">{tpl.category}</Badge>
                        <Badge variant="secondary" className="capitalize">{tpl.difficulty}</Badge>
                      </div>
                      <CardTitle className="mt-2 text-base">{tpl.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col justify-between gap-3">
                      <p className="text-sm text-muted-foreground">{tpl.objective}</p>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 text-sm font-medium text-accent">
                          <Trophy className="h-4 w-4" /> {tpl.reward_credits} credits
                        </span>
                        <Button size="sm" disabled={busy === tpl.id} onClick={() => startMission(tpl)}>
                          {startedTemplateIds.has(tpl.id) ? "Start again" : "Start mission"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>

            {doneMissions.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-lg font-semibold">Completed</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {doneMissions.map((m) => (
                    <div key={m.id} className="flex items-center gap-3 rounded-xl border bg-muted/40 p-4">
                      <CheckCircle2 className="h-5 w-5 text-primary" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{m.title}</p>
                        <p className="text-xs text-muted-foreground">+{m.reward_credits} credits earned</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
