import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  BarChart3, Zap, Sparkles, ShoppingBag, Globe, Coins, Megaphone, Receipt,
  TrendingUp, Target, CheckCircle2, Loader2,
} from "lucide-react";

type Row = Record<string, any>;

function Stat({
  icon: Icon, label, value, hint, tone = "primary",
}: { icon: any; label: string; value: string | number; hint?: string; tone?: "primary" | "accent" | "muted" }) {
  const toneClass =
    tone === "accent" ? "bg-accent/15 text-accent"
    : tone === "muted" ? "bg-muted text-muted-foreground"
    : "bg-primary/10 text-primary";
  return (
    <Card className="card-hover">
      <CardContent className="p-4">
        <div className={`h-9 w-9 rounded-xl flex items-center justify-center mb-3 ${toneClass}`}>
          <Icon className="h-4 w-4" />
        </div>
        <p className="text-2xl font-display font-bold leading-none">{value}</p>
        <p className="text-xs text-muted-foreground mt-1.5">{label}</p>
        {hint && <p className="text-[10px] text-muted-foreground/80 mt-0.5">{hint}</p>}
      </CardContent>
    </Card>
  );
}

const money = (n: number) => `₦${Math.round(n).toLocaleString()}`;

export default function AnalyticsPage() {
  const { user, loading: authLoading, credits } = useAuth();
  const [loading, setLoading] = useState(true);
  const [generations, setGenerations] = useState<Row[]>([]);
  const [results, setResults] = useState<Row[]>([]);
  const [tasks, setTasks] = useState<Row[]>([]);
  const [salesPages, setSalesPages] = useState<Row[]>([]);
  const [website, setWebsite] = useState<Row | null>(null);
  const [orders, setOrders] = useState<Row[]>([]);
  const [bookings, setBookings] = useState<Row[]>([]);
  const [invoices, setInvoices] = useState<Row[]>([]);
  const [ads, setAds] = useState<Row[]>([]);
  const [tipsIn, setTipsIn] = useState<Row[]>([]);
  const [tipsOut, setTipsOut] = useState<Row[]>([]);
  const [posts, setPosts] = useState<Row[]>([]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const uid = user.id;
      const [g, r, t, sp, w, inv, ad, ti, to, po] = await Promise.all([
        supabase.from("generations").select("tool_type, credits_used, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(500),
        supabase.from("daily_results").select("*").eq("user_id", uid).order("result_date", { ascending: false }).limit(60),
        supabase.from("daily_tasks").select("status, task_date").eq("user_id", uid).limit(500),
        supabase.from("sales_pages").select("id, title, slug, is_published, created_at").eq("user_id", uid),
        supabase.from("user_websites").select("id, slug, business_name, is_published").eq("user_id", uid).maybeSingle(),
        supabase.from("invoices").select("total, status, created_at, currency").eq("user_id", uid),
        supabase.from("ad_campaigns").select("title, impressions, clicks, status").eq("user_id", uid),
        supabase.from("community_tips").select("amount, created_at, tipper_id").eq("receiver_id", uid),
        supabase.from("community_tips").select("amount, created_at").eq("tipper_id", uid),
        supabase.from("community_posts").select("id, likes_count, tips_received").eq("user_id", uid),
      ]);
      if (cancelled) return;
      setGenerations(g.data || []);
      setResults(r.data || []);
      setTasks(t.data || []);
      setSalesPages(sp.data || []);
      setWebsite((w.data as Row) || null);
      setInvoices(inv.data || []);
      setAds(ad.data || []);
      setTipsIn(ti.data || []);
      setTipsOut(to.data || []);
      setPosts(po.data || []);

      const siteId = (w.data as Row)?.id;
      if (siteId) {
        const [o, b] = await Promise.all([
          supabase.from("website_orders").select("total, status, created_at").eq("website_id", siteId),
          supabase.from("website_bookings").select("status, created_at").eq("website_id", siteId),
        ]);
        if (!cancelled) { setOrders(o.data || []); setBookings(b.data || []); }
      }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [user]);

  const activity = useMemo(() => {
    const days: { day: string; key: string; runs: number; credits: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      days.push({
        day: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        key: d.toISOString().slice(0, 10),
        runs: 0, credits: 0,
      });
    }
    generations.forEach((g) => {
      const k = String(g.created_at).slice(0, 10);
      const row = days.find((d) => d.key === k);
      if (row) { row.runs += 1; row.credits += g.credits_used || 0; }
    });
    return days;
  }, [generations]);

  const toolBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    generations.forEach((g) => { map[g.tool_type] = (map[g.tool_type] || 0) + 1; });
    return Object.entries(map)
      .map(([tool, count]) => ({ tool: tool.replace(/[-_]/g, " "), count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [generations]);

  const revenueSeries = useMemo(() => {
    return [...results]
      .sort((a, b) => String(a.result_date).localeCompare(String(b.result_date)))
      .slice(-14)
      .map((r) => ({
        day: new Date(r.result_date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        revenue: Number(r.revenue) || 0,
        sales: r.sales_made || 0,
      }));
  }, [results]);

  const totals = useMemo(() => {
    const trackedRevenue = results.reduce((s, r) => s + (Number(r.revenue) || 0), 0);
    const paidInvoices = invoices.filter((i) => i.status === "paid");
    const invoiceRevenue = paidInvoices.reduce((s, i) => s + (Number(i.total) || 0), 0);
    const orderRevenue = orders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const messages = results.reduce((s, r) => s + (r.messages_sent || 0), 0);
    const replies = results.reduce((s, r) => s + (r.replies_received || 0), 0);
    const sales = results.reduce((s, r) => s + (r.sales_made || 0), 0);
    const done = tasks.filter((t) => t.status === "done").length;
    const impressions = ads.reduce((s, a) => s + (a.impressions || 0), 0);
    const clicks = ads.reduce((s, a) => s + (a.clicks || 0), 0);
    return {
      trackedRevenue, invoiceRevenue, orderRevenue,
      totalRevenue: trackedRevenue + invoiceRevenue + orderRevenue,
      messages, replies, sales, done,
      taskRate: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
      replyRate: messages ? Math.round((replies / messages) * 100) : 0,
      closeRate: replies ? Math.round((sales / replies) * 100) : 0,
      impressions, clicks,
      ctr: impressions ? ((clicks / impressions) * 100).toFixed(2) : "0.00",
      creditsSpent: generations.reduce((s, g) => s + (g.credits_used || 0), 0),
      tipsIn: tipsIn.reduce((s, t) => s + (t.amount || 0), 0),
      tipsOut: tipsOut.reduce((s, t) => s + (t.amount || 0), 0),
      likes: posts.reduce((s, p) => s + (p.likes_count || 0), 0),
    };
  }, [results, invoices, orders, tasks, ads, generations, tipsIn, tipsOut, posts]);

  if (!authLoading && !user) return <Navigate to="/auth" replace />;

  return (
    <AppLayout>
      <div className="container py-6 max-w-5xl space-y-5">
        <header className="flex items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
            <BarChart3 className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-display font-bold leading-tight">Your Analytics</h1>
            <p className="text-sm text-muted-foreground">Everything you've done — and everything you've earned.</p>
          </div>
        </header>

        {loading ? (
          <div className="py-24 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Stat icon={TrendingUp} label="Total revenue tracked" value={money(totals.totalRevenue)} hint="Results + invoices + orders" />
              <Stat icon={CheckCircle2} label="Tasks completed" value={totals.done} hint={`${totals.taskRate}% completion rate`} tone="accent" />
              <Stat icon={Sparkles} label="AI generations" value={generations.length} hint={`${totals.creditsSpent} credits used`} />
              <Stat icon={Zap} label="Wallet balance" value={credits} hint={`+${totals.tipsIn} from tips`} tone="accent" />
            </div>

            <Tabs defaultValue="activity">
              <TabsList className="w-full overflow-x-auto justify-start">
                <TabsTrigger value="activity">Activity</TabsTrigger>
                <TabsTrigger value="sales">Sales pages</TabsTrigger>
                <TabsTrigger value="site">Website</TabsTrigger>
                <TabsTrigger value="community">Community</TabsTrigger>
              </TabsList>

              <TabsContent value="activity" className="space-y-4 mt-4">
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-base">Last 14 days</CardTitle></CardHeader>
                  <CardContent className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={activity}>
                        <defs>
                          <linearGradient id="uRuns" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" vertical={false} />
                        <XAxis dataKey="day" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                        <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={24} allowDecimals={false} />
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                        <Area type="monotone" dataKey="runs" stroke="hsl(var(--primary))" fill="url(#uRuns)" strokeWidth={2} name="Generations" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <div className="grid md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-base">Most used tools</CardTitle></CardHeader>
                    <CardContent className="h-56">
                      {toolBreakdown.length === 0 ? (
                        <p className="text-sm text-muted-foreground py-16 text-center">No generations yet.</p>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={toolBreakdown} layout="vertical" margin={{ left: 8 }}>
                            <XAxis type="number" hide allowDecimals={false} />
                            <YAxis type="category" dataKey="tool" width={96} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                            <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} name="Runs" />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-base">Hustle funnel</CardTitle></CardHeader>
                    <CardContent className="space-y-3">
                      {[
                        { label: "Messages sent", value: totals.messages },
                        { label: "Replies received", value: totals.replies, hint: `${totals.replyRate}% reply rate` },
                        { label: "Sales closed", value: totals.sales, hint: `${totals.closeRate}% close rate` },
                      ].map((f) => (
                        <div key={f.label} className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
                          <div>
                            <p className="text-sm font-medium">{f.label}</p>
                            {f.hint && <p className="text-[11px] text-muted-foreground">{f.hint}</p>}
                          </div>
                          <p className="font-display font-bold">{f.value}</p>
                        </div>
                      ))}
                      <div className="flex items-center justify-between rounded-lg bg-muted px-3 py-2.5">
                        <p className="text-sm font-medium">Revenue logged</p>
                        <p className="font-display font-bold">{money(totals.trackedRevenue)}</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {revenueSeries.length > 0 && (
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-base">Revenue trend</CardTitle></CardHeader>
                    <CardContent className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={revenueSeries}>
                          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" vertical={false} />
                          <XAxis dataKey="day" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                          <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={40} />
                          <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                          <Bar dataKey="revenue" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} name="Revenue" />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="sales" className="space-y-4 mt-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Stat icon={ShoppingBag} label="Sales pages" value={salesPages.length} />
                  <Stat icon={Globe} label="Published" value={salesPages.filter((s) => s.is_published).length} tone="accent" />
                  <Stat icon={Receipt} label="Invoices paid" value={invoices.filter((i) => i.status === "paid").length} hint={money(totals.invoiceRevenue)} />
                  <Stat icon={Megaphone} label="Ad CTR" value={`${totals.ctr}%`} hint={`${totals.impressions} impressions`} tone="muted" />
                </div>
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-base">Your sales pages</CardTitle></CardHeader>
                  <CardContent className="space-y-2">
                    {salesPages.length === 0 ? (
                      <div className="py-8 text-center">
                        <p className="text-sm text-muted-foreground mb-3">You haven't built a sales page yet.</p>
                        <Link to="/tools/sales-page"><Button size="sm" variant="hero">Build one</Button></Link>
                      </div>
                    ) : salesPages.map((s) => (
                      <div key={s.id} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2.5">
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{s.title}</p>
                          <p className="text-[11px] text-muted-foreground truncate">/s/{s.slug || "unpublished"}</p>
                        </div>
                        <Badge variant={s.is_published ? "default" : "secondary"} className="text-[10px] shrink-0">
                          {s.is_published ? "Live" : "Draft"}
                        </Badge>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="site" className="space-y-4 mt-4">
                {!website ? (
                  <Card><CardContent className="py-10 text-center">
                    <Globe className="h-10 w-10 mx-auto mb-3 opacity-30" />
                    <p className="text-sm text-muted-foreground mb-3">No website yet — spin up your free AI-designed site.</p>
                    <Link to="/my-website"><Button size="sm" variant="hero">Create my website</Button></Link>
                  </CardContent></Card>
                ) : (
                  <>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <Stat icon={ShoppingBag} label="Orders received" value={orders.length} hint={money(totals.orderRevenue)} />
                      <Stat icon={CheckCircle2} label="Orders fulfilled" value={orders.filter((o) => o.status === "completed" || o.status === "fulfilled").length} tone="accent" />
                      <Stat icon={Target} label="Bookings" value={bookings.length} />
                      <Stat icon={Globe} label="Status" value={website.is_published ? "Live" : "Draft"} hint={`/w/${website.slug}`} tone="muted" />
                    </div>
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-base">{website.business_name}</CardTitle></CardHeader>
                      <CardContent className="flex flex-wrap gap-2">
                        <Link to={`/w/${website.slug}`}><Button size="sm" variant="outline">View site</Button></Link>
                        <Link to="/my-website/orders"><Button size="sm" variant="outline">Orders</Button></Link>
                        <Link to="/my-website/bookings"><Button size="sm" variant="outline">Bookings</Button></Link>
                      </CardContent>
                    </Card>
                  </>
                )}
              </TabsContent>

              <TabsContent value="community" className="space-y-4 mt-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Stat icon={Coins} label="Credits earned in tips" value={totals.tipsIn} tone="accent" />
                  <Stat icon={Coins} label="Credits tipped out" value={totals.tipsOut} tone="muted" />
                  <Stat icon={Sparkles} label="Posts shared" value={posts.length} />
                  <Stat icon={TrendingUp} label="Likes received" value={totals.likes} />
                </div>
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-base">Recent tips received</CardTitle></CardHeader>
                  <CardContent className="space-y-2">
                    {tipsIn.length === 0 ? (
                      <p className="text-sm text-muted-foreground py-6 text-center">No tips yet — post something valuable in the community.</p>
                    ) : tipsIn.slice(0, 8).map((t, i) => (
                      <div key={i} className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
                        <p className="text-sm">Tip received</p>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-muted-foreground">{new Date(t.created_at).toLocaleDateString()}</span>
                          <Badge className="text-[10px]"><Coins className="h-3 w-3 mr-1" />{t.amount}</Badge>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </AppLayout>
  );
}