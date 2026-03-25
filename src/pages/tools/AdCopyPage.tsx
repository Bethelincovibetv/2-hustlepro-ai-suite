import { useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Copy, Loader2, Megaphone } from "lucide-react";
import { toast } from "sonner";

export default function AdCopyPage() {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<string[]>([]);
  const [form, setForm] = useState({
    product: "", audience: "", benefits: "", tone: "Professional", platform: "Facebook", variations: "3",
  });

  const handleGenerate = async () => {
    if (!form.product || !form.audience) {
      toast.error("Please fill in required fields");
      return;
    }
    setLoading(true);
    // Simulate AI generation (will be replaced with real AI once Cloud is enabled)
    await new Promise((r) => setTimeout(r, 2000));
    const mockResults = Array.from({ length: Number(form.variations) }, (_, i) =>
      `🔥 ${form.tone} Ad #${i + 1} for ${form.platform}\n\nAttention ${form.audience}!\n\nDiscover ${form.product} — ${form.benefits || "the solution you've been waiting for"}.\n\n${form.tone === "Urgent" ? "⚡ Limited time offer!" : "✨ Try it today!"}\n\n#${form.product.replace(/\s/g, "")} #Marketing`
    );
    setResults(mockResults);
    setLoading(false);
    toast.success("Ad copy generated! (1 credit used)");
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Megaphone className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold">Ad Copy Generator</h1>
            <p className="text-sm text-muted-foreground">Create high-converting ad copy for any platform</p>
          </div>
        </div>

        <Card className="mb-6">
          <CardContent className="pt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><Label>Product/Service Name *</Label><Input value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} placeholder="e.g. Marketing Course" /></div>
              <div><Label>Target Audience *</Label><Input value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })} placeholder="e.g. Small business owners" /></div>
            </div>
            <div><Label>Key Benefits</Label><Textarea value={form.benefits} onChange={(e) => setForm({ ...form, benefits: e.target.value })} placeholder="Comma separated benefits" /></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div><Label>Tone</Label><Select value={form.tone} onValueChange={(v) => setForm({ ...form, tone: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["Professional","Casual","Urgent","Playful"].map(t=><SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Platform</Label><Select value={form.platform} onValueChange={(v) => setForm({ ...form, platform: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["Facebook","Google","Instagram","LinkedIn","TikTok"].map(t=><SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Variations</Label><Select value={form.variations} onValueChange={(v) => setForm({ ...form, variations: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["3","5","10"].map(t=><SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
            </div>
            <Button onClick={handleGenerate} disabled={loading} className="w-full" variant="hero">
              {loading ? <><Loader2 className="animate-spin" /> Generating...</> : "Generate Ad Copy (1 Credit)"}
            </Button>
          </CardContent>
        </Card>

        {results.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-display font-semibold text-lg">Generated Ad Copy</h2>
            {results.map((r, i) => (
              <Card key={i}>
                <CardContent className="pt-4">
                  <pre className="whitespace-pre-wrap text-sm mb-3">{r}</pre>
                  <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(r); toast.success("Copied!"); }}>
                    <Copy className="h-3 w-3 mr-1" /> Copy
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
