import { useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, FileText, Copy } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

export default function ProposalPage() {
  const [clientName, setClientName] = useState("");
  const [projectDesc, setProjectDesc] = useState("");
  const [budget, setBudget] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const { deductCredit } = useAuth();

  const handleGenerate = async () => {
    if (!clientName || !projectDesc) { toast.error("Fill in required fields"); return; }
    const ok = await deductCredit();
    if (!ok) { toast.error("Not enough credits"); return; }
    setLoading(true);
    setTimeout(() => {
      setOutput(`PROPOSAL FOR ${clientName.toUpperCase()}\n\nDear ${clientName},\n\nThank you for considering our services. Based on our discussion about "${projectDesc}", I'm pleased to present the following proposal.\n\nScope of Work:\n- Comprehensive analysis and strategy development\n- Implementation and execution of deliverables\n- Quality assurance and revisions\n\nTimeline: 2-4 weeks\n${budget ? `Investment: ${budget}\n` : ""}\nWe look forward to working together.\n\nBest regards,\nYour Name`);
      setLoading(false);
      toast.success("Proposal generated!");
    }, 1500);
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <div className="flex items-center gap-3 mb-6">
          <FileText className="h-8 w-8 text-blue-500" />
          <div>
            <h1 className="text-2xl font-display font-bold">Proposal Writer</h1>
            <p className="text-sm text-muted-foreground">Generate professional client proposals</p>
          </div>
        </div>
        <Card className="mb-6">
          <CardContent className="pt-6 space-y-4">
            <div><Label>Client Name *</Label><Input value={clientName} onChange={e => setClientName(e.target.value)} placeholder="Client or company name" /></div>
            <div><Label>Project Description *</Label><Textarea value={projectDesc} onChange={e => setProjectDesc(e.target.value)} placeholder="Describe the project..." rows={4} /></div>
            <div><Label>Budget (optional)</Label><Input value={budget} onChange={e => setBudget(e.target.value)} placeholder="e.g. $5,000" /></div>
            <Button onClick={handleGenerate} disabled={loading} variant="hero" className="w-full">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating...</> : "Generate Proposal"}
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
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
