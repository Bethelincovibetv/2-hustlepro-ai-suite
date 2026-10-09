import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Search,
  Building2,
  Phone,
  Mail,
  MessageCircle,
  MapPin,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  Edit2,
  Trash2,
  ExternalLink,
  Star,
  Sparkles,
  ShieldCheck,
  Globe,
  Plus,
} from "lucide-react";

export interface AdminBusinessListing {
  id: string;
  user_id: string;
  business_name: string;
  category: string;
  description: string | null;
  location: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  contact_whatsapp: string | null;
  image_url: string | null;
  gallery_images: string[] | null;
  is_approved: boolean;
  is_active: boolean;
  is_featured: boolean;
  slug?: string | null;
  created_at?: string;
}

const DIRECTORY_CATEGORIES = [
  "All Categories",
  "Technology & AI",
  "Design & Creative",
  "Marketing & Ads",
  "E-commerce & Retail",
  "Business & Consulting",
  "Education & Coaching",
  "Real Estate & Rentals",
  "Fashion & Lifestyle",
  "Food & Catering",
  "Health & Wellness",
];

export default function DirectoryManagement({
  listings,
  userNames,
  onRefresh,
}: {
  listings: AdminBusinessListing[];
  userNames: Record<string, string>;
  onRefresh: () => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [statusFilter, setStatusFilter] = useState<"all" | "approved" | "pending" | "inactive" | "featured">("all");

  // Edit Listing Dialog State
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<AdminBusinessListing | null>(null);
  const [editForm, setEditForm] = useState({
    business_name: "",
    category: "Technology & AI",
    description: "",
    location: "",
    contact_email: "",
    contact_phone: "",
    contact_whatsapp: "",
    image_url: "",
    is_approved: true,
    is_active: true,
    is_featured: false,
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Preview Modal State
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [previewListing, setPreviewListing] = useState<AdminBusinessListing | null>(null);

  // Filter listings
  const filteredListings = listings.filter((l) => {
    const name = (l.business_name || "").toLowerCase();
    const desc = (l.description || "").toLowerCase();
    const owner = (userNames[l.user_id] || "").toLowerCase();
    const email = (l.contact_email || "").toLowerCase();
    const q = searchQuery.toLowerCase();

    const matchesSearch = name.includes(q) || desc.includes(q) || owner.includes(q) || email.includes(q);
    const matchesCategory =
      categoryFilter === "All Categories" ||
      l.category.toLowerCase() === categoryFilter.toLowerCase();

    let matchesStatus = true;
    if (statusFilter === "approved") matchesStatus = l.is_approved && l.is_active;
    if (statusFilter === "pending") matchesStatus = !l.is_approved;
    if (statusFilter === "inactive") matchesStatus = !l.is_active;
    if (statusFilter === "featured") matchesStatus = l.is_featured;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Open Edit Modal
  const openEditModal = (listing: AdminBusinessListing) => {
    setEditingListing(listing);
    setEditForm({
      business_name: listing.business_name || "",
      category: listing.category || "Technology & AI",
      description: listing.description || "",
      location: listing.location || "",
      contact_email: listing.contact_email || "",
      contact_phone: listing.contact_phone || "",
      contact_whatsapp: listing.contact_whatsapp || "",
      image_url: listing.image_url || "",
      is_approved: listing.is_approved,
      is_active: listing.is_active,
      is_featured: listing.is_featured,
    });
    setEditDialogOpen(true);
  };

  // Handle Save Edit
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingListing) return;
    if (!editForm.business_name.trim()) {
      toast.error("Business name is required");
      return;
    }

    setSavingEdit(true);
    try {
      const patch = {
        business_name: editForm.business_name.trim(),
        category: editForm.category,
        description: editForm.description.trim() || null,
        location: editForm.location.trim() || null,
        contact_email: editForm.contact_email.trim() || null,
        contact_phone: editForm.contact_phone.trim() || null,
        contact_whatsapp: editForm.contact_whatsapp.trim() || null,
        image_url: editForm.image_url.trim() || null,
        is_approved: editForm.is_approved,
        is_active: editForm.is_active,
        is_featured: editForm.is_featured,
      };

      const { error } = await supabase
        .from("business_listings")
        .update(patch as any)
        .eq("id", editingListing.id);

      if (error) throw error;

      toast.success("Business listing updated successfully!");
      setEditDialogOpen(false);
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to update directory listing");
    } finally {
      setSavingEdit(false);
    }
  };

  // Toggle Approval
  const toggleApproval = async (id: string, current: boolean) => {
    try {
      const { error } = await supabase
        .from("business_listings")
        .update({ is_approved: !current } as any)
        .eq("id", id);
      if (error) throw error;
      toast.success(current ? "Listing revoked / unapproved" : "Listing approved and published!");
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to toggle approval");
    }
  };

  // Toggle Active Status
  const toggleActiveStatus = async (id: string, current: boolean) => {
    try {
      const { error } = await supabase
        .from("business_listings")
        .update({ is_active: !current } as any)
        .eq("id", id);
      if (error) throw error;
      toast.success(current ? "Listing deactivated / hidden" : "Listing activated in directory");
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to toggle active status");
    }
  };

  // Toggle Featured Status
  const toggleFeaturedStatus = async (id: string, current: boolean) => {
    try {
      const { error } = await supabase
        .from("business_listings")
        .update({ is_featured: !current } as any)
        .eq("id", id);
      if (error) throw error;
      toast.success(current ? "Listing unfeatured" : "Listing marked as Featured ⭐");
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to toggle featured status");
    }
  };

  // Delete Listing
  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}" from directory listings?`)) {
      return;
    }
    try {
      const { error } = await supabase.from("business_listings").delete().eq("id", id);
      if (error) throw error;
      toast.success("Listing removed from directory");
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete listing");
    }
  };

  // Open Preview Modal
  const openPreviewModal = (listing: AdminBusinessListing) => {
    setPreviewListing(listing);
    setPreviewDialogOpen(true);
  };

  return (
    <div className="space-y-4 animate-in fade-in-50">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-4 rounded-2xl border border-border">
        <div>
          <h2 className="text-lg font-display font-bold flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" /> Directory & Service Listings Management
          </h2>
          <p className="text-xs text-muted-foreground">
            Review business service directory listings, approve/revoke submissions, edit details, and preview profile pages.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs font-semibold px-2.5 py-1">
            Total Listings: {listings.length}
          </Badge>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="space-y-3 bg-card p-3 rounded-xl border border-border">
        <div className="flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by business name, owner, description, or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-10 text-xs sm:text-sm bg-background"
            />
          </div>

          <div className="w-full md:w-56">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-md border border-input bg-background text-xs font-medium"
            >
              {DIRECTORY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {[
            { id: "all", label: `All (${listings.length})` },
            { id: "approved", label: `Approved (${listings.filter((l) => l.is_approved && l.is_active).length})` },
            { id: "pending", label: `Pending Review (${listings.filter((l) => !l.is_approved).length})` },
            { id: "featured", label: `Featured (${listings.filter((l) => l.is_featured).length})` },
            { id: "inactive", label: `Hidden / Inactive (${listings.filter((l) => !l.is_active).length})` },
          ].map((tab) => (
            <Button
              key={tab.id}
              size="sm"
              variant={statusFilter === tab.id ? "default" : "outline"}
              onClick={() => setStatusFilter(tab.id as any)}
              className="h-7 text-xs whitespace-nowrap font-medium"
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Listings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredListings.map((listing) => (
          <Card
            key={listing.id}
            className={`overflow-hidden border transition-all flex flex-col justify-between ${
              listing.is_active && listing.is_approved
                ? "border-border bg-card"
                : "border-muted bg-muted/20 opacity-80"
            }`}
          >
            <div>
              {/* Header Image / Placeholder */}
              <div className="relative aspect-[21/9] bg-muted overflow-hidden">
                <img
                  src={
                    listing.image_url ||
                    "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=60"
                  }
                  alt={listing.business_name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2 left-2 flex items-center gap-1.5">
                  <Badge
                    variant={listing.is_approved ? "default" : "destructive"}
                    className="text-[10px] uppercase font-bold"
                  >
                    {listing.is_approved ? "Approved" : "Pending Review"}
                  </Badge>
                  <Badge variant="secondary" className="text-[10px] bg-black/70 text-white backdrop-blur-sm">
                    {listing.is_active ? "Active" : "Hidden"}
                  </Badge>
                  {listing.is_featured && (
                    <Badge className="bg-amber-500 text-black text-[10px] font-bold">
                      ⭐ FEATURED
                    </Badge>
                  )}
                </div>

                <div className="absolute bottom-2 left-2 bg-black/70 text-white backdrop-blur-md px-2.5 py-0.5 rounded text-[11px] font-medium">
                  {listing.category}
                </div>
              </div>

              {/* Content Body */}
              <CardContent className="p-4 space-y-2.5">
                <div>
                  <h3 className="font-display font-bold text-base line-clamp-1">{listing.business_name}</h3>
                  <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                    Owner: <span className="font-medium text-foreground">{userNames[listing.user_id] || "User " + listing.user_id.slice(0, 8)}</span>
                    {listing.location && (
                      <>
                        <span>•</span>
                        <span className="flex items-center gap-0.5"><MapPin className="h-3 w-3 text-primary" /> {listing.location}</span>
                      </>
                    )}
                  </p>
                </div>

                {listing.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {listing.description}
                  </p>
                )}

                {/* Contacts Row */}
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted-foreground">
                  {listing.contact_whatsapp && (
                    <span className="flex items-center gap-1 text-green-600 dark:text-green-400 font-medium">
                      <MessageCircle className="h-3.5 w-3.5" /> {listing.contact_whatsapp}
                    </span>
                  )}
                  {listing.contact_phone && (
                    <span className="flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5" /> {listing.contact_phone}
                    </span>
                  )}
                  {listing.contact_email && (
                    <span className="flex items-center gap-1 truncate max-w-[180px]">
                      <Mail className="h-3.5 w-3.5" /> {listing.contact_email}
                    </span>
                  )}
                </div>
              </CardContent>
            </div>

            {/* Action Bar */}
            <div className="p-3 border-t border-border/70 bg-muted/30 flex items-center justify-between gap-1.5 flex-wrap">
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openPreviewModal(listing)}
                  className="h-7 text-xs font-semibold gap-1 px-2"
                >
                  <Eye className="h-3.5 w-3.5 text-primary" /> Live Preview
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openEditModal(listing)}
                  className="h-7 text-xs font-semibold gap-1 px-2"
                >
                  <Edit2 className="h-3.5 w-3.5" /> Edit
                </Button>
              </div>

              <div className="flex items-center gap-1">
                {/* Approve/Revoke Button */}
                <Button
                  size="sm"
                  variant={listing.is_approved ? "outline" : "default"}
                  onClick={() => toggleApproval(listing.id, listing.is_approved)}
                  className={`h-7 text-xs px-2.5 font-bold ${
                    listing.is_approved ? "text-amber-600 hover:text-amber-700" : "bg-green-600 hover:bg-green-700 text-white"
                  }`}
                >
                  {listing.is_approved ? "Revoke" : "Approve Listing"}
                </Button>

                {/* Activate/Deactivate Toggle */}
                <Button
                  size="sm"
                  variant={listing.is_active ? "ghost" : "secondary"}
                  onClick={() => toggleActiveStatus(listing.id, listing.is_active)}
                  className="h-7 text-xs px-2 text-muted-foreground hover:text-foreground"
                  title={listing.is_active ? "Hide listing" : "Activate listing"}
                >
                  {listing.is_active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5 text-green-500" />}
                </Button>

                {/* Featured Toggle */}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => toggleFeaturedStatus(listing.id, listing.is_featured)}
                  className={`h-7 text-xs px-2 ${listing.is_featured ? "text-amber-500" : "text-muted-foreground"}`}
                  title={listing.is_featured ? "Unfeature" : "Mark as featured"}
                >
                  <Star className="h-3.5 w-3.5 fill-current" />
                </Button>

                {/* Delete */}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(listing.id, listing.business_name)}
                  className="h-7 text-xs px-2 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                  title="Delete listing"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {filteredListings.length === 0 && (
        <Card className="p-12 text-center border-dashed">
          <Building2 className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
          <h3 className="font-bold text-sm">No business directory listings found</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Try adjusting your search criteria or category/status filters.
          </p>
        </Card>
      )}

      {/* EDIT LISTING MODAL */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit2 className="h-5 w-5 text-primary" /> Edit Directory Service Listing
            </DialogTitle>
            <DialogDescription>
              Update business details, contacts, category, location, and approval flags.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4 pt-2">
            <div>
              <Label className="text-xs font-semibold">Business / Service Name *</Label>
              <Input
                value={editForm.business_name}
                onChange={(e) => setEditForm({ ...editForm, business_name: e.target.value })}
                required
                className="mt-1 text-sm font-semibold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Category</Label>
                <select
                  value={editForm.category}
                  onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                  className="mt-1 w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                >
                  {DIRECTORY_CATEGORIES.filter((c) => c !== "All Categories").map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label className="text-xs font-semibold">Location / Address</Label>
                <Input
                  value={editForm.location}
                  onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                  placeholder="e.g. Lagos, Nigeria or Online"
                  className="mt-1 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs font-semibold">WhatsApp Number</Label>
                <Input
                  value={editForm.contact_whatsapp}
                  onChange={(e) => setEditForm({ ...editForm, contact_whatsapp: e.target.value })}
                  placeholder="+2348012345678"
                  className="mt-1 text-sm"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold">Phone Number</Label>
                <Input
                  value={editForm.contact_phone}
                  onChange={(e) => setEditForm({ ...editForm, contact_phone: e.target.value })}
                  placeholder="+2348012345678"
                  className="mt-1 text-sm"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold">Contact Email</Label>
                <Input
                  type="email"
                  value={editForm.contact_email}
                  onChange={(e) => setEditForm({ ...editForm, contact_email: e.target.value })}
                  placeholder="contact@business.com"
                  className="mt-1 text-sm"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">Cover Banner Image URL</Label>
              <Input
                value={editForm.image_url}
                onChange={(e) => setEditForm({ ...editForm, image_url: e.target.value })}
                placeholder="https://images.unsplash.com/..."
                className="mt-1 text-sm"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Business Description</Label>
              <Textarea
                rows={4}
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                placeholder="Describe your services, specialties, pricing, and client benefits..."
                className="mt-1 text-sm leading-relaxed"
              />
            </div>

            {/* Status Control Switches */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl border border-border bg-muted/30">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold">Approved</p>
                  <p className="text-[10px] text-muted-foreground">Admin verified</p>
                </div>
                <Switch
                  checked={editForm.is_approved}
                  onCheckedChange={(v) => setEditForm({ ...editForm, is_approved: v })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold">Active</p>
                  <p className="text-[10px] text-muted-foreground">Visible in directory</p>
                </div>
                <Switch
                  checked={editForm.is_active}
                  onCheckedChange={(v) => setEditForm({ ...editForm, is_active: v })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold">Featured</p>
                  <p className="text-[10px] text-muted-foreground">VIP banner</p>
                </div>
                <Switch
                  checked={editForm.is_featured}
                  onCheckedChange={(v) => setEditForm({ ...editForm, is_featured: v })}
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingEdit} className="font-bold">
                {savingEdit ? "Saving..." : "Save Listing"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* LIVE FULL DIRECTORY SERVICE PREVIEW MODAL */}
      <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto p-0 border-primary/20">
          {previewListing && (
            <div className="space-y-5 p-6">
              {/* Header preview badge */}
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs font-semibold text-primary border-primary/40">
                    DIRECTORY LIVE PREVIEW
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    {previewListing.category}
                  </Badge>
                  {previewListing.is_featured && (
                    <Badge className="bg-amber-500 text-black text-xs font-bold">
                      ⭐ VIP FEATURED
                    </Badge>
                  )}
                </div>
                <Button size="sm" variant="outline" asChild className="h-8 text-xs gap-1">
                  <a href={`/businesses`} target="_blank" rel="noopener noreferrer">
                    <span>Directory Hub</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </Button>
              </div>

              {/* Cover Banner */}
              <div className="relative aspect-[21/9] rounded-2xl overflow-hidden border border-border bg-muted shadow-md">
                <img
                  src={
                    previewListing.image_url ||
                    "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=60"
                  }
                  alt={previewListing.business_name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 text-white">
                  <h1 className="text-xl font-display font-bold">{previewListing.business_name}</h1>
                  <p className="text-xs text-white/80 flex items-center gap-2 mt-0.5">
                    {previewListing.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-primary" /> {previewListing.location}
                      </span>
                    )}
                    <span>•</span>
                    <span className="text-amber-400 font-semibold flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-amber-400" /> 5.0 Rated Service
                    </span>
                  </p>
                </div>
              </div>

              {/* Contact Actions Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {previewListing.contact_whatsapp && (
                  <Button
                    size="sm"
                    className="bg-green-600 hover:bg-green-700 text-white font-bold h-10 text-xs gap-1.5"
                    asChild
                  >
                    <a
                      href={`https://wa.me/${previewListing.contact_whatsapp.replace(/[^0-9]/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle className="h-4 w-4" /> WhatsApp Chat
                    </a>
                  </Button>
                )}
                {previewListing.contact_phone && (
                  <Button size="sm" variant="outline" className="h-10 text-xs font-semibold gap-1.5" asChild>
                    <a href={`tel:${previewListing.contact_phone}`}>
                      <Phone className="h-4 w-4" /> Call Provider
                    </a>
                  </Button>
                )}
                {previewListing.contact_email && (
                  <Button size="sm" variant="secondary" className="h-10 text-xs font-semibold gap-1.5" asChild>
                    <a href={`mailto:${previewListing.contact_email}`}>
                      <Mail className="h-4 w-4" /> Send Email
                    </a>
                  </Button>
                )}
              </div>

              {/* Description & Overview */}
              <div className="space-y-2 pt-2 border-t border-border">
                <h3 className="font-display font-bold text-sm flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-green-500" /> About This Service Provider
                </h3>
                <div className="rounded-xl bg-card border border-border p-4 text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {previewListing.description || "No full description has been provided by the provider."}
                </div>
              </div>

              {/* Trust Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 text-xs text-muted-foreground">
                <div className="rounded-lg bg-muted/40 p-2.5 border border-border flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                  <span>Verified Identity</span>
                </div>
                <div className="rounded-lg bg-muted/40 p-2.5 border border-border flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-accent shrink-0" />
                  <span>Quality Guarantee</span>
                </div>
                <div className="rounded-lg bg-muted/40 p-2.5 border border-border flex items-center gap-2">
                  <Globe className="h-4 w-4 text-blue-500 shrink-0" />
                  <span>Direct Communication</span>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
