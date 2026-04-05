import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Plus, Eye, MousePointerClick, Clock, CheckCircle2, XCircle, Pause, BarChart3, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";

const statusConfig: Record<string, { icon: any; color: string }> = {
  pending: { icon: Clock, color: "bg-yellow-500/10 text-yellow-600" },
  active: { icon: CheckCircle2, color: "bg-green-500/10 text-green-600" },
  paused: { icon: Pause, color: "bg-muted text-muted-foreground" },
  expired: { icon: XCircle, color: "bg-destructive/10 text-destructive" },
  rejected: { icon: XCircle, color: "bg-destructive/10 text-destructive" },
};

export default function MyAdsPage() {
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("ad_campaigns")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) setCampaigns(data);
      });
  }, [user]);

  const totalImpressions = campaigns.reduce((s, c) => s + (c.impressions || 0), 0);
  const totalClicks = campaigns.reduce((s, c) => s + (c.clicks || 0), 0);
  const totalSpent = campaigns.reduce((s, c) => s + (c.credits_charged || 0), 0);
  const ctr = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(1) : "0.0";
  const activeCampaigns = campaigns.filter((c) => c.status === "active").length;

  return (
    <AppLayout>
      <div className="container py-8 max-w-3xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-display font-bold">My Ad Campaigns</h1>
            <p className="text-sm text-muted-foreground">GGD Ad Network</p>
          </div>
          <Link to="/ads/create">
            <Button variant="hero" size="sm">
              <Plus className="mr-1 h-4 w-4" /> New Campaign
            </Button>
          </Link>
        </div>

        {/* Analytics Overview */}
        {campaigns.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            {[
              { label: "Impressions", value: totalImpressions.toLocaleString(), icon: Eye, color: "text-blue-500" },
              { label: "Clicks", value: totalClicks.toLocaleString(), icon: MousePointerClick, color: "text-green-500" },
              { label: "CTR", value: `${ctr}%`, icon: TrendingUp, color: "text-accent" },
              { label: "Active", value: activeCampaigns, icon: BarChart3, color: "text-primary" },
            ].map((stat, i) => (
              <motion.div key={stat.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card>
                  <CardContent className="py-4 text-center">
                    <stat.icon className={`h-5 w-5 mx-auto mb-1 ${stat.color}`} />
                    <p className="text-lg font-bold">{stat.value}</p>
                    <p className="text-[11px] text-muted-foreground">{stat.label}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        {/* Credits spent summary */}
        {campaigns.length > 0 && (
          <Card className="mb-6">
            <CardContent className="py-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Total Credits Spent</p>
                <p className="text-2xl font-bold text-primary">{totalSpent}</p>
              </div>
              <Link to="/vendors">
                <Button variant="outline" size="sm">Get More Credits</Button>
              </Link>
            </CardContent>
          </Card>
        )}

        {campaigns.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <MousePointerClick className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-display font-semibold mb-2">No campaigns yet</h3>
              <p className="text-sm text-muted-foreground mb-4">Create your first ad campaign and reach thousands of users.</p>
              <Link to="/ads/create">
                <Button variant="hero">Create Campaign</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {campaigns.map((c, i) => {
              const sc = statusConfig[c.status] || statusConfig.pending;
              const StatusIcon = sc.icon;
              const itemCtr = c.impressions > 0 ? ((c.clicks / c.impressions) * 100).toFixed(1) : "0.0";
              return (
                <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card>
                    <CardContent className="py-4 flex items-center gap-4">
                      <img src={c.banner_url} alt={c.title} className="h-16 w-24 rounded object-cover border border-border" />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm truncate">{c.title}</h3>
                        <p className="text-xs text-muted-foreground truncate">{c.target_link}</p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                          <span>{c.duration_days}d</span>
                          <span><Eye className="inline h-3 w-3 mr-0.5" />{c.impressions}</span>
                          <span><MousePointerClick className="inline h-3 w-3 mr-0.5" />{c.clicks}</span>
                          <span className="text-accent">{itemCtr}% CTR</span>
                        </div>
                      </div>
                      <Badge variant="secondary" className={sc.color}>
                        <StatusIcon className="h-3 w-3 mr-1" />
                        {c.status}
                      </Badge>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
