import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  Plus,
  Trash2,
  Edit2,
  Eye,
  EyeOff,
  Video,
  ExternalLink,
  ShoppingCart,
  Zap,
  Sparkles,
  Tag,
  Star,
  CheckCircle2,
  Globe,
  Upload,
  X,
  Share2,
} from "lucide-react";
import YouTubeEmbed, { extractYouTubeId } from "@/components/common/YouTubeEmbed";

export interface AdminStoreProduct {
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
  category?: string;
  video_url?: string;
}

const CATEGORIES = [
  { id: "all", label: "All Products" },
  { id: "digital", label: "Digital & AI" },
  { id: "templates", label: "Sales Templates" },
  { id: "services", label: "Services & Gigs" },
  { id: "courses", label: "Courses & Guides" },
];

export default function StoreProductsManagement({
  products,
  onRefresh,
}: {
  products: AdminStoreProduct[];
  onRefresh: () => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  // Create Product Dialog State
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: "",
    description: "",
    category: "digital",
    price_credits: "10",
    is_free: false,
    image_url: "",
    video_url: "",
    product_access_link: "",
  });

  // Edit Product Dialog State
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminStoreProduct | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    description: "",
    category: "digital",
    price_credits: "10",
    is_free: false,
    is_active: true,
    image_url: "",
    video_url: "",
    product_access_link: "",
    product_images_text: "",
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Preview Product Modal State
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [previewProduct, setPreviewProduct] = useState<AdminStoreProduct | null>(null);
  const [previewImageIdx, setPreviewImageIdx] = useState(0);

  // Helper to parse description for category or video if embedded
  const getProductMeta = (prod: AdminStoreProduct) => {
    let cat = prod.category || "digital";
    let vid = prod.video_url || "";
    const desc = prod.description || "";

    // Parse [category:xxx] or [video:xxx] if present in description
    const catMatch = desc.match(/\[category:\s*([^\]]+)\]/i);
    if (catMatch) cat = catMatch[1].trim();

    const vidMatch = desc.match(/\[video:\s*([^\]]+)\]/i);
    if (vidMatch) vid = vidMatch[1].trim();

    return { category: cat, video_url: vid };
  };

  const filteredProducts = products.filter((p) => {
    const meta = getProductMeta(p);
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "all" ||
      meta.category.toLowerCase() === selectedCategory.toLowerCase();
    return matchesSearch && matchesCategory;
  });

  // Handle Create Product
  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.name.trim()) {
      toast.error("Please enter a product name");
      return;
    }

    setCreating(true);
    try {
      // Encode category & video_url in metadata or description format
      let formattedDescription = newProduct.description.trim();
      if (newProduct.category) {
        formattedDescription = `[category: ${newProduct.category}] ` + formattedDescription;
      }
      if (newProduct.video_url.trim()) {
        formattedDescription = `[video: ${newProduct.video_url.trim()}] ` + formattedDescription;
      }

      const payload = {
        name: newProduct.name.trim(),
        description: formattedDescription,
        price_credits: newProduct.is_free ? 0 : Math.max(0, parseInt(newProduct.price_credits || "0", 10)),
        is_free: newProduct.is_free,
        is_active: true,
        image_url: newProduct.image_url.trim() || null,
        product_images: newProduct.image_url.trim() ? [newProduct.image_url.trim()] : [],
        product_access_link: newProduct.product_access_link.trim() || null,
      };

      const { error } = await supabase.from("app_store_products").insert(payload as any);
      if (error) throw error;

      toast.success("Product created successfully!");
      setCreateDialogOpen(false);
      setNewProduct({
        name: "",
        description: "",
        category: "digital",
        price_credits: "10",
        is_free: false,
        image_url: "",
        video_url: "",
        product_access_link: "",
      });
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to create product");
    } finally {
      setCreating(false);
    }
  };

  // Open Edit Dialog
  const openEditModal = (prod: AdminStoreProduct) => {
    const meta = getProductMeta(prod);
    const cleanDesc = (prod.description || "")
      .replace(/\[category:\s*[^\]]+\]/gi, "")
      .replace(/\[video:\s*[^\]]+\]/gi, "")
      .trim();

    setEditingProduct(prod);
    setEditForm({
      name: prod.name,
      description: cleanDesc,
      category: meta.category,
      price_credits: String(prod.price_credits),
      is_free: prod.is_free,
      is_active: prod.is_active,
      image_url: prod.image_url || "",
      video_url: meta.video_url,
      product_access_link: prod.product_access_link || "",
      product_images_text: (prod.product_images || []).join("\n"),
    });
    setEditDialogOpen(true);
  };

  // Handle Save Edit
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    if (!editForm.name.trim()) {
      toast.error("Product name is required");
      return;
    }

    setSavingEdit(true);
    try {
      let formattedDescription = editForm.description.trim();
      if (editForm.category) {
        formattedDescription = `[category: ${editForm.category}] ` + formattedDescription;
      }
      if (editForm.video_url.trim()) {
        formattedDescription = `[video: ${editForm.video_url.trim()}] ` + formattedDescription;
      }

      const imagesArray = editForm.product_images_text
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      if (editForm.image_url.trim() && !imagesArray.includes(editForm.image_url.trim())) {
        imagesArray.unshift(editForm.image_url.trim());
      }

      const patch = {
        name: editForm.name.trim(),
        description: formattedDescription,
        price_credits: editForm.is_free ? 0 : Math.max(0, parseInt(editForm.price_credits || "0", 10)),
        is_free: editForm.is_free,
        is_active: editForm.is_active,
        image_url: editForm.image_url.trim() || null,
        product_images: imagesArray.length > 0 ? imagesArray : null,
        product_access_link: editForm.product_access_link.trim() || null,
      };

      const { error } = await supabase
        .from("app_store_products")
        .update(patch as any)
        .eq("id", editingProduct.id);

      if (error) throw error;

      toast.success("Product updated successfully!");
      setEditDialogOpen(false);
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to update product");
    } finally {
      setSavingEdit(false);
    }
  };

  // Toggle Active/Inactive
  const toggleActive = async (id: string, current: boolean) => {
    try {
      const { error } = await supabase
        .from("app_store_products")
        .update({ is_active: !current } as any)
        .eq("id", id);
      if (error) throw error;
      toast.success(current ? "Product hidden from store" : "Product activated on store");
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to toggle status");
    }
  };

  // Delete Product
  const handleDeleteProduct = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"? This action cannot be undone.`)) {
      return;
    }
    try {
      const { error } = await supabase.from("app_store_products").delete().eq("id", id);
      if (error) throw error;
      toast.success("Product deleted successfully");
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete product");
    }
  };

  // Open Preview Modal
  const openPreviewModal = (prod: AdminStoreProduct) => {
    setPreviewProduct(prod);
    setPreviewImageIdx(0);
    setPreviewDialogOpen(true);
  };

  return (
    <div className="space-y-4 animate-in fade-in-50">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-4 rounded-2xl border border-border">
        <div>
          <h2 className="text-lg font-display font-bold flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-primary" /> App Store & Marketplace Management
          </h2>
          <p className="text-xs text-muted-foreground">
            Manage store digital products, categories, YouTube video walkthroughs, and live store previews.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" onClick={() => setCreateDialogOpen(true)} className="font-semibold gap-1.5">
            <Plus className="h-4 w-4" /> Add New Product
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-center gap-3 bg-card p-3 rounded-xl border border-border">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products by title or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-10 text-xs sm:text-sm bg-background"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground"
            >
              Clear
            </button>
          )}
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <Button
                key={cat.id}
                size="sm"
                variant={active ? "default" : "outline"}
                onClick={() => setSelectedCategory(cat.id)}
                className="h-8 text-xs font-medium whitespace-nowrap"
              >
                {cat.label}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Products Grid / List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProducts.map((prod) => {
          const meta = getProductMeta(prod);
          const cleanDesc = (prod.description || "")
            .replace(/\[category:\s*[^\]]+\]/gi, "")
            .replace(/\[video:\s*[^\]]+\]/gi, "")
            .trim();
          const hasVideo = !!extractYouTubeId(meta.video_url);

          return (
            <Card
              key={prod.id}
              className={`overflow-hidden border transition-all duration-200 flex flex-col justify-between ${
                prod.is_active ? "border-border bg-card" : "border-muted bg-muted/20 opacity-75"
              }`}
            >
              <div>
                {/* Image Cover */}
                <div className="relative aspect-[16/9] bg-muted overflow-hidden">
                  <img
                    src={
                      prod.image_url ||
                      (prod.product_images && prod.product_images[0]) ||
                      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60"
                    }
                    alt={prod.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 left-2 flex items-center gap-1.5">
                    <Badge variant={prod.is_active ? "default" : "outline"} className="text-[10px] uppercase font-bold">
                      {prod.is_active ? "Active" : "Hidden"}
                    </Badge>
                    <Badge variant="secondary" className="text-[10px] capitalize bg-black/70 text-white backdrop-blur-sm">
                      {meta.category}
                    </Badge>
                  </div>

                  {hasVideo && (
                    <div className="absolute top-2 right-2 flex items-center gap-1 rounded-full bg-red-600/90 text-white px-2 py-0.5 text-[10px] font-bold backdrop-blur-sm shadow-md">
                      <Video className="h-3 w-3" /> YouTube Video
                    </div>
                  )}

                  <div className="absolute bottom-2 left-2 bg-primary/95 text-primary-foreground font-bold px-2.5 py-0.5 rounded-md text-xs shadow-md">
                    {prod.is_free ? "FREE" : `${prod.price_credits} Credits`}
                  </div>
                </div>

                {/* Content */}
                <CardContent className="p-4 space-y-2">
                  <h3 className="font-bold text-sm leading-snug line-clamp-1">{prod.name}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {cleanDesc || "No description provided."}
                  </p>

                  {prod.product_access_link && (
                    <div className="text-[11px] text-primary truncate flex items-center gap-1">
                      <Globe className="h-3 w-3 shrink-0" />
                      <span className="truncate">{prod.product_access_link}</span>
                    </div>
                  )}
                </CardContent>
              </div>

              {/* Action Toolbar */}
              <div className="p-3 border-t border-border/70 bg-muted/30 flex items-center justify-between gap-1.5 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openPreviewModal(prod)}
                    className="h-7 text-xs font-semibold gap-1 px-2"
                  >
                    <Eye className="h-3.5 w-3.5 text-primary" /> Preview
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditModal(prod)}
                    className="h-7 text-xs font-semibold gap-1 px-2"
                  >
                    <Edit2 className="h-3.5 w-3.5" /> Edit
                  </Button>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant={prod.is_active ? "ghost" : "secondary"}
                    onClick={() => toggleActive(prod.id, prod.is_active)}
                    className="h-7 text-xs px-2 text-muted-foreground hover:text-foreground"
                    title={prod.is_active ? "Hide product from store" : "Publish product to store"}
                  >
                    {prod.is_active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5 text-green-500" />}
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDeleteProduct(prod.id, prod.name)}
                    className="h-7 text-xs px-2 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                    title="Delete product"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <Card className="p-12 text-center border-dashed">
          <ShoppingCart className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
          <h3 className="font-bold text-sm">No store products found</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Try adjusting your search query or category filter, or click Add New Product.
          </p>
        </Card>
      )}

      {/* CREATE PRODUCT MODAL */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-primary" /> Add New Store Product
            </DialogTitle>
            <DialogDescription>
              Create a digital product, template kit, or guide with YouTube video demo and access links.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateProduct} className="space-y-4 pt-2">
            <div>
              <Label className="text-xs font-semibold">Product Name *</Label>
              <Input
                placeholder="e.g. AI Viral Video Reel Kit (50+ Canva Templates)"
                value={newProduct.name}
                onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                required
                className="mt-1 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Marketplace Category</Label>
                <select
                  value={newProduct.category}
                  onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                  className="mt-1 w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                >
                  <option value="digital">Digital & AI Tools</option>
                  <option value="templates">Sales Templates & Funnels</option>
                  <option value="services">Services & Gigs</option>
                  <option value="courses">Courses & Masterclasses</option>
                </select>
              </div>

              <div>
                <Label className="text-xs font-semibold">Pricing (Credits)</Label>
                <div className="flex items-center gap-3 mt-1">
                  <Input
                    type="number"
                    min="0"
                    disabled={newProduct.is_free}
                    value={newProduct.price_credits}
                    onChange={(e) => setNewProduct({ ...newProduct, price_credits: e.target.value })}
                    className="w-28 text-sm"
                  />
                  <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newProduct.is_free}
                      onChange={(e) => setNewProduct({ ...newProduct, is_free: e.target.checked })}
                      className="rounded border-border text-primary"
                    />
                    Free Product
                  </label>
                </div>
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">YouTube Video URL (Walkthrough / Demo)</Label>
              <Input
                placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                value={newProduct.video_url}
                onChange={(e) => setNewProduct({ ...newProduct, video_url: e.target.value })}
                className="mt-1 text-sm"
              />
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Embeds a sleek 16:9 video player directly on the product's offer page.
              </p>
            </div>

            {newProduct.video_url.trim() && extractYouTubeId(newProduct.video_url) && (
              <div className="p-2 border border-border rounded-xl bg-muted/30">
                <p className="text-[11px] font-semibold text-muted-foreground mb-1">Live Video Preview:</p>
                <YouTubeEmbed url={newProduct.video_url} />
              </div>
            )}

            <div>
              <Label className="text-xs font-semibold">Cover Image URL</Label>
              <Input
                placeholder="https://images.unsplash.com/..."
                value={newProduct.image_url}
                onChange={(e) => setNewProduct({ ...newProduct, image_url: e.target.value })}
                className="mt-1 text-sm"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Product Access Link / Download URL</Label>
              <Input
                placeholder="https://drive.google.com/... or https://yourdomain.com/access"
                value={newProduct.product_access_link}
                onChange={(e) => setNewProduct({ ...newProduct, product_access_link: e.target.value })}
                className="mt-1 text-sm"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Detailed Description</Label>
              <Textarea
                rows={4}
                placeholder="Detail what the buyer gets, key highlights, and how it helps them make money..."
                value={newProduct.description}
                onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                className="mt-1 text-sm leading-relaxed"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creating} className="font-bold">
                {creating ? "Creating Product..." : "Create Product"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* EDIT PRODUCT MODAL */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit2 className="h-5 w-5 text-primary" /> Edit Store Product
            </DialogTitle>
            <DialogDescription>Modify product details, category, video links, and pricing.</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4 pt-2">
            <div>
              <Label className="text-xs font-semibold">Product Name *</Label>
              <Input
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                required
                className="mt-1 text-sm font-semibold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Marketplace Category</Label>
                <select
                  value={editForm.category}
                  onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                  className="mt-1 w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                >
                  <option value="digital">Digital & AI Tools</option>
                  <option value="templates">Sales Templates & Funnels</option>
                  <option value="services">Services & Gigs</option>
                  <option value="courses">Courses & Masterclasses</option>
                </select>
              </div>

              <div>
                <Label className="text-xs font-semibold">Price (Credits)</Label>
                <div className="flex items-center gap-3 mt-1">
                  <Input
                    type="number"
                    min="0"
                    disabled={editForm.is_free}
                    value={editForm.price_credits}
                    onChange={(e) => setEditForm({ ...editForm, price_credits: e.target.value })}
                    className="w-28 text-sm"
                  />
                  <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editForm.is_free}
                      onChange={(e) => setEditForm({ ...editForm, is_free: e.target.checked })}
                      className="rounded border-border text-primary"
                    />
                    Free Product
                  </label>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted/40">
              <div>
                <p className="text-xs font-bold text-foreground">Active in Marketplace</p>
                <p className="text-[11px] text-muted-foreground">Visible to users on the App Store page</p>
              </div>
              <Switch
                checked={editForm.is_active}
                onCheckedChange={(v) => setEditForm({ ...editForm, is_active: v })}
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">YouTube Video URL (Walkthrough / Demo)</Label>
              <Input
                placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                value={editForm.video_url}
                onChange={(e) => setEditForm({ ...editForm, video_url: e.target.value })}
                className="mt-1 text-sm"
              />
            </div>

            {editForm.video_url.trim() && extractYouTubeId(editForm.video_url) && (
              <div className="p-2 border border-border rounded-xl bg-muted/30">
                <p className="text-[11px] font-semibold text-muted-foreground mb-1">Live Video Preview:</p>
                <YouTubeEmbed url={editForm.video_url} />
              </div>
            )}

            <div>
              <Label className="text-xs font-semibold">Cover Image URL</Label>
              <Input
                value={editForm.image_url}
                onChange={(e) => setEditForm({ ...editForm, image_url: e.target.value })}
                className="mt-1 text-sm"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Gallery Image URLs (1 per line)</Label>
              <Textarea
                rows={2}
                value={editForm.product_images_text}
                onChange={(e) => setEditForm({ ...editForm, product_images_text: e.target.value })}
                className="mt-1 text-xs font-mono"
                placeholder="https://images.unsplash.com/...&#10;https://images.unsplash.com/..."
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Product Access Link</Label>
              <Input
                value={editForm.product_access_link}
                onChange={(e) => setEditForm({ ...editForm, product_access_link: e.target.value })}
                className="mt-1 text-sm"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Description</Label>
              <Textarea
                rows={4}
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                className="mt-1 text-sm leading-relaxed"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingEdit} className="font-bold">
                {savingEdit ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* FULL PRODUCT LIVE PREVIEW MODAL */}
      <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto p-0 border-primary/20">
          {previewProduct && (() => {
            const meta = getProductMeta(previewProduct);
            const cleanDesc = (previewProduct.description || "")
              .replace(/\[category:\s*[^\]]+\]/gi, "")
              .replace(/\[video:\s*[^\]]+\]/gi, "")
              .trim();
            const imgs =
              previewProduct.product_images && previewProduct.product_images.length > 0
                ? previewProduct.product_images
                : [
                    previewProduct.image_url ||
                      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60",
                  ];
            const hasVideo = !!extractYouTubeId(meta.video_url);

            return (
              <div className="space-y-6 p-6">
                {/* Header Preview Banner */}
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs font-semibold text-primary border-primary/40">
                      LIVE STORE PREVIEW
                    </Badge>
                    <Badge variant="secondary" className="capitalize text-xs">
                      {meta.category}
                    </Badge>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    asChild
                    className="h-8 text-xs gap-1"
                  >
                    <a href={`/store/product/${previewProduct.id}`} target="_blank" rel="noopener noreferrer">
                      <span>Open Product Route</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                </div>

                {/* Hero Product Media */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  <div className="space-y-3">
                    <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-border bg-muted shadow-md">
                      <img
                        src={imgs[previewImageIdx] || imgs[0]}
                        alt={previewProduct.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute bottom-2.5 left-2.5 bg-primary/95 text-primary-foreground font-bold px-3 py-1 rounded-lg text-sm shadow-md">
                        {previewProduct.is_free ? "FREE" : `${previewProduct.price_credits} Credits`}
                      </div>
                    </div>

                    {imgs.length > 1 && (
                      <div className="flex items-center gap-2 overflow-x-auto pb-1">
                        {imgs.map((img, i) => (
                          <button
                            key={i}
                            onClick={() => setPreviewImageIdx(i)}
                            className={`h-16 w-16 rounded-lg overflow-hidden border-2 transition shrink-0 ${
                              previewImageIdx === i ? "border-primary scale-105 shadow-sm" : "border-border opacity-70"
                            }`}
                          >
                            <img src={img} alt="Thumb" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Product Metadata & Action Box */}
                  <div className="space-y-4">
                    <div>
                      <h1 className="text-xl font-display font-bold leading-snug">{previewProduct.name}</h1>
                      <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1 text-amber-500 font-semibold">
                          <Star className="h-3.5 w-3.5 fill-amber-500" /> 5.0 (Verified Reviews)
                        </span>
                        <span>•</span>
                        <span className="text-green-600 dark:text-green-400 font-medium flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Instant Delivery
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-3">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs text-muted-foreground font-medium">Standard Unlock Price:</span>
                        <span className="text-2xl font-extrabold text-primary">
                          {previewProduct.is_free ? "FREE" : `${previewProduct.price_credits} Credits`}
                        </span>
                      </div>

                      <Button className="w-full font-bold h-11 text-sm shadow-md" variant="accent">
                        <Zap className="h-4 w-4 mr-2" />
                        {previewProduct.is_free ? "Unlock Free Product" : `Buy Deal (${previewProduct.price_credits} Credits)`}
                      </Button>

                      {previewProduct.product_access_link && (
                        <div className="pt-2 border-t border-border/60 text-xs flex items-center justify-between text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Globe className="h-3.5 w-3.5" /> Destination Link:
                          </span>
                          <span className="font-mono text-[11px] text-primary truncate max-w-[180px]">
                            {previewProduct.product_access_link}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Structured YouTube Video Section */}
                {hasVideo && (
                  <div className="space-y-2 pt-2 border-t border-border">
                    <div className="flex items-center gap-2">
                      <Video className="h-4 w-4 text-red-500" />
                      <h3 className="font-display font-bold text-sm">Official Video Walkthrough & Demo</h3>
                    </div>
                    <YouTubeEmbed url={meta.video_url} title={previewProduct.name} />
                  </div>
                )}

                {/* Full Description Section */}
                <div className="space-y-2 pt-2 border-t border-border">
                  <h3 className="font-display font-bold text-sm">Product Overview & What You Get</h3>
                  <div className="rounded-xl bg-card border border-border p-4 text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {cleanDesc || "No detailed description provided."}
                  </div>
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
