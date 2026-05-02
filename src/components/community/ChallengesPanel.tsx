import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Trophy, Target, Plus, Trash2, CheckCircle2, Calendar } from "lucide-react";
import { toast } from "sonner";

interface Challenge {
  id: string;
  title: string;
  description: string | null;
  goal_type: string;
  target_value: number;
  reward_credits: number;
  starts_on: string;
  ends_on: string;
  is_active: boolean;
}

interface Participation {
  challenge_id: string;
  progress: number;
  completed: boolean;
}

export default function ChallengesPanel() {
  const { user, isAdmin } = useAuth();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [myParts, setMyParts] = useState<Record<string, Participation>>({});
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  // Admin form
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "", description: "", goal_type: "tasks_completed",
    target_value: 10, reward_credits: 5,
    ends_on: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  });

  const fetchAll = useCallback(async () => {
    const { data: chs } = await supabase
      .from("weekly_challenges")
      .select("*")
      .eq("is_active", true)
      .gte("ends_on", new Date().toISOString().slice(0, 10))
      .order("ends_on", { ascending: true });
    setChallenges((chs as any) || []);

    if (chs && chs.length && user) {
      const ids = chs.map((c: any) => c.id);
      const { data: parts } = await supabase
        .from("challenge_participants")
        .select("challenge_id, progress, completed")
        .eq("user_id", user.id)
        .in("challenge_id", ids);
      const map: Record<string, Participation> = {};
      (parts || []).forEach((p: any) => { map[p.challenge_id] = p; });
      setMyParts(map);

      const { data: allParts } = await supabase
        .from("challenge_participants")
        .select("challenge_id")
        .in("challenge_id", ids);
      const cmap: Record<string, number> = {};
      (allParts || []).forEach((p: any) => { cmap[p.challenge_id] = (cmap[p.challenge_id] || 0) + 1; });
      setCounts(cmap);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const join = async (c: Challenge) => {
    if (!user) return toast.error("Sign in first");
    const { error } = await supabase.from("challenge_participants").insert({
      challenge_id: c.id, user_id: user.id, progress: 0, completed: false,
    } as any);
    if (error) return toast.error("Already joined or failed");
    toast.success(`Joined: ${c.title}`);
    fetchAll();
  };

  const createChallenge = async () => {
    if (!form.title.trim()) return toast.error("Title required");
    const { error } = await supabase.from("weekly_challenges").insert(form as any);
    if (error) return toast.error(error.message);
    toast.success("Challenge created");
    setOpen(false);
    setForm({ ...form, title: "", description: "" });
    fetchAll();
  };

  const removeChallenge = async (id: string) => {
    if (!confirm("Delete this challenge?")) return;
    await supabase.from("weekly_challenges").delete().eq("id", id);
    fetchAll();
  };

  if (loading) return null;

  return (
    <Card className="mb-4 border-accent/30 bg-gradient-to-br from-accent/5 to-transparent">
      <CardContent className="py-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-accent" />
            <h3 className="font-display font-semibold">Weekly Challenges</h3>
          </div>
          {isAdmin && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline"><Plus className="h-3 w-3 mr-1" />New</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Create Challenge</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <div><Label>Title</Label><Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
                  <div><Label>Description</Label><Textarea rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
                  <div className="grid grid-cols-2 gap-2">
                    <div><Label>Target</Label><Input type="number" value={form.target_value} onChange={e => setForm({ ...form, target_value: parseInt(e.target.value) || 0 })} /></div>
                    <div><Label>Reward Credits</Label><Input type="number" value={form.reward_credits} onChange={e => setForm({ ...form, reward_credits: parseInt(e.target.value) || 0 })} /></div>
                  </div>
                  <div><Label>Ends On</Label><Input type="date" value={form.ends_on} onChange={e => setForm({ ...form, ends_on: e.target.value })} /></div>
                  <Button onClick={createChallenge} className="w-full">Create</Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {challenges.length === 0 ? (
          <p className="text-xs text-muted-foreground py-2">No active challenges. Check back soon!</p>
        ) : (
          <div className="space-y-3">
            {challenges.map(c => {
              const part = myParts[c.id];
              const pct = part ? Math.min(100, (part.progress / c.target_value) * 100) : 0;
              return (
                <div key={c.id} className="rounded-lg border border-border bg-card p-3">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm">{c.title}</p>
                      {c.description && <p className="text-xs text-muted-foreground mt-0.5">{c.description}</p>}
                    </div>
                    <Badge variant="secondary" className="text-xs shrink-0">+{c.reward_credits} 🪙</Badge>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2 flex-wrap">
                    <span className="flex items-center gap-1"><Target className="h-3 w-3" />{c.target_value} {c.goal_type.replace(/_/g, " ")}</span>
                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />ends {c.ends_on}</span>
                    <span>· {counts[c.id] || 0} joined</span>
                  </div>
                  {part ? (
                    <div>
                      <Progress value={pct} className="h-1.5 mb-1" />
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">{part.progress} / {c.target_value}</span>
                        {part.completed ? (
                          <span className="text-green-600 font-medium flex items-center gap-1"><CheckCircle2 className="h-3 w-3" />Completed</span>
                        ) : (
                          <span className="text-accent font-medium">In progress</span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <Button size="sm" variant="accent" className="w-full" onClick={() => join(c)}>Join Challenge</Button>
                  )}
                  {isAdmin && (
                    <Button size="sm" variant="ghost" className="w-full mt-1 h-7 text-xs text-destructive" onClick={() => removeChallenge(c.id)}>
                      <Trash2 className="h-3 w-3 mr-1" />Remove
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}