import { notifyOutOfCredits } from "@/lib/credits";
import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Mail, Copy, Send } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { generateWithAI } from "@/lib/ai";
import { consumePrefill } from "@/lib/prefill";
import SendEmailDialog from "@/components/email/SendEmailDialog";

export default function EmailMarketingPage() {
  const [product, setProduct] = useState("");
  const [audience, setAudience] = useState("");
  const [goal, setGoal] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const { deductCredit } = useAuth();

  useEffect(() => {
    const p = consumePrefill("email");
    if (!p) return;
    if (p.product) setProduct(p.product);
    if (p.audience) setAudience(p.audience);
    if (p.goal) setGoal(p.goal);
  }, []);

  const handleGenerate = async () => {
    if (!product || !goal) { toast.error("Fill in required fields"); return; }
    const ok = await deductCredit("email");
    if (!ok) { notifyOutOfCredits(); return; }
    setLoading(true);
    try {
      const prompt = `Create a complete email marketing campaign:
Product/Service: ${product}
Target Audience: ${audience || "General audience"}
Campaign Goal: ${goal}

Include: compelling subject line, preview text, email body with personalization, clear CTA, and a P.S. line.`;
      const content = await generateWithAI("email", prompt);
      setOutput(content);
      toast.success("Email campaign generated!");
    } catch (e: any) {
      toast.error(e.message || "Generation failed");
    } finally { setLoading(false); }
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <div className="flex items-center gap-3 mb-6">
          <Mail className="h-8 w-8 text-green-500" />
          <div>
            <h1 className="text-2xl font-display font-bold">Email Marketing</h1>
            <p className="text-sm text-muted-foreground">AI-generated email campaigns that convert</p>
          </div>
        </div>
        <Card className="mb-6">
          <CardContent className="pt-6 space-y-4">
            <div><Label>Product/Service *</Label><Input value={product} onChange={e => setProduct(e.target.value)} placeholder="What are you promoting?" /></div>
            <div><Label>Target Audience</Label><Input value={audience} onChange={e => setAudience(e.target.value)} placeholder="e.g. Small business owners" /></div>
            <div><Label>Campaign Goal *</Label><Textarea value={goal} onChange={e => setGoal(e.target.value)} placeholder="e.g. Drive sign-ups, promote a sale..." rows={3} /></div>
            <Button onClick={handleGenerate} disabled={loading} variant="hero" className="w-full">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating with AI...</> : "Generate Email (1 Credit)"}
            </Button>
          </CardContent>
        </Card>
        {output && (
          <Card>
            <CardContent className="pt-6">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-semibold">Your Email Campaign</h3>
                <div className="flex flex-wrap gap-2">
                  <Button variant="ghost" size="sm" onClick={() => { navigator.clipboard.writeText(output); toast.success("Copied!"); }}><Copy className="h-4 w-4 mr-1" /> Copy</Button>
                  <Button variant="hero" size="sm" onClick={() => setSendOpen(true)}><Send className="h-4 w-4 mr-1" /> Send via Gmail</Button>
                </div>
              </div>
              <pre className="whitespace-pre-wrap text-sm bg-muted p-4 rounded-lg">{output}</pre>
            </CardContent>
          </Card>
        )}
        <SendEmailDialog
          open={sendOpen}
          onOpenChange={setSendOpen}
          initialSubject={`${product} — ${goal}`.slice(0, 998)}
          initialBody={output}
        />
      </div>
    </AppLayout>
  );
}
