import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Building2, Search, Plus, MapPin, Upload, X } from "lucide-react";
import { motion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

interface Listing {
  id: string; business_name: string; category: string; description: string | null;
  location: string | null; image_url: string | null; gallery_images: string[] | null;
  is_approved: boolean; user_id: string; slug: string | null;
}

const CATEGORIES = ["General", "Technology", "Food & Beverage", "Fashion", "Health", "Education", "Finance", "Real Estate", "Media", "Services"];

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60);

export default function BusinessListingsPage() {
  const { user } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ business_name: "", category: "General", description: "", location: "", contact_whatsapp: "", contact_email: "", contact_phone: "", seo_title: "", seo_description: "" });
  const [submitting, setSubmitting] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);

  useEffect(() => {
    supabase.from("business_listings").select("*").eq("is_approved", true).eq("is_active", true).order("created_at", { ascending: false })
      .then(({ data }) => { if (data) setListings(data as any); setLoading(false); });
  }, []);

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fs = Array.from(e.target.files || []);
    if (files.length + fs.length > 5) return toast.error("Max 5 images");
    setFiles((p) => [...p, ...fs]);
    fs.forEach((f) => {
      const r = new FileReader();
      r.onload = () => setPreviews((p) => [...p, r.result as string]);
      r.readAsDataURL(f);
    });
  };
  const removeFile = (i: number) => { setFiles((p) => p.filter((_, x) => x !== i)); setPreviews((p) => p.filter((_, x) => x !== i)); };

  const submit = async () => {
    if (!user) return toast.error("Please sign in");
    if (!form.business_name) return toast.error("Business name required");
    setSubmitting(true);

    const urls: string[] = [];
    for (const f of files) {
      const ext = f.name.split(".").pop();
      const path = `business/${user.id}_${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from("app-uploads").upload(path, f);
      if (!error) urls.push(supabase.storage.from("app-uploads").getPublicUrl(path).data.publicUrl);
    }

    const slug = `${slugify(form.business_name)}-${Date.now().toString(36).slice(-5)}`;

    const { error } = await supabase.from("business_listings").insert({
      user_id: user.id,
      business_name: form.business_name,
      category: form.category,
      description: form.description || null,
      location: form.location || null,
      contact_whatsapp: form.contact_whatsapp || null,
      contact_email: form.contact_email || null,
      contact_phone: form.contact_phone || null,
      image_url: urls[0] || null,
      gallery_images: urls,
      slug,
      seo_title: form.seo_title || null,
      seo_description: form.seo_description || null,
    } as any);
    setSubmitting(false);
    if (error) return toast.error("Failed to submit");
    toast.success("Submitted! Pending admin approval.");
    setShowForm(false);
    setForm({ business_name: "", category: "General", description: "", location: "", contact_whatsapp: "", contact_email: "", contact_phone: "", seo_title: "", seo_description: "" });
    setFiles([]); setPreviews([]);
  };

  const filtered = listings.filter((l) =>
    l.business_name.toLowerCase().includes(search.toLowerCase()) && (!catFilter || l.category === catFilter)
  );

  return (
    <AppLayout>
      <Helmet>
        <title>Business Directory · HustlePro AI</title>
        <meta name="description" content="Discover businesses, services, and creators on the HustlePro AI Directory. List your business for free." />
        <link rel="canonical" href={typeof window !== "undefined" ? window.location.href : ""} />
      </Helmet>

      <div className="container max-w-5xl py-6">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shrink-0">
              <Building2 className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-display font-bold truncate">Business Directory</h1>
              <p className="text-xs sm:text-sm text-muted-foreground truncate">Discover & list local businesses</p>
            </div>
          </div>
          {user && (
            <Sheet open={showForm} onOpenChange={setShowForm}>
              <SheetTrigger asChild>
                <Button size="sm" variant="hero"><Plus className="h-4 w-4 mr-1" /> List</Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
                <SheetHeader><SheetTitle>List Your Business</SheetTitle></SheetHeader>
                <div className="space-y-3 mt-4">
                  <div><Label>Business Name *</Label><Input value={form.business_name} onChange={(e) => setForm((f) => ({ ...f, business_name: e.target.value }))} /></div>
                  <div>
                    <Label>Category</Label>
                    <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                      {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div><Label>Description</Label><Textarea rows={4} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="What makes your business special?" /></div>
                  <div><Label>Location</Label><Input value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} placeholder="City, State" /></div>
                  <div>
                    <Label>Photos (up to 5)</Label>
                    <div className="grid grid-cols-3 gap-2 mt-1">
                      {previews.map((p, i) => (
                        <div key={i} className="relative aspect-square rounded-md overflow-hidden border border-border">
                          <img src={p} alt="" className="w-full h-full object-cover" />
                          <button onClick={() => removeFile(i)} className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5"><X className="h-3 w-3" /></button>
                        </div>
                      ))}
                      {files.length < 5 && (
                        <label className="aspect-square rounded-md border-2 border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:border-primary/50">
                          <Upload className="h-5 w-5 text-muted-foreground" />
                          <span className="text-[10px] text-muted-foreground mt-1">Upload</span>
                          <input type="file" accept="image/*" multiple className="hidden" onChange={handleFiles} />
                        </label>
                      )}
                    </div>
                  </div>
                  <div><Label>WhatsApp</Label><Input value={form.contact_whatsapp} onChange={(e) => setForm((f) => ({ ...f, contact_whatsapp: e.target.value }))} placeholder="+234..." /></div>
                  <div><Label>Email</Label><Input value={form.contact_email} onChange={(e) => setForm((f) => ({ ...f, contact_email: e.target.value }))} /></div>
                  <div><Label>Phone</Label><Input value={form.contact_phone} onChange={(e) => setForm((f) => ({ ...f, contact_phone: e.target.value }))} /></div>
                  <div className="pt-2 border-t border-border">
                    <p className="text-xs font-semibold mb-2 text-muted-foreground">SEO (optional — boosts Google ranking)</p>
                    <Label>SEO Title</Label>
                    <Input value={form.seo_title} onChange={(e) => setForm((f) => ({ ...f, seo_title: e.target.value }))} placeholder="Best [service] in [city]" />
                    <Label className="mt-2 block">Meta Description</Label>
                    <Textarea rows={2} value={form.seo_description} onChange={(e) => setForm((f) => ({ ...f, seo_description: e.target.value }))} placeholder="Short pitch for search engines (max 155 chars)" />
                  </div>
                  <Button onClick={submit} disabled={submitting} variant="hero" className="w-full">
                    {submitting ? "Submitting…" : "Submit for Approval"}
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          )}
        </div>

        <div className="flex gap-2 mb-5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search businesses…" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="rounded-md border border-input bg-background px-3 py-2 text-sm" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
            <option value="">All</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>

        {loading ? (
          <p className="text-center text-muted-foreground py-12">Loading…</p>
        ) : filtered.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-muted-foreground">
            <Building2 className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No businesses match your search.</p>
          </CardContent></Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((l, i) => (
              <motion.div key={l.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <Link to={`/businesses/${l.slug || l.id}`} className="block">
                  <Card className="overflow-hidden card-hover h-full">
                    {l.image_url && (
                      <div className="w-full bg-muted flex items-center justify-center" style={{ aspectRatio: "16/10" }}>
                        <img src={l.image_url} alt={l.business_name} className="w-full h-full object-contain" loading="lazy" />
                      </div>
                    )}
                    <CardContent className="py-4">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <h2 className="font-display font-bold text-base leading-tight line-clamp-2">{l.business_name}</h2>
                        <Badge variant="secondary" className="text-[10px] shrink-0">{l.category}</Badge>
                      </div>
                      {l.description && <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{l.description}</p>}
                      {l.location && (
                        <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> {l.location}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
