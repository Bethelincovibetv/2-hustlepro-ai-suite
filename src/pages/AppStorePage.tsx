import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ShoppingCart, Zap, Check } from "lucide-react";
import { motion } from "framer-motion";

interface Product {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  price_credits: number;
  is_active: boolean;
}

export default function AppStorePage() {
  const { user, credits, refreshCredits } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [purchased, setPurchased] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState<string | null>(null);

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase.from("app_store_products").select("*").eq("is_active", true).order("created_at");
      if (data) setProducts(data as Product[]);
      if (user) {
        const { data: purch } = await supabase.from("app_store_purchases").select("product_id").eq("user_id", user.id);
        if (purch) setPurchased(new Set(purch.map((p: any) => p.product_id)));
      }
      setLoading(false);
    };
    fetch();
  }, [user]);

  const handleBuy = async (product: Product) => {
    if (!user) return toast.error("Please sign in first");
    if (credits < product.price_credits) return toast.error("Not enough credits");
    if (purchased.has(product.id)) return toast.info("Already purchased");
    setBuying(product.id);
    try {
      const { error: walletErr } = await supabase.from("credit_wallets")
        .update({ balance: credits - product.price_credits }).eq("user_id", user.id);
      if (walletErr) throw walletErr;
      const { error: purchErr } = await supabase.from("app_store_purchases")
        .insert({ user_id: user.id, product_id: product.id, credits_paid: product.price_credits } as any);
      if (purchErr) throw purchErr;
      setPurchased(prev => new Set([...prev, product.id]));
      await refreshCredits();
      toast.success(`Purchased ${product.name}!`);
    } catch {
      toast.error("Purchase failed");
    }
    setBuying(null);
  };

  return (
    <AppLayout>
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
                    <img src={p.image_url} alt={p.name} className="w-full h-40 object-cover" />
                  )}
                  <CardContent className="py-4 flex-1 flex flex-col">
                    <h3 className="font-display font-bold text-lg mb-1">{p.name}</h3>
                    {p.description && <p className="text-sm text-muted-foreground mb-3 flex-1">{p.description}</p>}
                    <div className="flex items-center justify-between mt-auto">
                      <Badge variant="secondary" className="text-sm">
                        <Zap className="h-3 w-3 mr-1" /> {p.price_credits} credits
                      </Badge>
                      {purchased.has(p.id) ? (
                        <Badge className="bg-green-500"><Check className="h-3 w-3 mr-1" /> Owned</Badge>
                      ) : (
                        <Button size="sm" variant="accent" onClick={() => handleBuy(p)} disabled={buying === p.id}>
                          {buying === p.id ? "Buying..." : "Buy Now"}
                        </Button>
                      )}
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
