import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Users, Zap, Megaphone, Building2, Store, Bell, Sparkles, TrendingUp, Send, Settings,
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

type Stats = {
  users: number;
  credits: number;
  generations: number;
  creditsSpent: number;
  activeAds: number;
  listings: number;
  pendingListings: number;
  products: number;
  pushOptIn: number;
};

const EMPTY: Stats = {
  users: 0, credits: 0, generations: 0, creditsSpent: 0,
  activeAds: 0, listings: 0, pendingListings: 0, products: 0, pushOptIn: 0,
};

function StatCard({
  icon: Icon, label, value, hint, tone = "primary",
}: { icon: any; label: string; value: string | number; hint?: string; tone?: "primary" | "accent" | "muted" }) {
  const toneClass =
    tone === "accent" ? "bg-accent/15 text-accent-foreground"
    : tone === "muted" ? "bg-muted text-muted-foreground"
    : "bg-primary/10 text-primary";
  return (
    <Card className="card-hover animate-in fade-in-50">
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

export default function AdminOverview({ onSelect }: { onSelect: (k: string) => void }) {
  const [stats, setStats] = useState<Stats>(EMPTY);
  const [series, setSeries] = useState<{ day: string; runs: number; credits: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const since = new Date(Date.now() - 13 * 86400000);
      since.setHours(0, 0, 0, 0);

      const [u, w, g, ads, biz, pend, prod, push, gen14] = await Promise.all([
        supabase.from("profiles").select("user_id", { count: "exact", head: true }),
        supabase.from("credit_wallets").select("balance"),
        supabase.from("generations").select("credits_used"),
        supabase.from("ad_campaigns").select("id", { count: "exact", head: true }).eq("status", "active"),
        supabase.from("business_listings").select("id", { count: "exact", head: true }),
        supabase.from("business_listings").select("id", { count: "exact", head: true }).eq("is_approved", false),
        supabase.from("app_store_products").select("id", { count: "exact", head: true }),
        supabase.from("profiles").select("user_id", { count: "exact", head: true }).eq("push_opted_in", true),
        supabase.from("generations").select("created_at, credits_used").gte("created_at", since.toISOString()),
      ]);
      if (cancelled) return;

      setStats({
        users: u.count || 0,
        credits: (w.data || []).reduce((s: number, r: any) => s + (r.balance || 0), 0),
        generations: (g.data || []).length,
        creditsSpent: (g.data || []).reduce((s: number, r: any) => s + (r.credits_used || 0), 0),
        activeAds: ads.count || 0,
        listings: biz.count || 0,
        pendingListings: pend.count || 0,
        products: prod.count || 0,
        pushOptIn: push.count || 0,
      });

      const buckets: Record<string, { runs: number; credits: number }> = {};
      for (let i = 13; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000);
        buckets[d.toISOString().slice(0, 10)] = { runs: 0, credits: 0 };
      }
      (gen14.data || []).forEach((r: any) => {
        const key = String(r.created_at).slice(0, 10);
        if (buckets[key]) {
          buckets[key].runs += 1;
          buckets[key].credits += r.credits_used || 0;
        }
      });
      setSeries(Object.entries(buckets).map(([day, v]) => ({
        day: day.slice(5),
        runs: v.runs,
        credits: v.credits,
      })));
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const quick = [
    { key: "credits", label: "Credit pricing", icon: Zap },
    { key: "notifs", label: "Send notification", icon: Send },
    { key: "business", label: "Approve listings", icon: Building2 },
    { key: "settings", label: "Platform settings", icon: Settings },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={Users} label="Registered users" value={loading ? "—" : stats.users} />
        <StatCard icon={Zap} label="Credits in circulation" value={loading ? "—" : stats.credits} tone="accent" />
        <StatCard icon={Sparkles} label="AI runs (all time)" value={loading ? "—" : stats.generations} />
        <StatCard icon={TrendingUp} label="Credits spent" value={loading ? "—" : stats.creditsSpent} tone="accent" />
        <StatCard icon={Megaphone} label="Active ad campaigns" value={loading ? "—" : stats.activeAds} tone="muted" />
        <StatCard icon={Building2} label="Business listings" value={loading ? "—" : stats.listings} hint={`${stats.pendingListings} awaiting approval`} tone="muted" />
        <StatCard icon={Store} label="Store products" value={loading ? "—" : stats.products} tone="muted" />
        <StatCard icon={Bell} label="Push subscribers" value={loading ? "—" : stats.pushOptIn} tone="muted" />
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Activity — last 14 days</CardTitle>
        </CardHeader>
        <CardContent className="h-56 pl-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="runsFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="creditsFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--accent))" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="hsl(var(--accent))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} width={28} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 12, fontSize: 12,
                }}
              />
              <Area type="monotone" dataKey="runs" name="AI runs" stroke="hsl(var(--primary))" fill="url(#runsFill)" strokeWidth={2} />
              <Area type="monotone" dataKey="credits" name="Credits spent" stroke="hsl(var(--accent))" fill="url(#creditsFill)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div>
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Quick actions</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {quick.map(q => (
            <Button key={q.key} variant="outline" className="h-auto py-3 justify-start gap-2" onClick={() => onSelect(q.key)}>
              <q.icon className="h-4 w-4 text-primary" />
              <span className="text-xs font-medium">{q.label}</span>
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}