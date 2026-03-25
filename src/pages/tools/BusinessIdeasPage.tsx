import { useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Lightbulb, Copy, Bookmark } from "lucide-react";
import { toast } from "sonner";

export default function BusinessIdeasPage() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [form, setForm] = useState({
    interest: "", budget: "Medium", time: "Part-time", market: "Local", skills: "",
  });

  const handleGenerate = async () => {
    if (!form.interest) { toast.error("Please enter your interest"); return; }
    setLoading(true);
    await new Promise((r) => setTimeout(r, 2500));
    setResult(
      `💡 Business Idea: ${form.interest} Studio\n\n📋 Concept: An online platform offering ${form.interest}-related services and products for ${form.market.toLowerCase()} markets.\n\n🎯 Target Audience: People interested in ${form.interest}, aged 25-45, ${form.market.toLowerCase()} area.\n\n💰 Revenue Model: Subscription + one-time purchases. Estimated startup cost: $${form.budget === "Low" ? "500-2000" : form.budget === "Medium" ? "2000-10000" : "10000-50000"}.\n\n📈 Marketing Strategy:\n• Social media presence on Instagram & TikTok\n• Content marketing with weekly blog posts\n• Referral program for early adopters\n• Local partnerships and collaborations\n\n✅ Success Metrics:\n• 100 customers in first 3 months\n• 20% month-over-month growth\n• 4.5+ star rating`
    );
    setLoading(false);
    toast.success("Business idea generated! (1 credit used)");
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-500/10">
            <Lightbulb className="h-5 w-5 text-yellow-500" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold">Business Idea Generator</h1>
            <p className="text-sm text-muted-foreground">AI-powered business ideas tailored to you</p>
          </div>
        </div>

        <Card className="mb-6">
          <CardContent className="pt-6 space-y-4">
            <div><Label>Your Interest / Industry *</Label><Input value={form.interest} onChange={(e) => setForm({ ...form, interest: e.target.value })} placeholder='e.g. "fitness", "food", "tech"' /></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div><Label>Budget</Label><Select value={form.budget} onValueChange={(v) => setForm({ ...form, budget: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["Low","Medium","High"].map(t=><SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Time Commitment</Label><Select value={form.time} onValueChange={(v) => setForm({ ...form, time: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["Part-time","Full-time"].map(t=><SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Target Market</Label><Select value={form.market} onValueChange={(v) => setForm({ ...form, market: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["Local","National","Global"].map(t=><SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
            </div>
            <div><Label>Your Skills (optional)</Label><Textarea value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="What are you good at?" /></div>
            <Button onClick={handleGenerate} disabled={loading} className="w-full" variant="hero">
              {loading ? <><Loader2 className="animate-spin" /> Generating...</> : "Generate Business Idea (1 Credit)"}
            </Button>
          </CardContent>
        </Card>

        {result && (
          <Card>
            <CardContent className="pt-4">
              <pre className="whitespace-pre-wrap text-sm mb-3">{result}</pre>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(result); toast.success("Copied!"); }}>
                  <Copy className="h-3 w-3 mr-1" /> Copy
                </Button>
                <Button size="sm" variant="outline" onClick={() => toast.success("Saved to My Ideas!")}>
                  <Bookmark className="h-3 w-3 mr-1" /> Save
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
