import { useState, useEffect } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Navigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  Shield, Users, Store, Image, Megaphone, Globe, Bell, Building2, Settings,
  Search, Zap, Plus, Trash2, Upload, Check, X, Send, Save
} from "lucide-react";
import AdminChatPage from "./AdminChatPage";

// ── Types ──
interface UserProfile { user_id: string; display_name: string | null; is_banned?: boolean; avatar_url?: string | null; }
interface VendorRow { user_id: string; id: string; vendor_name: string; credit_stock: number; total_sales: number | null; }
interface Wallet { user_id: string; balance: number; }
interface StoreProduct { id: string; name: string; description: string | null; image_url: string | null; product_images: string[] | null; price_credits: number; is_active: boolean; is_free: boolean; product_access_link: string | null; }
interface Slider { id: string; title: string | null; description: string | null; image_url: string; link_url: string | null; is_active: boolean; sort_order: number; }
interface AdCampaign { id: string; title: string; status: string; user_id: string; impressions: number; clicks: number; }
interface NetworkSettings { id: string; api_key: string | null; is_active: boolean | null; auto_approve: boolean | null; }
interface Notification { id: string; title: string; message: string; type: string; created_at: string; }
interface BusinessListing { id: string; business_name: string; category: string; is_approved: boolean; is_active: boolean; user_id: string; }
interface FeatureToggle { id: string; feature_key: string; label: string; is_enabled: boolean; }
interface AdPricing { id: string; label: string; duration_days: number; credit_cost: number; is_active: boolean; }
interface PushBlast { id: string; title: string; message: string; image_url: string | null; recipients: number; status: string; created_at: string; }
interface PushDelivery { id: string; user_id: string; status: string; error: string | null; }
interface ToolCost { id: string; tool_key: string; label: string; cost: number; }
interface PlatformSetting { id: string; key: string; value: any; }

function Section({ when, active, children }: { when: string; active: string; children: any }) {
  if (active !== when) return null;
  return <div className="space-y-4 animate-in fade-in-50">{children}</div>;
}

