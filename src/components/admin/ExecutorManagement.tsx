import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Bot, Plus, Save, Trash2 } from "lucide-react";

type Pricing = {
  id: string; label: string; duration_days: number; credit_cost: number;
  daily_action_limit: number; allow_renewal: boolean; is_active: boolean; sort_order: number;
};

type Sub = {
  id: string; user_id: string; plan_label: string; expires_at: string;
  credits_paid: number; daily_action_limit: number;
};

export default function ExecutorManagement({ names }: { names: Record<string, string> }) {
  const [plans, setPlans] = useState<Pricing[]>([]);
  const [subs, setSubs] = useState<Sub[]>([]);
  const [newPlan, setNewPlan] = useState({ label: "", duration_days: "7", credit_cost: "25", daily_action_limit: "8" });

  useEffect(() => {
    (async () => {
      const [p, s] = await Promise.all([
        (supabase as any).from("executor_pricing").select("*").order("sort_order"),
        (supabase as any).from("executor_subscriptions").select("*").order("expires_at", { ascending: false }),
      ]);
      if (p.data) setPlans(p.data as Pricing[]);
      if (s.data) setSubs(s.data as Sub[]);
    })();
  }, []);

  const patch = (id: string, k: keyof Pricing, v: any) =>
    setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, [k]: v } : p)));

  const savePlan = async (p: Pricing) => {
    const { error } = await (supabase as any).from("executor_pricing").update({
      label: p.label,
      duration_days: Number(p.duration_days) || 7,
      credit_cost: Number(p.credit_cost) || 0,
      daily_action_limit: Number(p.daily_action_limit) || 8,
      allow_renewal: p.allow_renewal,
      is_active: p.is_active,
    }).eq("id", p.id);
    if (error) return toast.error(error.message);
    toast.success("Plan saved");
  };

  const addPlan = async () => {
    if (!newPlan.label.trim()) return toast.error("Add a label");
    const { data, error } = await (supabase as any).from("executor_pricing").insert({
      label: newPlan.label.trim(),
      duration_days: Number(newPlan.duration_days) || 7,
      credit_cost: Number(newPlan.credit_cost) || 0,
      daily_action_limit: Number(newPlan.daily_action_limit) || 8,
      sort_order: plans.length + 1,
    }).select().single();
    if (error) return toast.error(error.message);
    setPlans((prev) => [...prev, data as Pricing]);
    setNewPlan({ label: "", duration_days: "7", credit_cost: "25", daily_action_limit: "8" });
    toast.success("Plan added");
  };

  const removePlan = async (id: string) => {
    const { error } = await (supabase as any).from("executor_pricing").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setPlans((prev) => prev.filter((p) => p.id !== id));
    toast.success("Plan removed");
  };

  const extend = async (s: Sub, days: number) => {
    const base = new Date(s.expires_at) > new Date() ? new Date(s.expires_at) : new Date();
    const expires = new Date(base.getTime() + days * 86400000).toISOString();
    const { error } = await (supabase as any).from("executor_subscriptions").update({ expires_at: expires }).eq("id", s.id);
    if (error) return toast.error(error.message);
    setSubs((prev) => prev.map((x) => (x.id === s.id ? { ...x, expires_at: expires } : x)));
    toast.success(`Extended by ${days} days`);
  };

  const revoke = async (s: Sub) => {
    const expires = new Date().toISOString();
    const { error } = await (supabase as any).from("executor_subscriptions").update({ expires_at: expires }).eq("id", s.id);
    if (error) return toast.error(error.message);
    setSubs((prev) => prev.map((x) => (x.id === s.id ? { ...x, expires_at: expires } : x)));
    toast.success("Subscription expired");
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Bot className="h-4 w-4 text-primary" /> Executor activation packages</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">Set what users pay in credits, how long the Executor stays active, and how many prepared actions it produces each day.</p>
          {plans.map((p) => (
            <div key={p.id} className="rounded-lg border border-border p-3 space-y-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div><Label className="text-[10px]">Label</Label><Input className="h-8 text-xs" value={p.label} onChange={(e) => patch(p.id, "label", e.target.value)} /></div>
                <div><Label className="text-[10px]">Days</Label><Input className="h-8 text-xs" type="number" value={p.duration_days} onChange={(e) => patch(p.id, "duration_days", e.target.value)} /></div>
                <div><Label className="text-[10px]">Credit cost</Label><Input className="h-8 text-xs" type="number" value={p.credit_cost} onChange={(e) => patch(p.id, "credit_cost", e.target.value)} /></div>
                <div><Label className="text-[10px]">Actions/day</Label><Input className="h-8 text-xs" type="number" value={p.daily_action_limit} onChange={(e) => patch(p.id, "daily_action_limit", e.target.value)} /></div>
              </div>
              <div className="flex items-center gap-4 flex-wrap">
                <label className="flex items-center gap-2 text-xs"><Switch checked={p.is_active} onCheckedChange={(v) => patch(p.id, "is_active", v)} /> Active</label>
                <label className="flex items-center gap-2 text-xs"><Switch checked={p.allow_renewal} onCheckedChange={(v) => patch(p.id, "allow_renewal", v)} /> Renewable</label>
                <div className="flex-1" />
                <Button size="sm" className="h-8 text-xs" onClick={() => savePlan(p)}><Save className="h-3.5 w-3.5 mr-1" /> Save</Button>
                <Button size="sm" variant="destructive" className="h-8 text-xs" onClick={() => removePlan(p.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          ))}

          <div className="rounded-lg border border-dashed border-border p-3 space-y-2">
            <p className="text-xs font-semibold">Add a package</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Input className="h-8 text-xs" placeholder="Label" value={newPlan.label} onChange={(e) => setNewPlan({ ...newPlan, label: e.target.value })} />
              <Input className="h-8 text-xs" type="number" placeholder="Days" value={newPlan.duration_days} onChange={(e) => setNewPlan({ ...newPlan, duration_days: e.target.value })} />
              <Input className="h-8 text-xs" type="number" placeholder="Credits" value={newPlan.credit_cost} onChange={(e) => setNewPlan({ ...newPlan, credit_cost: e.target.value })} />
              <Input className="h-8 text-xs" type="number" placeholder="Actions/day" value={newPlan.daily_action_limit} onChange={(e) => setNewPlan({ ...newPlan, daily_action_limit: e.target.value })} />
            </div>
            <Button size="sm" className="h-8 text-xs" onClick={addPlan}><Plus className="h-3.5 w-3.5 mr-1" /> Add package</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Active subscribers ({subs.length})</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {subs.map((s) => {
            const live = new Date(s.expires_at) > new Date();
            return (
              <div key={s.id} className="flex items-center justify-between gap-2 flex-wrap rounded-lg border border-border p-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{names[s.user_id] || s.user_id.slice(0, 8)}</p>
                  <p className="text-xs text-muted-foreground">
                    {s.plan_label} · {live ? `expires ${new Date(s.expires_at).toLocaleDateString()}` : "expired"} · {s.daily_action_limit}/day
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge variant={live ? "default" : "secondary"} className="text-[10px]">{live ? "Active" : "Expired"}</Badge>
                  <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => extend(s, 7)}>+7d</Button>
                  <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => extend(s, 30)}>+30d</Button>
                  {live && <Button size="sm" variant="destructive" className="h-8 text-xs" onClick={() => revoke(s)}>Expire</Button>}
                </div>
              </div>
            );
          })}
          {subs.length === 0 && <p className="text-sm text-muted-foreground text-center py-3">Nobody has activated the Executor yet.</p>}
        </CardContent>
      </Card>
    </div>
  );
}