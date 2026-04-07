import { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ShoppingCart, Zap, Check, Share2, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";

interface Product {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  price_credits: number;
  is_active: boolean;
  is_free: boolean;
  product_access_link: string | null;
}

export default function AppStorePage() {
  const { user, credits, refreshCredits } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [purchased, setPurchased] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from("app_store_products").select("*").eq("is_active", true).order("created_at");
      if (data) setProducts(data as Product[]);
      if (user) {
        const { data: purch } = await supabase.from("app_store_purchases").select("product_id").eq("user_id", user.id);
        if (purch) setPurchased(new Set(purch.map((p: any) => p.product_id)));
      }
      setLoading(false);
    };
    load();
  }, [user]);

  const handleBuy = async (product: Product) => {
    if (!user) return toast.error("Please sign in first");
    if (purchased.has(product.id)) return toast.info("Already purchased");
    if (!product.is_free) {
      if (credits < product.price_credits) return toast.error("Not enough credits");
    }
    setBuying(product.id);
    try {
      if (!product.is_free) {
        const { error: walletErr } = await supabase.from("credit_wallets")
          .update({ balance: credits - product.price_credits }).eq("user_id", user.id);
        if (walletErr) throw walletErr;
      }
      const { error: purchErr } = await supabase.from("app_store_purchases")
        .insert({ user_id: user.id, product_id: product.id, credits_paid: product.is_free ? 0 : product.price_credits } as any);
      if (purchErr) throw purchErr;
      setPurchased(prev => new Set([...prev, product.id]));
      if (!product.is_free) await refreshCredits();
      toast.success(`${product.is_free ? "Claimed" : "Purchased"} ${product.name}!`);
    } catch {
      toast.error("Purchase failed");
    }
    setBuying(null);
  };

  const handleShare = async (product: Product) => {
    const url = `${window.location.origin}/store`;
    const text = `Check out "${product.name}" on HustlePro AI Store!`;
    if (navigator.share) {
      try { await navigator.share({ title: product.name, text, url }); } catch {}
    } else {
      navigator.clipboard.writeText(`${text} ${url}`);
      toast.success("Link copied to clipboard!");
    }
  };

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: "HustlePro AI App Store",
    description: "Buy AI-powered business tools with credits",
    url: `${window.location.origin}/store`,
    offers: products.map(p => ({
      "@type": "Offer",
      name: p.name,
      description: p.description,
      price: p.is_free ? "0" : String(p.price_credits),
      priceCurrency: "CREDITS",
    })),
  };

  return (
    <AppLayout>
      <Helmet>
        <title>App Store – AI Business Tools | HustlePro AI</title>
        <meta name="description" content="Browse and purchase AI-powered business tools with credits. Ad copy generators, proposal writers, email marketing tools and more." />
        <link rel="canonical" href={`${window.location.origin}/store`} />
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      </Helmet>

      <div className="container py-8 max-w-4xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <ShoppingCart className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold">App Store</h1>
            <p className="text-sm text-muted-foreground">Buy tools and features with your credits</p>
          </div>
        </div>

        {loading ? (
          <p className="text-center text-muted-foreground py-8">Loading store...</p>
        ) : products.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-muted-foreground">
            <ShoppingCart className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No products available yet. Check back soon!</p>
          </CardContent></Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((p, i) => (
              <motion.div key={p.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="overflow-hidden card-hover h-full flex flex-col">
                  {p.image_url && (
                    <img src={p.image_url} alt={p.name} className="w-full h-40 object-cover" loading="lazy" />
                  )}
                  <CardContent className="py-4 flex-1 flex flex-col">
                    <h3 className="font-display font-bold text-lg mb-1">{p.name}</h3>
                    {p.description && <p className="text-sm text-muted-foreground mb-3 flex-1">{p.description}</p>}
                    <div className="flex items-center justify-between mt-auto mb-2">
                      <Badge variant="secondary" className="text-sm">
                        {p.is_free ? (
                          <span className="text-green-600 font-bold">FREE</span>
                        ) : (
                          <><Zap className="h-3 w-3 mr-1" /> {p.price_credits} credits</>
                        )}
                      </Badge>
                      {purchased.has(p.id) ? (
                        <Badge className="bg-green-500"><Check className="h-3 w-3 mr-1" /> Owned</Badge>
                      ) : (
                        <Button size="sm" variant="accent" onClick={() => handleBuy(p)} disabled={buying === p.id}>
                          {buying === p.id ? "..." : p.is_free ? "Claim Free" : "Buy Now"}
                        </Button>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {purchased.has(p.id) && p.product_access_link && (
                        <a href={p.product_access_link} target="_blank" rel="noopener noreferrer" className="flex-1">
                          <Button size="sm" variant="default" className="w-full text-xs">
                            <ExternalLink className="h-3 w-3 mr-1" /> Open App
                          </Button>
                        </a>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => handleShare(p)} className="shrink-0">
                        <Share2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
