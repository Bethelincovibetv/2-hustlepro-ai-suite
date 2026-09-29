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
import { Search, Zap, Plus, Trash2, Upload, Check, X, Save, Save as SaveIcon, Edit2, Eye, EyeOff, ArrowUp, ArrowDown, ExternalLink } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import AdminChatPage from "./AdminChatPage";
import AdminOverview from "@/components/admin/AdminOverview";
import CreditManagement from "@/components/admin/CreditManagement";
import GoalsManagement from "@/components/admin/GoalsManagement";
import AIOpsManagement from "@/components/admin/AIOpsManagement";
import ExecutorManagement from "@/components/admin/ExecutorManagement";
import NotificationCenter from "@/components/admin/NotificationCenter";
import UserDetailSheet, { AdminUser } from "@/components/admin/UserDetailSheet";

interface VendorRow { user_id: string; id: string; vendor_name: string; credit_stock: number; total_sales: number | null; }
interface Wallet { user_id: string; balance: number; }
interface StoreProduct { id: string; name: string; description: string | null; image_url: string | null; product_images: string[] | null; price_credits: number; is_active: boolean; is_free: boolean; product_access_link: string | null; }
interface Slider { id: string; title: string | null; description: string | null; image_url: string; link_url: string | null; is_active: boolean; sort_order: number; }
interface AdCampaign { id: string; title: string; status: string; user_id: string; impressions: number; clicks: number; }
interface NetworkSettings { id: string; api_key: string | null; is_active: boolean | null; auto_approve: boolean | null; }
interface BusinessListing { id: string; business_name: string; category: string; is_approved: boolean; is_active: boolean; user_id: string; slug?: string | null; }
interface FeatureToggle { id: string; feature_key: string; label: string; is_enabled: boolean; }

function Section({ when, active, children }: { when: string; active: string; children: any }) {
  if (active !== when) return null;
  return <div className="space-y-4 animate-in fade-in-50">{children}</div>;
}

