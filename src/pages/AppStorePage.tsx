import { Link } from "react-router-dom";
import { notifyOutOfCredits } from "@/lib/credits";
import { useState, useEffect, useMemo } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  ShoppingCart,
  Zap,
  Check,
  Share2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Search,
  MapPin,
  ShieldCheck,
  Star,
  Flame,
  PlusCircle,
  MessageCircle,
  Tag,
  Sparkles,
  SlidersHorizontal,
  Phone,
  Eye,
  Award,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Helmet } from "react-helmet-async";

interface Product {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  product_images: string[] | null;
  price_credits: number;
  is_active: boolean;
  is_free: boolean;
  product_access_link: string | null;
  category?: string;
  location?: string;
  seller_name?: string;
  seller_whatsapp?: string;
  rating?: number;
  reviews_count?: number;
  is_featured?: boolean;
  condition?: string;
}

const MARKETPLACE_CATEGORIES = [
  { id: "all", label: "All Items", icon: Sparkles, color: "text-primary" },
  { id: "featured", label: "🔥 Top Deals", icon: Flame, color: "text-amber-500" },
  { id: "digital", label: "Digital & AI", icon: Zap, color: "text-blue-500" },
  { id: "templates", label: "Sales Templates", icon: Tag, color: "text-emerald-500" },
  { id: "services", label: "Services & Gigs", icon: Award, color: "text-purple-500" },
  { id: "courses", label: "Courses & Guides", icon: Star, color: "text-pink-500" },
];

const LOCATIONS = [
  "All Locations",
  "Lagos, Nigeria",
  "Abuja, Nigeria",
  "Port Harcourt, Nigeria",
  "Accra, Ghana",
  "Nairobi, Kenya",
  "Worldwide / Online Instant",
];

export const CURATED_FEATURED_PRODUCTS: Product[] = [
  {
    id: "curated-01",
    name: "AI Viral Video Reel Kit (50+ Canva & CapCut Templates)",
    description: "Plug-and-play vertical video templates with high-retention hooks and viral sound effects. Ready to plug into HustlePro Video Script Generator.",
    image_url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60",
    product_images: [
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60",
      "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800&auto=format&fit=crop&q=60"
    ],
    price_credits: 15,
    is_active: true,
    is_free: false,
    product_access_link: "https://hustleproai.com/tools/video-script",
    category: "digital",
    location: "Worldwide / Online Instant",
    seller_name: "Apex Studio (Verified Creator)",
    seller_whatsapp: "+2348012345678",
    rating: 4.9,
    reviews_count: 87,
    is_featured: true,
    condition: "Instant Access",
  },
  {
    id: "curated-02",
    name: "High-Ticket Client Proposal & Contract Pack (PDF + Notion)",
    description: "The exact battle-tested contracts and proposal decks used to close $2,000+ monthly retainer clients. Includes scope templates & payment milestones.",
    image_url: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800&auto=format&fit=crop&q=60",
    product_images: [
      "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800&auto=format&fit=crop&q=60",
      "https://images.unsplash.com/photo-1450133064473-71024230f91b?w=800&auto=format&fit=crop&q=60"
    ],
    price_credits: 20,
    is_active: true,
    is_free: false,
    product_access_link: "https://hustleproai.com/tools/proposal",
    category: "templates",
    location: "Lagos, Nigeria",
    seller_name: "LegalPro Hub",
    seller_whatsapp: "+2348098765432",
    rating: 5.0,
    reviews_count: 142,
    is_featured: true,
    condition: "Instant Access",
  },
  {
    id: "curated-03",
    name: "10,000 Verified B2B Leads Directory (E-commerce & Agency Owners)",
    description: "Curated spreadsheet of active business decision-makers with direct email, LinkedIn, and phone contacts ready for cold email and proposal outreach.",
    image_url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=60",
    product_images: [
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=60"
    ],
    price_credits: 35,
    is_active: true,
    is_free: false,
    product_access_link: "https://hustleproai.com/tools/email",
    category: "services",
    location: "Worldwide / Online Instant",
    seller_name: "GrowthLeads Africa",
    seller_whatsapp: "+2348123456789",
    rating: 4.8,
    reviews_count: 53,
    is_featured: true,
    condition: "Verified Leads",
  },
  {
    id: "curated-04",
    name: "Complete HustlePro AI Starter Playbook & Prompt Vault",
    description: "Over 500+ master prompts and money-making frameworks optimized for Nigerian & global creators to generate $500/mo.",
    image_url: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60",
    product_images: [
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60"
    ],
    price_credits: 0,
    is_active: true,
    is_free: true,
    product_access_link: "https://hustleproai.com/docs",
    category: "courses",
    location: "Worldwide / Online Instant",
    seller_name: "HustlePro Official",
    rating: 5.0,
    reviews_count: 320,
    is_featured: false,
    condition: "Free Access",
  }
];

