import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Search, RotateCcw, Power } from "lucide-react";

interface GoalRow {
  id: string; user_id: string; goal_type: string; business_type: string | null;
  budget: number | null; preferred_platform: string | null; is_active: boolean; created_at: string;
}

export default function GoalsManagement({ names }: { names: Record<string, string> }) {
  const [goals, setGoals] = useState<GoalRow[]>([]);
  const [tasks, setTasks] = useState<{ user_id: string; status: string }[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      const [g, t] = await Promise.all([
        supabase.from("user_goals").select("*").order("created_at", { ascending: false }),
        supabase.from("daily_tasks").select("user_id, status"),
      ]);
      if (g.data) setGoals(g.data as GoalRow[]);
      if (t.data) setTasks(t.data as any);
    })();
  }, []);

  const progressByUser = useMemo(() => {
    const m: Record<string, { done: number; total: number }> = {};
    tasks.forEach(t => {
      m[t.user_id] = m[t.user_id] || { done: 0, total: 0 };
      m[t.user_id].total += 1;
      if (t.status === "done") m[t.user_id].done += 1;
    });
    return m;
  }, [tasks]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return goals;
    return goals.filter(g =>
      (names[g.user_id] || "").toLowerCase().includes(s) ||
      g.goal_type.toLowerCase().includes(s) ||
      (g.business_type || "").toLowerCase().includes(s));
  }, [goals, q, names]);

  const activeCount = goals.filter(g => g.is_active).length;
  const avg = (() => {
    const vals = Object.values(progressByUser).map(p => p.total ? (p.done / p.total) * 100 : 0);
    return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
  })();

  const toggleActive = async (g: GoalRow) => {
    const { error } = await supabase.from("user_goals").update({ is_active: !g.is_active } as any).eq("id", g.id);
    if (error) return toast.error(error.message);
    setGoals(prev => prev.map(x => x.id === g.id ? { ...x, is_active: !g.is_active } : x));
    toast.success(g.is_active ? "Goal paused" : "Goal activated");
  };

  const resetTasks = async (g: GoalRow) => {
    const today = new Date().toISOString().slice(0, 10);
    const { error } = await supabase.from("daily_tasks").delete().eq("user_id", g.user_id).eq("task_date", today);
    if (error) return toast.error(error.message);
    toast.success("Today's plan reset — it regenerates on their next visit");
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <Card><CardContent className="p-4"><p className="text-2xl font-display font-bold">{goals.length}</p><p className="text-xs text-muted-foreground mt-1">Total goals</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-2xl font-display font-bold">{activeCount}</p><p className="text-xs text-muted-foreground mt-1">Active</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-2xl font-display font-bold">{avg}%</p><p className="text-xs text-muted-foreground mt-1">Avg completion</p></CardContent></Card>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input className="pl-9" placeholder="Search by user, goal or business type…" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      <div className="space-y-2">
        {filtered.map(g => {
          const p = progressByUser[g.user_id];
          const pct = p && p.total ? Math.round((p.done / p.total) * 100) : 0;
          return (
            <Card key={g.id}>
              <CardContent className="p-3 space-y-2">
                <div className="flex items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{names[g.user_id] || g.user_id.slice(0, 8)}</p>
                    <p className="text-xs text-muted-foreground capitalize truncate">
                      {g.goal_type.replace(/-/g, " ")}{g.business_type ? ` · ${g.business_type}` : ""}
                    </p>
                  </div>
                  <Badge variant={g.is_active ? "default" : "secondary"} className="text-[10px] shrink-0">
                    {g.is_active ? "Active" : "Paused"}
                  </Badge>
                </div>
                <div>
                  <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
                    <span>Task completion</span><span>{pct}% ({p?.done ?? 0}/{p?.total ?? 0})</span>
                  </div>
                  <Progress value={pct} className="h-1.5" />
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => toggleActive(g)}>
                    <Power className="h-3 w-3 mr-1" /> {g.is_active ? "Pause" : "Activate"}
                  </Button>
                  <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => resetTasks(g)}>
                    <RotateCcw className="h-3 w-3 mr-1" /> Reset today's plan
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {filtered.length === 0 && <p className="text-sm text-muted-foreground">No goals found.</p>}
      </div>
    </div>
  );
}