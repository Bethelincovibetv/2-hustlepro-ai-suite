import { useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, ShoppingBag, Copy } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

export default function SalesPageBuilderPage() {
  const [productName, setProductName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const { deductCredit } = useAuth();

  const handleGenerate = async () => {
    if (!productName || !description) { toast.error("Fill in required fields"); return; }
    const ok = await deductCredit();
    if (!ok) { toast.error("Not enough credits"); return; }
    setLoading(true);
    setTimeout(() => {
      setOutput(`🚀 ${productName.toUpperCase()}\n\n"${description}"\n\n━━━━━━━━━━━━━━━━━━━\n\n✨ What You Get:\n\n✅ Feature 1 — Save hours of work every week\n✅ Feature 2 — Professional results guaranteed\n✅ Feature 3 — Easy to use, no experience needed\n✅ Feature 4 — Lifetime updates included\n\n━━━━━━━━━━━━━━━━━━━\n\n⭐ What People Are Saying:\n\n"This changed my business completely!" — Sarah M.\n"Best investment I've made this year." — James K.\n\n━━━━━━━━━━━━━━━━━━━\n\n${price ? `💰 PRICE: ${price}\n\n` : ""}🔥 LIMITED TIME OFFER\n\n[BUY NOW BUTTON]\n\n━━━━━━━━━━━━━━━━━━━\n\n✅ 30-day money-back guarantee\n✅ Instant access after purchase\n✅ 24/7 support included`);
      setLoading(false);
      toast.success("Sales page generated!");
    }, 1500);
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <div className="flex items-center gap-3 mb-6">
          <ShoppingBag className="h-8 w-8 text-pink-500" />
          <div>
            <h1 className="text-2xl font-display font-bold">Sales Page Builder</h1>
            <p className="text-sm text-muted-foreground">High-converting sales pages with shareable links</p>
          </div>
        </div>
        <Card className="mb-6">
          <CardContent className="pt-6 space-y-4">
            <div><Label>Product Name *</Label><Input value={productName} onChange={e => setProductName(e.target.value)} placeholder="Your product name" /></div>
            <div><Label>Description *</Label><Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe your product..." rows={4} /></div>
            <div><Label>Price (optional)</Label><Input value={price} onChange={e => setPrice(e.target.value)} placeholder="e.g. $49" /></div>
            <Button onClick={handleGenerate} disabled={loading} variant="hero" className="w-full">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating...</> : "Generate Sales Page"}
            </Button>
          </CardContent>
        </Card>
        {output && (
          <Card>
            <CardContent className="pt-6">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-semibold">Your Sales Page</h3>
                <Button variant="ghost" size="sm" onClick={() => { navigator.clipboard.writeText(output); toast.success("Copied!"); }}><Copy className="h-4 w-4 mr-1" /> Copy</Button>
              </div>
              <pre className="whitespace-pre-wrap text-sm bg-muted p-4 rounded-lg">{output}</pre>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