export default function AdminPage() {
  const { user, isAdmin } = useAuth();

  // ── State ──
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [creditAmounts, setCreditAmounts] = useState<Record<string, string>>({});
  const [vendorsList, setVendorsList] = useState<VendorRow[]>([]);
  const [stockAmounts, setStockAmounts] = useState<Record<string, string>>({});

  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [newProduct, setNewProduct] = useState({ name: "", description: "", price_credits: "0", is_free: false, product_access_link: "" });
  const [productFiles, setProductFiles] = useState<File[]>([]);
  const [productPreviews, setProductPreviews] = useState<string[]>([]);

  const [sliders, setSliders] = useState<Slider[]>([]);
  const [newSlider, setNewSlider] = useState({ title: "", description: "", link_url: "" });
  const [sliderFile, setSliderFile] = useState<File | null>(null);

  const [campaigns, setCampaigns] = useState<AdCampaign[]>([]);
  const [adPricing, setAdPricing] = useState<AdPricing[]>([]);
  const [newPricing, setNewPricing] = useState({ label: "", duration_days: "1", credit_cost: "5" });

  const [networkSettings, setNetworkSettings] = useState<NetworkSettings | null>(null);

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [newNotif, setNewNotif] = useState({ title: "", message: "", type: "info" });
  const [pushForm, setPushForm] = useState({ title: "", message: "", url: "", alsoPush: true });
  const [sendingPush, setSendingPush] = useState(false);
  const [pushImageUrl, setPushImageUrl] = useState<string>("");
  const [uploadingPushImage, setUploadingPushImage] = useState(false);
  const [notifImageUrl, setNotifImageUrl] = useState<string>("");
  const [uploadingNotifImage, setUploadingNotifImage] = useState(false);
  const [notifLinkUrl, setNotifLinkUrl] = useState<string>("");
  const [newTool, setNewTool] = useState({ tool_key: "", label: "", cost: "1" });

  const [listings, setListings] = useState<BusinessListing[]>([]);

  const [toggles, setToggles] = useState<FeatureToggle[]>([]);

  const [vendorCost, setVendorCost] = useState("50");
  const [activeTab, setActiveTab] = useState("users");
  const [blasts, setBlasts] = useState<PushBlast[]>([]);
  const [expandedBlast, setExpandedBlast] = useState<string | null>(null);
  const [blastDeliveries, setBlastDeliveries] = useState<Record<string, PushDelivery[]>>({});
  const [optedInCount, setOptedInCount] = useState<number>(0);
  const [toolCosts, setToolCosts] = useState<ToolCost[]>([]);
  const [platSettings, setPlatSettings] = useState<Record<string, any>>({});

  useEffect(() => {
    if (activeTab === "push" && isAdmin) loadBlasts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, isAdmin]);

  // ── Load Data ──
  useEffect(() => {
    if (!isAdmin) return;
    const load = async () => {
      const [u, w, p, s, c, n, ns, bl, ft, vs, ap, vl] = await Promise.all([
        supabase.from("profiles").select("user_id, display_name, is_banned, avatar_url"),
        supabase.from("credit_wallets").select("user_id, balance"),
        supabase.from("app_store_products").select("*").order("created_at"),
        supabase.from("dashboard_sliders").select("*").order("sort_order"),
        supabase.from("ad_campaigns").select("*").order("created_at", { ascending: false }),
        supabase.from("notifications").select("*").order("created_at", { ascending: false }),
        supabase.from("ad_network_settings").select("*").limit(1).single(),
        supabase.from("business_listings").select("*").order("created_at", { ascending: false }),
        supabase.from("feature_toggles").select("*"),
        supabase.from("vendor_upgrade_settings").select("*").limit(1).single(),
        supabase.from("ad_pricing").select("*").order("duration_days"),
        supabase.from("credit_vendors").select("id, user_id, vendor_name, credit_stock, total_sales"),
      ]);
      if (u.data) setUsers(u.data);
      if (w.data) setWallets(w.data);
      if (p.data) setProducts(p.data as StoreProduct[]);
      if (s.data) setSliders(s.data as Slider[]);
      if (c.data) setCampaigns(c.data as AdCampaign[]);
      if (n.data) setNotifications(n.data);
      if (ns.data) setNetworkSettings(ns.data as NetworkSettings);
      if (bl.data) setListings(bl.data as BusinessListing[]);
      if (ft.data) setToggles(ft.data);
      if (vs.data) setVendorCost(String(vs.data.credit_cost));
      if (ap.data) setAdPricing(ap.data as AdPricing[]);
      if (vl.data) setVendorsList(vl.data as VendorRow[]);
    };
    load();
    // Load platform settings + tool costs
    Promise.all([
      supabase.from("platform_settings").select("*"),
      supabase.from("tool_credit_costs").select("*").order("label"),
    ]).then(([ps, tc]) => {
      if (ps.data) {
        const map: Record<string, any> = {};
        (ps.data as PlatformSetting[]).forEach(s => { map[s.key] = s.value; });
        setPlatSettings(map);
      }
      if (tc.data) setToolCosts(tc.data as ToolCost[]);
    });
  }, [isAdmin]);

  if (!user) return <Navigate to="/auth" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  const getBalance = (uid: string) => wallets.find(w => w.user_id === uid)?.balance ?? 0;

  // ── Actions ──
  const creditUser = async (uid: string) => {
    const amt = parseInt(creditAmounts[uid] || "0");
    if (isNaN(amt) || amt <= 0) return toast.error("Enter a valid amount");
    const cur = getBalance(uid);
    const { error } = await supabase.from("credit_wallets").update({ balance: cur + amt }).eq("user_id", uid);
    if (!error) {
      setWallets(prev => prev.map(w => w.user_id === uid ? { ...w, balance: cur + amt } : w));
      setCreditAmounts(prev => ({ ...prev, [uid]: "" }));
      toast.success(`Added ${amt} credits`);
    }
  };

  const makeVendor = async (uid: string) => {
    const { error } = await supabase.from("user_roles").insert({ user_id: uid, role: "vendor" } as any);
    if (!error) {
      await supabase.from("credit_vendors").insert({ user_id: uid, vendor_name: users.find(u => u.user_id === uid)?.display_name || "Vendor", approved: true } as any);
      toast.success("User upgraded to vendor");
      const { data } = await supabase.from("credit_vendors").select("id, user_id, vendor_name, credit_stock, total_sales");
      if (data) setVendorsList(data as VendorRow[]);
    } else toast.error("Failed or already a vendor");
  };

  const toggleBan = async (uid: string, currently: boolean) => {
    const { error } = await supabase.from("profiles").update({ is_banned: !currently } as any).eq("user_id", uid);
    if (error) return toast.error("Failed");
    setUsers(prev => prev.map(u => u.user_id === uid ? { ...u, is_banned: !currently } : u));
    toast.success(!currently ? "User banned" : "User unbanned");
  };

  const restockVendor = async (vendorId: string) => {
    const amt = parseInt(stockAmounts[vendorId] || "0");
    if (isNaN(amt) || amt <= 0) return toast.error("Enter a valid amount");
    const v = vendorsList.find(x => x.id === vendorId);
    if (!v) return;
    const newStock = (v.credit_stock || 0) + amt;
    const { error } = await supabase.from("credit_vendors").update({ credit_stock: newStock } as any).eq("id", vendorId);
    if (error) return toast.error("Failed to restock");
    setVendorsList(prev => prev.map(x => x.id === vendorId ? { ...x, credit_stock: newStock } : x));
    setStockAmounts(prev => ({ ...prev, [vendorId]: "" }));
    toast.success(`Restocked ${amt} credits`);
  };

  const handleProductImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (productFiles.length + files.length > 5) { toast.error("Maximum 5 images"); return; }
    setProductFiles(prev => [...prev, ...files]);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => setProductPreviews(prev => [...prev, ev.target?.result as string]);
      reader.readAsDataURL(file);
    });
  };

  const removeProductImage = (index: number) => {
    setProductFiles(prev => prev.filter((_, i) => i !== index));
    setProductPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const addProduct = async () => {
    if (!newProduct.name) return toast.error("Name required");
    // Upload images
    const imageUrls: string[] = [];
    for (const file of productFiles) {
      const ext = file.name.split('.').pop();
      const path = `store/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: upErr } = await supabase.storage.from("app-uploads").upload(path, file);
      if (!upErr) {
        const { data } = supabase.storage.from("app-uploads").getPublicUrl(path);
        imageUrls.push(data.publicUrl);
      }
    }
    const { error } = await supabase.from("app_store_products").insert({
      name: newProduct.name,
      description: newProduct.description || null,
      price_credits: newProduct.is_free ? 0 : parseInt(newProduct.price_credits) || 0,
      image_url: imageUrls[0] || null,
      product_images: imageUrls,
      is_free: newProduct.is_free,
      product_access_link: newProduct.product_access_link || null,
    } as any);
    if (!error) {
      toast.success("Product added");
      setNewProduct({ name: "", description: "", price_credits: "0", is_free: false, product_access_link: "" });
      setProductFiles([]); setProductPreviews([]);
      const { data } = await supabase.from("app_store_products").select("*").order("created_at");
      if (data) setProducts(data as StoreProduct[]);
    }
  };

  const toggleProduct = async (id: string, active: boolean) => {
    await supabase.from("app_store_products").update({ is_active: !active } as any).eq("id", id);
    setProducts(prev => prev.map(p => p.id === id ? { ...p, is_active: !active } : p));
  };

  const deleteProduct = async (id: string) => {
    await supabase.from("app_store_products").delete().eq("id", id);
    setProducts(prev => prev.filter(p => p.id !== id));
    toast.success("Deleted");
  };

  const addSlider = async () => {
    let imageUrl = "";
    if (sliderFile) {
      const path = `sliders/${Date.now()}_${sliderFile.name}`;
      const { error: upErr } = await supabase.storage.from("app-uploads").upload(path, sliderFile, { upsert: true });
      if (upErr) return toast.error("Upload failed");
      const { data } = supabase.storage.from("app-uploads").getPublicUrl(path);
      imageUrl = data.publicUrl;
    }
    if (!imageUrl) return toast.error("Image required");
    const { error } = await supabase.from("dashboard_sliders").insert({ image_url: imageUrl, title: newSlider.title || null, description: newSlider.description || null, link_url: newSlider.link_url || null, sort_order: sliders.length } as any);
    if (!error) {
      toast.success("Slider added");
      setNewSlider({ title: "", description: "", link_url: "" });
      setSliderFile(null);
      const { data } = await supabase.from("dashboard_sliders").select("*").order("sort_order");
      if (data) setSliders(data as Slider[]);
    }
  };

  const deleteSlider = async (id: string) => {
    await supabase.from("dashboard_sliders").delete().eq("id", id);
    setSliders(prev => prev.filter(s => s.id !== id));
  };

  const updateCampaignStatus = async (id: string, status: string) => {
    const update: any = { status };
    if (status === "active") {
      const now = new Date();
      const camp = campaigns.find(c => c.id === id);
      update.starts_at = now.toISOString();
      update.expires_at = new Date(now.getTime() + (camp ? 7 : 7) * 86400000).toISOString();
    }
    await supabase.from("ad_campaigns").update(update).eq("id", id);
    setCampaigns(prev => prev.map(c => c.id === id ? { ...c, status } : c));
    toast.success(`Campaign ${status}`);
  };

  const addPricing = async () => {
    if (!newPricing.label) return toast.error("Label required");
    const { error } = await supabase.from("ad_pricing").insert({
      label: newPricing.label,
      duration_days: parseInt(newPricing.duration_days) || 1,
      credit_cost: parseInt(newPricing.credit_cost) || 5,
    } as any);
    if (!error) {
      toast.success("Pricing added");
      setNewPricing({ label: "", duration_days: "1", credit_cost: "5" });
      const { data } = await supabase.from("ad_pricing").select("*").order("duration_days");
      if (data) setAdPricing(data as AdPricing[]);
    }
  };

  const deletePricing = async (id: string) => {
    await supabase.from("ad_pricing").delete().eq("id", id);
    setAdPricing(prev => prev.filter(p => p.id !== id));
  };

  const saveNetworkSettings = async () => {
    if (!networkSettings) return;
    await supabase.from("ad_network_settings").update({
      api_key: networkSettings.api_key,
      is_active: networkSettings.is_active,
      auto_approve: networkSettings.auto_approve,
    } as any).eq("id", networkSettings.id);
    toast.success("Settings saved");
  };

  const sendNotification = async () => {
    if (!newNotif.title || !newNotif.message) return toast.error("Title and message required");
    const payload = { ...newNotif, image_url: notifImageUrl || null, link_url: notifLinkUrl.trim() || null } as any;
    const { error } = await supabase.from("notifications").insert(payload);
    if (!error) {
      toast.success("Notification sent");
      // Also fire OneSignal push so users get it on their device
      try {
        await supabase.functions.invoke("send-push", {
          body: {
            title: newNotif.title,
            message: newNotif.message,
            url: notifLinkUrl.trim()
              ? (/^https?:\/\//i.test(notifLinkUrl.trim()) ? notifLinkUrl.trim() : `${window.location.origin}${notifLinkUrl.trim()}`)
              : window.location.origin,
            imageUrl: notifImageUrl || undefined,
          },
        });
      } catch (e) { console.warn("push send failed", e); }
      setNewNotif({ title: "", message: "", type: "info" });
      setNotifImageUrl("");
      setNotifLinkUrl("");
      const { data } = await supabase.from("notifications").select("*").order("created_at", { ascending: false });
      if (data) setNotifications(data);
    }
  };

  const sendPushBlast = async () => {
    if (!pushForm.message) return toast.error("Message required");
    setSendingPush(true);
    const { data, error } = await supabase.functions.invoke("send-push", {
      body: {
        title: pushForm.title || "HustlePro AI",
        message: pushForm.message,
        url: pushForm.url || window.location.origin,
        imageUrl: pushImageUrl || undefined,
      },
    });
    setSendingPush(false);
    if (error || (data && (data as any).errors)) {
      toast.error("Push failed — check OneSignal keys");
      console.error(error || data);
      return;
    }
    toast.success("Push sent to all subscribers");
    setPushForm({ title: "", message: "", url: "", alsoPush: true });
    setPushImageUrl("");
    loadBlasts();
  };

  const loadBlasts = async () => {
    const { data } = await supabase.from("push_blasts").select("*").order("created_at", { ascending: false }).limit(20);
    if (data) setBlasts(data as any);
    const { count } = await supabase.from("profiles").select("user_id", { count: "exact", head: true }).eq("push_opted_in", true);
    setOptedInCount(count || 0);
  };

  const toggleBlastDeliveries = async (blastId: string) => {
    if (expandedBlast === blastId) { setExpandedBlast(null); return; }
    setExpandedBlast(blastId);
    if (!blastDeliveries[blastId]) {
      const { data } = await supabase.from("push_deliveries").select("*").eq("blast_id", blastId).limit(500);
      setBlastDeliveries(prev => ({ ...prev, [blastId]: (data as any) || [] }));
    }
  };

  const uploadPushImage = async (file: File, target: "push" | "notif") => {
    const setBusy = target === "push" ? setUploadingPushImage : setUploadingNotifImage;
    setBusy(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `push/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from("app-uploads").upload(path, file);
      if (error) { toast.error("Upload failed"); return; }
      const { data } = supabase.storage.from("app-uploads").getPublicUrl(path);
      if (target === "push") setPushImageUrl(data.publicUrl);
      else setNotifImageUrl(data.publicUrl);
    } finally { setBusy(false); }
  };

  const toggleListing = async (id: string, approved: boolean) => {
    await supabase.from("business_listings").update({ is_approved: !approved } as any).eq("id", id);
    setListings(prev => prev.map(l => l.id === id ? { ...l, is_approved: !approved } : l));
  };

  const toggleFeature = async (id: string, enabled: boolean) => {
    await supabase.from("feature_toggles").update({ is_enabled: !enabled } as any).eq("id", id);
    setToggles(prev => prev.map(t => t.id === id ? { ...t, is_enabled: !enabled } : t));
  };

  const saveVendorCost = async () => {
    const { data: existing } = await supabase.from("vendor_upgrade_settings").select("id").limit(1).single();
    if (existing) {
      await supabase.from("vendor_upgrade_settings").update({ credit_cost: parseInt(vendorCost) || 50 } as any).eq("id", existing.id);
    }
    toast.success("Vendor cost saved");
  };

  const savePlatformSetting = async (key: string, value: any) => {
    const { error } = await supabase.from("platform_settings")
      .upsert({ key, value, updated_at: new Date().toISOString() } as any, { onConflict: "key" });
    if (error) return toast.error(error.message);
    setPlatSettings(prev => ({ ...prev, [key]: value }));
    toast.success("Setting saved");
  };

  const updateToolCost = async (id: string, cost: number) => {
    if (isNaN(cost) || cost < 0) return toast.error("Cost must be zero or a positive number");
    const { error } = await supabase.from("tool_credit_costs").update({ cost } as any).eq("id", id);
    if (error) return toast.error(error.message);
    setToolCosts(prev => prev.map(t => t.id === id ? { ...t, cost } : t));
    toast.success("Cost updated — takes effect on next tool run");
  };

  const addToolCost = async () => {
    const key = newTool.tool_key.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "-");
    const cost = parseInt(newTool.cost);
    if (!key || !newTool.label.trim()) return toast.error("Tool key and label are required");
    if (isNaN(cost) || cost < 0) return toast.error("Cost must be zero or a positive number");
    if (toolCosts.some(t => t.tool_key === key)) return toast.error("A tool with that key already exists");
    const { data, error } = await supabase.from("tool_credit_costs")
      .insert({ tool_key: key, label: newTool.label.trim(), cost } as any)
      .select().single();
    if (error) return toast.error(error.message);
    setToolCosts(prev => [...prev, data as ToolCost]);
    setNewTool({ tool_key: "", label: "", cost: "1" });
    toast.success("Tool cost added");
  };

  const deleteToolCost = async (id: string) => {
    const { error } = await supabase.from("tool_credit_costs").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setToolCosts(prev => prev.filter(t => t.id !== id));
  };

  const filteredUsers = users.filter(u => (u.display_name || "").toLowerCase().includes(userSearch.toLowerCase()));

  return (
    <AdminLayout active={activeTab} onSelect={setActiveTab}>
      <Section active={activeTab} when="users">
            <div className="flex gap-2 items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search users..." className="pl-9" value={userSearch} onChange={e => setUserSearch(e.target.value)} />
              </div>
              <div className="flex items-center gap-2">
                <Input className="w-24" value={vendorCost} onChange={e => setVendorCost(e.target.value)} placeholder="Cost" />
                <Button size="sm" onClick={saveVendorCost}>Save Cost</Button>
              </div>
            </div>
            {filteredUsers.map(u => (
              (() => {
                const vendor = vendorsList.find(v => v.user_id === u.user_id);
                const listing = listings.find(l => l.user_id === u.user_id);
                return (
                  <Card key={u.user_id} className={u.is_banned ? "border-destructive/50 bg-destructive/5" : ""}>
                    <CardContent className="py-3 space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {u.avatar_url ? <img src={u.avatar_url} alt="" className="h-9 w-9 rounded-full object-cover" /> : <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center text-xs font-bold">{(u.display_name || "U").slice(0,1).toUpperCase()}</div>}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-semibold text-sm truncate">{u.display_name || "Unnamed"}</p>
                              {u.is_banned && <Badge variant="destructive" className="text-[10px]">Banned</Badge>}
                              {vendor && <Badge className="text-[10px] bg-primary">Vendor</Badge>}
                              {listing && <Badge variant="secondary" className="text-[10px]">Business</Badge>}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              <Zap className="h-3 w-3 inline mr-1" />{getBalance(u.user_id)} credits
                              {vendor && <> · Stock: <b>{vendor.credit_stock}</b> · Sold: {vendor.total_sales || 0}</>}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 flex-wrap justify-end">
                          {listing && <a href={`/businesses/${(listing as any).slug || ""}`} target="_blank" rel="noreferrer"><Button size="sm" variant="ghost" className="h-8 text-xs">View biz</Button></a>}
                          <Button size="sm" variant={u.is_banned ? "outline" : "destructive"} className="h-8 text-xs" onClick={() => toggleBan(u.user_id, !!u.is_banned)}>{u.is_banned ? "Unban" : "Ban"}</Button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Input type="number" className="w-24 h-8 text-xs" placeholder="Credits" value={creditAmounts[u.user_id] || ""} onChange={e => setCreditAmounts(p => ({ ...p, [u.user_id]: e.target.value }))} />
                        <Button size="sm" className="h-8 text-xs" onClick={() => creditUser(u.user_id)}>Credit user</Button>
                        {!vendor && <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => makeVendor(u.user_id)}>→ Vendor</Button>}
                        {vendor && (
                          <>
                            <Input type="number" className="w-24 h-8 text-xs" placeholder="Restock" value={stockAmounts[vendor.id] || ""} onChange={e => setStockAmounts(p => ({ ...p, [vendor.id]: e.target.value }))} />
                            <Button size="sm" variant="secondary" className="h-8 text-xs" onClick={() => restockVendor(vendor.id)}>Fund stock</Button>
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })()
            ))}
          

          {/* ── STORE ── */}
          </Section>
          <Section active={activeTab} when="settings">
            <Card>
              <CardHeader><CardTitle className="text-base">Daily free credits</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                <p className="text-xs text-muted-foreground">Credits every user starts each day with.</p>
                <div className="flex gap-2 items-center">
                  <Input type="number" className="w-32" value={platSettings.daily_credit_amount?.credits ?? 5}
                    onChange={e => setPlatSettings(p => ({ ...p, daily_credit_amount: { credits: parseInt(e.target.value) || 0 } }))} />
                  <Button size="sm" onClick={() => savePlatformSetting("daily_credit_amount", platSettings.daily_credit_amount || { credits: 5 })}>
                    <Save className="h-3 w-3 mr-1" /> Save
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Featured listing pricing</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">Cost to feature a business listing. Users can pay with credits or naira.</p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <Label className="text-xs">Credits</Label>
                    <Input type="number" value={platSettings.feature_listing?.credits ?? 20}
                      onChange={e => setPlatSettings(p => ({ ...p, feature_listing: { ...(p.feature_listing || {}), credits: parseInt(e.target.value) || 0 } }))} />
                  </div>
                  <div>
                    <Label className="text-xs">Naira (₦)</Label>
                    <Input type="number" value={platSettings.feature_listing?.naira ?? 2000}
                      onChange={e => setPlatSettings(p => ({ ...p, feature_listing: { ...(p.feature_listing || {}), naira: parseInt(e.target.value) || 0 } }))} />
                  </div>
                  <div>
                    <Label className="text-xs">Days</Label>
                    <Input type="number" value={platSettings.feature_listing?.days ?? 7}
                      onChange={e => setPlatSettings(p => ({ ...p, feature_listing: { ...(p.feature_listing || {}), days: parseInt(e.target.value) || 0 } }))} />
                  </div>
                </div>
                <Button size="sm" onClick={() => savePlatformSetting("feature_listing", platSettings.feature_listing || { credits: 20, naira: 2000, days: 7 })}>
                  <Save className="h-3 w-3 mr-1" /> Save featured pricing
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Per-tool credit cost</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                <p className="text-xs text-muted-foreground">How many credits each AI tool costs to run.</p>
                <div className="space-y-2">
                  {toolCosts.map(t => (
                    <div key={t.id} className="flex items-center gap-2 border border-border rounded-lg p-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{t.label}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{t.tool_key}</p>
                      </div>
                      <Input type="number" min="0" className="w-20 h-8" value={t.cost}
                        onChange={e => setToolCosts(prev => prev.map(x => x.id === t.id ? { ...x, cost: Math.max(0, parseInt(e.target.value) || 0) } : x))} />
                      <Button size="sm" className="h-8" onClick={() => updateToolCost(t.id, t.cost)}>Save</Button>
                      <Button size="sm" variant="ghost" className="h-8 text-destructive" onClick={() => deleteToolCost(t.id)}><Trash2 className="h-3 w-3" /></Button>
                    </div>
                  ))}
                </div>
                <div className="border border-dashed border-border rounded-lg p-3 space-y-2">
                  <p className="text-xs font-medium">Add a tool</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Input placeholder="Label (e.g. Ad Copy)" value={newTool.label}
                      onChange={e => setNewTool(p => ({ ...p, label: e.target.value }))} />
                    <Input placeholder="Key (e.g. ad-copy)" value={newTool.tool_key}
                      onChange={e => setNewTool(p => ({ ...p, tool_key: e.target.value }))} />
                  </div>
                  <div className="flex gap-2">
                    <Input type="number" min="0" placeholder="Cost (0 = free)" className="w-32" value={newTool.cost}
                      onChange={e => setNewTool(p => ({ ...p, cost: e.target.value }))} />
                    <Button size="sm" onClick={addToolCost}><Plus className="h-3 w-3 mr-1" /> Add tool</Button>
                  </div>
                  <p className="text-[10px] text-muted-foreground">Set cost to 0 to make a tool free. Changes take effect on the next tool run.</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">AdSense on user websites</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">Platform-wide Google AdSense. Ads render on published user sites when the AdSense feature toggle is on.</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs">Publisher ID (ca-pub-…)</Label>
                    <Input placeholder="ca-pub-XXXXXXXXXXXXXXXX" value={platSettings.adsense?.publisher_id ?? ""}
                      onChange={e => setPlatSettings(p => ({ ...p, adsense: { ...(p.adsense || {}), publisher_id: e.target.value.trim() } }))} />
                  </div>
                  <div>
                    <Label className="text-xs">Ad slot ID</Label>
                    <Input placeholder="1234567890" value={platSettings.adsense?.slot_id ?? ""}
                      onChange={e => setPlatSettings(p => ({ ...p, adsense: { ...(p.adsense || {}), slot_id: e.target.value.trim() } }))} />
                  </div>
                </div>
                <Button size="sm" onClick={() => savePlatformSetting("adsense", platSettings.adsense || {})}>
                  <Save className="h-3 w-3 mr-1" /> Save AdSense
                </Button>
                <p className="text-[10px] text-muted-foreground">Then enable "AdSense on user websites" under Feature Flags.</p>
              </CardContent>
            </Card>
          </Section>
          <Section active={activeTab} when="store">
            <Card>
              <CardHeader><CardTitle className="text-base">Add Product</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Input placeholder="Product name" value={newProduct.name} onChange={e => setNewProduct(p => ({ ...p, name: e.target.value }))} />
                <Textarea placeholder="Description" value={newProduct.description} onChange={e => setNewProduct(p => ({ ...p, description: e.target.value }))} rows={2} />
                <div>
                  <Label className="mb-2 block">Product Images (max 5)</Label>
                  <div className="grid grid-cols-4 gap-2">
                    {productPreviews.map((src, i) => (
                      <div key={i} className="relative aspect-square rounded-lg overflow-hidden border border-border">
                        <img src={src} alt="" className="w-full h-full object-cover" />
                        <button onClick={() => removeProductImage(i)} className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-1"><X className="h-3 w-3" /></button>
                      </div>
                    ))}
                    {productFiles.length < 5 && (
                      <label className="aspect-square rounded-lg border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center cursor-pointer hover:border-primary/50">
                        <Upload className="h-5 w-5 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">Upload</span>
                        <input type="file" accept="image/*" multiple className="hidden" onChange={handleProductImageUpload} />
                      </label>
                    )}
                  </div>
                </div>
                <Input placeholder="App/Tool Access Link" value={newProduct.product_access_link} onChange={e => setNewProduct(p => ({ ...p, product_access_link: e.target.value }))} />
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Switch checked={newProduct.is_free} onCheckedChange={v => setNewProduct(p => ({ ...p, is_free: v }))} />
                    <Label className="text-sm">Free</Label>
                  </div>
                  {!newProduct.is_free && (
                    <Input type="number" className="w-32" placeholder="Price (credits)" value={newProduct.price_credits} onChange={e => setNewProduct(p => ({ ...p, price_credits: e.target.value }))} />
                  )}
                </div>
                <Button onClick={addProduct}><Plus className="h-4 w-4 mr-1" /> Add Product</Button>
              </CardContent>
            </Card>
            {products.map(p => (
              <Card key={p.id}>
                <CardContent className="py-3 flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <p className="font-semibold text-sm">{p.name}</p>
                    <div className="flex gap-2 mt-1">
                      <Badge variant="secondary" className="text-xs">{p.is_free ? "Free" : `${p.price_credits} credits`}</Badge>
                      <Badge variant={p.is_active ? "default" : "outline"} className="text-xs">{p.is_active ? "Active" : "Hidden"}</Badge>
                    </div>
                    {p.product_access_link && <p className="text-xs text-muted-foreground mt-1 truncate max-w-[200px]">Link: {p.product_access_link}</p>}
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => toggleProduct(p.id, p.is_active)}>{p.is_active ? "Hide" : "Show"}</Button>
                    <Button size="sm" variant="destructive" onClick={() => deleteProduct(p.id)}><Trash2 className="h-3 w-3" /></Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          

          {/* ── SLIDERS ── */}
          </Section>
          <Section active={activeTab} when="sliders">
            <Card>
              <CardHeader><CardTitle className="text-base">Add Slider</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Input placeholder="Title (optional)" value={newSlider.title} onChange={e => setNewSlider(p => ({ ...p, title: e.target.value }))} />
                <Input placeholder="Description (optional)" value={newSlider.description} onChange={e => setNewSlider(p => ({ ...p, description: e.target.value }))} />
                <Input placeholder="Link URL (optional)" value={newSlider.link_url} onChange={e => setNewSlider(p => ({ ...p, link_url: e.target.value }))} />
                <div>
                  <Label>Upload Image *</Label>
                  <label className="mt-1 flex items-center gap-2 border border-dashed border-border rounded-lg p-3 cursor-pointer hover:border-primary/50">
                    <Upload className="h-5 w-5 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">{sliderFile ? sliderFile.name : "Choose image..."}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={e => setSliderFile(e.target.files?.[0] || null)} />
                  </label>
                </div>
                <Button onClick={addSlider}><Plus className="h-4 w-4 mr-1" /> Add Slider</Button>
              </CardContent>
            </Card>
            {sliders.map(s => (
              <Card key={s.id} className="overflow-hidden">
                <div className="flex items-center gap-3 p-3">
                  <img src={s.image_url} alt={s.title || ""} className="h-16 w-24 rounded object-cover" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{s.title || "Untitled"}</p>
                    <Badge variant={s.is_active ? "default" : "outline"} className="text-xs">{s.is_active ? "Active" : "Hidden"}</Badge>
                  </div>
                  <Button size="sm" variant="destructive" onClick={() => deleteSlider(s.id)}><Trash2 className="h-3 w-3" /></Button>
                </div>
              </Card>
            ))}
          

          {/* ── ADS ── */}
          </Section>
          <Section active={activeTab} when="ads">
            <Card>
              <CardHeader><CardTitle className="text-base">Ad Pricing Tiers</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2">
                  <Input placeholder="Label (e.g. 7 Days)" className="flex-1" value={newPricing.label} onChange={e => setNewPricing(p => ({ ...p, label: e.target.value }))} />
                  <Input type="number" className="w-20" placeholder="Days" value={newPricing.duration_days} onChange={e => setNewPricing(p => ({ ...p, duration_days: e.target.value }))} />
                  <Input type="number" className="w-24" placeholder="Credits" value={newPricing.credit_cost} onChange={e => setNewPricing(p => ({ ...p, credit_cost: e.target.value }))} />
                  <Button onClick={addPricing}><Plus className="h-4 w-4" /></Button>
                </div>
                {adPricing.map(ap => (
                  <div key={ap.id} className="flex items-center justify-between border border-border rounded-lg p-2">
                    <span className="text-sm">{ap.label} — {ap.duration_days}d — {ap.credit_cost} credits</span>
                    <Button size="sm" variant="ghost" onClick={() => deletePricing(ap.id)}><Trash2 className="h-3 w-3" /></Button>
                  </div>
                ))}
              </CardContent>
            </Card>
            <h3 className="font-display font-semibold">Campaigns</h3>
            {campaigns.map(c => (
              <Card key={c.id}>
                <CardContent className="py-3 flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <p className="font-semibold text-sm">{c.title}</p>
                    <p className="text-xs text-muted-foreground">{c.impressions} imp · {c.clicks} clicks</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={c.status === "active" ? "default" : "secondary"} className="text-xs">{c.status}</Badge>
                    {c.status === "pending" && <Button size="sm" className="h-7 text-xs" onClick={() => updateCampaignStatus(c.id, "active")}><Check className="h-3 w-3 mr-1" />Approve</Button>}
                    {c.status === "active" && <Button size="sm" variant="destructive" className="h-7 text-xs" onClick={() => updateCampaignStatus(c.id, "paused")}>Pause</Button>}
                    {c.status !== "rejected" && <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => updateCampaignStatus(c.id, "rejected")}><X className="h-3 w-3" /></Button>}
                  </div>
                </CardContent>
              </Card>
            ))}
          

          {/* ── GGD NETWORK ── */}
          </Section>
          <Section active={activeTab} when="network">
            {networkSettings && (
              <Card>
                <CardHeader><CardTitle className="text-base">GGD Ad Network Settings</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div><Label>API Key</Label><Input value={networkSettings.api_key || ""} onChange={e => setNetworkSettings({ ...networkSettings, api_key: e.target.value })} /></div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2"><Switch checked={!!networkSettings.is_active} onCheckedChange={v => setNetworkSettings({ ...networkSettings, is_active: v })} /><Label>Active</Label></div>
                    <div className="flex items-center gap-2"><Switch checked={!!networkSettings.auto_approve} onCheckedChange={v => setNetworkSettings({ ...networkSettings, auto_approve: v })} /><Label>Auto-Approve</Label></div>
                  </div>
                  <Button onClick={saveNetworkSettings}>Save Settings</Button>
                </CardContent>
              </Card>
            )}
          

          {/* ── NOTIFICATIONS ── */}
          </Section>
          <Section active={activeTab} when="notifs">
            <Card>
              <CardHeader><CardTitle className="text-base">Send Notification</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Input placeholder="Title" value={newNotif.title} onChange={e => setNewNotif(p => ({ ...p, title: e.target.value }))} />
                <Textarea placeholder="Message" value={newNotif.message} onChange={e => setNewNotif(p => ({ ...p, message: e.target.value }))} rows={2} />
                <Input placeholder="Click-through link (e.g. /chat or https://…)" value={notifLinkUrl}
                  onChange={e => setNotifLinkUrl(e.target.value)} />
                <select className="rounded-md border border-input bg-background px-3 py-2 text-sm w-full" value={newNotif.type} onChange={e => setNewNotif(p => ({ ...p, type: e.target.value }))}>
                  <option value="info">Info</option>
                  <option value="warning">Warning</option>
                  <option value="success">Success</option>
                  <option value="chat">Chat / Support</option>
                  <option value="ad">Ads</option>
                  <option value="order">Website order</option>
                  <option value="booking">Website booking</option>
                  <option value="collab">B2B collab</option>
                  <option value="community">Community</option>
                </select>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Image (optional)</label>
                  <Input type="file" accept="image/*" onChange={e => e.target.files?.[0] && uploadPushImage(e.target.files[0], "notif")} disabled={uploadingNotifImage} />
                  {notifImageUrl && (
                    <div className="relative inline-block">
                      <img src={notifImageUrl} alt="" className="h-20 rounded border" />
                      <button onClick={() => setNotifImageUrl("")} className="absolute -top-2 -right-2 rounded-full bg-destructive text-destructive-foreground h-5 w-5 text-xs">×</button>
                    </div>
                  )}
                </div>
                <Button onClick={sendNotification}><Bell className="h-4 w-4 mr-1" /> Send</Button>
              </CardContent>
            </Card>
            {notifications.slice(0, 10).map(n => (
              <Card key={n.id}><CardContent className="py-3"><p className="font-semibold text-sm">{n.title}</p><p className="text-xs text-muted-foreground">{n.message}</p></CardContent></Card>
            ))}
          

          {/* ── BUSINESS LISTINGS ── */}
          </Section>
          <Section active={activeTab} when="business">
            {listings.map(l => (
              <Card key={l.id}>
                <CardContent className="py-3 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">{l.business_name}</p>
                    <Badge variant="secondary" className="text-xs">{l.category}</Badge>
                  </div>
                  <Button size="sm" variant={l.is_approved ? "destructive" : "default"} onClick={() => toggleListing(l.id, l.is_approved)}>
                    {l.is_approved ? "Revoke" : "Approve"}
                  </Button>
                </CardContent>
              </Card>
            ))}
            {listings.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No listings yet</p>}
          

          {/* ── FEATURE TOGGLES ── */}
          </Section>
          <Section active={activeTab} when="toggles">
            {toggles.map(t => (
              <Card key={t.id}>
                <CardContent className="py-3 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">{t.label}</p>
                    <p className="text-xs text-muted-foreground">{t.feature_key}</p>
                  </div>
                  <Switch checked={t.is_enabled} onCheckedChange={() => toggleFeature(t.id, t.is_enabled)} />
                </CardContent>
              </Card>
            ))}
            {toggles.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No feature toggles configured</p>}
          
      </Section>
      <Section active={activeTab} when="chat">
        <AdminChatPage />
      </Section>
      <Section active={activeTab} when="push">
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Send className="h-4 w-4 text-primary" /> Send Push Notification</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Input placeholder="Title (e.g. New tool unlocked!)" value={pushForm.title} onChange={e => setPushForm(p => ({ ...p, title: e.target.value }))} />
            <Textarea placeholder="Message body shown on the user's device" value={pushForm.message} onChange={e => setPushForm(p => ({ ...p, message: e.target.value }))} rows={3} />
            <Input placeholder="Click-through URL (optional)" value={pushForm.url} onChange={e => setPushForm(p => ({ ...p, url: e.target.value }))} />
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Image (shown in the push)</label>
              <Input type="file" accept="image/*" onChange={e => e.target.files?.[0] && uploadPushImage(e.target.files[0], "push")} disabled={uploadingPushImage} />
              {pushImageUrl && (
                <div className="relative inline-block">
                  <img src={pushImageUrl} alt="" className="h-24 rounded border" />
                  <button onClick={() => setPushImageUrl("")} className="absolute -top-2 -right-2 rounded-full bg-destructive text-destructive-foreground h-5 w-5 text-xs">×</button>
                </div>
              )}
            </div>
            {(pushForm.title || pushForm.message || pushImageUrl) && (
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Preview</label>
                <div className="rounded-xl border bg-card shadow-sm p-3 flex gap-3 max-w-md">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Bell className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold truncate">{pushForm.title || "HustlePro AI"}</p>
                      <span className="text-[10px] text-muted-foreground">now</span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                      {pushForm.message || "Your message will appear here…"}
                    </p>
                    {pushImageUrl && <img src={pushImageUrl} alt="" className="mt-2 rounded-md max-h-40 w-full object-cover" />}
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Will be sent to <span className="font-semibold text-foreground">{optedInCount}</span> subscriber{optedInCount === 1 ? "" : "s"}.
                </p>
              </div>
            )}
            <Button onClick={sendPushBlast} disabled={sendingPush}>
              <Send className="h-4 w-4 mr-1" /> {sendingPush ? "Sending..." : "Send to all subscribers"}
            </Button>
            <p className="text-xs text-muted-foreground">
              Broadcasts via OneSignal to every device that allowed notifications. Use the Notifications tab for in-app + push combined.
            </p>
          </CardContent>
        </Card>

        <Card className="mt-4">
          <CardHeader><CardTitle className="text-base">Recent broadcasts</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {blasts.length === 0 && <p className="text-xs text-muted-foreground">No pushes sent yet.</p>}
            {blasts.map(b => {
              const deliveries = blastDeliveries[b.id] || [];
              const sent = deliveries.filter(d => d.status === "sent").length;
              const failed = deliveries.filter(d => d.status === "failed").length;
              return (
                <div key={b.id} className="rounded-lg border p-3">
                  <button onClick={() => toggleBlastDeliveries(b.id)} className="w-full text-left">
                    <div className="flex items-start gap-3">
                      {b.image_url && <img src={b.image_url} alt="" className="h-10 w-10 rounded object-cover" />}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{b.title}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1">{b.message}</p>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <Badge variant="secondary" className="text-[10px]">{b.recipients} recipients</Badge>
                          <Badge variant={b.status === "sent" ? "default" : "destructive"} className="text-[10px]">{b.status}</Badge>
                          <span className="text-[10px] text-muted-foreground">{new Date(b.created_at).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </button>
                  {expandedBlast === b.id && (
                    <div className="mt-3 pt-3 border-t space-y-1">
                      <div className="flex gap-2 text-xs">
                        <Badge variant="default">{sent} sent</Badge>
                        {failed > 0 && <Badge variant="destructive">{failed} failed</Badge>}
                      </div>
                      <div className="max-h-48 overflow-y-auto text-xs space-y-1 mt-2">
                        {deliveries.map(d => {
                          const profile = users.find(u => u.user_id === d.user_id);
                          return (
                            <div key={d.id} className="flex items-center justify-between gap-2 py-1 border-b last:border-0">
                              <span className="truncate">{profile?.display_name || d.user_id.slice(0, 8)}</span>
                              <span className={d.status === "sent" ? "text-green-600" : "text-destructive"}>
                                {d.status}{d.error ? ` — ${d.error}` : ""}
                              </span>
                            </div>
                          );
                        })}
                        {deliveries.length === 0 && <p className="text-muted-foreground">No delivery records.</p>}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      </Section>
    </AdminLayout>
  );
}
