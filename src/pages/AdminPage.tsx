import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Navigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Shield, Users, Zap, Megaphone, Settings } from "lucide-react";

interface UserProfile {
  user_id: string;
  display_name: string | null;
  bio: string | null;
}

interface Wallet {
  user_id: string;
  balance: number;
}

interface Vendor {
  id: string;
  vendor_name: string;
  user_id: string;
  approved: boolean;
  is_active: boolean;
}

interface Campaign {
  id: string;
  title: string;
  status: string;
  user_id: string;
  impressions: number;
  clicks: number;
  credits_charged: number;
}

export default function AdminPage() {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [creditAmount, setCreditAmount] = useState("");

  useEffect(() => {
    if (!user) return;
    const checkAdmin = async () => {
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").single();
      setIsAdmin(!!data);
    };
    checkAdmin();
  }, [user]);

  useEffect(() => {
    if (!isAdmin) return;
    const fetchAll = async () => {
      const [profilesRes, walletsRes, vendorsRes, campaignsRes] = await Promise.all([
        supabase.from("profiles").select("user_id, display_name, bio"),
        supabase.from("credit_wallets").select("user_id, balance"),
        supabase.from("credit_vendors").select("*"),
        supabase.from("ad_campaigns").select("*"),
      ]);
      if (profilesRes.data) setUsers(profilesRes.data);
      if (walletsRes.data) setWallets(walletsRes.data);
      if (vendorsRes.data) setVendors(vendorsRes.data);
      if (campaignsRes.data) setCampaigns(campaignsRes.data);
    };
    fetchAll();
  }, [isAdmin]);

  const getBalance = (userId: string) => wallets.find(w => w.user_id === userId)?.balance ?? 0;

  const updateCredits = async (userId: string, amount: number) => {
    const { error } = await supabase.from("credit_wallets").update({ balance: amount }).eq("user_id", userId);
    if (!error) {
      setWallets(prev => prev.map(w => w.user_id === userId ? { ...w, balance: amount } : w));
      toast.success("Credits updated");
    } else toast.error("Failed to update credits");
  };

  const toggleVendorApproval = async (vendor: Vendor) => {
    const { error } = await supabase.from("credit_vendors").update({ approved: !vendor.approved }).eq("id", vendor.id);
    if (!error) {
      setVendors(prev => prev.map(v => v.id === vendor.id ? { ...v, approved: !v.approved } : v));
      toast.success(vendor.approved ? "Vendor disapproved" : "Vendor approved");
    }
  };

  const updateCampaignStatus = async (id: string, status: string) => {
    const now = new Date().toISOString();
    const campaign = campaigns.find(c => c.id === id);
    const updates: any = { status };
    if (status === "active" && campaign) {
      updates.starts_at = now;
      const expDate = new Date();
      expDate.setDate(expDate.getDate() + (campaign as any).duration_days);
      updates.expires_at = expDate.toISOString();
    }
    const { error } = await supabase.from("ad_campaigns").update(updates).eq("id", id);
    if (!error) {
      setCampaigns(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
      toast.success(`Campaign ${status}`);
    }
  };

  if (!user) return <Navigate to="/auth" replace />;
  if (isAdmin === null) return <AppLayout><div className="container py-8 text-center">Loading...</div></AppLayout>;
  if (!isAdmin) return <Navigate to="/" replace />;

  return (
    <AppLayout>
      <div className="container py-6">
        <div className="flex items-center gap-3 mb-6">
          <Shield className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-display font-bold">Admin Panel</h1>
            <p className="text-sm text-muted-foreground">Manage users, credits, vendors & ads</p>
          </div>
        </div>

        <Tabs defaultValue="users">
          <TabsList className="w-full justify-start mb-4 overflow-x-auto">
            <TabsTrigger value="users"><Users className="h-4 w-4 mr-1" /> Users</TabsTrigger>
            <TabsTrigger value="vendors"><Settings className="h-4 w-4 mr-1" /> Vendors</TabsTrigger>
            <TabsTrigger value="ads"><Megaphone className="h-4 w-4 mr-1" /> Ads</TabsTrigger>
          </TabsList>

          <TabsContent value="users">
            <div className="space-y-3">
              {users.map(u => (
                <Card key={u.user_id}>
                  <CardContent className="py-4 flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <p className="font-semibold">{u.display_name || "Unnamed"}</p>
                      <p className="text-sm text-muted-foreground">
                        <Zap className="h-3 w-3 inline mr-1" />{getBalance(u.user_id)} credits
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input type="number" className="w-20 h-8" placeholder="Credits" value={creditAmount}
                        onChange={e => setCreditAmount(e.target.value)} />
                      <Button size="sm" onClick={() => {
                        const amt = parseInt(creditAmount);
                        if (!isNaN(amt)) updateCredits(u.user_id, amt);
                      }}>Set</Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="vendors">
            <div className="space-y-3">
              {vendors.length === 0 ? (
                <Card><CardContent className="py-6 text-center text-muted-foreground">No vendor applications yet</CardContent></Card>
              ) : vendors.map(v => (
                <Card key={v.id}>
                  <CardContent className="py-4 flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{v.vendor_name}</p>
                      <Badge variant={v.approved ? "default" : "secondary"}>{v.approved ? "Approved" : "Pending"}</Badge>
                    </div>
                    <Button size="sm" variant={v.approved ? "destructive" : "default"} onClick={() => toggleVendorApproval(v)}>
                      {v.approved ? "Revoke" : "Approve"}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="ads">
            <div className="space-y-3">
              {campaigns.length === 0 ? (
                <Card><CardContent className="py-6 text-center text-muted-foreground">No ad campaigns yet</CardContent></Card>
              ) : campaigns.map(c => (
                <Card key={c.id}>
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-semibold">{c.title}</p>
                      <Badge variant={c.status === "active" ? "default" : "secondary"}>{c.status}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">
                      👁 {c.impressions} impressions · 🖱 {c.clicks} clicks · 💰 {c.credits_charged} credits
                    </p>
                    <div className="flex gap-2">
                      {c.status === "pending" && (
                        <>
                          <Button size="sm" onClick={() => updateCampaignStatus(c.id, "active")}>Approve</Button>
                          <Button size="sm" variant="destructive" onClick={() => updateCampaignStatus(c.id, "rejected")}>Reject</Button>
                        </>
                      )}
                      {c.status === "active" && (
                        <Button size="sm" variant="destructive" onClick={() => updateCampaignStatus(c.id, "paused")}>Pause</Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}

              <Card className="mt-6">
                <CardHeader><CardTitle className="text-base">Ad Embed Code</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-2">Paste this code on any website to show GGD Ad Network banners:</p>
                  <pre className="bg-muted p-3 rounded text-xs overflow-x-auto">{`<div id="ggd-ad"></div>\n<script src="${import.meta.env.VITE_SUPABASE_URL}/functions/v1/serve-ad?format=script"></script>`}</pre>
                  <Button size="sm" variant="outline" className="mt-2" onClick={() => {
                    navigator.clipboard.writeText(`<div id="ggd-ad"></div>\n<script src="${import.meta.env.VITE_SUPABASE_URL}/functions/v1/serve-ad?format=script"></script>`);
                    toast.success("Embed code copied!");
                  }}>Copy Code</Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
