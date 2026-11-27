import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Users, Search, MessageCircle, Sparkles, Zap } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { motion } from "framer-motion";

interface Vendor {
  id: string;
  vendor_name: string;
  rating: number | null;
  total_sales: number | null;
  is_active: boolean;
  response_time: string | null;
  whatsapp: string | null;
  telegram: string | null;
  email: string | null;
  user_id: string;
  approved: boolean;
  credit_stock?: number;
  price_per_credit?: number | null;
  currency?: string | null;
}

export default function VendorsPage() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const { user, credits, refreshCredits } = useAuth();
  const [upgradeCost, setUpgradeCost] = useState(50);
  const [isVendor, setIsVendor] = useState(false);
  const [upgrading, setUpgrading] = useState(false);

  useEffect(() => {
    const fetchVendors = async () => {
      const { data } = await supabase.from("credit_vendors").select("*").eq("approved", true);
      if (data) setVendors(data);
      setLoading(false);
    };
    fetchVendors();

    supabase.from("vendor_upgrade_settings").select("credit_cost").limit(1).single()
      .then(({ data }) => { if (data) setUpgradeCost(data.credit_cost); });

    if (user) {
      supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "vendor").single()
        .then(({ data }) => setIsVendor(!!data));
    }

    const channel = supabase
      .channel("vendors-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "credit_vendors" }, () => fetchVendors())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const handleUpgrade = async () => {
    if (!user) return toast.error("Please log in first");
    if (credits < upgradeCost) return toast.error(`You need ${upgradeCost} credits to upgrade`);
    setUpgrading(true);
    try {
      const { error: walletErr } = await supabase.from("credit_wallets")
        .update({ balance: credits - upgradeCost }).eq("user_id", user.id);
      if (walletErr) throw walletErr;

      await supabase.from("user_roles").insert({ user_id: user.id, role: "vendor" as any });

      const displayName = (await supabase.from("profiles").select("display_name").eq("user_id", user.id).single()).data?.display_name;
      await supabase.from("credit_vendors").insert({
        user_id: user.id,
        vendor_name: displayName || "Vendor",
        approved: true,
      });

      setIsVendor(true);
      await refreshCredits();
      toast.success("You are now a vendor! Redirecting to Vendor Portal...");
      // Auto-redirect to vendor portal
      setTimeout(() => {
        window.location.href = "/vendor-portal";
      }, 1500);
    } catch {
      toast.error("Upgrade failed");
    }
    setUpgrading(false);
  };

  const filtered = vendors.filter(v =>
    v.vendor_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout>
      <div className="container py-8 max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Users className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold">Credit Vendors</h1>
            <p className="text-sm text-muted-foreground">Buy credits from trusted vendors</p>
          </div>
        </div>

        {/* Upgrade Section */}
        {user && !isVendor && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="mb-6 border-accent/30 bg-accent/5">
              <CardContent className="py-5">
                <div className="flex items-center gap-3 mb-3">
                  <Sparkles className="h-6 w-6 text-accent" />
                  <h3 className="font-display font-bold text-lg">Become a Vendor</h3>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  Upgrade to a credit vendor and start selling credits to other users. Set your own prices and appear in the credit vendors list.
                </p>
                <div className="flex items-center gap-3">
                  <Button onClick={handleUpgrade} disabled={upgrading || credits < upgradeCost} variant="accent">
                    <Zap className="h-4 w-4 mr-1" />
                    Upgrade for {upgradeCost} Credits
                  </Button>
                  <span className="text-xs text-muted-foreground">You have {credits} credits</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {user && isVendor && (
          <Card className="mb-6 border-green-500/30 bg-green-500/5">
            <CardContent className="py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge className="bg-green-500">Vendor</Badge>
                <span className="text-sm">You are a verified vendor</span>
              </div>
              <Link to="/vendor-portal">
                <Button size="sm" variant="outline">Open Portal</Button>
              </Link>
            </CardContent>
          </Card>
        )}

        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search vendors..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="space-y-3">
          {loading ? (
            <Card><CardContent className="py-8 text-center text-muted-foreground">Loading vendors...</CardContent></Card>
          ) : filtered.length === 0 ? (
            <Card><CardContent className="py-8 text-center text-muted-foreground">
              <Users className="h-10 w-10 mx-auto mb-3 opacity-30" />
              <p>No vendors available yet</p>
            </CardContent></Card>
          ) : (
            filtered.map((v) => (
              (() => {
                const sym = v.currency === "USD" ? "$" : v.currency === "GHS" ? "₵" : "₦";
                const outOfStock = (v.credit_stock ?? 0) <= 0;
                return (
                  <Card key={v.id} className="card-hover overflow-hidden">
                    <CardContent className="py-4">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold">{v.vendor_name}</span>
                            {v.is_active && !outOfStock && <Badge className="text-xs bg-green-500 hover:bg-green-600">Online</Badge>}
                            {outOfStock && <Badge variant="destructive" className="text-xs">Out of stock</Badge>}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">⭐ {v.rating || 0} · {v.total_sales || 0} sold · {v.response_time || "< 30 min"}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-display font-bold text-primary">{sym}{Number(v.price_per_credit ?? 0).toLocaleString()}<span className="text-[10px] text-muted-foreground font-normal"> /credit</span></p>
                          <p className="text-[10px] text-muted-foreground"><Zap className="h-2.5 w-2.5 inline" /> {v.credit_stock ?? 0} in stock</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-border">
                        <div className="flex gap-3">
                          {v.whatsapp && <a href={`https://wa.me/${v.whatsapp}`} target="_blank" rel="noopener noreferrer" className="text-xs text-green-600 hover:underline">WhatsApp</a>}
                          {v.telegram && <a href={`https://t.me/${v.telegram}`} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-500 hover:underline">Telegram</a>}
                        </div>
                        {user && (
                          <Link to={`/chat?to=${v.user_id}`}>
                            <Button size="sm" disabled={outOfStock}>
                              <MessageCircle className="h-4 w-4 mr-1" /> {outOfStock ? "Unavailable" : "Buy credits"}
                            </Button>
                          </Link>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })()
            ))
          )}
        </div>
      </div>
    </AppLayout>
  );
}
