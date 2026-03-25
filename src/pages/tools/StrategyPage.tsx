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

export default function StrategyPage() {
  const [business, setBusiness] = useState("");
  const [goals, setGoals] = useState("");
  const [budget, setBudget] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const { deductCredit } = useAuth();

  const handleGenerate = async () => {
    if (!business || !goals) { toast.error("Fill in required fields"); return; }
    const ok = await deductCredit();
    if (!ok) { toast.error("Not enough credits"); return; }
    setLoading(true);
    setTimeout(() => {
      setOutput(`MARKETING STRATEGY: ${business.toUpperCase()}\n\n📊 EXECUTIVE SUMMARY\nA comprehensive marketing plan to help ${business} achieve: ${goals}\n\n🎯 TARGET AUDIENCE\n- Primary: Professionals aged 25-45\n- Secondary: Small business owners\n- Pain points: Time, budget constraints, lack of expertise\n\n📱 CHANNELS\n1. Social Media (Instagram, LinkedIn) — organic + paid\n2. Email Marketing — weekly newsletters\n3. Content Marketing — blog posts, case studies\n4. Paid Advertising — Google Ads, Facebook Ads\n\n📅 90-DAY PLAN\nMonth 1: Foundation — brand presence, content calendar\nMonth 2: Growth — launch campaigns, build email list\nMonth 3: Optimize — analyze data, scale what works\n\n${budget ? `💰 BUDGET: ${budget}\n` : ""}📈 EXPECTED RESULTS\n- 3x increase in brand awareness\n- 2x lead generation improvement\n- Measurable ROI within 90 days`);
      setLoading(false);
      toast.success("Strategy generated!");
    }, 2000);
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <div className="flex items-center gap-3 mb-6">
          <Target className="h-8 w-8 text-orange-500" />
          <div>
            <h1 className="text-2xl font-display font-bold">Strategy Planner</h1>
            <p className="text-sm text-muted-foreground">Complete marketing strategies in minutes</p>
          </div>
        </div>
        <Card className="mb-6">
          <CardContent className="pt-6 space-y-4">
            <div><Label>Business Name *</Label><Input value={business} onChange={e => setBusiness(e.target.value)} placeholder="Your business name" /></div>
            <div><Label>Marketing Goals *</Label><Textarea value={goals} onChange={e => setGoals(e.target.value)} placeholder="What do you want to achieve?" rows={3} /></div>
            <div><Label>Monthly Budget (optional)</Label><Input value={budget} onChange={e => setBudget(e.target.value)} placeholder="e.g. $500/month" /></div>
            <Button onClick={handleGenerate} disabled={loading} variant="hero" className="w-full">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating...</> : "Generate Strategy"}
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