export default function AdminPage() {
  const { user, isAdmin } = useAuth();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [creditAmounts, setCreditAmounts] = useState<Record<string, string>>({});
  const [vendorsList, setVendorsList] = useState<VendorRow[]>([]);
  const [stockAmounts, setStockAmounts] = useState<Record<string, string>>({});
  const [detailUser, setDetailUser] = useState<AdminUser | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [newProduct, setNewProduct] = useState({ name: "", description: "", price_credits: "0", is_free: false, product_access_link: "" });
  const [productFiles, setProductFiles] = useState<File[]>([]);
  const [productPreviews, setProductPreviews] = useState<string[]>([]);

  const [sliders, setSliders] = useState<Slider[]>([]);
  const [newSlider, setNewSlider] = useState({ title: "", description: "", link_url: "" });
  const [sliderFile, setSliderFile] = useState<File | null>(null);
  const [editingSlider, setEditingSlider] = useState<Slider | null>(null);
  const [editSliderFile, setEditSliderFile] = useState<File | null>(null);
  const [editSliderDialogOpen, setEditSliderDialogOpen] = useState(false);
  const [savingSlider, setSavingSlider] = useState(false);

  const [campaigns, setCampaigns] = useState<AdCampaign[]>([]);
  const [networkSettings, setNetworkSettings] = useState<NetworkSettings | null>(null);
  const [listings, setListings] = useState<BusinessListing[]>([]);
  const [toggles, setToggles] = useState<FeatureToggle[]>([]);
  const [platSettings, setPlatSettings] = useState<Record<string, any>>({});
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      const [u, w, p, s, c, ns, bl, ft, vl, ps] = await Promise.all([
        supabase.from("profiles").select("user_id, display_name, is_banned, avatar_url, bio, created_at, onboarding_completed, push_opted_in"),
        supabase.from("credit_wallets").select("user_id, balance"),
        supabase.from("app_store_products").select("*").order("created_at"),
        supabase.from("dashboard_sliders").select("*").order("sort_order"),
        supabase.from("ad_campaigns").select("*").order("created_at", { ascending: false }),
        supabase.from("ad_network_settings").select("*").limit(1).maybeSingle(),
        supabase.from("business_listings").select("*").order("created_at", { ascending: false }),
        supabase.from("feature_toggles").select("*"),
        supabase.from("credit_vendors").select("id, user_id, vendor_name, credit_stock, total_sales"),
        supabase.from("platform_settings").select("*"),
      ]);
      if (u.data) setUsers(u.data as AdminUser[]);
      if (w.data) setWallets(w.data);
      if (p.data) setProducts(p.data as StoreProduct[]);
      if (s.data) setSliders(s.data as Slider[]);
      if (c.data) setCampaigns(c.data as AdCampaign[]);
      if (ns.data) setNetworkSettings(ns.data as NetworkSettings);
      if (bl.data) setListings(bl.data as BusinessListing[]);
      if (ft.data) setToggles(ft.data);
      if (vl.data) setVendorsList(vl.data as VendorRow[]);
      if (ps.data) {
        const map: Record<string, any> = {};
        (ps.data as any[]).forEach(row => { map[row.key] = row.value; });
        setPlatSettings(map);
      }
    })();
  }, [isAdmin]);

  if (!user) return <Navigate to="/auth" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  const names: Record<string, string> = {};
  users.forEach(u => { names[u.user_id] = u.display_name || u.user_id.slice(0, 8); });

  const getBalance = (uid: string) => wallets.find(w => w.user_id === uid)?.balance ?? 0;

  const creditUser = async (uid: string) => {
    const amt = parseInt(creditAmounts[uid] || "0");
    if (isNaN(amt) || amt <= 0) return toast.error("Enter a valid amount");
    const cur = getBalance(uid);
    const { error } = await supabase.from("credit_wallets").update({ balance: cur + amt }).eq("user_id", uid);
    if (error) return toast.error(error.message);
    setWallets(prev => prev.map(w => w.user_id === uid ? { ...w, balance: cur + amt } : w));
    setCreditAmounts(prev => ({ ...prev, [uid]: "" }));
    toast.success(`Added ${amt} credits`);
  };

  const makeVendor = async (uid: string) => {
    const { error } = await supabase.from("user_roles").insert({ user_id: uid, role: "vendor" } as any);
    if (error) return toast.error("Failed or already a vendor");
    await supabase.from("credit_vendors").insert({
      user_id: uid, vendor_name: names[uid] || "Vendor", approved: true,
    } as any);
    const { data } = await supabase.from("credit_vendors").select("id, user_id, vendor_name, credit_stock, total_sales");
    if (data) setVendorsList(data as VendorRow[]);
    toast.success("User upgraded to vendor");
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
    const imageUrls: string[] = [];
    for (const file of productFiles) {
      const ext = file.name.split(".").pop();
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
    if (error) return toast.error(error.message);
    toast.success("Product added");
    setNewProduct({ name: "", description: "", price_credits: "0", is_free: false, product_access_link: "" });
    setProductFiles([]); setProductPreviews([]);
    const { data } = await supabase.from("app_store_products").select("*").order("created_at");
    if (data) setProducts(data as StoreProduct[]);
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
    const { error } = await supabase.from("dashboard_sliders").insert({
      image_url: imageUrl,
      title: newSlider.title || null,
      description: newSlider.description || null,
      link_url: newSlider.link_url || null,
      sort_order: sliders.length,
    } as any);
    if (error) return toast.error(error.message);
    toast.success("Slider added");
    setNewSlider({ title: "", description: "", link_url: "" });
    setSliderFile(null);
    const { data } = await supabase.from("dashboard_sliders").select("*").order("sort_order");
    if (data) setSliders(data as Slider[]);
  };

  const deleteSlider = async (id: string) => {
    if (!confirm("Delete this slider permanently?")) return;
    await supabase.from("dashboard_sliders").delete().eq("id", id);
    setSliders(prev => prev.filter(s => s.id !== id));
    toast.success("Slider deleted");
  };

  const toggleSliderActive = async (id: string, currentActive: boolean) => {
    const { error } = await supabase.from("dashboard_sliders").update({ is_active: !currentActive } as any).eq("id", id);
    if (error) return toast.error("Failed to update status");
    setSliders(prev => prev.map(s => s.id === id ? { ...s, is_active: !currentActive } : s));
    toast.success(!currentActive ? "Slider is now active on dashboard" : "Slider hidden from dashboard");
  };

  const openEditSlider = (s: Slider) => {
    setEditingSlider(s);
    setEditSliderFile(null);
    setEditSliderDialogOpen(true);
  };

  const saveEditedSlider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlider) return;
    setSavingSlider(true);
    try {
      let imageUrl = editingSlider.image_url;
      if (editSliderFile) {
        const path = `sliders/${Date.now()}_${editSliderFile.name}`;
        const { error: upErr } = await supabase.storage.from("app-uploads").upload(path, editSliderFile, { upsert: true });
        if (upErr) throw upErr;
        const { data } = supabase.storage.from("app-uploads").getPublicUrl(path);
        imageUrl = data.publicUrl;
      }

      const { error } = await supabase.from("dashboard_sliders").update({
        title: editingSlider.title || null,
        description: editingSlider.description || null,
        link_url: editingSlider.link_url || null,
        image_url: imageUrl,
        is_active: editingSlider.is_active,
        sort_order: editingSlider.sort_order,
      } as any).eq("id", editingSlider.id);

      if (error) throw error;

      setSliders(prev => prev.map(s => s.id === editingSlider.id ? { ...editingSlider, image_url: imageUrl } : s));
      toast.success("Slider updated successfully!");
      setEditSliderDialogOpen(false);
      setEditingSlider(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to update slider");
    } finally {
      setSavingSlider(false);
    }
  };

  const moveSlider = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sliders.length) return;

    const newSliders = [...sliders];
    const temp = newSliders[index];
    newSliders[index] = newSliders[targetIndex];
    newSliders[targetIndex] = temp;

    // Update sort orders
    const updated = newSliders.map((s, i) => ({ ...s, sort_order: i }));
    setSliders(updated);

    for (const s of updated) {
      await supabase.from("dashboard_sliders").update({ sort_order: s.sort_order } as any).eq("id", s.id);
    }
    toast.success("Slider order updated");
  };

  const updateCampaignStatus = async (id: string, status: string) => {
    const update: any = { status };
    if (status === "active") {
      const now = new Date();
      update.starts_at = now.toISOString();
      update.expires_at = new Date(now.getTime() + 7 * 86400000).toISOString();
    }
    await supabase.from("ad_campaigns").update(update).eq("id", id);
    setCampaigns(prev => prev.map(c => c.id === id ? { ...c, status } : c));
    toast.success(`Campaign ${status}`);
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

  const toggleListing = async (id: string, approved: boolean) => {
    await supabase.from("business_listings").update({ is_approved: !approved } as any).eq("id", id);
    setListings(prev => prev.map(l => l.id === id ? { ...l, is_approved: !approved } : l));
  };

  const toggleFeature = async (id: string, enabled: boolean) => {
    const { error } = await supabase.from("feature_toggles").update({ is_enabled: !enabled } as any).eq("id", id);
    if (error) return toast.error(error.message);
    setToggles(prev => prev.map(t => t.id === id ? { ...t, is_enabled: !enabled } : t));
    toast.success(!enabled ? "Feature enabled" : "Feature disabled");
  };

  const toggleLegalMenu = async (currentStatus: boolean) => {
    const existing = toggles.find(t => t.feature_key === "legal_pages");
    if (existing) {
      await toggleFeature(existing.id, currentStatus);
    } else {
      const { data, error } = await supabase.from("feature_toggles").insert({
        feature_key: "legal_pages",
        label: "Legal Pages in Navigation Menu",
        is_enabled: !currentStatus,
      } as any).select().single();
      if (error) return toast.error(error.message);
      if (data) {
        setToggles(prev => [...prev, data as FeatureToggle]);
        toast.success(!currentStatus ? "Legal pages enabled in navigation menu" : "Legal pages hidden from navigation menu");
      }
    }
  };

  const savePlatformSetting = async (key: string, value: any) => {
    const { error } = await supabase.from("platform_settings")
      .upsert({ key, value, updated_at: new Date().toISOString() } as any, { onConflict: "key" });
    if (error) return toast.error(error.message);
    setPlatSettings(prev => ({ ...prev, [key]: value }));
    toast.success("Setting saved");
  };

  const filteredUsers = users.filter(u => (u.display_name || "").toLowerCase().includes(userSearch.toLowerCase()));

  return (
    <AdminLayout active={activeTab} onSelect={setActiveTab}>
      <Section active={activeTab} when="overview">
        <AdminOverview onSelect={setActiveTab} />
      </Section>

      <Section active={activeTab} when="users">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search users…" className="pl-9" value={userSearch} onChange={e => setUserSearch(e.target.value)} />
        </div>
        {filteredUsers.map(u => {
          const vendor = vendorsList.find(v => v.user_id === u.user_id);
          const listing = listings.find(l => l.user_id === u.user_id);
          return (
            <Card key={u.user_id} className={u.is_banned ? "border-destructive/50 bg-destructive/5" : ""}>
              <CardContent className="py-3 space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {u.avatar_url
                      ? <img src={u.avatar_url} alt={u.display_name || "User"} className="h-9 w-9 rounded-full object-cover" />
                      : <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center text-xs font-bold">{(u.display_name || "U").slice(0, 1).toUpperCase()}</div>}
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
                    <Button size="sm" variant="outline" className="h-8 text-xs"
                      onClick={() => { setDetailUser(u); setDetailOpen(true); }}>
                      Manage
                    </Button>
                    <Button size="sm" variant={u.is_banned ? "outline" : "destructive"} className="h-8 text-xs"
                      onClick={() => toggleBan(u.user_id, !!u.is_banned)}>
                      {u.is_banned ? "Unban" : "Ban"}
                    </Button>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Input type="number" className="w-24 h-8 text-xs" placeholder="Credits"
                    value={creditAmounts[u.user_id] || ""}
                    onChange={e => setCreditAmounts(p => ({ ...p, [u.user_id]: e.target.value }))} />
                  <Button size="sm" className="h-8 text-xs" onClick={() => creditUser(u.user_id)}>Credit user</Button>
                  {!vendor && <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => makeVendor(u.user_id)}>→ Vendor</Button>}
                  {vendor && (
                    <>
                      <Input type="number" className="w-24 h-8 text-xs" placeholder="Restock"
                        value={stockAmounts[vendor.id] || ""}
                        onChange={e => setStockAmounts(p => ({ ...p, [vendor.id]: e.target.value }))} />
                      <Button size="sm" variant="secondary" className="h-8 text-xs" onClick={() => restockVendor(vendor.id)}>Fund stock</Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
        {filteredUsers.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No users found</p>}
      </Section>

      <Section active={activeTab} when="credits">
        <CreditManagement names={names} />
      </Section>

      <Section active={activeTab} when="goals">
        <GoalsManagement names={names} />
      </Section>

      <Section active={activeTab} when="executor">
        <ExecutorManagement names={names} />
      </Section>

      <Section active={activeTab} when="aiops">
        <AIOpsManagement />
      </Section>

      <Section active={activeTab} when="settings">
        <Card>
          <CardHeader><CardTitle className="text-base">AdSense on user websites</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">Platform-wide Google AdSense. Ads render on published user sites when the AdSense feature toggle is on.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4">
            <p className="text-sm font-medium">Looking for credit pricing?</p>
            <p className="text-xs text-muted-foreground mb-2">Daily credits, per-tool costs, ad tiers and featured pricing now live in Credit Management.</p>
            <Button size="sm" variant="outline" onClick={() => setActiveTab("credits")}>Open Credit Management</Button>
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
                    <img src={src} alt="Product preview" className="w-full h-full object-cover" />
                    <button onClick={() => removeProductImage(i)} className="absolute top-1 right-1 bg-foreground/70 text-background rounded-full p-1"><X className="h-3 w-3" /></button>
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
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => toggleProduct(p.id, p.is_active)}>{p.is_active ? "Hide" : "Show"}</Button>
                <Button size="sm" variant="destructive" onClick={() => deleteProduct(p.id)}><Trash2 className="h-3 w-3" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </Section>

      <Section active={activeTab} when="sliders">
        <Card>
          <CardHeader><CardTitle className="text-base">Add New Dashboard Slider</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Input placeholder="Title (optional)" value={newSlider.title} onChange={e => setNewSlider(p => ({ ...p, title: e.target.value }))} />
            <Input placeholder="Description (optional)" value={newSlider.description} onChange={e => setNewSlider(p => ({ ...p, description: e.target.value }))} />
            <Input placeholder="Link URL (e.g. /tools/proposal or https://...)" value={newSlider.link_url} onChange={e => setNewSlider(p => ({ ...p, link_url: e.target.value }))} />
            <label className="mt-1 flex items-center gap-2 border border-dashed border-border rounded-lg p-3 cursor-pointer hover:border-primary/50">
              <Upload className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">{sliderFile ? sliderFile.name : "Choose slider image file…"}</span>
              <input type="file" accept="image/*" className="hidden" onChange={e => setSliderFile(e.target.files?.[0] || null)} />
            </label>
            <Button onClick={addSlider}><Plus className="h-4 w-4 mr-1" /> Add Slider</Button>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <h3 className="font-bold text-sm text-muted-foreground">Manage Existing Sliders ({sliders.length})</h3>
          {sliders.map((s, idx) => (
            <Card key={s.id} className="overflow-hidden border-border bg-card">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img src={s.image_url} alt={s.title || "Slide"} className="h-16 w-28 rounded-lg object-cover border border-border shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-sm truncate">{s.title || "Untitled Slide"}</p>
                      <Badge variant={s.is_active ? "default" : "outline"} className="text-[10px]">
                        {s.is_active ? "Active" : "Hidden"}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground">Pos: #{idx + 1}</span>
                    </div>
                    {s.description && <p className="text-xs text-muted-foreground truncate">{s.description}</p>}
                    {s.link_url && <p className="text-[11px] text-primary truncate">Link: {s.link_url}</p>}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  {/* Move Up/Down */}
                  <Button size="sm" variant="ghost" className="h-8 w-8 p-0" disabled={idx === 0} onClick={() => moveSlider(idx, "up")} title="Move Up">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="sm" variant="ghost" className="h-8 w-8 p-0" disabled={idx === sliders.length - 1} onClick={() => moveSlider(idx, "down")} title="Move Down">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>

                  {/* Toggle Active/Inactive */}
                  <Button
                    size="sm"
                    variant={s.is_active ? "outline" : "secondary"}
                    className="h-8 text-xs gap-1"
                    onClick={() => toggleSliderActive(s.id, s.is_active)}
                  >
                    {s.is_active ? <><EyeOff className="h-3 w-3" /> Hide</> : <><Eye className="h-3 w-3 text-green-500" /> Activate</>}
                  </Button>

                  {/* Edit Slider */}
                  <Button size="sm" variant="outline" className="h-8 text-xs gap-1" onClick={() => openEditSlider(s)}>
                    <Edit2 className="h-3 w-3" /> Edit
                  </Button>

                  {/* Delete */}
                  <Button size="sm" variant="destructive" className="h-8 w-8 p-0" onClick={() => deleteSlider(s.id)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
          {sliders.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No sliders configured</p>}
        </div>

        {/* Edit Slider Dialog */}
        <Dialog open={editSliderDialogOpen} onOpenChange={setEditSliderDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Edit2 className="h-5 w-5 text-primary" /> Edit Slider Banner
              </DialogTitle>
              <DialogDescription>
                Modify slider text, destination link, active status, or upload a replacement image.
              </DialogDescription>
            </DialogHeader>

            {editingSlider && (
              <form onSubmit={saveEditedSlider} className="space-y-3 pt-2">
                <div className="space-y-1">
                  <Label className="text-xs">Slide Title</Label>
                  <Input
                    value={editingSlider.title || ""}
                    onChange={e => setEditingSlider({ ...editingSlider, title: e.target.value })}
                    placeholder="Slide Headline"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Slide Description</Label>
                  <Input
                    value={editingSlider.description || ""}
                    onChange={e => setEditingSlider({ ...editingSlider, description: e.target.value })}
                    placeholder="Short subtitle or pitch"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Link Destination URL</Label>
                  <Input
                    value={editingSlider.link_url || ""}
                    onChange={e => setEditingSlider({ ...editingSlider, link_url: e.target.value })}
                    placeholder="/tools/proposal or https://..."
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Replace Slider Image</Label>
                  {editingSlider.image_url && (
                    <div className="relative aspect-[21/9] rounded-lg overflow-hidden border border-border mb-2">
                      <img src={editingSlider.image_url} alt="Current" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <label className="flex items-center gap-2 border border-dashed border-border rounded-lg p-2.5 cursor-pointer hover:border-primary/50 text-xs text-muted-foreground">
                    <Upload className="h-4 w-4" />
                    <span>{editSliderFile ? editSliderFile.name : "Select new image file to replace..."}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={e => setEditSliderFile(e.target.files?.[0] || null)} />
                  </label>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-muted/40">
                  <div className="text-xs">
                    <div className="font-semibold">Active on Dashboard</div>
                    <div className="text-[10px] text-muted-foreground">Show in homepage rotating banner</div>
                  </div>
                  <Switch
                    checked={editingSlider.is_active}
                    onCheckedChange={v => setEditingSlider({ ...editingSlider, is_active: v })}
                  />
                </div>

                <Button type="submit" disabled={savingSlider} className="w-full font-bold">
                  {savingSlider ? "Saving Slider..." : "Save Changes"}
                </Button>
              </form>
            )}
          </DialogContent>
        </Dialog>
      </Section>

      <Section active={activeTab} when="ads">
        <p className="text-xs text-muted-foreground">Ad pricing tiers are managed in Credit Management.</p>
        {campaigns.map(c => (
          <Card key={c.id}>
            <CardContent className="py-3 flex items-center justify-between flex-wrap gap-2">
              <div>
                <p className="font-semibold text-sm">{c.title}</p>
                <p className="text-xs text-muted-foreground">{c.impressions} imp · {c.clicks} clicks · {names[c.user_id] || ""}</p>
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
        {campaigns.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No campaigns yet</p>}
      </Section>

      <Section active={activeTab} when="network">
        {networkSettings && (
          <Card>
            <CardHeader><CardTitle className="text-base">GGD Ad Network Settings</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label>API Key</Label>
                <Input value={networkSettings.api_key || ""} onChange={e => setNetworkSettings({ ...networkSettings, api_key: e.target.value })} />
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2"><Switch checked={!!networkSettings.is_active} onCheckedChange={v => setNetworkSettings({ ...networkSettings, is_active: v })} /><Label>Active</Label></div>
                <div className="flex items-center gap-2"><Switch checked={!!networkSettings.auto_approve} onCheckedChange={v => setNetworkSettings({ ...networkSettings, auto_approve: v })} /><Label>Auto-Approve</Label></div>
              </div>
              <Button onClick={saveNetworkSettings}><SaveIcon className="h-4 w-4 mr-1" /> Save Settings</Button>
            </CardContent>
          </Card>
        )}
      </Section>

      <Section active={activeTab} when="notifs">
        <NotificationCenter users={users} />
      </Section>

      <Section active={activeTab} when="business">
        {listings.map(l => (
          <Card key={l.id}>
            <CardContent className="py-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-sm truncate">{l.business_name}</p>
                <p className="text-[11px] text-muted-foreground truncate">{names[l.user_id] || ""}</p>
                <Badge variant="secondary" className="text-xs mt-1">{l.category}</Badge>
              </div>
              <Button size="sm" variant={l.is_approved ? "destructive" : "default"} onClick={() => toggleListing(l.id, l.is_approved)}>
                {l.is_approved ? "Revoke" : "Approve"}
              </Button>
            </CardContent>
          </Card>
        ))}
        {listings.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No listings yet</p>}
      </Section>

      <Section active={activeTab} when="chat">
        <AdminChatPage />
      </Section>

      <Section active={activeTab} when="toggles">
        <div className="space-y-4">
          {/* Dedicated Legal Navigation Menu Switch */}
          {(() => {
            const legalToggle = toggles.find(t => t.feature_key === "legal_pages");
            const isLegalActive = legalToggle ? legalToggle.is_enabled : true;

            return (
              <Card className="border-primary/30 bg-gradient-to-r from-card to-primary/5 shadow-xs">
                <CardContent className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-sm text-foreground">User-Facing Menu: Legal & Compliance Pages</p>
                      <Badge variant={isLegalActive ? "default" : "secondary"} className="text-[10px]">
                        {isLegalActive ? "Visible in Sidebar" : "Hidden from Sidebar"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Controls whether the "Legal" menu group (Privacy Policy <code className="text-[11px] bg-muted px-1 rounded">/privacy</code> and Terms of Service <code className="text-[11px] bg-muted px-1 rounded">/terms</code>) appears in the main user navigation sidebar.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                    <span className="text-xs font-medium text-muted-foreground">{isLegalActive ? "Active" : "Disabled"}</span>
                    <Switch
                      checked={isLegalActive}
                      onCheckedChange={() => toggleLegalMenu(isLegalActive)}
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })()}

          <div className="pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">All System Feature Flags</h3>
            <div className="space-y-2">
              {toggles.filter(t => t.feature_key !== "legal_pages").map(t => (
                <Card key={t.id} className="hover:border-border/80 transition-colors">
                  <CardContent className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{t.label}</p>
                      <p className="text-xs text-muted-foreground font-mono">{t.feature_key}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <Badge variant={t.is_enabled ? "outline" : "secondary"} className="text-[10px]">
                        {t.is_enabled ? "Enabled" : "Disabled"}
                      </Badge>
                      <Switch checked={t.is_enabled} onCheckedChange={() => toggleFeature(t.id, t.is_enabled)} />
                    </div>
                  </CardContent>
                </Card>
              ))}
              {toggles.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No additional feature toggles configured</p>}
            </div>
          </div>
        </div>
      </Section>

      <UserDetailSheet
        user={detailUser}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onBanChange={(uid, banned) => {
          setUsers(prev => prev.map(u => u.user_id === uid ? { ...u, is_banned: banned } : u));
          setDetailUser(prev => prev && prev.user_id === uid ? { ...prev, is_banned: banned } : prev);
        }}
        onBalanceChange={(uid, balance) => setWallets(prev => prev.map(w => w.user_id === uid ? { ...w, balance } : w))}
      />
    </AdminLayout>
  );
}