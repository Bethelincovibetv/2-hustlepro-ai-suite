import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Plus, Eye, MousePointerClick, Clock, CheckCircle2, XCircle, Pause } from "lucide-react";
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
                          <span>{c.impressions} views</span>
                          <span>{c.clicks} clicks</span>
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
