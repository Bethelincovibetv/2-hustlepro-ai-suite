import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Trophy, Flame, DollarSign } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Row {
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  value: number;
}

function startOfWeek(): string {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff)).toISOString().slice(0, 10);
}

export default function Leaderboard() {
  const [active, setActive] = useState<Row[]>([]);
  const [earners, setEarners] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const weekStart = startOfWeek();

      // Most Active: tasks done this week
      const { data: tasks } = await supabase
        .from("daily_tasks")
        .select("user_id")
        .eq("status", "done")
        .gte("task_date", weekStart);

      const taskMap: Record<string, number> = {};
      (tasks || []).forEach((t: any) => { taskMap[t.user_id] = (taskMap[t.user_id] || 0) + 1; });
      const taskTop = Object.entries(taskMap).sort((a, b) => b[1] - a[1]).slice(0, 10);

      // Top Earners: revenue this week, opt-in only
      const { data: results } = await supabase
        .from("daily_results")
        .select("user_id, revenue")
        .gte("result_date", weekStart);

      const revMap: Record<string, number> = {};
      (results || []).forEach((r: any) => { revMap[r.user_id] = (revMap[r.user_id] || 0) + Number(r.revenue || 0); });

      const allUserIds = [...new Set([...Object.keys(taskMap), ...Object.keys(revMap)])];
      const { data: profs } = await supabase
        .from("profiles")
        .select("user_id, display_name, avatar_url, opt_in_top_earners")
        .in("user_id", allUserIds.length ? allUserIds : ["00000000-0000-0000-0000-000000000000"]);

      const profMap = new Map((profs || []).map((p: any) => [p.user_id, p]));

      setActive(taskTop.map(([uid, val]) => {
        const p: any = profMap.get(uid);
        return { user_id: uid, display_name: p?.display_name || "User", avatar_url: p?.avatar_url || null, value: val };
      }));

      const earnerTop = Object.entries(revMap)
        .filter(([uid]) => (profMap.get(uid) as any)?.opt_in_top_earners)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

      setEarners(earnerTop.map(([uid, val]) => {
        const p: any = profMap.get(uid);
        return { user_id: uid, display_name: p?.display_name || "User", avatar_url: p?.avatar_url || null, value: val };
      }));
      setLoading(false);
    })();
  }, []);

  const renderRows = (rows: Row[], unit: string, icon: React.ReactNode) => (
    rows.length === 0 ? (
      <p className="text-xs text-muted-foreground py-4 text-center">No data yet this week.</p>
    ) : (
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={r.user_id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/40">
            <div className="w-6 text-center font-bold text-sm">
              {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}
            </div>
            <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary overflow-hidden shrink-0">
              {r.avatar_url ? <img src={r.avatar_url} alt="" className="h-full w-full object-cover" /> : (r.display_name || "U")[0].toUpperCase()}
            </div>
            <span className="flex-1 text-sm font-medium truncate">{r.display_name}</span>
            <Badge variant="secondary" className="text-xs gap-1">{icon}{r.value} {unit}</Badge>
          </div>
        ))}
      </div>
    )
  );

  return (
    <Card className="mb-4 border-primary/20">
      <CardContent className="py-4">
        <div className="flex items-center gap-2 mb-3">
          <Trophy className="h-5 w-5 text-primary" />
          <h3 className="font-display font-semibold">Weekly Leaderboard</h3>
        </div>
        <Tabs defaultValue="active">
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="active" className="text-xs"><Flame className="h-3 w-3 mr-1" />Most Active</TabsTrigger>
            <TabsTrigger value="earners" className="text-xs"><DollarSign className="h-3 w-3 mr-1" />Top Earners</TabsTrigger>
          </TabsList>
          <TabsContent value="active" className="mt-3">
            {loading ? <p className="text-xs text-muted-foreground py-4 text-center">Loading...</p> : renderRows(active, "tasks", <Flame className="h-3 w-3" />)}
          </TabsContent>
          <TabsContent value="earners" className="mt-3">
            {loading ? <p className="text-xs text-muted-foreground py-4 text-center">Loading...</p> : renderRows(earners, "", <DollarSign className="h-3 w-3" />)}
            <p className="text-xs text-muted-foreground text-center mt-2">Opt-in via your Profile to appear here.</p>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}