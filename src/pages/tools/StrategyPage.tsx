import { notifyOutOfCredits } from "@/lib/credits";
import { useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Target, Copy } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { generateWithAI } from "@/lib/ai";

export default function StrategyPage() {
  const [business, setBusiness] = useState("");
  const [goals, setGoals] = useState("");
  const [budget, setBudget] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const { deductCredit } = useAuth();

  const handleGenerate = async () => {
    if (!business || !goals) { toast.error("Fill in required fields"); return; }
    const ok = await deductCredit("strategy");
    if (!ok) { notifyOutOfCredits(); return; }
    setLoading(true);
    try {
      const prompt = `Create a comprehensive marketing strategy for:
Business: ${business}
Goals: ${goals}
${budget ? `Monthly Budget: ${budget}` : ""}

Include: executive summary, target audience analysis, channel strategy (social, email, content, paid), 90-day action plan with monthly milestones, budget allocation, and expected KPIs.`;
      const content = await generateWithAI("strategy", prompt);
      setOutput(content);
      toast.success("Strategy generated!");
    } catch (e: any) {
      toast.error(e.message || "Generation failed");
    } finally { setLoading(false); }
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <div className="flex items-center gap-3 mb-6">
          <Target className="h-8 w-8 text-orange-500" />
          <div>
            <h1 className="text-2xl font-display font-bold">Strategy Planner</h1>
            <p className="text-sm text-muted-foreground">AI-powered marketing strategies</p>
          </div>
        </div>
        <Card className="mb-6">
          <CardContent className="pt-6 space-y-4">
            <div><Label>Business Name *</Label><Input value={business} onChange={e => setBusiness(e.target.value)} placeholder="Your business name" /></div>
            <div><Label>Marketing Goals *</Label><Textarea value={goals} onChange={e => setGoals(e.target.value)} placeholder="What do you want to achieve?" rows={3} /></div>
            <div><Label>Monthly Budget (optional)</Label><Input value={budget} onChange={e => setBudget(e.target.value)} placeholder="e.g. $500/month" /></div>
            <Button onClick={handleGenerate} disabled={loading} variant="hero" className="w-full">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating with AI...</> : "Generate Strategy (1 Credit)"}
            </Button>
          </CardContent>
        </Card>
        {output && (
          <Card>
            <CardContent className="pt-6">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-semibold">Your Strategy</h3>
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
