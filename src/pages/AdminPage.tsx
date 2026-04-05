import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Navigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Shield, Users, Zap, Megaphone, Settings, Search, Image, UserPlus, Globe } from "lucide-react";

interface UserProfile { user_id: string; display_name: string | null; bio: string | null; }
interface Wallet { user_id: string; balance: number; }
interface Vendor { id: string; vendor_name: string; user_id: string; approved: boolean; is_active: boolean; }
interface Campaign { id: string; title: string; status: string; user_id: string; impressions: number; clicks: number; credits_charged: number; duration_days?: number; }
interface Slider { id: string; image_url: string; title: string | null; description: string | null; link_url: string | null; sort_order: number; is_active: boolean; }
interface AdPricing { id: string; duration_days: number; credit_cost: number; label: string; is_active: boolean; }
interface AdNetworkSettings { id: string; api_key: string; auto_approve: boolean; is_active: boolean; }

export default function AdminPage() {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [sliders, setSliders] = useState<Slider[]>([]);
  const [adPricing, setAdPricing] = useState<AdPricing[]>([]);
  const [adNetwork, setAdNetwork] = useState<AdNetworkSettings | null>(null);
  const [userRoles, setUserRoles] = useState<Record<string, string[]>>({});
  const [creditAmounts, setCreditAmounts] = useState<Record<string, string>>({});
  const [userSearch, setUserSearch] = useState("");
  const [newSlider, setNewSlider] = useState({ image_url: "", title: "", description: "", link_url: "" });
  const [upgradeCost, setUpgradeCost] = useState(50);
  const [newPricing, setNewPricing] = useState({ duration_days: "", credit_cost: "", label: "" });

  useEffect(() => {
    if (!user) return;
    supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").single()
      .then(({ data }) => setIsAdmin(!!data));
  }, [user]);

  useEffect(() => {
    if (!isAdmin) return;
    const fetchAll = async () => {
      const [profilesRes, walletsRes, vendorsRes, campaignsRes, slidersRes, rolesRes, settingsRes, pricingRes, networkRes] = await Promise.all([
        supabase.from("profiles").select("user_id, display_name, bio"),
        supabase.from("credit_wallets").select("user_id, balance"),
        supabase.from("credit_vendors").select("*"),
        supabase.from("ad_campaigns").select("*"),
        supabase.from("dashboard_sliders").select("*").order("sort_order"),
        supabase.from("user_roles").select("user_id, role"),
        supabase.from("vendor_upgrade_settings").select("*").limit(1).single(),
        supabase.from("ad_pricing").select("*").order("duration_days"),
        supabase.from("ad_network_settings").select("*").limit(1).single(),
      ]);
      if (profilesRes.data) setUsers(profilesRes.data);
      if (walletsRes.data) setWallets(walletsRes.data);
      if (vendorsRes.data) setVendors(vendorsRes.data);
      if (campaignsRes.data) setCampaigns(campaignsRes.data as Campaign[]);
      if (slidersRes.data) setSliders(slidersRes.data);
      if (pricingRes.data) setAdPricing(pricingRes.data);
      if (networkRes.data) setAdNetwork(networkRes.data as AdNetworkSettings);
      if (settingsRes.data) setUpgradeCost(settingsRes.data.credit_cost);
      if (rolesRes.data) {
        const map: Record<string, string[]> = {};
        rolesRes.data.forEach((r: any) => {
          if (!map[r.user_id]) map[r.user_id] = [];
          map[r.user_id].push(r.role);
        });
        setUserRoles(map);
      }
    };
    fetchAll();
  }, [isAdmin]);

  const getBalance = (userId: string) => wallets.find(w => w.user_id === userId)?.balance ?? 0;

  const updateCredits = async (userId: string) => {
    const amt = parseInt(creditAmounts[userId] || "0");
    if (isNaN(amt)) return;
    const { error } = await supabase.from("credit_wallets").update({ balance: amt }).eq("user_id", userId);
    if (!error) {
      setWallets(prev => prev.map(w => w.user_id === userId ? { ...w, balance: amt } : w));
      setCreditAmounts(prev => ({ ...prev, [userId]: "" }));
      toast.success("Credits updated");
    } else toast.error("Failed");
  };

  const upgradeToVendor = async (userId: string, displayName: string) => {
    const { error: roleErr } = await supabase.from("user_roles").insert({ user_id: userId, role: "vendor" as any });
    if (roleErr) return toast.error("Failed to assign vendor role");
    const existing = vendors.find(v => v.user_id === userId);
    if (!existing) {
      await supabase.from("credit_vendors").insert({ user_id: userId, vendor_name: displayName || "Vendor", approved: true });
    } else {
      await supabase.from("credit_vendors").update({ approved: true }).eq("id", existing.id);
    }
    setUserRoles(prev => ({ ...prev, [userId]: [...(prev[userId] || []), "vendor"] }));
    toast.success("User upgraded to vendor");
  };

  const removeVendor = async (userId: string) => {
    await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", "vendor" as any);
    await supabase.from("credit_vendors").update({ approved: false }).eq("user_id", userId);
    setUserRoles(prev => ({ ...prev, [userId]: (prev[userId] || []).filter(r => r !== "vendor") }));
    toast.success("Vendor role removed");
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
      expDate.setDate(expDate.getDate() + (campaign.duration_days || 1));
      updates.expires_at = expDate.toISOString();
    }
    const { error } = await supabase.from("ad_campaigns").update(updates).eq("id", id);
    if (!error) {
      setCampaigns(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
      toast.success(`Campaign ${status}`);
    }
  };

  const addSlider = async () => {
    if (!newSlider.image_url) return toast.error("Image URL required");
    const { data, error } = await supabase.from("dashboard_sliders").insert({
      image_url: newSlider.image_url,
      title: newSlider.title || null,
      description: newSlider.description || null,
      link_url: newSlider.link_url || null,
      sort_order: sliders.length,
    }).select().single();
    if (!error && data) {
      setSliders(prev => [...prev, data]);
      setNewSlider({ image_url: "", title: "", description: "", link_url: "" });
      toast.success("Slider added");
    }
  };

  const deleteSlider = async (id: string) => {
    await supabase.from("dashboard_sliders").delete().eq("id", id);
    setSliders(prev => prev.filter(s => s.id !== id));
    toast.success("Slider removed");
  };

  const updateUpgradeCost = async () => {
    const { data: settings } = await supabase.from("vendor_upgrade_settings").select("id").limit(1).single();
    if (!settings) return toast.error("No settings found");
    const { error } = await supabase.from("vendor_upgrade_settings").update({ credit_cost: upgradeCost }).eq("id", settings.id);
    if (!error) toast.success("Upgrade cost updated");
    else toast.error("Failed to update");
  };

  // Ad Network Settings
  const saveAdNetwork = async () => {
    if (!adNetwork) return;
    const { error } = await supabase.from("ad_network_settings").update({
      api_key: adNetwork.api_key,
      auto_approve: adNetwork.auto_approve,
      is_active: adNetwork.is_active,
    }).eq("id", adNetwork.id);
    if (!error) toast.success("Ad network settings saved");
    else toast.error("Failed to save");
  };

  // Ad Pricing
  const addPricing = async () => {
    const days = parseInt(newPricing.duration_days);
    const cost = parseInt(newPricing.credit_cost);
    if (!days || !cost || !newPricing.label) return toast.error("Fill all fields");
    const { data, error } = await supabase.from("ad_pricing").insert({
      duration_days: days,
      credit_cost: cost,
      label: newPricing.label,
    }).select().single();
    if (!error && data) {
      setAdPricing(prev => [...prev, data].sort((a, b) => a.duration_days - b.duration_days));
      setNewPricing({ duration_days: "", credit_cost: "", label: "" });
      toast.success("Pricing added");
    }
  };

  const deletePricing = async (id: string) => {
    await supabase.from("ad_pricing").delete().eq("id", id);
    setAdPricing(prev => prev.filter(p => p.id !== id));
    toast.success("Pricing removed");
  };

  if (!user) return <Navigate to="/auth" replace />;
  if (isAdmin === null) return <AppLayout><div className="container py-8 text-center">Loading...</div></AppLayout>;
  if (!isAdmin) return <Navigate to="/" replace />;

  const filteredUsers = users.filter(u =>
    (u.display_name || "").toLowerCase().includes(userSearch.toLowerCase())
  );

  return (
    <AppLayout>
      <div className="container py-6">
        <div className="flex items-center gap-3 mb-6">
          <Shield className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-display font-bold">Admin Panel</h1>
            <p className="text-sm text-muted-foreground">Manage users, credits, vendors, sliders & ads</p>
          </div>
        </div>

        <Tabs defaultValue="users">
          <TabsList className="w-full justify-start mb-4 overflow-x-auto flex-wrap">
            <TabsTrigger value="users"><Users className="h-4 w-4 mr-1" /> Users</TabsTrigger>
            <TabsTrigger value="vendors"><Settings className="h-4 w-4 mr-1" /> Vendors</TabsTrigger>
            <TabsTrigger value="sliders"><Image className="h-4 w-4 mr-1" /> Sliders</TabsTrigger>
            <TabsTrigger value="ads"><Megaphone className="h-4 w-4 mr-1" /> Ads</TabsTrigger>
            <TabsTrigger value="ad-network"><Globe className="h-4 w-4 mr-1" /> GGD Network</TabsTrigger>
          </TabsList>

          {/* Users Tab */}
          <TabsContent value="users">
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search users by name..." className="pl-9" value={userSearch} onChange={e => setUserSearch(e.target.value)} />
            </div>
            <div className="space-y-3">
              {filteredUsers.map(u => {
                const roles = userRoles[u.user_id] || [];
                const isVendor = roles.includes("vendor");
                return (
                  <Card key={u.user_id}>
                    <CardContent className="py-4 flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold">{u.display_name || "Unnamed"}</p>
                          {roles.map(r => (
                            <Badge key={r} variant={r === "admin" ? "default" : "secondary"} className="text-xs">{r}</Badge>
                          ))}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          <Zap className="h-3 w-3 inline mr-1" />{getBalance(u.user_id)} credits
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Input type="number" className="w-20 h-8" placeholder="Credits"
                          value={creditAmounts[u.user_id] || ""}
                          onChange={e => setCreditAmounts(prev => ({ ...prev, [u.user_id]: e.target.value }))} />
                        <Button size="sm" onClick={() => updateCredits(u.user_id)}>Set</Button>
                        {!isVendor ? (
                          <Button size="sm" variant="outline" onClick={() => upgradeToVendor(u.user_id, u.display_name || "Vendor")}>
                            <UserPlus className="h-3 w-3 mr-1" /> Vendor
                          </Button>
                        ) : (
                          <Button size="sm" variant="destructive" onClick={() => removeVendor(u.user_id)}>
                            Remove Vendor
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* Vendors Tab */}
          <TabsContent value="vendors">
            <Card className="mb-4">
              <CardHeader><CardTitle className="text-base">Vendor Upgrade Settings</CardTitle></CardHeader>
              <CardContent className="flex items-center gap-3">
                <Input type="number" className="w-32" value={upgradeCost} onChange={e => setUpgradeCost(Number(e.target.value))} />
                <span className="text-sm text-muted-foreground">credits to upgrade</span>
                <Button size="sm" onClick={updateUpgradeCost}>Save</Button>
              </CardContent>
            </Card>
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

          {/* Sliders Tab */}
          <TabsContent value="sliders">
            <Card className="mb-4">
              <CardHeader><CardTitle className="text-base">Add New Slider</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Input placeholder="Image URL *" value={newSlider.image_url} onChange={e => setNewSlider(s => ({ ...s, image_url: e.target.value }))} />
                <Input placeholder="Title (optional)" value={newSlider.title} onChange={e => setNewSlider(s => ({ ...s, title: e.target.value }))} />
                <Input placeholder="Description (optional)" value={newSlider.description} onChange={e => setNewSlider(s => ({ ...s, description: e.target.value }))} />
                <Input placeholder="Link URL (optional)" value={newSlider.link_url} onChange={e => setNewSlider(s => ({ ...s, link_url: e.target.value }))} />
                <Button onClick={addSlider}>Add Slider</Button>
              </CardContent>
            </Card>
            <div className="space-y-3">
              {sliders.map(s => (
                <Card key={s.id}>
                  <CardContent className="py-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img src={s.image_url} alt={s.title || "Slide"} className="h-16 w-24 object-cover rounded" />
                      <div>
                        <p className="font-semibold text-sm">{s.title || "Untitled"}</p>
                        <p className="text-xs text-muted-foreground">{s.description || "No description"}</p>
                      </div>
                    </div>
                    <Button size="sm" variant="destructive" onClick={() => deleteSlider(s.id)}>Delete</Button>
                  </CardContent>
                </Card>
              ))}
              {sliders.length === 0 && (
                <Card><CardContent className="py-6 text-center text-muted-foreground">No sliders yet</CardContent></Card>
              )}
            </div>
          </TabsContent>

          {/* Ads Tab */}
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
                      {c.impressions} views · {c.clicks} clicks · {c.credits_charged} credits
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
            </div>
          </TabsContent>

          {/* GGD Ad Network Tab */}
          <TabsContent value="ad-network">
            <div className="space-y-4">
              {/* API Key & Settings */}
              <Card>
                <CardHeader><CardTitle className="text-base">GGD Ad Network API Settings</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="ggd-api-key">API Key</Label>
                    <Input
                      id="ggd-api-key"
                      type="password"
                      placeholder="Enter your GGD AD NETWORK API key"
                      value={adNetwork?.api_key || ""}
                      onChange={e => setAdNetwork(prev => prev ? { ...prev, api_key: e.target.value } : prev)}
                    />
                    <p className="text-xs text-muted-foreground mt-1">This key is used to fetch and display ads from the GGD network across the platform.</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={adNetwork?.is_active ?? true}
                      onCheckedChange={v => setAdNetwork(prev => prev ? { ...prev, is_active: v } : prev)}
                    />
                    <Label>Enable Ad Network</Label>
                  </div>
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={adNetwork?.auto_approve ?? false}
                      onCheckedChange={v => setAdNetwork(prev => prev ? { ...prev, auto_approve: v } : prev)}
                    />
                    <Label>Auto-Approve User Ad Campaigns</Label>
                  </div>
                  <Button onClick={saveAdNetwork}>Save Network Settings</Button>
                </CardContent>
              </Card>

              {/* Ad Pricing Management */}
              <Card>
                <CardHeader><CardTitle className="text-base">Ad Duration & Pricing</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-2">
                    <Input type="number" placeholder="Days (1-30)" min={1} max={30}
                      value={newPricing.duration_days}
                      onChange={e => setNewPricing(p => ({ ...p, duration_days: e.target.value }))}
                    />
                    <Input type="number" placeholder="Credits"
                      value={newPricing.credit_cost}
                      onChange={e => setNewPricing(p => ({ ...p, credit_cost: e.target.value }))}
                    />
                    <Input placeholder="Label (e.g. 7 Days)"
                      value={newPricing.label}
                      onChange={e => setNewPricing(p => ({ ...p, label: e.target.value }))}
                    />
                  </div>
                  <Button size="sm" onClick={addPricing}>Add Pricing Tier</Button>

                  <div className="space-y-2 mt-2">
                    {adPricing.map(p => (
                      <div key={p.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                        <div>
                          <span className="font-semibold text-sm">{p.label}</span>
                          <span className="text-xs text-muted-foreground ml-2">({p.duration_days} days)</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary">{p.credit_cost} credits</Badge>
                          <Button size="sm" variant="ghost" className="text-destructive h-7 px-2" onClick={() => deletePricing(p.id)}>×</Button>
                        </div>
                      </div>
                    ))}
                    {adPricing.length === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-3">No pricing tiers set. Add durations from 1 to 30 days.</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
