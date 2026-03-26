import { useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, ShoppingBag, Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { generateWithAI } from "@/lib/ai";
import { supabase } from "@/integrations/supabase/client";

export default function SalesPageBuilderPage() {
  const [productName, setProductName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const { deductCredit, user } = useAuth();

  const handleGenerate = async () => {
    if (!productName || !description) { toast.error("Fill in required fields"); return; }
    const ok = await deductCredit();
    if (!ok) { toast.error("Not enough credits"); return; }
    setLoading(true);
    try {
      const prompt = `Create a high-converting sales page for:
Product: ${productName}
Description: ${description}
${price ? `Price: ${price}` : ""}

Write compelling sales page copy including:
- A powerful headline and subheadline
- Problem statement (what pain points does this solve?)
- Solution section (how this product solves it)
- Key features and benefits (at least 5)
- Social proof / testimonials (create realistic examples)
- FAQ section (3-5 questions)
- Strong call-to-action
- Guarantee/risk reversal
- Urgency/scarcity element

Make it persuasive, emotional, and conversion-optimized.`;
      const content = await generateWithAI("sales-page", prompt);
      setOutput(content);

      // Save to generations
      if (user) {
        await supabase.from("generations").insert({
          user_id: user.id,
          tool_type: "sales-page",
          output_text: content,
          input_data: { productName, description, price } as any,
        });
      }
      toast.success("Sales page generated!");
    } catch (e: any) {
      toast.error(e.message || "Generation failed");
    } finally { setLoading(false); }
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <div className="flex items-center gap-3 mb-6">
          <ShoppingBag className="h-8 w-8 text-pink-500" />
          <div>
            <h1 className="text-2xl font-display font-bold">Sales Page Builder</h1>
            <p className="text-sm text-muted-foreground">AI-generated high-converting sales pages</p>
          </div>
        </div>
        <Card className="mb-6">
          <CardContent className="pt-6 space-y-4">
            <div><Label>Product Name *</Label><Input value={productName} onChange={e => setProductName(e.target.value)} placeholder="Your product name" /></div>
            <div><Label>Description *</Label><Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe your product, its features, and who it's for..." rows={4} /></div>
            <div><Label>Price (optional)</Label><Input value={price} onChange={e => setPrice(e.target.value)} placeholder="e.g. $49" /></div>
            <Button onClick={handleGenerate} disabled={loading} variant="hero" className="w-full">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating with AI...</> : "Generate Sales Page (1 Credit)"}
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
