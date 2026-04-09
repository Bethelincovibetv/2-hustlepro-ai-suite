import { useState, useEffect } from "react";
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
import { Building2, Search, Plus, MapPin, Phone, Mail, MessageCircle, Upload, X } from "lucide-react";
import { motion } from "framer-motion";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";

interface Listing {
  id: string;
  business_name: string;
  category: string;
  description: string | null;
  location: string | null;
  contact_whatsapp: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  image_url: string | null;
  is_approved: boolean;
  user_id: string;
}

const CATEGORIES = ["General", "Technology", "Food & Beverage", "Fashion", "Health", "Education", "Finance", "Real Estate", "Media", "Services"];

export default function BusinessListingsPage() {
  const { user } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ business_name: "", category: "General", description: "", location: "", contact_whatsapp: "", contact_email: "", contact_phone: "" });
  const [submitting, setSubmitting] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from("business_listings").select("*").eq("is_approved", true).eq("is_active", true).order("created_at", { ascending: false });
      if (data) setListings(data as Listing[]);
      setLoading(false);
    };
    load();
  }, []);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error("Max 5MB");
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  const handleSubmit = async () => {
    if (!user) return toast.error("Please sign in");
    if (!form.business_name) return toast.error("Business name required");
    setSubmitting(true);

    let image_url: string | null = null;
    if (imageFile) {
      const ext = imageFile.name.split(".").pop();
      const path = `business/${user.id}_${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("app-uploads").upload(path, imageFile, { upsert: true });
      if (upErr) { setSubmitting(false); return toast.error("Image upload failed"); }
      const { data: urlData } = supabase.storage.from("app-uploads").getPublicUrl(path);
      image_url = urlData.publicUrl;
    }

    const { error } = await supabase.from("business_listings").insert({
      user_id: user.id,
      business_name: form.business_name,
      category: form.category,
      description: form.description || null,
      location: form.location || null,
      contact_whatsapp: form.contact_whatsapp || null,
      contact_email: form.contact_email || null,
      contact_phone: form.contact_phone || null,
      image_url,
    } as any);
    setSubmitting(false);
    if (error) return toast.error("Failed to submit");
    toast.success("Business submitted! Awaiting approval.");
    setShowForm(false);
    setForm({ business_name: "", category: "General", description: "", location: "", contact_whatsapp: "", contact_email: "", contact_phone: "" });
    clearImage();
  };

  const filtered = listings.filter(l =>
    l.business_name.toLowerCase().includes(search.toLowerCase()) &&
    (!catFilter || l.category === catFilter)
  );

  return (
    <AppLayout>
      <div className="container py-8 max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Building2 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-display font-bold">Business Directory</h1>
              <p className="text-sm text-muted-foreground">Discover local businesses</p>
            </div>
          </div>
          {user && (
            <Dialog open={showForm} onOpenChange={setShowForm}>
              <DialogTrigger asChild>
                <Button size="sm" variant="accent"><Plus className="h-4 w-4 mr-1" /> List Business</Button>
              </DialogTrigger>
              <DialogContent className="max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>List Your Business</DialogTitle></DialogHeader>
                <div className="space-y-3 mt-2">
                  <div><Label>Business Name *</Label><Input value={form.business_name} onChange={e => setForm(f => ({ ...f, business_name: e.target.value }))} /></div>
                  <div>
                    <Label>Category</Label>
                    <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                      {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} /></div>
                  <div><Label>Location</Label><Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="City, State" /></div>
                  <div>
                    <Label>Business Image</Label>
                    {imagePreview ? (
                      <div className="relative mt-1">
                        <img src={imagePreview} alt="Preview" className="w-full h-auto rounded-lg border border-border" />
                        <button onClick={clearImage} className="absolute top-2 right-2 bg-background/80 rounded-full p-1 hover:bg-destructive hover:text-destructive-foreground transition-colors">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="mt-1 flex flex-col items-center justify-center h-32 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary/50 transition-colors">
                        <Upload className="h-6 w-6 text-muted-foreground mb-1" />
                        <span className="text-sm text-muted-foreground">Click to upload image</span>
                        <span className="text-xs text-muted-foreground">Max 5MB</span>
                        <input type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
                      </label>
                    )}
                  </div>
                  <div><Label>WhatsApp</Label><Input value={form.contact_whatsapp} onChange={e => setForm(f => ({ ...f, contact_whatsapp: e.target.value }))} placeholder="+234..." /></div>
                  <div><Label>Email</Label><Input value={form.contact_email} onChange={e => setForm(f => ({ ...f, contact_email: e.target.value }))} /></div>
                  <div><Label>Phone</Label><Input value={form.contact_phone} onChange={e => setForm(f => ({ ...f, contact_phone: e.target.value }))} /></div>
                  <Button onClick={handleSubmit} disabled={submitting} className="w-full">{submitting ? "Submitting..." : "Submit for Approval"}</Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>

        <div className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search businesses..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="rounded-md border border-input bg-background px-3 py-2 text-sm" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
            <option value="">All Categories</option>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>

        {loading ? (
          <p className="text-center text-muted-foreground py-8">Loading...</p>
        ) : filtered.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-muted-foreground">
            <Building2 className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No businesses listed yet. Be the first!</p>
          </CardContent></Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filtered.map((l, i) => (
              <motion.div key={l.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <Dialog>
                  <DialogTrigger asChild>
                    <Card className="overflow-hidden card-hover cursor-pointer">
                      {l.image_url && (
                        <div className="w-full aspect-video bg-muted flex items-center justify-center">
                          <img src={l.image_url} alt={l.business_name} className="w-full h-full object-contain" loading="lazy" />
                        </div>
                      )}
                      <CardContent className="py-4">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="font-display font-bold">{l.business_name}</h3>
                          <Badge variant="secondary" className="text-xs shrink-0">{l.category}</Badge>
                        </div>
                        {l.description && <p className="text-sm text-muted-foreground mb-2 line-clamp-2">{l.description}</p>}
                        {l.location && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mb-2">
                            <MapPin className="h-3 w-3" /> {l.location}
                          </p>
                        )}
                        <div className="flex gap-2 flex-wrap">
                          {l.contact_whatsapp && <Badge variant="outline" className="text-xs"><MessageCircle className="h-3 w-3 mr-1" /> WhatsApp</Badge>}
                          {l.contact_email && <Badge variant="outline" className="text-xs"><Mail className="h-3 w-3 mr-1" /> Email</Badge>}
                          {l.contact_phone && <Badge variant="outline" className="text-xs"><Phone className="h-3 w-3 mr-1" /> Call</Badge>}
                        </div>
                      </CardContent>
                    </Card>
                  </DialogTrigger>
                  <DialogContent className="max-h-[90vh] overflow-y-auto max-w-lg">
                    <DialogHeader><DialogTitle>{l.business_name}</DialogTitle></DialogHeader>
                    {l.image_url && (
                      <img src={l.image_url} alt={l.business_name} className="w-full h-auto rounded-lg" />
                    )}
                    <Badge variant="secondary" className="w-fit">{l.category}</Badge>
                    {l.description && <p className="text-sm text-muted-foreground">{l.description}</p>}
                    {l.location && (
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-4 w-4" /> {l.location}
                      </p>
                    )}
                    <div className="space-y-2 mt-2">
                      {l.contact_whatsapp && (
                        <a href={`https://wa.me/${l.contact_whatsapp}`} target="_blank" rel="noopener noreferrer" className="block">
                          <Button variant="outline" className="w-full justify-start"><MessageCircle className="h-4 w-4 mr-2" /> WhatsApp: {l.contact_whatsapp}</Button>
                        </a>
                      )}
                      {l.contact_email && (
                        <a href={`mailto:${l.contact_email}`} className="block">
                          <Button variant="outline" className="w-full justify-start"><Mail className="h-4 w-4 mr-2" /> {l.contact_email}</Button>
                        </a>
                      )}
                      {l.contact_phone && (
                        <a href={`tel:${l.contact_phone}`} className="block">
                          <Button variant="outline" className="w-full justify-start"><Phone className="h-4 w-4 mr-2" /> {l.contact_phone}</Button>
                        </a>
                      )}
                    </div>
                  </DialogContent>
                </Dialog>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
