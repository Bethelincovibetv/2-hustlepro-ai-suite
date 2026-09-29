import { useState, useEffect } from "react";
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
  const { user } = useAuth();
  const [products, setProducts] = useState<ManagedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Edit / Create Dialog State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ManagedProduct | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price_credits: "10",
    is_free: false,
    product_access_link: "",
    image_url: "",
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

    // Setup real-time listener for app_store_products
    const channel = supabase
      .channel("realtime-app-store-products")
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
      is_active: prod.is_active,
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return toast.error("Product name is required");

    setSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        price_credits: formData.is_free ? 0 : parseInt(formData.price_credits) || 0,
        is_free: formData.is_free,
        product_access_link: formData.product_access_link.trim() || null,
        image_url: formData.image_url.trim() || null,
        is_active: formData.is_active,
      };

      if (editingProduct) {
        // Update existing
        const { error } = await supabase
          .from("app_store_products")
          .update(payload as any)
          .eq("id", editingProduct.id);

        if (error) throw error;
        toast.success("Product listing updated successfully!");
      } else {
        // Create new
        const { error } = await supabase
          .from("app_store_products")
          .insert(payload as any);

        if (error) throw error;
        toast.success("Product published to the live marketplace!");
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
    if (!confirm("Are you sure you want to delete this listing?")) return;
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
          content="Manage your live marketplace listings, edit offer pricing, update product links, and track buyer fulfillment."
        />
      </Helmet>

      <div className="container py-6 max-w-5xl space-y-6">
        {/* Navigation & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <Link to="/store" className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground gap-1 mb-1">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Marketplace
            </Link>
            <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
              <Package className="h-6 w-6 text-primary" /> Product & Offer Management
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Create, edit, toggle availability, and track all live marketplace listings in real-time.
            </p>
          </div>

          <Button onClick={openCreateDialog} variant="accent" className="font-bold gap-2">
            <PlusCircle className="h-4 w-4" /> Add New Listing
          </Button>
        </div>

        {/* Search & Stats Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Listings</p>
                <p className="text-xl font-bold font-display">{products.length}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500/10 text-green-500">
                <Eye className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Active & Live</p>
                <p className="text-xl font-bold font-display">
                  {products.filter((p) => p.is_active).length}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Real-Time Sync</p>
                <p className="text-xs font-semibold text-green-600 dark:text-green-400 flex items-center gap-1 mt-1">
                  <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" /> Connected Live
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Listings Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search your listings by name or keyword..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-10 bg-card text-sm"
          />
        </div>

        {/* Product Cards Grid */}
        {loading ? (
          <div className="py-16 text-center text-muted-foreground">
            <div className="h-8 w-8 mx-auto border-2 border-primary border-t-transparent rounded-full animate-spin mb-3" />
            <p className="text-sm">Loading live marketplace listings...</p>
          </div>
        ) : filtered.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-16 text-center space-y-3">
              <ShoppingBag className="h-12 w-12 mx-auto text-muted-foreground/40" />
              <h3 className="font-bold text-base">No listings found</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Ready to sell your templates, digital kits, or freelance services? List your first offer in 60 seconds.
              </p>
              <Button onClick={openCreateDialog} variant="accent" size="sm">
                <PlusCircle className="h-4 w-4 mr-1.5" /> Create First Listing
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map((prod) => (
              <Card key={prod.id} className="overflow-hidden border-border bg-card">
                <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Left info */}
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    {prod.image_url ? (
                      <img
                        src={prod.image_url}
                        alt={prod.name}
                        className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl object-cover shrink-0 border border-border"
                      />
                    ) : (
                      <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl bg-muted flex items-center justify-center text-muted-foreground shrink-0">
                        <ShoppingBag className="h-6 w-6" />
                      </div>
                    )}

                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-sm sm:text-base text-foreground truncate">
                          {prod.name}
                        </h3>
                        <Badge
                          variant={prod.is_active ? "default" : "outline"}
                          className={`text-[10px] ${
                            prod.is_active ? "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/30" : ""
                          }`}
                        >
                          {prod.is_active ? "Active in Market" : "Hidden / Draft"}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px] font-bold">
                          {prod.is_free ? "FREE" : `${prod.price_credits} Credits`}
                        </Badge>
                      </div>

                      {prod.description && (
                        <p className="text-xs text-muted-foreground line-clamp-1">
                          {prod.description}
                        </p>
                      )}

                      {prod.product_access_link && (
                        <a
                          href={prod.product_access_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline font-medium"
                        >
                          <ExternalLink className="h-3 w-3" /> {prod.product_access_link}
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Right actions */}
                  <div className="flex items-center gap-2 flex-wrap justify-end pt-2 md:pt-0 border-t md:border-t-0 border-border">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleActiveStatus(prod)}
                      className="h-8 text-xs gap-1.5"
                    >
                      {prod.is_active ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5 text-muted-foreground" /> Hide
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5 text-green-500" /> Make Live
                        </>
                      )}
                    </Button>

                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => openEditDialog(prod)}
                      className="h-8 text-xs gap-1.5 font-medium"
                    >
                      <Edit className="h-3.5 w-3.5" /> Edit Offer
                    </Button>

                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleDelete(prod.id)}
                      className="h-8 w-8 p-0"
                      title="Delete Product"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Modal Editor Dialog for Adding / Editing Products */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Tag className="h-5 w-5 text-primary" />
                {editingProduct ? "Edit Marketplace Listing" : "Create New Product Listing"}
              </DialogTitle>
              <DialogDescription>
                Live updates will reflect across the marketplace instantly.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label>Product Name / Title *</Label>
                <Input
                  required
                  placeholder="e.g. 100+ High-Ticket Client Proposal Templates"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Cover Image URL</Label>
                <Input
                  placeholder="https://images.unsplash.com/..."
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Price (Credits)</Label>
                <div className="flex items-center gap-3">
                  <Input
                    type="number"
                    min="0"
                    disabled={formData.is_free}
                    value={formData.price_credits}
                    onChange={(e) => setFormData({ ...formData, price_credits: e.target.value })}
                    className="w-32"
                  />
                  <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_free}
                      onChange={(e) => setFormData({ ...formData, is_free: e.target.checked })}
                      className="rounded border-border text-primary"
                    />
                    Free Download / Access
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Product Download or Access Link</Label>
                <Input
                  placeholder="https://drive.google.com/... or https://yourdomain.com"
                  value={formData.product_access_link}
                  onChange={(e) => setFormData({ ...formData, product_access_link: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Description & Value Proposition</Label>
                <Textarea
                  rows={3}
                  placeholder="Detail the exact problem this solves and what the buyer receives immediately after unlocking..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted/40">
                <div>
                  <div className="font-semibold text-xs">Listing Visibility</div>
                  <div className="text-[11px] text-muted-foreground">Make visible immediately to all marketplace buyers</div>
                </div>
                <Switch
                  checked={formData.is_active}
                  onCheckedChange={(v) => setFormData({ ...formData, is_active: v })}
                />
              </div>

              <Button type="submit" disabled={submitting} className="w-full font-bold">
                {submitting ? "Saving..." : editingProduct ? "Save Changes" : "Publish to Marketplace"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