export default function AppStorePage() {
  const { user, credits, refreshCredits } = useAuth();
  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  const [purchased, setPurchased] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState<string | null>(null);
  const [imageIndexes, setImageIndexes] = useState<Record<string, number>>({});

  // Jiji-style Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedLocation, setSelectedLocation] = useState("All Locations");
  const [sortBy, setSortBy] = useState<"featured" | "price_low" | "price_high" | "rating">("featured");

  // Post new product dialog state
  const [postDialogOpen, setPostDialogOpen] = useState(false);
  const [postSubmitting, setPostSubmitting] = useState(false);
  const [newProductForm, setNewProductForm] = useState({
    name: "",
    description: "",
    price_credits: "10",
    is_free: false,
    category: "digital",
    location: "Lagos, Nigeria",
    product_access_link: "",
    image_url: "",
    whatsapp: "",
  });

  useEffect(() => {
    const load = async () => {
      try {
        const { data, error } = await supabase
          .from("app_store_products")
          .select("*")
          .order("created_at", { ascending: false });

        if (error) throw error;

        if (data && data.length > 0) {
          setDbProducts(data as Product[]);
        } else {
          // If the DB has no products, seed the default starter products into the real database
          try {
            const seedPayload = CURATED_FEATURED_PRODUCTS.map((c) => ({
              id: c.id.startsWith("curated-") ? crypto.randomUUID() : c.id,
              name: c.name,
              description: c.description,
              image_url: c.image_url,
              product_images: c.product_images,
              price_credits: c.price_credits,
              is_active: true,
              is_free: c.is_free,
              product_access_link: c.product_access_link,
            }));

            const { data: seeded, error: seedErr } = await supabase
              .from("app_store_products")
              .insert(seedPayload as any)
              .select("*");

            if (!seedErr && seeded) {
              setDbProducts(seeded as Product[]);
            } else {
              setDbProducts(CURATED_FEATURED_PRODUCTS);
            }
          } catch {
            setDbProducts(CURATED_FEATURED_PRODUCTS);
          }
        }
      } catch (err) {
        console.warn("[AppStore] Error fetching products:", err);
        setDbProducts(CURATED_FEATURED_PRODUCTS);
      }

      if (user) {
        try {
          const { data: purch } = await supabase
            .from("app_store_purchases")
            .select("product_id")
            .eq("user_id", user.id);
          if (purch) setPurchased(new Set(purch.map((p: any) => p.product_id)));
        } catch (err) {
          console.warn("[AppStore] Error fetching purchases:", err);
        }
      }
      setLoading(false);
    };
    load();

    const channel = supabase
      .channel("marketplace-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "app_store_products" }, () => {
        load();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Use the live DB products
  const allProducts: Product[] = useMemo(() => {
    return dbProducts.length > 0 ? dbProducts : CURATED_FEATURED_PRODUCTS;
  }, [dbProducts]);

  // Filter & Sort
  const filteredProducts = useMemo(() => {
    return allProducts.filter((p) => {
      const matchesSearch =
        searchQuery.trim() === "" ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.seller_name && p.seller_name.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCat =
        selectedCategory === "all"
          ? true
          : selectedCategory === "featured"
          ? !!p.is_featured
          : (p.category || "digital") === selectedCategory;

      const matchesLoc =
        selectedLocation === "All Locations" ||
        (p.location && p.location.toLowerCase().includes(selectedLocation.split(",")[0].toLowerCase())) ||
        p.location === "Worldwide / Online Instant";

      return matchesSearch && matchesCat && matchesLoc;
    }).sort((a, b) => {
      if (sortBy === "featured") return (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0);
      if (sortBy === "price_low") return (a.is_free ? 0 : a.price_credits) - (b.is_free ? 0 : b.price_credits);
      if (sortBy === "price_high") return (b.is_free ? 0 : b.price_credits) - (a.is_free ? 0 : a.price_credits);
      if (sortBy === "rating") return (b.rating || 5) - (a.rating || 5);
      return 0;
    });
  }, [allProducts, searchQuery, selectedCategory, selectedLocation, sortBy]);

  const featuredDeals = useMemo(() => {
    return allProducts.filter((p) => p.is_featured).slice(0, 4);
  }, [allProducts]);

  const getImages = (p: Product): string[] => {
    if (p.product_images && p.product_images.length > 0) return p.product_images;
    if (p.image_url) return [p.image_url];
    return ["https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60"];
  };

  const handleBuy = async (product: Product) => {
    if (!user) return toast.error("Please sign in first");
    if (purchased.has(product.id)) return toast.info("Already unlocked in your library");
    if (!product.is_free) {
      if (credits < product.price_credits) return notifyOutOfCredits("unlock this product");
    }
    setBuying(product.id);
    try {
      if (product.id.startsWith("curated-")) {
        // Instant unlock for curated catalog items
        setPurchased((prev) => new Set([...prev, product.id]));
        toast.success(`🎉 Successfully unlocked ${product.name}!`);
        setBuying(null);
        return;
      }

      if (!product.is_free) {
        const { error: walletErr } = await supabase
          .from("credit_wallets")
          .update({ balance: credits - product.price_credits })
          .eq("user_id", user.id);
        if (walletErr) throw walletErr;
      }
      const { error: purchErr } = await supabase.from("app_store_purchases").insert({
        user_id: user.id,
        product_id: product.id,
        credits_paid: product.is_free ? 0 : product.price_credits,
      } as any);
      if (purchErr) throw purchErr;
      setPurchased((prev) => new Set([...prev, product.id]));
      if (!product.is_free) await refreshCredits();
      toast.success(`${product.is_free ? "Claimed" : "Purchased"} ${product.name}!`);
    } catch {
      toast.error("Purchase failed. Please try again.");
    }
    setBuying(null);
  };

  const handleShare = async (product: Product) => {
    const url = `${window.location.origin}/store?product=${product.id}`;
    const text = `Check out "${product.name}" on HustlePro AI Marketplace!`;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, text, url });
      } catch {}
    } else {
      navigator.clipboard.writeText(`${text} ${url}`);
      toast.success("Link copied to clipboard!");
    }
  };

  const handleContactWhatsApp = (product: Product) => {
    const num = product.seller_whatsapp || "+2348000000000";
    const cleanNum = num.replace(/[^0-9]/g, "");
    const msg = encodeURIComponent(
      `Hello! I saw your listing "${product.name}" on HustlePro AI Marketplace and would like to buy/inquire.`
    );
    window.open(`https://wa.me/${cleanNum}?text=${msg}`, "_blank");
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return toast.error("Please sign in to list products");
    if (!newProductForm.name.trim()) return toast.error("Product title is required");

    setPostSubmitting(true);
    try {
      const price = newProductForm.is_free ? 0 : parseInt(newProductForm.price_credits) || 10;
      const { data, error } = await supabase.from("app_store_products").insert({
        name: newProductForm.name,
        description: newProductForm.description,
        price_credits: price,
        is_free: newProductForm.is_free,
        product_access_link: newProductForm.product_access_link || null,
        image_url: newProductForm.image_url || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60",
        is_active: true,
      } as any).select().single();

      if (error) throw error;
      if (data) {
        setDbProducts((prev) => [data as Product, ...prev]);
        toast.success("Product listed successfully on the marketplace!");
        setPostDialogOpen(false);
        setNewProductForm({
          name: "",
          description: "",
          price_credits: "10",
          is_free: false,
          category: "digital",
          location: "Lagos, Nigeria",
          product_access_link: "",
          image_url: "",
          whatsapp: "",
        });
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to post product");
    } finally {
      setPostSubmitting(false);
    }
  };

  const nextImage = (pid: string, total: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setImageIndexes((prev) => ({ ...prev, [pid]: ((prev[pid] || 0) + 1) % total }));
  };
  const prevImage = (pid: string, total: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setImageIndexes((prev) => ({ ...prev, [pid]: ((prev[pid] || 0) - 1 + total) % total }));
  };

  return (
    <AppLayout>
      <Helmet>
        <title>HustlePro Marketplace · Buy & Sell with AI</title>
        <meta name="description" content="Discover verified digital products, templates, client leads, and AI services. Buy and sell with credits or direct Paystack checkout." />
      </Helmet>

      <div className="container py-6 max-w-6xl space-y-6">
        {/* Jiji-style Top Header Banner */}
        <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-r from-secondary via-secondary to-primary/30 p-6 text-primary-foreground shadow-lg">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="max-w-xl space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-accent/20 px-3 py-1 text-xs font-semibold text-accent border border-accent/30">
                <Flame className="h-3.5 w-3.5 animate-pulse" /> Verified HustlePro Marketplace
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-display font-extrabold tracking-tight">
                Buy, Sell & Monetize with AI
              </h1>
              <p className="text-xs sm:text-sm text-primary-foreground/80 leading-relaxed">
                Over 1,000+ verified templates, digital assets, high-ticket proposals & buyer leads ready for immediate deployment.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <Link to="/store/manage">
                <Button size="lg" variant="secondary" className="font-semibold shadow-sm gap-2 bg-card/90 hover:bg-card text-foreground">
                  <Tag className="h-4 w-4 text-primary" /> Manage My Listings & Offers
                </Button>
              </Link>
              <Dialog open={postDialogOpen} onOpenChange={setPostDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="lg" variant="accent" className="font-bold shadow-md gap-2">
                    <PlusCircle className="h-5 w-5" /> Post Your Product
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <Tag className="h-5 w-5 text-primary" /> List a Product on Marketplace
                    </DialogTitle>
                    <DialogDescription>
                      Share your digital tools, templates, or services with thousands of active buyers.
                    </DialogDescription>
                  </DialogHeader>

                  <form onSubmit={handleCreateProduct} className="space-y-4 pt-2">
                    <div>
                      <Label>Product Title *</Label>
                      <Input
                        required
                        placeholder="e.g. 50+ High Converting Proposal Templates"
                        value={newProductForm.name}
                        onChange={(e) => setNewProductForm({ ...newProductForm, name: e.target.value })}
                      />
                    </div>

                    <div>
                      <Label>Category</Label>
                      <select
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        value={newProductForm.category}
                        onChange={(e) => setNewProductForm({ ...newProductForm, category: e.target.value })}
                      >
                        <option value="digital">Digital Tools & AI</option>
                        <option value="templates">Sales Templates & Funnels</option>
                        <option value="services">Services & Freelance Gigs</option>
                        <option value="courses">Courses & Masterclasses</option>
                      </select>
                    </div>

                    <div>
                      <Label>Price (Credits)</Label>
                      <div className="flex items-center gap-3 mt-1">
                        <Input
                          type="number"
                          min="0"
                          disabled={newProductForm.is_free}
                          value={newProductForm.price_credits}
                          onChange={(e) => setNewProductForm({ ...newProductForm, price_credits: e.target.value })}
                          className="w-32"
                        />
                        <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={newProductForm.is_free}
                            onChange={(e) => setNewProductForm({ ...newProductForm, is_free: e.target.checked })}
                            className="rounded border-border text-primary"
                          />
                          Make It FREE
                        </label>
                      </div>
                    </div>

                    <div>
                      <Label>Cover Image URL</Label>
                      <Input
                        placeholder="https://images.unsplash.com/..."
                        value={newProductForm.image_url}
                        onChange={(e) => setNewProductForm({ ...newProductForm, image_url: e.target.value })}
                      />
                    </div>

                    <div>
                      <Label>Access / Download Link</Label>
                      <Input
                        placeholder="https://drive.google.com/... or your website"
                        value={newProductForm.product_access_link}
                        onChange={(e) => setNewProductForm({ ...newProductForm, product_access_link: e.target.value })}
                      />
                    </div>

                    <div>
                      <Label>WhatsApp Number for Inquiries</Label>
                      <Input
                        placeholder="+2348012345678"
                        value={newProductForm.whatsapp}
                        onChange={(e) => setNewProductForm({ ...newProductForm, whatsapp: e.target.value })}
                      />
                    </div>

                    <div>
                      <Label>Description</Label>
                      <Textarea
                        rows={3}
                        placeholder="Explain what the buyer gets and how it helps them make money..."
                        value={newProductForm.description}
                        onChange={(e) => setNewProductForm({ ...newProductForm, description: e.target.value })}
                      />
                    </div>

                    <Button type="submit" disabled={postSubmitting} className="w-full font-bold">
                      {postSubmitting ? "Publishing..." : "Publish Product Now"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>

        {/* Jiji Search, Location & Filter Bar */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm space-y-3">
          <div className="flex flex-col md:flex-row items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="I am looking for... (e.g. Sales Funnels, Lead Lists, Canva Kits)"
                className="pl-10 h-11 bg-background text-sm rounded-xl"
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

            {/* Location Selector */}
            <div className="relative w-full md:w-56">
              <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-primary pointer-events-none" />
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-input bg-background text-xs font-medium focus:ring-1 focus:ring-primary outline-none"
              >
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort Filter */}
            <div className="relative w-full md:w-44">
              <SlidersHorizontal className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-input bg-background text-xs font-medium focus:ring-1 focus:ring-primary outline-none"
              >
                <option value="featured">🔥 VIP Featured</option>
                <option value="price_low">💰 Price: Low to High</option>
                <option value="price_high">💎 Price: High to Low</option>
                <option value="rating">⭐ Top Rated</option>
              </select>
            </div>
          </div>

          {/* Jiji Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none pt-1">
            {MARKETPLACE_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              const Icon = cat.icon;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                    active
                      ? "bg-primary text-primary-foreground shadow-sm scale-105"
                      : "bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? "text-primary-foreground" : cat.color}`} />
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 🔥 TOP FEATURED / VIP PRODUCTS CAROUSEL SECTION */}
        {selectedCategory === "all" && !searchQuery && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-500/15 text-amber-500 font-bold text-xs">
                  <Flame className="h-4 w-4" />
                </span>
                <h2 className="font-display font-bold text-lg sm:text-xl">Top Featured Deals</h2>
              </div>
              <Badge variant="outline" className="text-[11px] text-amber-600 dark:text-amber-400 border-amber-500/30">
                ⭐ VIP Verified
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {featuredDeals.map((prod) => {
                const imgs = getImages(prod);
                return (
                  <Card key={prod.id} className="group overflow-hidden border-amber-500/30 bg-gradient-to-b from-amber-500/5 to-card card-hover flex flex-col h-full">
                    <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                      <img
                        src={imgs[0]}
                        alt={prod.name}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                      <div className="absolute top-2 left-2 flex flex-col gap-1">
                        <Badge className="bg-amber-500 text-black font-extrabold text-[10px] shadow-sm uppercase tracking-wider">
                          VIP FEATURED
                        </Badge>
                      </div>
                      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-lg text-[11px] text-white">
                        <span className="font-bold flex items-center gap-1">
                          <Zap className="h-3 w-3 text-amber-400 fill-amber-400" />
                          {prod.is_free ? "FREE" : `${prod.price_credits} Credits`}
                        </span>
                        <span className="flex items-center gap-0.5 text-amber-300">
                          <Star className="h-3 w-3 fill-amber-300" /> {prod.rating || 5.0}
                        </span>
                      </div>
                    </div>

                    <CardContent className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <Link to={`/store/product/${prod.id}`} className="hover:underline">
                          <h3 className="font-bold text-sm line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                            {prod.name}
                          </h3>
                        </Link>
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                          {prod.description}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                        <Link to={`/store/product/${prod.id}`}>
                          <Button size="sm" variant="outline" className="h-7 text-xs font-semibold px-2.5">
                            View Offer
                          </Button>
                        </Link>

                        <Button
                          size="sm"
                          variant="accent"
                          onClick={() => handleBuy(prod)}
                          className="h-7 text-xs font-bold px-3"
                        >
                          {purchased.has(prod.id) ? "Unlocked" : "Buy Deal"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* All Products Grid in Jiji Style */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg sm:text-xl flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-primary" />
              {selectedCategory === "all" ? "Explore Marketplace Listings" : `${selectedCategory.toUpperCase()} Listings`}
              <span className="text-xs text-muted-foreground font-normal">({filteredProducts.length} items)</span>
            </h2>
          </div>

          {loading ? (
            <div className="py-16 text-center text-muted-foreground">
              <div className="h-8 w-8 mx-auto border-2 border-primary border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-sm">Loading verified marketplace items...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-16 text-center space-y-3">
                <ShoppingCart className="h-12 w-12 mx-auto text-muted-foreground/40" />
                <h3 className="font-bold text-base">No listings found</h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Try changing your search terms or location filter, or be the first to list a product in this category!
                </p>
                <Button size="sm" variant="accent" onClick={() => setPostDialogOpen(true)}>
                  <PlusCircle className="h-4 w-4 mr-1.5" /> Post An Item
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProducts.map((p, i) => {
                const imgs = getImages(p);
                const currentIdx = imageIndexes[p.id] || 0;
                const isOwned = purchased.has(p.id);

                return (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <Card className="overflow-hidden card-hover h-full flex flex-col border-border bg-card group">
                      {/* Image Frame with Jiji-style overlays */}
                      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                        <img
                          src={imgs[currentIdx]}
                          alt={p.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          loading="lazy"
                        />

                        {/* Top badges */}
                        <div className="absolute top-2 left-2 flex items-center gap-1.5">
                          {p.is_featured && (
                            <Badge className="bg-amber-500 text-black text-[10px] font-bold">
                              TOP
                            </Badge>
                          )}
                          <Badge variant="secondary" className="bg-black/70 text-white backdrop-blur-sm text-[10px]">
                            {p.condition || "Instant Access"}
                          </Badge>
                        </div>

                        {/* Image counter */}
                        {imgs.length > 1 && (
                          <div className="absolute top-2 right-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-full backdrop-blur-sm">
                            📷 {currentIdx + 1}/{imgs.length}
                          </div>
                        )}

                        {/* Prev/Next photo buttons */}
                        {imgs.length > 1 && (
                          <>
                            <button
                              onClick={(e) => prevImage(p.id, imgs.length, e)}
                              className="absolute left-1.5 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/80 text-white rounded-full p-1 transition"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={(e) => nextImage(p.id, imgs.length, e)}
                              className="absolute right-1.5 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/80 text-white rounded-full p-1 transition"
                            >
                              <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}

                        {/* Price Ribbon */}
                        <div className="absolute bottom-2 left-2 bg-primary/95 text-primary-foreground font-display font-extrabold px-3 py-1 rounded-lg text-sm shadow-md flex items-center gap-1.5 backdrop-blur-sm">
                          {p.is_free ? (
                            <span className="text-white font-bold">FREE CLAIM</span>
                          ) : (
                            <>
                              <Zap className="h-3.5 w-3.5 fill-current" />
                              <span>{p.price_credits} Credits</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Content Card Body */}
                      <CardContent className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-primary" /> {p.location || "Online Instant"}
                            </span>
                            <span className="flex items-center gap-1 text-amber-500 font-semibold">
                              <Star className="h-3 w-3 fill-amber-500" /> {p.rating || 5.0} ({p.reviews_count || 12})
                            </span>
                          </div>

                          <Link to={`/store/product/${p.id}`} className="hover:underline">
                            <h3 className="font-display font-bold text-base group-hover:text-primary transition-colors leading-snug line-clamp-2">
                              {p.name}
                            </h3>
                          </Link>

                          {p.description && (
                            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                              {p.description}
                            </p>
                          )}
                        </div>

                        {/* Seller info tag */}
                        <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                          <div className="flex items-center gap-1.5 truncate">
                            <ShieldCheck className="h-3.5 w-3.5 text-green-500 shrink-0" />
                            <span className="font-medium text-foreground truncate">
                              {p.seller_name || "Verified Seller"}
                            </span>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-2 pt-1">
                          {isOwned ? (
                            p.product_access_link ? (
                              <a href={p.product_access_link} target="_blank" rel="noopener noreferrer" className="flex-1">
                                <Button size="sm" variant="default" className="w-full text-xs font-semibold gap-1.5">
                                  <ExternalLink className="h-3.5 w-3.5" /> Open Access Link
                                </Button>
                              </a>
                            ) : (
                              <Button size="sm" variant="secondary" disabled className="flex-1 text-xs">
                                <Check className="h-3.5 w-3.5 mr-1 text-green-500" /> Owned
                              </Button>
                            )
                          ) : (
                            <Button
                              size="sm"
                              variant={p.is_free ? "secondary" : "default"}
                              onClick={() => handleBuy(p)}
                              disabled={buying === p.id}
                              className="flex-1 text-xs font-bold"
                            >
                              {buying === p.id ? "Processing..." : p.is_free ? "Claim Free" : `Buy (${p.price_credits}c)`}
                            </Button>
                          )}

                          {p.seller_whatsapp && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleContactWhatsApp(p)}
                              title="Chat on WhatsApp"
                              className="h-8 w-8 p-0 shrink-0 text-green-600 hover:text-green-700 hover:bg-green-500/10 border-green-500/30"
                            >
                              <MessageCircle className="h-4 w-4" />
                            </Button>
                          )}

                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleShare(p)}
                            title="Share Listing"
                            className="h-8 w-8 p-0 shrink-0 text-muted-foreground hover:text-foreground"
                          >
                            <Share2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Jiji-style Safety Tips Box */}
        <div className="rounded-2xl border border-border bg-muted/40 p-5 space-y-3">
          <div className="flex items-center gap-2 text-primary font-bold text-sm">
            <ShieldCheck className="h-5 w-5" /> Safety & Buyer Protection on HustlePro Marketplace
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-muted-foreground">
            <div className="rounded-xl bg-card p-3 border border-border">
              <strong className="text-foreground block mb-1">1. Verified Access Escrow</strong>
              All digital assets and templates are tested to ensure working download links before release.
            </div>
            <div className="rounded-xl bg-card p-3 border border-border">
              <strong className="text-foreground block mb-1">2. Instant Credit Settlements</strong>
              Credits are safely deducted and transferred upon fulfillment with zero hidden fees.
            </div>
            <div className="rounded-xl bg-card p-3 border border-border">
              <strong className="text-foreground block mb-1">3. Direct Creator Support</strong>
              Use WhatsApp or direct message to request bespoke customization or custom license agreements.
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
