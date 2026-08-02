import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { Ban, Zap, ShieldCheck, ExternalLink, Loader2 } from "lucide-react";

export interface AdminUser {
  user_id: string;
  display_name: string | null;
  avatar_url?: string | null;
  bio?: string | null;
  is_banned?: boolean;
  created_at?: string | null;
  onboarding_completed?: boolean;
  push_opted_in?: boolean;
}

interface Bundle {
  roles: string[];
  wallet: any;
  vendor: any;
  goals: any[];
  generations: any[];
  purchases: any[];
  invoices: any[];
  posts: any[];
  listings: any[];
  websites: any[];
  tasks: any[];
  results: any[];
}

const EMPTY: Bundle = {
  roles: [], wallet: null, vendor: null, goals: [], generations: [], purchases: [],
  invoices: [], posts: [], listings: [], websites: [], tasks: [], results: [],
};

function Row({ label, value }: { label: string; value: any }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2 border-b border-border last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-xs font-medium text-right break-words max-w-[60%]">{value ?? "—"}</span>
    </div>
  );
}

export default function UserDetailSheet({
  user, open, onOpenChange, onBanChange, onBalanceChange,
}: {
  user: AdminUser | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onBanChange: (uid: string, banned: boolean) => void;
  onBalanceChange: (uid: string, balance: number) => void;
}) {
  const [data, setData] = useState<Bundle>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [creditAmt, setCreditAmt] = useState("");

  useEffect(() => {
    if (!open || !user) return;
    let cancelled = false;
    setLoading(true);
    setData(EMPTY);
    const uid = user.user_id;
    (async () => {
      const [roles, wallet, vendor, goals, gens, purchases, invoices, posts, listings, websites, tasks, results] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", uid),
        supabase.from("credit_wallets").select("*").eq("user_id", uid).maybeSingle(),
        supabase.from("credit_vendors").select("*").eq("user_id", uid).maybeSingle(),
        supabase.from("user_goals").select("*").eq("user_id", uid).order("created_at", { ascending: false }),
        supabase.from("generations").select("id, tool_type, credits_used, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(50),
        supabase.from("app_store_purchases").select("id, credits_paid, created_at, product_id").eq("user_id", uid).order("created_at", { ascending: false }).limit(20),
        supabase.from("invoices").select("id, invoice_number, total, currency, status, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(20),
        supabase.from("community_posts").select("id, content, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(20),
        supabase.from("business_listings").select("id, business_name, slug, is_approved").eq("user_id", uid),
        supabase.from("user_websites").select("id, slug, business_name, is_published").eq("user_id", uid),
        supabase.from("daily_tasks").select("id, title, status, task_date").eq("user_id", uid).order("task_date", { ascending: false }).limit(30),
        supabase.from("daily_results").select("*").eq("user_id", uid).order("result_date", { ascending: false }).limit(30),
      ]);
      if (cancelled) return;
      setData({
        roles: (roles.data || []).map((r: any) => r.role),
        wallet: wallet.data,
        vendor: vendor.data,
        goals: goals.data || [],
        generations: gens.data || [],
        purchases: purchases.data || [],
        invoices: invoices.data || [],
        posts: posts.data || [],
        listings: listings.data || [],
        websites: websites.data || [],
        tasks: tasks.data || [],
        results: results.data || [],
      });
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [open, user]);

  if (!user) return null;

  const balance = data.wallet?.balance ?? 0;
  const creditsSpent = data.generations.reduce((s, g) => s + (g.credits_used || 0), 0);
  const revenue = data.results.reduce((s, r) => s + Number(r.revenue || 0), 0);
  const messages = data.results.reduce((s, r) => s + (r.messages_sent || 0), 0);
  const sales = data.results.reduce((s, r) => s + (r.sales_made || 0), 0);
  const doneTasks = data.tasks.filter(t => t.status === "done").length;

  const addCredits = async () => {
    const amt = parseInt(creditAmt);
    if (isNaN(amt) || amt === 0) return toast.error("Enter an amount");
    const next = Math.max(0, balance + amt);
    const { error } = await supabase.from("credit_wallets").update({ balance: next } as any).eq("user_id", user.user_id);
    if (error) return toast.error(error.message);
    setData(d => ({ ...d, wallet: { ...(d.wallet || {}), balance: next } }));
    onBalanceChange(user.user_id, next);
    setCreditAmt("");
    toast.success(`Balance set to ${next}`);
  };

  const toggleBan = async () => {
    const next = !user.is_banned;
    const { error } = await supabase.from("profiles").update({ is_banned: next } as any).eq("user_id", user.user_id);
    if (error) return toast.error(error.message);
    onBanChange(user.user_id, next);
    toast.success(next ? "User banned" : "User unbanned");
  };

  const grantRole = async (role: string) => {
    const { error } = await supabase.from("user_roles").insert({ user_id: user.user_id, role } as any);
    if (error) return toast.error("Already has this role");
    setData(d => ({ ...d, roles: [...d.roles, role] }));
    toast.success(`Granted ${role}`);
  };

  const revokeRole = async (role: string) => {
    const { error } = await supabase.from("user_roles").delete().eq("user_id", user.user_id).eq("role", role as any);
    if (error) return toast.error(error.message);
    setData(d => ({ ...d, roles: d.roles.filter(r => r !== role) }));
    toast.success(`Revoked ${role}`);
  };

  const timeline = [
    ...data.generations.map(g => ({ at: g.created_at, text: `Used ${g.tool_type} (−${g.credits_used} credits)` })),
    ...data.purchases.map(p => ({ at: p.created_at, text: `Bought a store product (−${p.credits_paid} credits)` })),
    ...data.invoices.map(i => ({ at: i.created_at, text: `Invoice ${i.invoice_number} · ${i.status}` })),
    ...data.posts.map(p => ({ at: p.created_at, text: `Community post: ${String(p.content).slice(0, 60)}` })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, 60);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-xl p-0 flex flex-col">
        <SheetHeader className="p-4 border-b border-border">
          <SheetTitle className="flex items-center gap-3 text-left">
            {user.avatar_url
              ? <img src={user.avatar_url} alt={user.display_name || "User"} className="h-11 w-11 rounded-full object-cover" />
              : <div className="h-11 w-11 rounded-full bg-muted flex items-center justify-center font-bold">{(user.display_name || "U").slice(0, 1).toUpperCase()}</div>}
            <div className="min-w-0">
              <p className="truncate text-base">{user.display_name || "Unnamed user"}</p>
              <div className="flex gap-1 mt-1 flex-wrap">
                {user.is_banned && <Badge variant="destructive" className="text-[10px]">Banned</Badge>}
                {data.roles.map(r => <Badge key={r} className="text-[10px] capitalize">{r}</Badge>)}
                <Badge variant="secondary" className="text-[10px]">{balance} credits</Badge>
              </div>
            </div>
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto">
          {loading && (
            <div className="flex items-center justify-center py-10 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          )}
          <Tabs defaultValue="profile" className="w-full">
            <div className="px-3 pt-3 sticky top-0 bg-background z-10">
              <TabsList className="w-full grid grid-cols-5 h-9">
                <TabsTrigger value="profile" className="text-[11px]">Profile</TabsTrigger>
                <TabsTrigger value="credits" className="text-[11px]">Credits</TabsTrigger>
                <TabsTrigger value="activity" className="text-[11px]">Activity</TabsTrigger>
                <TabsTrigger value="content" className="text-[11px]">Content</TabsTrigger>
                <TabsTrigger value="goals" className="text-[11px]">Goals</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="profile" className="p-4 space-y-3 mt-0">
              <Card><CardContent className="p-3">
                <Row label="Display name" value={user.display_name} />
                <Row label="User ID" value={<span className="font-mono text-[10px]">{user.user_id}</span>} />
                <Row label="Registered" value={user.created_at ? new Date(user.created_at).toLocaleDateString() : "—"} />
                <Row label="Account status" value={user.is_banned ? "Banned" : "Active"} />
                <Row label="Onboarding" value={user.onboarding_completed ? "Completed" : "Not completed"} />
                <Row label="Push notifications" value={user.push_opted_in ? "Subscribed" : "Not subscribed"} />
                <Row label="Bio" value={user.bio} />
                <Row label="Plan" value={data.vendor ? "Vendor" : "Standard"} />
              </CardContent></Card>

              <Card><CardContent className="p-3 space-y-2">
                <p className="text-xs font-semibold">Roles & permissions</p>
                <div className="flex flex-wrap gap-2">
                  {["admin", "moderator", "vendor"].map(r => {
                    const has = data.roles.includes(r);
                    return (
                      <Button key={r} size="sm" variant={has ? "default" : "outline"} className="h-8 text-xs capitalize"
                        onClick={() => has ? revokeRole(r) : grantRole(r)}>
                        <ShieldCheck className="h-3 w-3 mr-1" /> {has ? `Revoke ${r}` : `Grant ${r}`}
                      </Button>
                    );
                  })}
                </div>
              </CardContent></Card>

              <Card><CardContent className="p-3 space-y-2">
                <p className="text-xs font-semibold">Sites & listings</p>
                {data.listings.map(l => (
                  <a key={l.id} href={`/businesses/${l.slug || ""}`} target="_blank" rel="noreferrer" className="flex items-center justify-between text-xs py-1">
                    <span className="truncate">{l.business_name}</span>
                    <ExternalLink className="h-3 w-3 text-muted-foreground" />
                  </a>
                ))}
                {data.websites.map(w => (
                  <a key={w.id} href={`/w/${w.slug}`} target="_blank" rel="noreferrer" className="flex items-center justify-between text-xs py-1">
                    <span className="truncate">{w.business_name} {w.is_published ? "" : "(draft)"}</span>
                    <ExternalLink className="h-3 w-3 text-muted-foreground" />
                  </a>
                ))}
                {data.listings.length === 0 && data.websites.length === 0 && <p className="text-xs text-muted-foreground">No sites or listings.</p>}
              </CardContent></Card>

              <Button variant={user.is_banned ? "outline" : "destructive"} className="w-full" onClick={toggleBan}>
                <Ban className="h-4 w-4 mr-1" /> {user.is_banned ? "Unban user" : "Ban user"}
              </Button>
            </TabsContent>

            <TabsContent value="credits" className="p-4 space-y-3 mt-0">
              <Card><CardContent className="p-3">
                <Row label="Current balance" value={`${balance} credits`} />
                <Row label="Total credits spent" value={creditsSpent} />
                <Row label="Last daily reset" value={data.wallet?.last_daily_reset || "—"} />
                {data.vendor && <Row label="Vendor stock" value={data.vendor.credit_stock} />}
                {data.vendor && <Row label="Vendor sales" value={data.vendor.total_sales || 0} />}
              </CardContent></Card>
              <div className="flex gap-2">
                <Input type="number" placeholder="Credits (+/−)" value={creditAmt} onChange={e => setCreditAmt(e.target.value)} />
                <Button onClick={addCredits}><Zap className="h-4 w-4 mr-1" /> Apply</Button>
              </div>
              <p className="text-xs font-semibold pt-2">Wallet history (tool usage)</p>
              <div className="divide-y divide-border rounded-xl border border-border">
                {data.generations.map(g => (
                  <div key={g.id} className="flex items-center justify-between px-3 py-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">{g.tool_type}</p>
                      <p className="text-[10px] text-muted-foreground">{new Date(g.created_at).toLocaleString()}</p>
                    </div>
                    <Badge variant="secondary" className="text-[10px]">−{g.credits_used}</Badge>
                  </div>
                ))}
                {data.generations.length === 0 && <p className="text-xs text-muted-foreground p-3">No usage yet.</p>}
              </div>
              <p className="text-xs font-semibold pt-2">Purchases</p>
              <div className="divide-y divide-border rounded-xl border border-border">
                {data.purchases.map(p => (
                  <div key={p.id} className="flex items-center justify-between px-3 py-2 text-xs">
                    <span>{new Date(p.created_at).toLocaleDateString()}</span>
                    <Badge variant="secondary" className="text-[10px]">−{p.credits_paid}</Badge>
                  </div>
                ))}
                {data.purchases.length === 0 && <p className="text-xs text-muted-foreground p-3">No purchases.</p>}
              </div>
            </TabsContent>

            <TabsContent value="activity" className="p-4 space-y-3 mt-0">
              <div className="grid grid-cols-2 gap-2">
                <Card><CardContent className="p-3"><p className="text-lg font-bold">{data.generations.length}</p><p className="text-[10px] text-muted-foreground">AI runs</p></CardContent></Card>
                <Card><CardContent className="p-3"><p className="text-lg font-bold">{doneTasks}/{data.tasks.length}</p><p className="text-[10px] text-muted-foreground">Tasks completed</p></CardContent></Card>
                <Card><CardContent className="p-3"><p className="text-lg font-bold">{messages}</p><p className="text-[10px] text-muted-foreground">Messages sent</p></CardContent></Card>
                <Card><CardContent className="p-3"><p className="text-lg font-bold">{sales} · ₦{revenue.toLocaleString()}</p><p className="text-[10px] text-muted-foreground">Sales · revenue</p></CardContent></Card>
              </div>
              <p className="text-xs font-semibold">Recent activity timeline</p>
              <div className="space-y-2">
                {timeline.map((t, i) => (
                  <div key={i} className="flex gap-2">
                    <div className="mt-1 h-2 w-2 rounded-full bg-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs truncate">{t.text}</p>
                      <p className="text-[10px] text-muted-foreground">{new Date(t.at).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
                {timeline.length === 0 && <p className="text-xs text-muted-foreground">No activity recorded.</p>}
              </div>
            </TabsContent>

            <TabsContent value="content" className="p-4 space-y-3 mt-0">
              <p className="text-xs font-semibold">Invoices</p>
              <div className="divide-y divide-border rounded-xl border border-border">
                {data.invoices.map(i => (
                  <div key={i.id} className="flex items-center justify-between px-3 py-2 text-xs">
                    <span className="truncate">{i.invoice_number}</span>
                    <span className="flex items-center gap-2">
                      <span>{i.currency} {Number(i.total).toLocaleString()}</span>
                      <Badge variant="secondary" className="text-[10px]">{i.status}</Badge>
                    </span>
                  </div>
                ))}
                {data.invoices.length === 0 && <p className="text-xs text-muted-foreground p-3">No invoices.</p>}
              </div>
              <p className="text-xs font-semibold pt-2">Community posts</p>
              <div className="divide-y divide-border rounded-xl border border-border">
                {data.posts.map(p => (
                  <div key={p.id} className="px-3 py-2">
                    <p className="text-xs line-clamp-2">{p.content}</p>
                    <p className="text-[10px] text-muted-foreground">{new Date(p.created_at).toLocaleString()}</p>
                  </div>
                ))}
                {data.posts.length === 0 && <p className="text-xs text-muted-foreground p-3">No posts.</p>}
              </div>
            </TabsContent>

            <TabsContent value="goals" className="p-4 space-y-3 mt-0">
              {data.goals.map(g => (
                <Card key={g.id}><CardContent className="p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold capitalize">{String(g.goal_type).replace(/-/g, " ")}</p>
                    <Badge variant={g.is_active ? "default" : "secondary"} className="text-[10px]">{g.is_active ? "Active" : "Inactive"}</Badge>
                  </div>
                  <Row label="Business type" value={g.business_type} />
                  <Row label="Budget" value={g.budget} />
                  <Row label="Platform" value={g.preferred_platform} />
                </CardContent></Card>
              ))}
              {data.goals.length === 0 && <p className="text-xs text-muted-foreground">No goals set.</p>}
              <p className="text-xs font-semibold pt-2">Task history</p>
              <div className="divide-y divide-border rounded-xl border border-border">
                {data.tasks.map(t => (
                  <div key={t.id} className="flex items-center justify-between px-3 py-2 text-xs gap-2">
                    <span className="truncate">{t.title}</span>
                    <Badge variant={t.status === "done" ? "default" : "secondary"} className="text-[10px] shrink-0">{t.status}</Badge>
                  </div>
                ))}
                {data.tasks.length === 0 && <p className="text-xs text-muted-foreground p-3">No tasks yet.</p>}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
}