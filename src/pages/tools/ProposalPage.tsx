import { notifyOutOfCredits } from "@/lib/credits";
import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, FileText, Copy } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { generateWithAI } from "@/lib/ai";
import { consumePrefill } from "@/lib/prefill";
import { Link } from "react-router-dom";

export default function ProposalPage() {
  const [clientName, setClientName] = useState("");
  const [projectDesc, setProjectDesc] = useState("");
  const [budget, setBudget] = useState("");
  const [depositPercent, setDepositPercent] = useState("50");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const { deductCredit } = useAuth();

  useEffect(() => {
    const p = consumePrefill("proposal");
    if (!p) return;
    if (p.clientName) setClientName(p.clientName);
    if (p.projectDesc) setProjectDesc(p.projectDesc);
    if (p.budget) setBudget(p.budget);
  }, []);

  const handleGenerate = async () => {
    if (!clientName || !projectDesc) { toast.error("Fill in required fields"); return; }
    const ok = await deductCredit("proposal");
    if (!ok) { notifyOutOfCredits(); return; }
    setLoading(true);
    try {
      const prompt = `Write a professional business proposal for:
Client: ${clientName}
Project: ${projectDesc}
${budget ? `Budget: ${budget}` : "Budget: Not specified"}
Payment protection: include a clear payment terms line requiring a ${depositPercent || 50}% deposit upfront before work begins, with the balance due on delivery. State it plainly inside the pricing and terms sections.

Include: executive summary, scope of work, deliverables, timeline, pricing, terms & conditions, and a professional closing.`;
      const content = await generateWithAI("proposal", prompt);
      setOutput(content);
      toast.success("Proposal generated!");
    } catch (e: any) {
      toast.error(e.message || "Generation failed");
    } finally { setLoading(false); }
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <div className="flex items-center gap-3 mb-6">
          <FileText className="h-8 w-8 text-blue-500" />
          <div>
            <h1 className="text-2xl font-display font-bold">Proposal Writer</h1>
            <p className="text-sm text-muted-foreground">AI-generated professional proposals</p>
          </div>
        </div>
        <Card className="mb-6">
          <CardContent className="pt-6 space-y-4">
            <div><Label>Client Name *</Label><Input value={clientName} onChange={e => setClientName(e.target.value)} placeholder="Client or company name" /></div>
            <div><Label>Project Description *</Label><Textarea value={projectDesc} onChange={e => setProjectDesc(e.target.value)} placeholder="Describe the project..." rows={4} /></div>
            <div><Label>Budget (optional)</Label><Input value={budget} onChange={e => setBudget(e.target.value)} placeholder="e.g. $5,000" /></div>
            <div>
              <Label>Upfront deposit (%)</Label>
              <Input value={depositPercent} inputMode="numeric" onChange={e => setDepositPercent(e.target.value)} placeholder="50" />
              <p className="text-xs text-muted-foreground mt-1">
                Recommended: {depositPercent || 50}% deposit before work begins, balance on delivery — protects you from non-payment.
              </p>
            </div>
            <Button onClick={handleGenerate} disabled={loading} variant="hero" className="w-full">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating with AI...</> : "Generate Proposal (1 Credit)"}
            </Button>
          </CardContent>
        </Card>
        {output && (
          <Card>
            <CardContent className="pt-6">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-semibold">Your Proposal</h3>
                <Button variant="ghost" size="sm" onClick={() => { navigator.clipboard.writeText(output); toast.success("Copied!"); }}><Copy className="h-4 w-4 mr-1" /> Copy</Button>
              </div>
              <pre className="whitespace-pre-wrap text-sm bg-muted p-4 rounded-lg">{output}</pre>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3">
                <p className="text-sm text-muted-foreground">Client agreed? Bill the {depositPercent || 50}% deposit now.</p>
                <Link to="/tools/invoice"><Button size="sm" variant="secondary">Create Invoice</Button></Link>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
