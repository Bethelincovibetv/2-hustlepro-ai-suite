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
import {
  ShoppingBag,
  Save,
  Upload,
  Video,
  X,
  Plus,
  Sparkles,
  Zap,
  Tag,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  APP_STORE_CATEGORIES,
  parseProductDescription,
  encodeProductDescription,
} from "@/lib/productMetadata";
import { isValidYouTubeUrl, getYouTubeThumbnail } from "@/lib/youtube";

export interface StoreProductEditData {
  id?: string;
  name: string;
  description: string | null;
  image_url: string | null;
  product_images?: string[] | null;
  price_credits: number;
  is_active: boolean;
  is_free: boolean;
  product_access_link: string | null;
  category?: string;
  youtube_url?: string | null;
}

interface EditStoreProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: StoreProductEditData | null;
  onSaved: () => void;
}

export default function EditStoreProductDialog({
  open,
  onOpenChange,
  product,
  onSaved,
}: EditStoreProductDialogProps) {
  const isEditing = !!product?.id;

  const [name, setName] = useState("");
  const [category, setCategory] = useState("digital");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [description, setDescription] = useState("");
  const [priceCredits, setPriceCredits] = useState("10");
  const [isFree, setIsFree] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [productAccessLink, setProductAccessLink] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [galleryImages, setGalleryImages] = useState<string[]>([]);

  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);

  useEffect(() => {
    if (product) {
      const parsed = parseProductDescription(product.description);
      setName(product.name || "");
      setCategory(product.category || parsed.category || "digital");
      setYoutubeUrl(product.youtube_url || parsed.youtubeUrl || "");
      setDescription(parsed.cleanDescription || "");
      setPriceCredits(String(product.price_credits ?? 10));
      setIsFree(!!product.is_free);
      setIsActive(product.is_active !== false);
      setProductAccessLink(product.product_access_link || "");
      setImageUrl(product.image_url || "");
      setGalleryImages(product.product_images || []);
    } else {
      setName("");
      setCategory("digital");
      setYoutubeUrl("");
      setDescription("");
      setPriceCredits("10");
      setIsFree(false);
      setIsActive(true);
      setProductAccessLink("");
      setImageUrl("");
      setGalleryImages([]);
    }
  }, [product, open]);

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `store/cover-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error: upErr } = await supabase.storage.from("app-uploads").upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from("app-uploads").getPublicUrl(path);
      setImageUrl(data.publicUrl);
      toast.success("Cover image uploaded!");
    } catch (err: any) {
      toast.error(err.message || "Failed to upload cover image");
    } finally {
      setUploadingCover(false);
    }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (galleryImages.length + files.length > 8) {
      toast.error("Maximum 8 gallery images allowed");
      return;
    }

    setUploadingGallery(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const ext = file.name.split(".").pop();
        const path = `store/gallery-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
        const { error: upErr } = await supabase.storage.from("app-uploads").upload(path, file, { upsert: true });
        if (!upErr) {
          const { data } = supabase.storage.from("app-uploads").getPublicUrl(path);
          uploadedUrls.push(data.publicUrl);
        }
      }
      setGalleryImages((p) => [...p, ...uploadedUrls]);
      toast.success(`Uploaded ${uploadedUrls.length} image(s)!`);
    } catch (err: any) {
      toast.error(err.message || "Gallery upload failed");
    } finally {
      setUploadingGallery(false);
    }
  };

  const removeGalleryImage = (index: number) => {
    setGalleryImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Product name is required.");
      return;
    }

    setSaving(true);
    try {
      const fullDescription = encodeProductDescription(
        description,
        category,
        youtubeUrl.trim() || null
      );

      const payload = {
        name: name.trim(),
        description: fullDescription || null,
        price_credits: isFree ? 0 : Math.max(0, parseInt(priceCredits) || 0),
        is_free: isFree,
        is_active: isActive,
        image_url: imageUrl.trim() || galleryImages[0] || null,
        product_images: galleryImages.length > 0 ? galleryImages : (imageUrl ? [imageUrl] : []),
        product_access_link: productAccessLink.trim() || null,
      };

      if (isEditing && product?.id) {
        const { error } = await supabase
          .from("app_store_products")
          .update(payload as any)
          .eq("id", product.id);
        if (error) throw error;
        toast.success("Product updated successfully!");
      } else {
        const { error } = await supabase
          .from("app_store_products")
          .insert(payload as any);
        if (error) throw error;
        toast.success("New product published to App Store!");
      }

      onSaved();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  const ytThumb = youtubeUrl && isValidYouTubeUrl(youtubeUrl) ? getYouTubeThumbnail(youtubeUrl) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" />
            {isEditing ? "Edit App Store Product" : "Add New App Store Product"}
          </DialogTitle>
          <DialogDescription>
            Configure product metadata, category, pricing in credits, YouTube video presentation, and delivery links.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4 pt-2">
          {/* Name & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold">Product Name *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Viral Reel Template Pack"
                required
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Category *</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent>
                  {APP_STORE_CATEGORIES.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* YouTube Video URL Field (Prominently featured) */}
          <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                <Video className="h-4 w-4 text-red-500 fill-red-500" />
                YouTube Overview / Demo Video URL
              </Label>
              {ytThumb && (
                <span className="text-[10px] font-semibold text-green-600 dark:text-green-400 flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Valid Video Detected
                </span>
              )}
            </div>
            <Input
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
              className="text-xs bg-background"
            />
            {ytThumb ? (
              <div className="flex items-center gap-3 pt-1">
                <img
                  src={ytThumb}
                  alt="Video thumbnail preview"
                  className="h-12 w-20 rounded-md object-cover border border-red-500/30"
                />
                <div className="text-[11px] text-muted-foreground">
                  Video is ready and will be structured on the public product offer page.
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                Add a YouTube product walk-through or teaser. It embeds smoothly in 16:9 on the buyer's page.
              </p>
            )}
          </div>

          {/* Pricing & Free Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl border border-border bg-muted/30">
            <div className="flex items-center justify-between p-2 rounded-lg bg-card border border-border/50">
              <div>
                <p className="text-xs font-bold">Free Item</p>
                <p className="text-[10px] text-muted-foreground">0 credits required</p>
              </div>
              <Switch checked={isFree} onCheckedChange={setIsFree} />
            </div>

            <div>
              <Label className="text-xs font-semibold">Price (Hustle Credits)</Label>
              <div className="relative mt-1">
                <Input
                  type="number"
                  min={0}
                  disabled={isFree}
                  value={isFree ? "0" : priceCredits}
                  onChange={(e) => setPriceCredits(e.target.value)}
                  placeholder="15"
                  className="pl-8"
                />
                <Zap className="absolute left-2.5 top-2.5 h-4 w-4 text-amber-500" />
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <Label className="text-xs font-semibold">Product Description</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detail what the user gets, key benefits, how to use it, and why it increases conversions..."
              rows={4}
              className="mt-1 text-sm leading-relaxed"
            />
          </div>

          {/* Delivery Access Link */}
          <div>
            <Label className="text-xs font-semibold">Product Access / Delivery Link</Label>
            <Input
              value={productAccessLink}
              onChange={(e) => setProductAccessLink(e.target.value)}
              placeholder="e.g. https://drive.google.com/... or https://notion.so/... or /tools/proposal"
              className="mt-1 text-xs font-mono"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              Buyers instantly receive this link once they unlock the item.
            </p>
          </div>

          {/* Cover Image */}
          <div>
            <Label className="text-xs font-semibold">Primary Cover Image</Label>
            <div className="mt-1 flex items-center gap-3">
              {imageUrl && (
                <img
                  src={imageUrl}
                  alt="Cover"
                  className="h-14 w-20 rounded-lg object-cover border border-border shrink-0"
                />
              )}
              <Input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="text-xs font-mono"
              />
              <label className="flex items-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-2 text-xs font-semibold cursor-pointer hover:border-primary shrink-0 bg-muted/40">
                <Upload className="h-3.5 w-3.5 text-primary" />
                <span>{uploadingCover ? "Uploading…" : "Upload Cover"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleCoverUpload}
                  disabled={uploadingCover}
                />
              </label>
            </div>
          </div>

          {/* Additional Gallery Images */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Label className="text-xs font-semibold">Product Gallery Images (Max 8)</Label>
              <label className="flex items-center gap-1 text-xs text-primary hover:underline cursor-pointer">
                <Plus className="h-3 w-3" />
                <span>Add More Images</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleGalleryUpload}
                  disabled={uploadingGallery}
                />
              </label>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {galleryImages.map((src, i) => (
                <div key={i} className="relative aspect-square rounded-lg overflow-hidden border border-border group">
                  <img src={src} alt="Gallery item" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeGalleryImage(i)}
                    className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-1 opacity-80 hover:opacity-100 transition-opacity"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              {galleryImages.length === 0 && (
                <div className="col-span-full py-3 text-center border border-dashed border-border/80 rounded-lg text-xs text-muted-foreground">
                  No additional gallery photos yet.
                </div>
              )}
            </div>
          </div>

          {/* Active / Publish Switch */}
          <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted/20">
            <div>
              <p className="text-xs font-bold">Active in App Store</p>
              <p className="text-[10px] text-muted-foreground">Show in marketplace catalog and allow buyers to unlock</p>
            </div>
            <Switch checked={isActive} onCheckedChange={setIsActive} />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="hero" disabled={saving} className="font-bold">
              <Save className="h-4 w-4 mr-1.5" />
              {saving ? "Saving Product…" : isEditing ? "Update Product" : "Publish to App Store"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
