import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { FileSignature, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function AgreementDialog({
  collabId, proposerId, partnerId, defaultTitle, defaultBudget, onCreated,
}: {
  collabId: string;
  proposerId: string;
  partnerId: string;
  defaultTitle?: string;
  defaultBudget?: string | null;
  onCreated?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: defaultTitle ? `Agreement — ${defaultTitle}` : "Collaboration agreement",
    terms: "",
    deliverables: "",
    budget: defaultBudget || "",
    timeline: "",
  });

  const submit = async () => {
    if (!form.title.trim() || !form.terms.trim()) return toast.error("Title and terms are required");
    setSaving(true);
    const { error } = await (supabase as any).from("collab_agreements").insert({
      collab_id: collabId,
      proposer_id: proposerId,
      partner_id: partnerId,
      title: form.title.trim(),
      terms: form.terms.trim(),
      deliverables: form.deliverables.trim() || null,
      budget: form.budget.trim() || null,
      timeline: form.timeline.trim() || null,
    });
    if (!error) {
      await supabase.from("chat_messages").insert({
        sender_id: proposerId,
        receiver_id: partnerId,
        message: `I've sent you a collaboration agreement: "${form.title.trim()}". Open B2B Collabs → Agreements to review and sign.`,
      } as any);
    }
    setSaving(false);
    if (error) return toast.error(error.message || "Could not send agreement");
    toast.success("Agreement sent for signing");
    setOpen(false);
    onCreated?.();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="h-8 text-xs">
          <FileSignature className="h-3.5 w-3.5 mr-1" /> Propose agreement
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Propose a collaboration agreement</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label className="text-xs">Title</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div><Label className="text-xs">Terms</Label>
            <Textarea rows={5} value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })}
              placeholder="What each party agrees to, payment terms, ownership, exit clause..." /></div>
          <div><Label className="text-xs">Deliverables</Label>
            <Textarea rows={3} value={form.deliverables} onChange={(e) => setForm({ ...form, deliverables: e.target.value })}
              placeholder="e.g. 4 promo videos, 2 joint posts per week" /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label className="text-xs">Budget / split</Label>
              <Input value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} placeholder="e.g. ₦150k or 60/40" /></div>
            <div><Label className="text-xs">Timeline</Label>
              <Input value={form.timeline} onChange={(e) => setForm({ ...form, timeline: e.target.value })} placeholder="e.g. 6 weeks" /></div>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Sending counts as your signature. The other party must sign for it to become active.
          </p>
          <Button className="w-full" onClick={submit} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <FileSignature className="h-4 w-4 mr-1" />} Send & sign
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}