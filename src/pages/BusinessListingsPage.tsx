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
import { Sparkles, Star } from "lucide-react";
import { motion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import directoryHero from "@/assets/directory-hero.jpg";

export interface Listing {
  id: string; business_name: string; category: string; description: string | null;
  location: string | null; image_url: string | null; gallery_images: string[] | null;
  is_approved: boolean; user_id: string; slug: string | null;
  is_featured?: boolean | null; featured_until?: string | null;
  contact_whatsapp?: string | null; contact_email?: string | null; contact_phone?: string | null;
  owner?: { display_name: string | null; avatar_url: string | null } | null;
}

export const DEFAULT_BUSINESS_LISTINGS: Listing[] = [
  {
    id: "bl-01",
    business_name: "Apex Growth Agency",
    category: "Technology",
    description: "Full-service digital growth consultancy helping African SMEs and startups scale through paid acquisition, conversion-rate optimization, and funnel engineering.",
    location: "Lagos, Nigeria",
    image_url: "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&auto=format&fit=crop&q=60",
    gallery_images: [
      "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&auto=format&fit=crop&q=60",
      "https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&auto=format&fit=crop&q=60"
    ],
    is_approved: true,
    user_id: "founder-ccreator",
    slug: "apex-growth-agency",
    is_featured: true,
    contact_whatsapp: "+2348012345678",
    contact_email: "hello@apexgrowth.agency",
    contact_phone: "+234 801 234 5678",
    owner: { display_name: "Founder Creator", avatar_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=60" }
  },
  {
    id: "bl-02",
    business_name: "Oasis Gourmet & Catering",
    category: "Food & Beverage",
    description: "Premium corporate catering, artisanal small chops, and bespoke event culinary experiences across Abuja and North-Central Nigeria.",
    location: "Abuja, Nigeria",
    image_url: "https://images.unsplash.com/photo-1555244162-803834f70033?w=800&auto=format&fit=crop&q=60",
    gallery_images: [
      "https://images.unsplash.com/photo-1555244162-803834f70033?w=800&auto=format&fit=crop&q=60"
    ],
    is_approved: true,
    user_id: "usr_oasis",
    slug: "oasis-gourmet-catering",
    is_featured: true,
    contact_whatsapp: "+2348098765432",
    contact_email: "orders@oasisgourmet.ng",
    contact_phone: "+234 809 876 5432",
    owner: { display_name: "Chef Zainab", avatar_url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=60" }
  },
  {
    id: "bl-03",
    business_name: "Zuri Couture Studio",
    category: "Fashion",
    description: "Bespoke contemporary Afrocentric apparel, ready-to-wear corporate designs, and couture bridal styling.",
    location: "Lagos, Nigeria",
    image_url: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&auto=format&fit=crop&q=60",
    gallery_images: [
      "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&auto=format&fit=crop&q=60"
    ],
    is_approved: true,
    user_id: "usr_zuri",
    slug: "zuri-couture-studio",
    is_featured: false,
    contact_whatsapp: "+2348033344455",
    contact_email: "contact@zuricouture.com",
    contact_phone: "+234 803 334 4455",
    owner: { display_name: "Chioma Adeleke", avatar_url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=60" }
  },
  {
    id: "bl-04",
    business_name: "SwiftLedger Tax & Advisory",
    category: "Finance",
    description: "Cloud-enabled bookkeeping, FIRS tax compliance filings, payroll management, and financial modeling for high-growth enterprises.",
    location: "Port Harcourt, Nigeria",
    image_url: "https://images.unsplash.com/photo-1450133064473-71024230f91b?w=800&auto=format&fit=crop&q=60",
    gallery_images: [
      "https://images.unsplash.com/photo-1450133064473-71024230f91b?w=800&auto=format&fit=crop&q=60"
    ],
    is_approved: true,
    user_id: "usr_swift",
    slug: "swiftledger-accounting",
    is_featured: false,
    contact_whatsapp: "+2348077788899",
    contact_email: "advisory@swiftledger.ng",
    contact_phone: "+234 807 778 8899",
    owner: { display_name: "Emeka Okoro, FCA", avatar_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=60" }
  }
];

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
    (async () => {
      try {
        const { data, error } = await supabase
          .from("business_listings")
          .select("*")
          .eq("is_approved", true).eq("is_active", true)
          .order("is_featured", { ascending: false })
          .order("created_at", { ascending: false });

        if (!error && data && data.length > 0) {
          const rows = data as any[];
          const ownerIds = Array.from(new Set(rows.map(r => r.user_id))).filter(Boolean);
          const owners: Record<string, { display_name: string | null; avatar_url: string | null }> = {};
          if (ownerIds.length) {
            try {
              const { data: profs } = await supabase.from("profiles").select("user_id, display_name, avatar_url").in("user_id", ownerIds);
              (profs || []).forEach((p: any) => { owners[p.user_id] = { display_name: p.display_name, avatar_url: p.avatar_url }; });
            } catch {}
          }
          setListings(rows.map(r => ({ ...r, owner: owners[r.user_id] || null })));
        } else {
          setListings(DEFAULT_BUSINESS_LISTINGS);
        }
      } catch {
        setListings(DEFAULT_BUSINESS_LISTINGS);
      } finally {
        setLoading(false);
      }
    })();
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
  const now = Date.now();
  const isLive = (l: Listing) => l.is_featured && (!l.featured_until || new Date(l.featured_until).getTime() > now);
  const featured = filtered.filter(isLive);
  const rest = filtered.filter(l => !isLive(l));

  return (
    <AppLayout>
      <Helmet>
        <title>Business Directory · HustlePro AI</title>
        <meta name="description" content="Discover businesses, services, and creators on the HustlePro AI Directory. List your business for free." />
        <link rel="canonical" href={typeof window !== "undefined" ? window.location.href : ""} />
      </Helmet>

      <div className="container max-w-5xl py-6">
        {/* Hero flyer */}
        <div className="relative rounded-2xl overflow-hidden mb-5 border border-border">
          <img src={directoryHero} alt="HustlePro Business Directory" className="w-full h-40 sm:h-56 object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent flex items-center px-5 sm:px-8">
            <div className="text-white max-w-md">
              <Badge className="bg-accent/90 text-accent-foreground border-0 mb-2 text-[10px]">Nigerian Marketplace</Badge>
              <h1 className="font-display font-bold text-2xl sm:text-3xl leading-tight">Buy. Sell. Book. Locally.</h1>
              <p className="text-xs sm:text-sm text-white/80 mt-1">Discover trusted businesses or list yours in minutes.</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-lg font-display font-bold flex items-center gap-2"><Building2 className="h-5 w-5 text-primary" /> Directory</h2>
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

        {/* Category chips */}
        <div className="flex gap-1.5 overflow-x-auto pb-2 mb-4 -mx-1 px-1 no-scrollbar">
          <button onClick={() => setCatFilter("")} className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium border transition ${catFilter === "" ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-muted"}`}>All</button>
          {CATEGORIES.map(c => (
            <button key={c} onClick={() => setCatFilter(c)} className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium border transition ${catFilter === c ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-muted"}`}>{c}</button>
          ))}
        </div>

        {loading ? (
          <p className="text-center text-muted-foreground py-12">Loading…</p>
        ) : filtered.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-muted-foreground">
            <Building2 className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No businesses match your search.</p>
          </CardContent></Card>
        ) : (
          <>
            {featured.length > 0 && (
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="h-4 w-4 text-accent" />
                  <h3 className="text-sm font-display font-bold uppercase tracking-wide text-muted-foreground">Featured</h3>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                  {featured.map((l, i) => <ListingCard key={l.id} l={l} i={i} featured />)}
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              {rest.map((l, i) => <ListingCard key={l.id} l={l} i={i} />)}
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}

function ListingCard({ l, i, featured }: { l: Listing; i: number; featured?: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }}>
      <Link to={`/businesses/${l.slug || l.id}`} className="block h-full">
        <Card className={`overflow-hidden card-hover h-full relative ${featured ? "ring-2 ring-accent/50" : ""}`}>
          {featured && (
            <div className="absolute top-2 left-2 z-10 bg-accent text-accent-foreground text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow">
              <Star className="h-2.5 w-2.5 fill-current" /> FEATURED
            </div>
          )}
          <div className="w-full aspect-square bg-muted flex items-center justify-center">
            {l.image_url ? (
              <img src={l.image_url} alt={l.business_name} className="w-full h-full object-cover" loading="lazy" />
            ) : (
              <Building2 className="h-10 w-10 text-muted-foreground/40" />
            )}
          </div>
          <CardContent className="p-2.5">
            <h2 className="font-semibold text-xs sm:text-sm leading-tight line-clamp-2 mb-1">{l.business_name}</h2>
            <Badge variant="secondary" className="text-[9px] mb-1">{l.category}</Badge>
            {l.location && (
              <p className="text-[10px] text-muted-foreground flex items-center gap-1 truncate">
                <MapPin className="h-2.5 w-2.5 shrink-0" /> <span className="truncate">{l.location}</span>
              </p>
            )}
            {l.owner?.display_name && (
              <div className="mt-1.5 pt-1.5 border-t border-border/50 flex items-center gap-1.5">
                {l.owner.avatar_url ? (
                  <img src={l.owner.avatar_url} alt="" className="h-4 w-4 rounded-full object-cover" />
                ) : (
                  <div className="h-4 w-4 rounded-full bg-primary/20" />
                )}
                <span className="text-[10px] text-muted-foreground truncate">by {l.owner.display_name}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </Link>
    </motion.div>
  );
}
