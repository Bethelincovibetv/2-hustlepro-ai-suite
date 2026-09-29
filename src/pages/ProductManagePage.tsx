import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  PlusCircle,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  ShoppingBag,
  Zap,
  ExternalLink,
  MessageCircle,
  Tag,
  Star,
  CheckCircle2,
  TrendingUp,
  Package,
  Layers,
  ArrowLeft,
  Search,
  Upload,
  Image as ImageIcon,
  Loader2,
  X,
  Sparkles,
  ShieldCheck,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { Helmet } from "react-helmet-async";

export interface ManagedProduct {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  product_images: string[] | null;
  price_credits: number;
  is_active: boolean;
  is_free: boolean;
  product_access_link: string | null;
  created_at?: string;
}

export default function ProductManagePage() {
  const { user, isAdmin } = useAuth();
  const [products, setProducts] = useState<ManagedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Edit / Create Dialog State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ManagedProduct | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Direct Image Upload State
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price_credits: "10",
    is_free: false,
    product_access_link: "",
    image_url: "",
    product_images: [] as string[],
    is_active: true,
  });

  const loadProducts = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("app_store_products")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      if (data) setProducts(data as ManagedProduct[]);
    } catch (err: any) {
      console.warn("[ProductManage] Error loading products:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();

    const channel = supabase
      .channel(`app-store-products-${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "app_store_products" },
        () => {
          loadProducts();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const openCreateDialog = () => {
    setEditingProduct(null);
    setFormData({
      name: "",
      description: "",
      price_credits: "10",
      is_free: false,
      product_access_link: "",
      image_url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60",
      product_images: [],
      is_active: true,
    });
    setDialogOpen(true);
  };

  const openEditDialog = (prod: ManagedProduct) => {
    setEditingProduct(prod);
    setFormData({
      name: prod.name,
      description: prod.description || "",
      price_credits: prod.price_credits.toString(),
      is_free: prod.is_free,
      product_access_link: prod.product_access_link || "",
      image_url: prod.image_url || "",
      product_images: Array.isArray(prod.product_images) ? prod.product_images : [],
      is_active: prod.is_active,
    });
    setDialogOpen(true);
  };

  // Direct Cover Image File Upload Handler
  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Image file size must be under 8MB");
      return;
    }

    setUploadingCover(true);
    try {
      const ext = file.name.split(".").pop() || "png";
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9]/g, "_");
      const path = `products/cover_${Date.now()}_${cleanFileName}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("app-uploads")
        .upload(path, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from("app-uploads")
        .getPublicUrl(path);

      if (publicUrlData?.publicUrl) {
        setFormData((prev) => ({ ...prev, image_url: publicUrlData.publicUrl }));
        toast.success("Cover image uploaded successfully!");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to upload image. You can also paste an image URL.");
    } finally {
      setUploadingCover(false);
      if (coverInputRef.current) coverInputRef.current.value = "";
    }
  };

  // Direct Gallery Images Upload Handler
  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingGallery(true);
    try {
      const uploadedUrls: string[] = [];

      for (const file of files) {
        if (!file.type.startsWith("image/")) continue;
        const ext = file.name.split(".").pop() || "png";
        const cleanFileName = file.name.replace(/[^a-zA-Z0-9]/g, "_");
        const path = `products/gallery_${Date.now()}_${cleanFileName}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("app-uploads")
          .upload(path, file, { upsert: true });

        if (!uploadError) {
          const { data: publicUrlData } = supabase.storage
            .from("app-uploads")
            .getPublicUrl(path);
          if (publicUrlData?.publicUrl) {
            uploadedUrls.push(publicUrlData.publicUrl);
          }
        }
      }

      if (uploadedUrls.length > 0) {
        setFormData((prev) => ({
          ...prev,
          product_images: [...prev.product_images, ...uploadedUrls],
        }));
        toast.success(`Added ${uploadedUrls.length} screenshot(s) to product gallery!`);
      }
    } catch (err: any) {
      toast.error(err?.message || "Gallery upload failed");
    } finally {
      setUploadingGallery(false);
      if (galleryInputRef.current) galleryInputRef.current.value = "";
    }
  };

  const removeGalleryImage = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      product_images: prev.product_images.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return toast.error("Product title is required");

    setSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        price_credits: formData.is_free ? 0 : parseInt(formData.price_credits) || 0,
        is_free: formData.is_free,
        product_access_link: formData.product_access_link.trim() || null,
        image_url: formData.image_url.trim() || null,
        product_images: formData.product_images.length > 0 ? formData.product_images : null,
        is_active: formData.is_active,
      };

      if (editingProduct) {
        const { error } = await supabase
          .from("app_store_products")
          .update(payload as any)
          .eq("id", editingProduct.id);

        if (error) throw error;
        toast.success("Product listing updated successfully! ✓");
      } else {
        const { error } = await supabase
          .from("app_store_products")
          .insert(payload as any);

        if (error) throw error;
        toast.success("Product published to live marketplace! ✓");
      }

      setDialogOpen(false);
      await loadProducts();
    } catch (err: any) {
      toast.error(err.message || "Failed to save product");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActiveStatus = async (prod: ManagedProduct) => {
    try {
      const { error } = await supabase
        .from("app_store_products")
        .update({ is_active: !prod.is_active } as any)
        .eq("id", prod.id);

      if (error) throw error;
      setProducts((prev) =>
        prev.map((p) => (p.id === prod.id ? { ...p, is_active: !p.is_active } : p))
      );
      toast.success(`Product ${!prod.is_active ? "activated" : "hidden"}`);
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to permanently delete this product listing?")) return;
    try {
      const { error } = await supabase
        .from("app_store_products")
        .delete()
        .eq("id", id);

      if (error) throw error;
      setProducts((prev) => prev.filter((p) => p.id !== id));
      toast.success("Listing deleted");
    } catch {
      toast.error("Failed to delete product");
    }
  };

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.description && p.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <AppLayout>
      <Helmet>
        <title>Manage Listings & Offers · HustlePro Marketplace</title>
        <meta
          name="description"
          content="Manage your live marketplace listings, direct image upload, offer pricing, update product links, and track buyer fulfillment."
        />
      </Helmet>

      <div className="container py-6 max-w-5xl space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <Link to="/store" className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground gap-1 mb-1">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Marketplace
            </Link>
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                <Package className="h-4 w-4" />
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-foreground">
                Product & Offer Management
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Create, edit, toggle visibility, and upload direct product images for live marketplace products.
            </p>
          </div>

          <Button onClick={openCreateDialog} variant="hero" className="font-bold gap-2 rounded-xl shadow-sm">
            <PlusCircle className="h-4 w-4" /> Add New Listing
          </Button>
        </div>

        {/* Verification Tick Checklist Card */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-border bg-card/60 p-3.5 flex items-start gap-3 shadow-xs">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
            <div className="space-y-0.5 text-xs">
              <p className="font-bold text-foreground">Direct Image Uploads</p>
              <p className="text-muted-foreground text-[11px]">Upload photos from your camera or files directly without external URLs.</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card/60 p-3.5 flex items-start gap-3 shadow-xs">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
            <div className="space-y-0.5 text-xs">
              <p className="font-bold text-foreground">Instant Live Sync</p>
              <p className="text-muted-foreground text-[11px]">Any change to prices or download links reflects live across the App Store.</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card/60 p-3.5 flex items-start gap-3 shadow-xs">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
            <div className="space-y-0.5 text-xs">
              <p className="font-bold text-foreground">Automated Fulfillment</p>
              <p className="text-muted-foreground text-[11px]">Buyers unlock instant digital access keys securely upon credit deduction.</p>
            </div>
          </div>
        </div>

        {/* Search and count */}
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search your listings..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-xs rounded-xl"
            />
          </div>
          <p className="text-xs text-muted-foreground font-medium self-end sm:self-center">
            Showing {filtered.length} of {products.length} product offers
          </p>
        </div>

        {/* Product Offer Cards */}
        {loading ? (
          <div className="py-16 text-center space-y-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
            <p className="text-xs text-muted-foreground">Loading marketplace products...</p>
          </div>
        ) : filtered.length === 0 ? (
          <Card className="border border-dashed py-12 text-center">
            <CardContent className="space-y-3">
              <Package className="h-10 w-10 text-muted-foreground/50 mx-auto" />
              <p className="font-semibold text-sm">No products found</p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {search ? "No products matched your search term." : "You have not published any digital products yet."}
              </p>
              <Button onClick={openCreateDialog} size="sm" variant="outline" className="mt-2 text-xs">
                <PlusCircle className="h-3.5 w-3.5 mr-1" /> Create Your First Offer
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((prod) => (
              <Card
                key={prod.id}
                className={`overflow-hidden border transition-all rounded-2xl ${
                  prod.is_active ? "border-border/80 bg-card shadow-xs" : "border-dashed border-border/60 bg-muted/20 opacity-80"
                }`}
              >
                <div className="p-4 flex gap-3.5">
                  <div className="relative h-24 w-24 rounded-xl overflow-hidden bg-muted shrink-0 border border-border/80">
                    <img
                      src={prod.image_url || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400"}
                      alt={prod.name}
                      className="h-full w-full object-cover"
                    />
                    {prod.is_free ? (
                      <Badge className="absolute bottom-1 left-1 text-[9px] px-1.5 py-0 bg-emerald-500 font-bold">
                        FREE
                      </Badge>
                    ) : (
                      <Badge className="absolute bottom-1 left-1 text-[9px] px-1.5 py-0 bg-accent text-accent-foreground font-bold flex items-center gap-0.5">
                        <Zap className="h-2.5 w-2.5 fill-current" /> {prod.price_credits}
                      </Badge>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-sm text-foreground truncate">{prod.name}</h3>
                      <Badge
                        variant={prod.is_active ? "default" : "secondary"}
                        className={`text-[10px] shrink-0 font-semibold ${
                          prod.is_active ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30" : ""
                        }`}
                      >
                        {prod.is_active ? "Active" : "Hidden"}
                      </Badge>
                    </div>

                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {prod.description || "No description provided."}
                    </p>

                    {prod.product_access_link && (
                      <p className="text-[11px] text-primary truncate flex items-center gap-1">
                        <Check className="h-3 w-3 text-emerald-500" />
                        <span className="truncate">Link: {prod.product_access_link}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-4 py-2.5 border-t border-border/60 bg-muted/20 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Link to={`/store/product/${prod.id}`} target="_blank">
                      <Button size="sm" variant="ghost" className="h-7 text-xs px-2 text-muted-foreground hover:text-foreground">
                        <ExternalLink className="h-3.5 w-3.5 mr-1" /> View Live
                      </Button>
                    </Link>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => toggleActiveStatus(prod)}
                      className="h-7 text-xs px-2"
                      title={prod.is_active ? "Hide from marketplace" : "Show on marketplace"}
                    >
                      {prod.is_active ? <EyeOff className="h-3.5 w-3.5 text-muted-foreground" /> : <Eye className="h-3.5 w-3.5 text-primary" />}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditDialog(prod)}
                      className="h-7 text-xs px-2.5 font-semibold"
                    >
                      <Edit className="h-3.5 w-3.5 mr-1" /> Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(prod.id)}
                      className="h-7 text-xs px-2 text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Modal Editor Dialog for Adding / Editing Products with DIRECT IMAGE UPLOAD */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg">
                <Tag className="h-5 w-5 text-primary" />
                {editingProduct ? "Edit Marketplace Listing" : "Create New Product Listing"}
              </DialogTitle>
              <DialogDescription className="text-xs">
                Upload your images directly and configure pricing. Changes apply to the live marketplace instantly.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Product Title / Headline *</Label>
                <Input
                  required
                  placeholder="e.g. 100+ High-Ticket Client Proposal Templates & Scripts"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="rounded-xl h-10 text-sm"
                />
              </div>

              {/* Direct Cover Image Upload Component */}
              <div className="space-y-2">
                <Label className="text-xs font-semibold flex items-center justify-between">
                  <span>Product Cover Image *</span>
                  <span className="text-[10px] text-muted-foreground">PNG, JPG, WEBP up to 8MB</span>
                </Label>

                {formData.image_url ? (
                  <div className="relative aspect-video rounded-xl overflow-hidden border border-border bg-muted group">
                    <img
                      src={formData.image_url}
                      alt="Cover Preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => coverInputRef.current?.click()}
                        className="h-8 text-xs font-semibold"
                        disabled={uploadingCover}
                      >
                        <Upload className="h-3.5 w-3.5 mr-1" /> Replace Image
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={() => setFormData({ ...formData, image_url: "" })}
                        className="h-8 text-xs font-semibold"
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => coverInputRef.current?.click()}
                    className="border-2 border-dashed border-border hover:border-primary/60 rounded-xl p-6 text-center cursor-pointer transition-colors bg-muted/20 hover:bg-muted/40 space-y-2"
                  >
                    <div className="h-10 w-10 mx-auto rounded-full bg-primary/10 text-primary flex items-center justify-center">
                      {uploadingCover ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-foreground">Click to upload cover photo</p>
                      <p className="text-[11px] text-muted-foreground">Choose an image directly from your device</p>
                    </div>
                  </div>
                )}

                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  className="hidden"
                />

                {/* Optional URL Fallback */}
                <div className="pt-1">
                  <Input
                    placeholder="Or paste external image URL: https://..."
                    value={formData.image_url}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                    className="h-8 text-xs rounded-lg font-mono text-muted-foreground"
                  />
                </div>
              </div>

              {/* Product Screenshot Gallery Upload */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold">Screenshot Gallery (Optional)</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => galleryInputRef.current?.click()}
                    disabled={uploadingGallery}
                    className="h-7 text-xs text-primary hover:text-primary font-semibold px-2"
                  >
                    {uploadingGallery ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Upload className="h-3 w-3 mr-1" />}
                    Add Screenshots
                  </Button>
                </div>

                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleGalleryUpload}
                  className="hidden"
                />

                {formData.product_images.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {formData.product_images.map((imgUrl, idx) => (
                      <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-border group">
                        <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removeGalleryImage(idx)}
                          className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/70 text-white flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Price & Free Toggle */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Price in Credits *</Label>
                <div className="flex items-center gap-3">
                  <div className="relative w-36">
                    <Zap className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-accent" />
                    <Input
                      type="number"
                      min="0"
                      disabled={formData.is_free}
                      value={formData.price_credits}
                      onChange={(e) => setFormData({ ...formData, price_credits: e.target.value })}
                      className="pl-9 h-10 rounded-xl font-bold"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formData.is_free}
                      onChange={(e) => setFormData({ ...formData, is_free: e.target.checked })}
                      className="rounded border-border text-primary h-4 w-4"
                    />
                    <span>Free Community Product</span>
                  </label>
                </div>
              </div>

              {/* Access link */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Fulfillment Download or Access Link *</Label>
                <Input
                  required
                  placeholder="https://drive.google.com/... or https://yourdomain.com/downloads"
                  value={formData.product_access_link}
                  onChange={(e) => setFormData({ ...formData, product_access_link: e.target.value })}
                  className="h-10 rounded-xl text-xs font-mono"
                />
                <p className="text-[10px] text-muted-foreground">
                  Delivered automatically to the buyer's screen immediately upon unlocking with credits.
                </p>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Description & Feature Breakdown</Label>
                <Textarea
                  rows={3}
                  placeholder="Describe the value proposition, what templates are included, and how it helps the customer make money..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="rounded-xl text-xs"
                />
              </div>

              {/* Visibility switch */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted/40">
                <div className="space-y-0.5">
                  <div className="font-bold text-xs text-foreground">Marketplace Visibility</div>
                  <div className="text-[10px] text-muted-foreground">Show in the live store directory immediately</div>
                </div>
                <Switch
                  checked={formData.is_active}
                  onCheckedChange={(v) => setFormData({ ...formData, is_active: v })}
                />
              </div>

              <Button
                type="submit"
                disabled={submitting || uploadingCover || uploadingGallery}
                variant="hero"
                className="w-full h-10 rounded-xl font-bold"
              >
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Saving Listing...
                  </span>
                ) : editingProduct ? (
                  "Save Changes ✓"
                ) : (
                  "Publish to Marketplace ✓"
                )}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
