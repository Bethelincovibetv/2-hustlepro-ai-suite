import { notifyOutOfCredits } from "@/lib/credits";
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
import { useAuth } from "@/contexts/AuthContext";
import { generateWithAI } from "@/lib/ai";

export default function BusinessIdeasPage() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [form, setForm] = useState({
    interest: "", budget: "Medium", time: "Part-time", market: "Local", skills: "",
  });
  const { deductCredit } = useAuth();

  const handleGenerate = async () => {
    if (!form.interest) { toast.error("Please enter your interest"); return; }
    const ok = await deductCredit("business-ideas");
    if (!ok) { notifyOutOfCredits(); return; }
    setLoading(true);
    try {
      const prompt = `Generate a detailed, actionable business idea for someone interested in: ${form.interest}
Budget Level: ${form.budget}
Time Commitment: ${form.time}
Target Market: ${form.market}
${form.skills ? `Skills: ${form.skills}` : ""}

Include: business concept, target audience, revenue model, estimated startup costs, marketing strategy, 3-month action plan, and success metrics.`;
      const content = await generateWithAI("business-ideas", prompt);
      setResult(content);
      toast.success("Business idea generated!");
    } catch (e: any) {
      toast.error(e.message || "Generation failed");
    } finally { setLoading(false); }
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
              {loading ? <><Loader2 className="animate-spin" /> Generating with AI...</> : "Generate Business Idea (1 Credit)"}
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
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
