import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Building2, Save, Upload, Star, CheckCircle2, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { DirectoryListingData } from "./DirectoryPreviewModal";

const DIRECTORY_CATEGORIES = [
  "Technology & Software",
  "Design & Creative",
  "Marketing & Advertising",
  "Freelance & Consulting",
  "Finance & Accounting",
  "Education & Coaching",
  "E-Commerce & Retail",
  "Health & Wellness",
  "Legal & Compliance",
  "Media & Video Production",
  "Other Professional Services",
];

interface EditDirectoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listing: DirectoryListingData | null;
  onSaved: () => void;
}

export default function EditDirectoryDialog({
  open,
  onOpenChange,
  listing,
  onSaved,
}: EditDirectoryDialogProps) {
  const [formData, setFormData] = useState({
    business_name: "",
    category: DIRECTORY_CATEGORIES[0],
    description: "",
    location: "",
    contact_phone: "",
    contact_whatsapp: "",
    contact_email: "",
    image_url: "",
    is_active: true,
    is_approved: true,
    is_featured: false,
  });
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    if (!listing) return;
    setFormData({
      business_name: listing.business_name || "",
      category: listing.category || DIRECTORY_CATEGORIES[0],
      description: listing.description || "",
      location: listing.location || "",
      contact_phone: listing.contact_phone || "",
      contact_whatsapp: listing.contact_whatsapp || "",
      contact_email: listing.contact_email || "",
      image_url: listing.image_url || "",
      is_active: listing.is_active !== false,
      is_approved: listing.is_approved !== false,
      is_featured: !!listing.is_featured,
    });
  }, [listing, open]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `directory/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error: upErr } = await supabase.storage.from("app-uploads").upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from("app-uploads").getPublicUrl(path);
      setFormData((p) => ({ ...p, image_url: data.publicUrl }));
      toast.success("Banner image uploaded!");
    } catch (err: any) {
      toast.error(err.message || "Failed to upload image");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing?.id) return;
    if (!formData.business_name.trim()) {
      toast.error("Business name is required.");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from("business_listings")
        .update({
          business_name: formData.business_name.trim(),
          category: formData.category,
          description: formData.description.trim() || null,
          location: formData.location.trim() || null,
          contact_phone: formData.contact_phone.trim() || null,
          contact_whatsapp: formData.contact_whatsapp.trim() || null,
          contact_email: formData.contact_email.trim() || null,
          image_url: formData.image_url.trim() || null,
          is_active: formData.is_active,
          is_approved: formData.is_approved,
          is_featured: formData.is_featured,
        } as any)
        .eq("id", listing.id);

      if (error) throw error;
      toast.success("Directory service listing updated!");
      onSaved();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to update directory listing");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" /> Edit Directory Service Listing
          </DialogTitle>
          <DialogDescription>
            Modify service details, category, contact information, and publication status.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold">Business / Service Name *</Label>
              <Input
                value={formData.business_name}
                onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
                placeholder="e.g. Apex Visuals Agency"
                required
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Category *</Label>
              <Select
                value={formData.category}
                onValueChange={(val) => setFormData({ ...formData, category: val })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {DIRECTORY_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold">Location / Region</Label>
              <Input
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="e.g. Lagos, Nigeria or Worldwide"
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">WhatsApp Number (e.g. +2348012345678)</Label>
              <Input
                value={formData.contact_whatsapp}
                onChange={(e) => setFormData({ ...formData, contact_whatsapp: e.target.value })}
                placeholder="+2348012345678"
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold">Direct Phone Number</Label>
              <Input
                value={formData.contact_phone}
                onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                placeholder="e.g. +2348098765432"
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Contact Email</Label>
              <Input
                type="email"
                value={formData.contact_email}
                onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                placeholder="contact@business.com"
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <Label className="text-xs font-semibold">Service Description</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe the services offered, pricing, deliverables, and client benefits..."
              rows={4}
              className="mt-1 text-sm"
            />
          </div>

          <div>
            <Label className="text-xs font-semibold">Cover / Banner Image</Label>
            <div className="mt-1 flex items-center gap-3">
              {formData.image_url && (
                <img
                  src={formData.image_url}
                  alt="Banner preview"
                  className="h-14 w-24 rounded-lg object-cover border border-border shrink-0"
                />
              )}
              <Input
                value={formData.image_url}
                onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                placeholder="Image URL or upload below"
                className="text-xs font-mono"
              />
              <label className="flex items-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-2 text-xs font-semibold cursor-pointer hover:border-primary shrink-0 bg-muted/30">
                <Upload className="h-3.5 w-3.5 text-primary" />
                <span>{uploadingImage ? "Uploading…" : "Upload"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                  disabled={uploadingImage}
                />
              </label>
            </div>
          </div>

          {/* Status Switches */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-border bg-muted/30 p-3">
            <div className="flex items-center justify-between p-2 rounded-lg bg-card border border-border/60">
              <div>
                <p className="text-xs font-bold">Active Listing</p>
                <p className="text-[10px] text-muted-foreground">Visible on public directory</p>
              </div>
              <Switch
                checked={formData.is_active}
                onCheckedChange={(val) => setFormData({ ...formData, is_active: val })}
              />
            </div>

            <div className="flex items-center justify-between p-2 rounded-lg bg-card border border-border/60">
              <div>
                <p className="text-xs font-bold">Approved Status</p>
                <p className="text-[10px] text-muted-foreground">Verified by admin</p>
              </div>
              <Switch
                checked={formData.is_approved}
                onCheckedChange={(val) => setFormData({ ...formData, is_approved: val })}
              />
            </div>

            <div className="flex items-center justify-between p-2 rounded-lg bg-card border border-border/60">
              <div>
                <p className="text-xs font-bold text-amber-500">Featured Service</p>
                <p className="text-[10px] text-muted-foreground">Highlighted at top of directory</p>
              </div>
              <Switch
                checked={formData.is_featured}
                onCheckedChange={(val) => setFormData({ ...formData, is_featured: val })}
              />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="hero" disabled={saving} className="font-bold">
              <Save className="h-4 w-4 mr-1.5" />
              {saving ? "Saving Changes…" : "Save Service Listing"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
