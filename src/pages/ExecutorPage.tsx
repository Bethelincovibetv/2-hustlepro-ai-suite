import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  Bot, Sparkles, Loader2, Copy, Check, Palette, Zap, Clock, RefreshCw,
  Mail, MessageCircle, Megaphone, FileText, Video, Image as ImageIcon,
  ShoppingBag, CalendarClock, CheckCircle2, Lock, Target,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { isSupabaseConfigured } from "@/lib/backendConfig";
import { useAuth } from "@/contexts/AuthContext";
import { notifyOutOfCredits } from "@/lib/credits";
import { setPrefill } from "@/lib/prefill";
import BrandDesignerDialog, { BrandProfile } from "@/components/executor/BrandDesignerDialog";

type Pricing = {
  id: string; label: string; duration_days: number; credit_cost: number;
  daily_action_limit: number; is_active: boolean; sort_order: number;
};

type Subscription = {
  id: string; user_id: string; plan_label: string; expires_at: string;
  daily_action_limit: number; credits_paid: number;
};

type Assets = {
  whatsapp_message?: string; email_subject?: string; email_body?: string;
  facebook_post?: string; instagram_caption?: string; linkedin_post?: string;
  hashtags?: string[]; call_to_action?: string; call_script?: string;
  follow_up_message?: string; proposal_outline?: string; ad_copy?: string;
  product_description?: string; video_script?: string; flyer_prompt?: string;
  target_list?: string;
};

type Action = {
  id: string; plan_id: string; category: string; title: string; why: string | null;
  priority: number; status: string; assets: Assets; flyer_url: string | null;
  suggested_time: string | null; scheduled_for: string | null;
};

type Plan = { id: string; mission: string; focus: string | null; plan_date: string };

const CATEGORY_META: Record<string, { label: string; className: string }> = {
  priority: { label: "Priority", className: "bg-primary/12 text-primary" },
  marketing: { label: "Marketing", className: "bg-accent/15 text-accent" },
  sales: { label: "Sales", className: "bg-green-500/15 text-green-600" },
  followup: { label: "Follow-up", className: "bg-blue-500/15 text-blue-500" },
  growth: { label: "Growth", className: "bg-purple-500/15 text-purple-500" },
};

const todayStr = () => new Date().toISOString().slice(0, 10);

function CopyBtn({ text, label = "Copy" }: { text?: string; label?: string }) {
  const [done, setDone] = useState(false);
  if (!text) return null;
  return (
    <Button size="sm" variant="outline" className="h-8 text-xs"
      onClick={() => { navigator.clipboard.writeText(text); setDone(true); toast.success("Copied"); setTimeout(() => setDone(false), 1500); }}>
      {done ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}<span className="ml-1">{label}</span>
    </Button>
  );
}

