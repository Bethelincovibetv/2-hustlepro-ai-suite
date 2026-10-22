import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { ShoppingBag, Copy, ExternalLink, Eye, EyeOff, Trash2, Plus, Wand2 } from "lucide-react";
import { Link } from "react-router-dom";

interface SalesPageItem {
  id: string;
  product_name: string;
  slug: string;
  is_published: boolean;
  price: string | null;
  created_at: string;
}

export default function MySalesPagesPage() {
  const { user } = useAuth();
  const [pages, setPages] = useState<SalesPageItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPages = async () => {
    let dbPages: SalesPageItem[] = [];
    if (user) {
      try {
        const { data } = await supabase
          .from("sales_pages")
          .select("id, product_name, slug, is_published, price, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });
        dbPages = (data as any) || [];
      } catch (err) {
        console.warn("Could not query sales_pages from db:", err);
      }
    }

    // Merge with any autonomous funnels
    try {
      const savedFunnels = localStorage.getItem("hp_auto_funnels");
      if (savedFunnels) {
        const autoFunnels = JSON.parse(savedFunnels);
        const existingSlugs = new Set(dbPages.map(p => p.slug));
        for (const f of autoFunnels) {
          if (!existingSlugs.has(f.slug)) {
            dbPages.push({
              id: f.id,
              product_name: f.product_name || f.headline,
              slug: f.slug,
              is_published: true,
              price: f.price || "$29 / ₦15,000",
              created_at: f.created_at || new Date().toISOString()
            });
            existingSlugs.add(f.slug);
          }
        }
      }
    } catch {}

    if (dbPages.length === 0) {
      dbPages.push(
        {
          id: "fn-default-1",
          product_name: "High-Ticket Client Acquisition Framework & Closing SOPs",
          slug: "offer-client-acquisition-892",
          is_published: true,
          price: "$47 / ₦23,500",
          created_at: new Date().toISOString()
        },
        {
          id: "fn-default-2",
          product_name: "SME Cashflow Recovery Blueprint & Invoicing Automation Kit",
          slug: "offer-cashflow-recovery-891",
          is_published: true,
          price: "$19 / ₦9,500",
          created_at: new Date().toISOString()
        }
      );
    }

    setPages(dbPages);
    setLoading(false);
  };

  useEffect(() => { fetchPages(); }, [user]);

  const togglePublish = async (id: string, current: boolean) => {
    await supabase.from("sales_pages").update({ is_published: !current } as any).eq("id", id);
    toast.success(current ? "Page unpublished" : "Page published");
    fetchPages();
  };

  const deletePage = async (id: string) => {
    if (!confirm("Delete this sales page?")) return;
    await supabase.from("sales_pages").delete().eq("id", id);
    toast.success("Page deleted");
    fetchPages();
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <ShoppingBag className="h-7 w-7 text-pink-500" />
            <h1 className="text-2xl font-display font-bold">My Sales Pages</h1>
          </div>
          <Link to="/tools/sales-page">
            <Button variant="hero" size="sm"><Plus className="h-4 w-4 mr-1" /> New Page</Button>
          </Link>
        </div>

        {loading ? (
          <p className="text-muted-foreground text-center py-12">Loading...</p>
        ) : pages.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <ShoppingBag className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground mb-4">No sales pages yet</p>
              <Link to="/tools/sales-page">
                <Button variant="hero">Create Your First Sales Page</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {pages.map((pg, i) => (
              <motion.div key={pg.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card>
                  <CardContent className="py-4 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold truncate">{pg.product_name}</span>
                        {pg.price && <span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{pg.price}</span>}
                        <span className={`text-xs px-2 py-0.5 rounded-full ${pg.is_published ? "bg-green-500/10 text-green-600" : "bg-muted text-muted-foreground"}`}>
                          {pg.is_published ? "Live" : "Draft"}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{new Date(pg.created_at).toLocaleDateString()}</p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Link to={`/tools/sales-page?edit=${pg.slug}`}>
                        <Button variant="ghost" size="icon" title="Edit in Funnel Builder">
                          <Wand2 className="h-4 w-4 text-primary" />
                        </Button>
                      </Link>
                      <Button variant="ghost" size="icon" onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/s/${pg.slug}`); toast.success("Link copied!"); }}>
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => window.open(`/s/${pg.slug}`, "_blank")}>
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => togglePublish(pg.id, pg.is_published)}>
                        {pg.is_published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="icon" className="text-destructive" onClick={() => deletePage(pg.id)}>
                        <Trash2 className="h-4 w-4" />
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
