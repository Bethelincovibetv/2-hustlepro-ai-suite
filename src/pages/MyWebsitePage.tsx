import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { Helmet } from "react-helmet-async";
import { supabase } from "@/integrations/supabase/client";
import { isSupabaseConfigured } from "@/lib/backendConfig";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Sparkles, Save, ExternalLink, Trash2, Plus, Copy, ShoppingBag, CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { notifyOutOfCredits } from "@/lib/credits";
import { TEMPLATE_OPTIONS, SiteTemplate } from "@/components/website/WebsiteTemplates";

type Site = any; type Product = any; type Service = any;

export default function MyWebsitePage() {
  const { user, profile, deductCredit } = useAuth();
  const [site, setSite] = useState<Site | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [designing, setDesigning] = useState(false);
  const [hint, setHint] = useState("");
  const [orderCount, setOrderCount] = useState(0);
  const [bookingCount, setBookingCount] = useState(0);
  const [templatesEnabled, setTemplatesEnabled] = useState(false);
  const [aiTemplatesEnabled, setAiTemplatesEnabled] = useState(false);
  const [buildingAi, setBuildingAi] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setTemplatesEnabled(true);
      setAiTemplatesEnabled(true);
      return;
    }
    supabase.from("feature_toggles").select("feature_key, is_enabled").in("feature_key", ["website_templates", "ai_website_templates"])
      .then(({ data }) => {
        const map: Record<string, boolean> = {};
        (data || []).forEach((r: any) => { map[r.feature_key] = !!r.is_enabled; });
        setTemplatesEnabled(!!map.website_templates);
        setAiTemplatesEnabled(map.ai_website_templates !== false);
      });
  }, []);

  async function load() {
    if (!user) return;
    setLoading(true);
    if (!isSupabaseConfigured()) {
      try {
        const raw = localStorage.getItem(`hp_website_${user.id}`);
        if (raw) {
          const saved = JSON.parse(raw);
          setSite(saved.site || null);
          setProducts(saved.products || []);
          setServices(saved.services || []);
        }
      } catch {}
      setLoading(false);
      return;
    }
    const { data: s } = await supabase.from("user_websites").select("*").eq("user_id", user.id).maybeSingle();
    setSite(s);
    if (s) {
      const [{ data: p }, { data: sv }, { count: oc }, { count: bc }] = await Promise.all([
        supabase.from("website_products").select("*").eq("website_id", s.id).order("sort_order"),
        supabase.from("website_services").select("*").eq("website_id", s.id).order("sort_order"),
        supabase.from("website_orders").select("id", { count: "exact", head: true }).eq("website_id", s.id).eq("status", "new"),
        supabase.from("website_bookings").select("id", { count: "exact", head: true }).eq("website_id", s.id).eq("status", "new"),
      ]);
      setProducts(p || []); setServices(sv || []);
      setOrderCount(oc || 0); setBookingCount(bc || 0);
    }
    setLoading(false);
  }
  useEffect(() => { load(); }, [user]);

  async function aiDesign() {
    if (!user) return;
    const ok = await deductCredit("website-design");
    if (!ok) return notifyOutOfCredits();
    setDesigning(true);
    try {
      const ownerName = profile?.display_name || user.email?.split("@")[0] || "My Business";
      const response = await fetch("/api/ai/website-design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessHint: hint, ownerName }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data?.error) {
        throw new Error(data?.error || "AI design failed");
      }

      const plan = data.plan || {};
      const heroUrl = data.heroImageUrl || null;
      const slug = (plan.business_name || ownerName)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 40) || "site";

      const payload: any = {
        user_id: user.id,
        slug: site?.slug || slug,
        business_name: plan.business_name || ownerName,
        tagline: plan.tagline || "",
        about: plan.about || "",
        seo_title: plan.seo_title || plan.business_name || ownerName,
        seo_description: plan.seo_description || plan.tagline || "",
        theme: { primary: plan.theme?.primary || "#DC2626", accent: plan.theme?.accent || "#F59E0B", font: "Inter" },
        sections: Array.isArray(plan.sections) ? plan.sections : [],
        is_published: true,
      };
      if (heroUrl) payload.hero_image_url = heroUrl;

      if (!isSupabaseConfigured()) {
        const nextSite = { id: site?.id || `local-site-${Date.now()}`, ...site, ...payload };
        setSite(nextSite);
        localStorage.setItem(`hp_website_${user.id}`, JSON.stringify({ site: nextSite, products, services }));
        toast.success("Website designed!");
      } else {
        if (site?.id) {
          await supabase.from("user_websites").update(payload).eq("id", site.id);
        } else {
          await supabase.from("user_websites").insert(payload);
        }
        toast.success("Website designed! Refreshing...");
        load();
      }
    } catch (e: any) {
      toast.error(e?.message || "AI design failed");
    } finally {
      setDesigning(false);
    }
  }

  async function aiBuildTemplate() {
    if (!site || !user) return;
    setBuildingAi(true);
    try {
      const response = await fetch("/api/ai/website-template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          business_name: site.business_name,
          category: site.category,
          tagline: site.tagline,
          about: site.about,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data?.error) {
        throw new Error(data?.error || "AI template build failed");
      }
      const config = data.template;
      if (!isSupabaseConfigured()) {
        const nextSite = { ...site, ai_template_config: config, template: "default" };
        setSite(nextSite);
        localStorage.setItem(`hp_website_${user.id}`, JSON.stringify({ site: nextSite, products, services }));
        toast.success(`Custom "${config.style_name}" template built`);
        return;
      }
      const { error: upErr } = await supabase.from("user_websites").update({ ai_template_config: config, template: "default" }).eq("id", site.id);
      if (upErr) throw upErr;
      setSite({ ...site, ai_template_config: config, template: "default" });
      toast.success(`Custom "${config.style_name}" template built and live`);
    } catch (e: any) {
      toast.error(e?.message || "AI template build failed");
    } finally {
      setBuildingAi(false);
    }
  }

  async function saveSite() {
    if (!site || !user) return;
    if (!isSupabaseConfigured()) {
      localStorage.setItem(`hp_website_${user.id}`, JSON.stringify({ site, products, services }));
      toast.success("Saved");
      return;
    }
    const { id, created_at, updated_at, user_id, ...rest } = site;
    const { error } = await supabase.from("user_websites").update(rest).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Saved");
  }

  async function addProduct() {
    if (products.filter((p) => p.is_active).length >= 3) return toast.error("Max 3 active products");
    const { data, error } = await supabase.from("website_products").insert({
      website_id: site.id, name: "New Product", price: 0, stock: 1, is_active: true, sort_order: products.length,
    }).select().single();
    if (error) return toast.error(error.message);
    setProducts([...products, data]);
  }
  async function saveProduct(p: Product) {
    const { id, created_at, updated_at, ...rest } = p;
    const { error } = await supabase.from("website_products").update(rest).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Product saved");
  }
  async function delProduct(id: string) {
    await supabase.from("website_products").delete().eq("id", id);
    setProducts(products.filter((p) => p.id !== id));
  }

  async function addService() {
    if (services.filter((s) => s.is_active).length >= 3) return toast.error("Max 3 active services");
    const { data, error } = await supabase.from("website_services").insert({
      website_id: site.id, name: "New Service", price: 0, duration_mins: 60, is_active: true, sort_order: services.length,
    }).select().single();
    if (error) return toast.error(error.message);
    setServices([...services, data]);
  }
  async function saveService(s: Service) {
    const { id, created_at, updated_at, ...rest } = s;
    const { error } = await supabase.from("website_services").update(rest).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Service saved");
  }
  async function delService(id: string) {
    await supabase.from("website_services").delete().eq("id", id);
    setServices(services.filter((s) => s.id !== id));
  }

  async function uploadImage(file: File, folder: string): Promise<string | null> {
    const path = `${folder}/${user!.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, "_")}`;
    const { error } = await supabase.storage.from("app-uploads").upload(path, file, { upsert: true });
    if (error) { toast.error(error.message); return null; }
    const { data } = supabase.storage.from("app-uploads").getPublicUrl(path);
    return data.publicUrl;
  }

  const publicUrl = site ? `${window.location.origin}/w/${site.slug}` : "";

  if (loading) return <AppLayout><div className="p-6">Loading...</div></AppLayout>;

  if (!site) {
    return (
      <AppLayout>
        <Helmet><title>My Website — Build with AI</title></Helmet>
        <div className="max-w-2xl mx-auto p-4 sm:p-6 space-y-4">
          <Card className="p-6 text-center space-y-4">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Sparkles className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Your Premium Website</h1>
              <p className="text-muted-foreground text-sm mt-1">AI builds a complete shareable site for your business — products, services, bookings, orders.</p>
            </div>
            <div className="text-left space-y-2">
              <Label>Tell us about your business (optional)</Label>
              <Textarea value={hint} onChange={(e) => setHint(e.target.value)} placeholder="e.g. Lagos hair salon offering wig installation, braids, and home service" rows={3} />
            </div>
            <Button size="lg" className="w-full" onClick={aiDesign} disabled={designing}>
              <Sparkles className="h-4 w-4 mr-2" />{designing ? "Designing your site..." : "Build my website (5 credits)"}
            </Button>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <Helmet><title>My Website — {site.business_name}</title></Helmet>
      <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-4 pb-24">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1">
            <h1 className="text-2xl font-bold">My Website</h1>
            <p className="text-xs text-muted-foreground break-all">{publicUrl}</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(publicUrl); toast.success("Link copied"); }}>
              <Copy className="h-4 w-4 mr-1" />Copy
            </Button>
            <Button size="sm" variant="outline" asChild>
              <a href={publicUrl} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4 mr-1" />Open</a>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Link to="/my-website/orders" className="block">
            <Card className="p-4 hover:bg-muted/50">
              <div className="flex items-center gap-3"><ShoppingBag className="h-5 w-5 text-primary" />
                <div><p className="text-xs text-muted-foreground">New Orders</p><p className="text-xl font-bold">{orderCount}</p></div>
              </div>
            </Card>
          </Link>
          <Link to="/my-website/bookings" className="block">
            <Card className="p-4 hover:bg-muted/50">
              <div className="flex items-center gap-3"><CalendarClock className="h-5 w-5 text-primary" />
                <div><p className="text-xs text-muted-foreground">New Bookings</p><p className="text-xl font-bold">{bookingCount}</p></div>
              </div>
            </Card>
          </Link>
        </div>

        <Button variant="outline" className="w-full" onClick={aiDesign} disabled={designing}>
          <Sparkles className="h-4 w-4 mr-2" />{designing ? "Redesigning..." : "AI Redesign (5 credits)"}
        </Button>

        <Tabs defaultValue="brand">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="brand">Brand</TabsTrigger>
            <TabsTrigger value="products">Products</TabsTrigger>
            <TabsTrigger value="services">Services</TabsTrigger>
            <TabsTrigger value="seo">SEO</TabsTrigger>
          </TabsList>

          <TabsContent value="brand" className="space-y-3 pt-4">
            <Card className="p-4 space-y-3">
              <div><Label>Business name</Label><Input value={site.business_name || ""} onChange={(e) => setSite({ ...site, business_name: e.target.value })} /></div>
              <div><Label>Tagline</Label><Input value={site.tagline || ""} onChange={(e) => setSite({ ...site, tagline: e.target.value })} /></div>
              <div><Label>About</Label><Textarea rows={4} value={site.about || ""} onChange={(e) => setSite({ ...site, about: e.target.value })} /></div>
              <div>
                <Label>Hero image</Label>
                {site.hero_image_url && <img src={site.hero_image_url} alt="hero" className="w-full rounded-lg my-2" />}
                <Input type="file" accept="image/*" onChange={async (e) => {
                  const f = e.target.files?.[0]; if (!f) return;
                  const url = await uploadImage(f, "websites");
                  if (url) setSite({ ...site, hero_image_url: url });
                }} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Primary color</Label><Input type="color" value={site.theme?.primary || "#DC2626"} onChange={(e) => setSite({ ...site, theme: { ...site.theme, primary: e.target.value } })} /></div>
                <div><Label>Accent color</Label><Input type="color" value={site.theme?.accent || "#F59E0B"} onChange={(e) => setSite({ ...site, theme: { ...site.theme, accent: e.target.value } })} /></div>
              </div>
              {templatesEnabled && (
                <div className="space-y-2">
                  <Label>Website Template</Label>
                  <p className="text-xs text-muted-foreground">Choose a standalone industry style. Each template ships with its own animations and layout.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {TEMPLATE_OPTIONS.map((opt) => {
                      const active = (site.template || "default") === opt.value;
                      return (
                        <button key={opt.value} type="button" onClick={() => setSite({ ...site, template: opt.value })} className={`text-left p-3 rounded-lg border transition ${active ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:border-primary/50"}`}>
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-sm">{opt.label}</span>
                            {active && <span className="text-[10px] uppercase tracking-wider text-primary">Active</span>}
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-0.5">{opt.industry}</p>
                          <p className="text-xs mt-1">{opt.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {aiTemplatesEnabled && (
                <div className="space-y-2 rounded-lg border border-dashed border-primary/40 bg-primary/5 p-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <Label className="text-sm">Or: let AI build a bespoke template</Label>
                      <p className="text-xs text-muted-foreground">Generates colors, fonts, and layout tuned to your business. Overrides the picker above.</p>
                      {site.ai_template_config && (
                        <p className="text-[11px] mt-1 text-primary">Active: {site.ai_template_config.style_name}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={aiBuildTemplate} disabled={buildingAi}>
                        <Sparkles className="h-3 w-3 mr-1" /> {buildingAi ? "Building..." : site.ai_template_config ? "Rebuild" : "Build with AI"}
                      </Button>
                      {site.ai_template_config && (
                        <Button size="sm" variant="ghost" onClick={async () => {
                          await supabase.from("user_websites").update({ ai_template_config: null }).eq("id", site.id);
                          setSite({ ...site, ai_template_config: null });
                          toast.success("AI template cleared");
                        }}>Clear</Button>
                      )}
                    </div>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 gap-2">
                <Label>Contact</Label>
                <Input placeholder="WhatsApp (e.g. 2348012345678)" value={site.contact?.whatsapp || ""} onChange={(e) => setSite({ ...site, contact: { ...site.contact, whatsapp: e.target.value } })} />
                <Input placeholder="Phone" value={site.contact?.phone || ""} onChange={(e) => setSite({ ...site, contact: { ...site.contact, phone: e.target.value } })} />
                <Input placeholder="Email" value={site.contact?.email || ""} onChange={(e) => setSite({ ...site, contact: { ...site.contact, email: e.target.value } })} />
                <Input placeholder="Address" value={site.contact?.address || ""} onChange={(e) => setSite({ ...site, contact: { ...site.contact, address: e.target.value } })} />
              </div>
              <Button onClick={saveSite} className="w-full"><Save className="h-4 w-4 mr-2" />Save</Button>

              {site.is_published && site.slug && (
                <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-1">
                  <Label className="text-xs">Your site's sitemap (for Google Search Console)</Label>
                  <div className="flex gap-2">
                    <Input readOnly className="text-xs" value={`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/website-sitemap?slug=${site.slug}&origin=${encodeURIComponent(window.location.origin)}`} />
                    <Button size="sm" variant="outline" onClick={() => {
                      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/website-sitemap?slug=${site.slug}&origin=${encodeURIComponent(window.location.origin)}`;
                      navigator.clipboard.writeText(url);
                      toast.success("Copied");
                    }}><Copy className="h-3 w-3" /></Button>
                  </div>
                </div>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="products" className="space-y-3 pt-4">
            {products.map((p, i) => (
              <Card key={p.id} className="p-4 space-y-2">
                {p.image_url && <img src={p.image_url} alt={p.name} className="w-full h-40 object-cover rounded-lg" />}
                <Input placeholder="Name" value={p.name} onChange={(e) => { const n = [...products]; n[i] = { ...p, name: e.target.value }; setProducts(n); }} />
                <Textarea placeholder="Description" rows={2} value={p.description || ""} onChange={(e) => { const n = [...products]; n[i] = { ...p, description: e.target.value }; setProducts(n); }} />
                <div className="grid grid-cols-2 gap-2">
                  <Input type="number" placeholder="Price (₦)" value={p.price} onChange={(e) => { const n = [...products]; n[i] = { ...p, price: Number(e.target.value) }; setProducts(n); }} />
                  <Input type="number" placeholder="Stock" value={p.stock} onChange={(e) => { const n = [...products]; n[i] = { ...p, stock: Number(e.target.value) }; setProducts(n); }} />
                </div>
                <Input type="file" accept="image/*" onChange={async (e) => {
                  const f = e.target.files?.[0]; if (!f) return;
                  const url = await uploadImage(f, "websites/products");
                  if (url) { const n = [...products]; n[i] = { ...p, image_url: url }; setProducts(n); }
                }} />
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => saveProduct(p)} className="flex-1"><Save className="h-4 w-4 mr-1" />Save</Button>
                  <Button size="sm" variant="destructive" onClick={() => delProduct(p.id)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </Card>
            ))}
            {products.length < 3 && <Button variant="outline" className="w-full" onClick={addProduct}><Plus className="h-4 w-4 mr-2" />Add Product (max 3)</Button>}
          </TabsContent>

          <TabsContent value="services" className="space-y-3 pt-4">
            {services.map((s, i) => (
              <Card key={s.id} className="p-4 space-y-2">
                {s.image_url && <img src={s.image_url} alt={s.name} className="w-full h-40 object-cover rounded-lg" />}
                <Input placeholder="Name" value={s.name} onChange={(e) => { const n = [...services]; n[i] = { ...s, name: e.target.value }; setServices(n); }} />
                <Textarea placeholder="Description" rows={2} value={s.description || ""} onChange={(e) => { const n = [...services]; n[i] = { ...s, description: e.target.value }; setServices(n); }} />
                <div className="grid grid-cols-2 gap-2">
                  <Input type="number" placeholder="Price (₦)" value={s.price} onChange={(e) => { const n = [...services]; n[i] = { ...s, price: Number(e.target.value) }; setServices(n); }} />
                  <Input type="number" placeholder="Duration (mins)" value={s.duration_mins} onChange={(e) => { const n = [...services]; n[i] = { ...s, duration_mins: Number(e.target.value) }; setServices(n); }} />
                </div>
                <Input type="file" accept="image/*" onChange={async (e) => {
                  const f = e.target.files?.[0]; if (!f) return;
                  const url = await uploadImage(f, "websites/services");
                  if (url) { const n = [...services]; n[i] = { ...s, image_url: url }; setServices(n); }
                }} />
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => saveService(s)} className="flex-1"><Save className="h-4 w-4 mr-1" />Save</Button>
                  <Button size="sm" variant="destructive" onClick={() => delService(s.id)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </Card>
            ))}
            {services.length < 3 && <Button variant="outline" className="w-full" onClick={addService}><Plus className="h-4 w-4 mr-2" />Add Service (max 3)</Button>}
          </TabsContent>

          <TabsContent value="seo" className="space-y-3 pt-4">
            <Card className="p-4 space-y-3">
              <div><Label>SEO Title</Label><Input value={site.seo_title || ""} onChange={(e) => setSite({ ...site, seo_title: e.target.value })} /></div>
              <div><Label>SEO Description</Label><Textarea rows={3} value={site.seo_description || ""} onChange={(e) => setSite({ ...site, seo_description: e.target.value })} /></div>
              <div><Label>URL slug</Label><Input value={site.slug || ""} onChange={(e) => setSite({ ...site, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} /></div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="pub" checked={!!site.is_published} onChange={(e) => setSite({ ...site, is_published: e.target.checked })} />
                <Label htmlFor="pub">Published (publicly visible)</Label>
              </div>
              <Button onClick={saveSite} className="w-full"><Save className="h-4 w-4 mr-2" />Save</Button>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}