export default function ExecutorPage() {
  const { user, credits, refreshCredits } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [pricing, setPricing] = useState<Pricing[]>([]);
  const [sub, setSub] = useState<Subscription | null>(null);
  const [brand, setBrand] = useState<BrandProfile | null>(null);
  const [brandOpen, setBrandOpen] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [actions, setActions] = useState<Action[]>([]);
  const [building, setBuilding] = useState(false);
  const [activating, setActivating] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ action: Action; field: keyof Assets } | null>(null);
  const [editValue, setEditValue] = useState("");
  const [scheduling, setScheduling] = useState<Action | null>(null);
  const [scheduleValue, setScheduleValue] = useState("");

  const active = !!sub && new Date(sub.expires_at) > new Date();
  const daysLeft = sub ? Math.max(0, Math.ceil((new Date(sub.expires_at).getTime() - Date.now()) / 86400000)) : 0;

  const load = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    if (!isSupabaseConfigured()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [pr, sb, br, pl] = await Promise.all([
      (supabase as any).from("executor_pricing").select("*").eq("is_active", true).order("sort_order"),
      (supabase as any).from("executor_subscriptions").select("*").eq("user_id", user.id).maybeSingle(),
      (supabase as any).from("brand_profiles").select("*").eq("user_id", user.id).maybeSingle(),
      (supabase as any).from("executor_plans").select("*").eq("user_id", user.id).eq("plan_date", todayStr()).maybeSingle(),
    ]);
    setPricing((pr.data as Pricing[]) || []);
    setSub((sb.data as Subscription) || null);
    setBrand((br.data as BrandProfile) || null);
    const todaysPlan = (pl.data as Plan) || null;
    setPlan(todaysPlan);
    if (todaysPlan) {
      const { data } = await (supabase as any)
        .from("executor_actions").select("*").eq("plan_id", todaysPlan.id).order("priority");
      setActions((data as Action[]) || []);
    } else {
      setActions([]);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { void load(); }, [load]);

  async function activate(p: Pricing) {
    if (!user) return;
    if (credits < p.credit_cost) return notifyOutOfCredits("activate HustlePro Executor");
    setActivating(p.id);
    try {
      const { error: walletErr } = await supabase
        .from("credit_wallets").update({ balance: credits - p.credit_cost }).eq("user_id", user.id);
      if (walletErr) throw walletErr;

      const base = active && sub ? new Date(sub.expires_at) : new Date();
      const expires = new Date(base.getTime() + p.duration_days * 86400000).toISOString();

      const { data, error } = await (supabase as any).from("executor_subscriptions").upsert({
        user_id: user.id,
        plan_label: p.label,
        pricing_id: p.id,
        credits_paid: p.credit_cost,
        daily_action_limit: p.daily_action_limit,
        started_at: new Date().toISOString(),
        expires_at: expires,
      }, { onConflict: "user_id" }).select().single();
      if (error) throw error;

      setSub(data as Subscription);
      await refreshCredits();
      toast.success(`HustlePro Executor active for ${p.duration_days} days`);
      if (!brand) setBrandOpen(true);
    } catch (e: any) {
      toast.error(e.message || "Activation failed");
    } finally { setActivating(null); }
  }

  async function buildPlan() {
    if (!user) return;
    setBuilding(true);
    try {
      let goal: any = null;
      if (isSupabaseConfigured()) {
        const { data: g } = await supabase
          .from("user_goals").select("*").eq("user_id", user.id).eq("is_active", true)
          .order("created_at", { ascending: false }).limit(1).maybeSingle();
        goal = g;
      } else {
        try {
          const raw = localStorage.getItem(`hp_exec_goal_${user.id}`);
          goal = raw ? JSON.parse(raw) : null;
        } catch {}
      }

      const response = await fetch("/api/ai/executor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "plan", goal, brand }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data?.error) throw new Error(data?.error || "Could not build your plan");
      const list = (data?.actions || []) as any[];
      if (list.length === 0) throw new Error("The Executor returned no actions. Try again.");

      if (!isSupabaseConfigured()) {
        const localPlan: Plan = {
          id: `local-plan-${Date.now()}`,
          mission: data.mission || "Move one deal forward today.",
          focus: data.focus || null,
          plan_date: todayStr(),
        };
        const localActions: Action[] = list.slice(0, sub?.daily_action_limit || 8).map((a, i) => ({
          id: `local-act-${Date.now()}-${i}`,
          plan_id: localPlan.id,
          category: (a.category || "priority").toLowerCase(),
          title: a.title,
          why: a.why || null,
          priority: a.priority ?? i + 1,
          status: "pending",
          suggested_time: a.suggested_time || null,
          scheduled_for: null,
          flyer_url: null,
          assets: a.assets || {},
        }));
        setPlan(localPlan);
        setActions(localActions);
        toast.success("Today's mission is ready — everything is already written for you");
        return;
      }

      // Replace today's plan
      if (plan) await (supabase as any).from("executor_plans").delete().eq("id", plan.id);
      const { data: newPlan, error: planErr } = await (supabase as any).from("executor_plans").insert({
        user_id: user.id,
        plan_date: todayStr(),
        mission: data.mission || "Move one deal forward today.",
        focus: data.focus || null,
        goal_snapshot: goal || null,
      }).select().single();
      if (planErr) throw planErr;

      const rows = list.slice(0, sub?.daily_action_limit || 8).map((a, i) => ({
        plan_id: newPlan.id,
        user_id: user.id,
        category: (a.category || "priority").toLowerCase(),
        title: a.title,
        why: a.why || null,
        priority: a.priority ?? i + 1,
        suggested_time: a.suggested_time || null,
        assets: a.assets || {},
      }));
      const { data: inserted, error: actErr } = await (supabase as any).from("executor_actions").insert(rows).select();
      if (actErr) throw actErr;

      setPlan(newPlan as Plan);
      setActions((inserted as Action[]) || []);
      toast.success("Today's mission is ready — everything is already written for you");
    } catch (e: any) {
      toast.error(e.message || "Could not build your plan");
    } finally { setBuilding(false); }
  }

  async function regenerateAssets(a: Action) {
    setBusyAction(a.id);
    try {
      let goal: any = null;
      if (isSupabaseConfigured()) {
        const { data: g } = await supabase
          .from("user_goals").select("*").eq("user_id", user!.id).eq("is_active", true)
          .order("created_at", { ascending: false }).limit(1).maybeSingle();
        goal = g;
      }
      const response = await fetch("/api/ai/executor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "action_assets", goal, brand, action: a }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data?.error) throw new Error(data?.error || "Could not refresh assets");
      const fresh = data?.actions?.[0];
      if (!fresh) throw new Error("No assets returned");
      await patchAction(a.id, { assets: fresh.assets || {} });
      toast.success("Assets refreshed");
    } catch (e: any) {
      toast.error(e.message || "Could not refresh assets");
    } finally { setBusyAction(null); }
  }

  async function generateFlyer(a: Action) {
    setBusyAction(a.id + "-flyer");
    try {
      const response = await fetch("/api/ai/executor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "flyer", brand, action: a }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data?.error) throw new Error(data?.error || "Flyer generation failed");
      if (!data?.imageUrl) throw new Error("No flyer returned");
      await patchAction(a.id, { flyer_url: data.imageUrl });
      toast.success("Branded flyer ready");
    } catch (e: any) {
      toast.error(e.message || "Flyer generation failed");
    } finally { setBusyAction(null); }
  }

  async function patchAction(id: string, patch: Partial<Action>) {
    if (!isSupabaseConfigured()) {
      setActions((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } as Action : x)));
      return;
    }
    const { error } = await (supabase as any).from("executor_actions").update(patch).eq("id", id);
    if (error) { toast.error(error.message); return; }
    setActions((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } as Action : x)));
  }

  function openEditor(a: Action, field: keyof Assets) {
    setEditing({ action: a, field });
    setEditValue((a.assets?.[field] as string) || "");
  }

  async function saveEdit() {
    if (!editing) return;
    const { action, field } = editing;
    await patchAction(action.id, { assets: { ...action.assets, [field]: editValue } });
    setEditing(null);
    toast.success("Saved");
  }

  async function saveSchedule() {
    if (!scheduling || !scheduleValue) return;
    await patchAction(scheduling.id, { scheduled_for: new Date(scheduleValue).toISOString() });
    setScheduling(null);
    setScheduleValue("");
    toast.success("Task scheduled");
  }

  function sendWhatsApp(a: Action) {
    const text = a.assets?.whatsapp_message || a.assets?.call_to_action || a.title;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  }

  function openTool(tool: string, path: string, data: Record<string, string | undefined>) {
    setPrefill(tool, data);
    navigate(path);
  }

  const done = useMemo(() => actions.filter((a) => a.status === "done").length, [actions]);
  const pct = actions.length ? Math.round((done / actions.length) * 100) : 0;

  if (!user) {
    return (
      <AppLayout>
        <div className="container py-16 text-center space-y-4">
          <Bot className="h-10 w-10 mx-auto text-primary" />
          <h1 className="text-xl font-display font-bold">Sign in to hire your AI Executor</h1>
          <Button variant="hero" onClick={() => navigate("/auth")}>Sign In</Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="container py-6 max-w-3xl space-y-5">
        {/* Hero */}
        <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-accent/5 to-transparent p-5">
          <div className="flex items-start gap-3">
            <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary to-accent text-primary-foreground flex items-center justify-center shrink-0">
              <Bot className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-display font-bold">HustlePro Executor</h1>
                {active
                  ? <Badge className="bg-green-600 text-white text-[10px]">Active · {daysLeft}d left</Badge>
                  : <Badge variant="secondary" className="text-[10px]">Not active</Badge>}
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Your AI employee. It doesn't tell you what to do — it prepares every message, post, flyer and script so you just review and publish.
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <Button size="sm" variant="outline" onClick={() => setBrandOpen(true)}>
                  <Palette className="h-3.5 w-3.5 mr-1" /> {brand ? "Edit brand" : "Set up brand"}
                </Button>
                {active && (
                  <Button size="sm" variant="hero" onClick={buildPlan} disabled={building}>
                    {building ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Sparkles className="h-3.5 w-3.5 mr-1" />}
                    {plan ? "Rebuild today's mission" : "Build today's mission"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        {loading && (
          <div className="py-16 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" /></div>
        )}

        {/* Subscription gate */}
        {!loading && !active && (
          <Card className="border-accent/30">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-accent" />
                <h2 className="font-display font-bold">Activate your AI employee</h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Pay once with credits and the Executor works for you every single day until it expires.
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {pricing.map((p) => (
                  <div key={p.id} className="rounded-xl border border-border p-4 flex flex-col gap-2">
                    <p className="font-semibold">{p.label}</p>
                    <p className="text-2xl font-display font-bold flex items-center gap-1">
                      <Zap className="h-4 w-4 text-accent" />{p.credit_cost}
                    </p>
                    <p className="text-xs text-muted-foreground">{p.duration_days} days · up to {p.daily_action_limit} prepared actions/day</p>
                    <Button size="sm" className="mt-auto" variant="hero" disabled={activating === p.id} onClick={() => activate(p)}>
                      {activating === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Activate"}
                    </Button>
                  </div>
                ))}
                {pricing.length === 0 && <p className="text-sm text-muted-foreground">No plans available yet.</p>}
              </div>
              <p className="text-xs text-muted-foreground">Your balance: {credits} credits</p>
            </CardContent>
          </Card>
        )}

        {/* Renewal strip */}
        {!loading && active && (
          <Card>
            <CardContent className="p-4 flex items-center justify-between gap-3 flex-wrap">
              <div className="text-sm">
                <p className="font-semibold">{sub?.plan_label} plan</p>
                <p className="text-xs text-muted-foreground">Expires {new Date(sub!.expires_at).toLocaleDateString()} · {sub?.daily_action_limit} actions/day</p>
              </div>
              <div className="flex gap-2 flex-wrap">
                {pricing.map((p) => (
                  <Button key={p.id} size="sm" variant="outline" disabled={activating === p.id} onClick={() => activate(p)}>
                    {activating === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <>+{p.label} · {p.credit_cost}<Zap className="h-3 w-3 ml-1 text-accent" /></>}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Mission */}
        {!loading && active && plan && (
          <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-primary">
                <Target className="h-3.5 w-3.5" /> Today's mission
              </div>
              <p className="font-display font-bold text-lg leading-snug">{plan.mission}</p>
              {plan.focus && <p className="text-sm text-muted-foreground">Focus metric: {plan.focus}</p>}
              <div className="flex items-center justify-between text-xs">
                <span>{done} of {actions.length} actions executed</span>
                <span className="font-semibold">{pct}%</span>
              </div>
              <Progress value={pct} className="h-2" />
            </CardContent>
          </Card>
        )}

        {!loading && active && !plan && (
          <Card>
            <CardContent className="p-6 text-center space-y-3">
              <Sparkles className="h-8 w-8 mx-auto text-accent" />
              <h3 className="font-semibold">Your Executor is standing by</h3>
              <p className="text-sm text-muted-foreground">Build today's mission and it will write every message, caption, script and flyer brief before you touch anything.</p>
              <Button variant="hero" onClick={buildPlan} disabled={building}>
                {building ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Preparing your day…</> : "Build today's mission"}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Actions */}
        {active && actions.map((a) => {
          const meta = CATEGORY_META[a.category] || CATEGORY_META.priority;
          const as = a.assets || {};
          return (
            <Card key={a.id} className={a.status === "done" ? "opacity-70" : ""}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.className}`}>{meta.label}</span>
                      {a.suggested_time && (
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />{a.suggested_time}</span>
                      )}
                      {a.scheduled_for && (
                        <Badge variant="outline" className="text-[10px]">Scheduled {new Date(a.scheduled_for).toLocaleString()}</Badge>
                      )}
                    </div>
                    <h3 className={`font-semibold mt-1.5 ${a.status === "done" ? "line-through" : ""}`}>{a.title}</h3>
                    {a.why && <p className="text-xs text-muted-foreground mt-1">{a.why}</p>}
                  </div>
                  <Button size="sm" variant={a.status === "done" ? "outline" : "secondary"} className="h-8 text-xs shrink-0"
                    onClick={() => patchAction(a.id, { status: a.status === "done" ? "pending" : "done" })}>
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" />{a.status === "done" ? "Undo" : "Done"}
                  </Button>
                </div>

                {as.target_list && (
                  <div className="rounded-lg bg-muted/60 p-3 text-xs">
                    <p className="font-semibold mb-1">Who to contact</p>
                    <p className="whitespace-pre-wrap text-muted-foreground">{as.target_list}</p>
                  </div>
                )}

                {/* Prepared assets */}
                <Tabs defaultValue="whatsapp">
                  <TabsList className="flex flex-wrap h-auto gap-1 bg-muted/60">
                    <TabsTrigger value="whatsapp" className="text-xs">WhatsApp</TabsTrigger>
                    <TabsTrigger value="email" className="text-xs">Email</TabsTrigger>
                    <TabsTrigger value="social" className="text-xs">Social</TabsTrigger>
                    <TabsTrigger value="video" className="text-xs">Video</TabsTrigger>
                    <TabsTrigger value="sales" className="text-xs">Sales</TabsTrigger>
                    <TabsTrigger value="flyer" className="text-xs">Flyer</TabsTrigger>
                  </TabsList>

                  <TabsContent value="whatsapp" className="space-y-2 pt-3">
                    <AssetBlock label="WhatsApp message" value={as.whatsapp_message} onEdit={() => openEditor(a, "whatsapp_message")} />
                    <AssetBlock label="Call script" value={as.call_script} onEdit={() => openEditor(a, "call_script")} />
                    <AssetBlock label="Follow-up message" value={as.follow_up_message} onEdit={() => openEditor(a, "follow_up_message")} />
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" className="h-8 text-xs" onClick={() => sendWhatsApp(a)}>
                        <MessageCircle className="h-3.5 w-3.5 mr-1" /> Send on WhatsApp
                      </Button>
                      <CopyBtn text={as.whatsapp_message} label="Copy message" />
                    </div>
                  </TabsContent>

                  <TabsContent value="email" className="space-y-2 pt-3">
                    <AssetBlock label="Subject" value={as.email_subject} onEdit={() => openEditor(a, "email_subject")} />
                    <AssetBlock label="Email body" value={as.email_body} onEdit={() => openEditor(a, "email_body")} />
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" className="h-8 text-xs" onClick={() => openTool("email", "/tools/email", {
                        product: brand?.offer_summary || a.title,
                        audience: brand?.target_audience || as.target_list,
                        goal: `${a.title}. Subject already chosen: ${as.email_subject || ""}. Improve this prepared email: ${as.email_body || ""}`,
                      })}>
                        <Mail className="h-3.5 w-3.5 mr-1" /> Send with Email Generator
                      </Button>
                      <CopyBtn text={`${as.email_subject || ""}\n\n${as.email_body || ""}`} label="Copy email" />
                    </div>
                  </TabsContent>

                  <TabsContent value="social" className="space-y-2 pt-3">
                    <AssetBlock label="Facebook post" value={as.facebook_post} onEdit={() => openEditor(a, "facebook_post")} />
                    <AssetBlock label="Instagram caption" value={as.instagram_caption} onEdit={() => openEditor(a, "instagram_caption")} />
                    <AssetBlock label="LinkedIn post" value={as.linkedin_post} onEdit={() => openEditor(a, "linkedin_post")} />
                    {as.hashtags?.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {as.hashtags.map((h, i) => (
                          <span key={i} className="rounded-full bg-primary/10 text-primary px-2.5 py-0.5 text-[11px]">{h}</span>
                        ))}
                      </div>
                    ) : null}
                    {as.call_to_action && <p className="text-xs"><b>CTA:</b> {as.call_to_action}</p>}
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" className="h-8 text-xs" onClick={() => openTool("captions", "/tools/captions", {
                        topic: `${a.title}. Prepared draft: ${as.instagram_caption || as.facebook_post || ""}`,
                        platform: "Instagram",
                      })}>
                        <Megaphone className="h-3.5 w-3.5 mr-1" /> Publish with Social Generator
                      </Button>
                      <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => openTool("ad-copy", "/tools/ad-copy", {
                        product: brand?.offer_summary || a.title,
                        audience: brand?.target_audience || as.target_list,
                        benefits: as.ad_copy,
                      })}>
                        Boost as ad
                      </Button>
                      <CopyBtn text={`${as.instagram_caption || ""}\n\n${(as.hashtags || []).join(" ")}`} label="Copy caption" />
                    </div>
                  </TabsContent>

                  <TabsContent value="video" className="space-y-2 pt-3">
                    <AssetBlock label="Promo video script" value={as.video_script} onEdit={() => openEditor(a, "video_script")} />
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" className="h-8 text-xs" onClick={() => openTool("video-script", "/tools/video-script", {
                        topic: `${a.title}. Base script: ${as.video_script || ""}`,
                        style: brand?.personality || "",
                        duration: "45",
                      })}>
                        <Video className="h-3.5 w-3.5 mr-1" /> Generate Video
                      </Button>
                      <CopyBtn text={as.video_script} label="Copy script" />
                    </div>
                  </TabsContent>

                  <TabsContent value="sales" className="space-y-2 pt-3">
                    <AssetBlock label="Proposal outline" value={as.proposal_outline} onEdit={() => openEditor(a, "proposal_outline")} />
                    <AssetBlock label="Product description" value={as.product_description} onEdit={() => openEditor(a, "product_description")} />
                    <AssetBlock label="Ad copy" value={as.ad_copy} onEdit={() => openEditor(a, "ad_copy")} />
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" className="h-8 text-xs" onClick={() => openTool("proposal", "/tools/proposal", {
                        clientName: brand?.target_audience || "Prospective client",
                        projectDesc: `${a.title}. Prepared outline: ${as.proposal_outline || ""}`,
                      })}>
                        <FileText className="h-3.5 w-3.5 mr-1" /> Generate Proposal
                      </Button>
                      <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => navigate("/tools/sales-page")}>
                        <ShoppingBag className="h-3.5 w-3.5 mr-1" /> Create Sales Page
                      </Button>
                    </div>
                  </TabsContent>

                  <TabsContent value="flyer" className="space-y-2 pt-3">
                    {a.flyer_url ? (
                      <div className="space-y-2">
                        <img src={a.flyer_url} alt={`Flyer for ${a.title}`} className="w-full rounded-lg border border-border" />
                        <a href={a.flyer_url} download="flyer.png">
                          <Button size="sm" variant="outline" className="h-8 text-xs">Download flyer</Button>
                        </a>
                      </div>
                    ) : (
                      <AssetBlock label="Flyer design brief" value={as.flyer_prompt} onEdit={() => openEditor(a, "flyer_prompt")} />
                    )}
                    <Button size="sm" className="h-8 text-xs" disabled={busyAction === a.id + "-flyer"} onClick={() => generateFlyer(a)}>
                      {busyAction === a.id + "-flyer"
                        ? <><Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> Designing…</>
                        : <><ImageIcon className="h-3.5 w-3.5 mr-1" /> {a.flyer_url ? "Regenerate flyer" : "Generate branded flyer"}</>}
                    </Button>
                  </TabsContent>
                </Tabs>

                <div className="flex flex-wrap gap-2 pt-1 border-t border-border">
                  <Button size="sm" variant="ghost" className="h-8 text-xs mt-2" onClick={() => { setScheduling(a); setScheduleValue(""); }}>
                    <CalendarClock className="h-3.5 w-3.5 mr-1" /> Schedule task
                  </Button>
                  <Button size="sm" variant="ghost" className="h-8 text-xs mt-2" disabled={busyAction === a.id} onClick={() => regenerateAssets(a)}>
                    {busyAction === a.id ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <RefreshCw className="h-3.5 w-3.5 mr-1" />} Re-prepare assets
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <BrandDesignerDialog open={brandOpen} onOpenChange={setBrandOpen} brand={brand} onSaved={setBrand} />

      {/* Edit asset */}
      <Dialog open={!!editing} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit prepared content</DialogTitle></DialogHeader>
          <Textarea rows={12} value={editValue} onChange={(e) => setEditValue(e.target.value)} />
          <DialogFooter>
            <Button onClick={saveEdit} variant="hero" className="w-full">Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Schedule */}
      <Dialog open={!!scheduling} onOpenChange={(v) => !v && setScheduling(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Schedule this task</DialogTitle></DialogHeader>
          <div>
            <Label className="text-xs">When should you execute it?</Label>
            <Input type="datetime-local" value={scheduleValue} onChange={(e) => setScheduleValue(e.target.value)} />
          </div>
          <DialogFooter>
            <Button onClick={saveSchedule} variant="hero" className="w-full" disabled={!scheduleValue}>Schedule</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}

function AssetBlock({ label, value, onEdit }: { label: string; value?: string; onEdit: () => void }) {
  if (!value) return null;
  return (
    <div className="rounded-lg border border-border p-3">
      <div className="flex items-center justify-between gap-2 mb-1">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" className="h-7 text-[11px]" onClick={onEdit}>Edit</Button>
          <CopyBtn text={value} label="" />
        </div>
      </div>
      <p className="whitespace-pre-wrap text-sm">{value}</p>
    </div>
  );
}