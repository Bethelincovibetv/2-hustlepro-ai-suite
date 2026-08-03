import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { FileSignature, CheckCircle2, XCircle, Loader2 } from "lucide-react";

type Agreement = {
  id: string;
  collab_id: string | null;
  proposer_id: string;
  partner_id: string;
  title: string;
  terms: string;
  deliverables: string | null;
  budget: string | null;
  timeline: string | null;
  status: string;
  proposer_signed_at: string | null;
  partner_signed_at: string | null;
  created_at: string;
};

export default function AgreementsPanel({ userId }: { userId: string }) {
  const [rows, setRows] = useState<Agreement[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    const { data } = await (supabase as any)
      .from("collab_agreements")
      .select("*")
      .order("created_at", { ascending: false });
    const list = (data as Agreement[]) || [];
    setRows(list);
    const ids = Array.from(new Set(list.flatMap((r) => [r.proposer_id, r.partner_id])));
    if (ids.length) {
      const { data: p } = await supabase.from("profiles").select("user_id, display_name").in("user_id", ids);
      const map: Record<string, string> = {};
      (p || []).forEach((x: any) => { map[x.user_id] = x.display_name || "User"; });
      setNames(map);
    }
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [userId]);

  const sign = async (a: Agreement) => {
    setBusy(a.id);
    const isPartner = a.partner_id === userId;
    const patch: any = isPartner
      ? { partner_signed_at: new Date().toISOString() }
      : { proposer_signed_at: new Date().toISOString() };
    const bothSigned = isPartner ? !!a.proposer_signed_at : !!a.partner_signed_at;
    if (bothSigned) patch.status = "active";
    const { error } = await (supabase as any).from("collab_agreements").update(patch).eq("id", a.id);
    if (!error) {
      const other = isPartner ? a.proposer_id : a.partner_id;
      await supabase.from("chat_messages").insert({
        sender_id: userId, receiver_id: other,
        message: bothSigned
          ? `Our agreement "${a.title}" is now signed by both parties and active.`
          : `I signed the agreement "${a.title}". Your signature is pending.`,
      } as any);
    }
    setBusy(null);
    if (error) return toast.error("Could not sign");
    toast.success(bothSigned ? "Agreement is now active" : "Signed — waiting on the other party");
    load();
  };

  const decline = async (a: Agreement) => {
    setBusy(a.id);
    const { error } = await (supabase as any).from("collab_agreements").update({ status: "declined" }).eq("id", a.id);
    setBusy(null);
    if (error) return toast.error("Could not decline");
    toast.success("Agreement declined");
    load();
  };

  if (loading) return <div className="py-10 flex justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

  if (rows.length === 0) {
    return (
      <Card><CardContent className="py-10 text-center text-muted-foreground">
        <FileSignature className="h-10 w-10 mx-auto mb-3 opacity-30" />
        <p className="text-sm">No agreements yet. Propose one on any collab you want to lock in.</p>
      </CardContent></Card>
    );
  }

  return (
    <div className="space-y-2">
      {rows.map((a) => {
        const isPartner = a.partner_id === userId;
        const mySigned = isPartner ? a.partner_signed_at : a.proposer_signed_at;
        const otherName = names[isPartner ? a.proposer_id : a.partner_id] || "Partner";
        return (
          <Card key={a.id} className="card-hover">
            <CardContent className="py-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm">{a.title}</h3>
                  <p className="text-xs text-muted-foreground">with {otherName}</p>
                </div>
                <Badge
                  variant={a.status === "active" ? "default" : a.status === "declined" ? "destructive" : "secondary"}
                  className="text-[10px] shrink-0 capitalize"
                >{a.status}</Badge>
              </div>
              <p className="text-sm whitespace-pre-wrap">{a.terms}</p>
              {a.deliverables && <p className="text-xs"><span className="text-muted-foreground">Deliverables:</span> {a.deliverables}</p>}
              <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                {a.budget && <span className="rounded bg-muted px-2 py-0.5">Budget: {a.budget}</span>}
                {a.timeline && <span className="rounded bg-muted px-2 py-0.5">Timeline: {a.timeline}</span>}
                <span className="rounded bg-muted px-2 py-0.5">
                  Signatures: {[a.proposer_signed_at, a.partner_signed_at].filter(Boolean).length}/2
                </span>
              </div>
              {a.status === "pending" && (
                <div className="flex gap-2 pt-1">
                  <Button size="sm" className="h-8 text-xs" disabled={!!mySigned || busy === a.id} onClick={() => sign(a)}>
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> {mySigned ? "You signed" : "Sign agreement"}
                  </Button>
                  <Button size="sm" variant="ghost" className="h-8 text-xs text-destructive" disabled={busy === a.id} onClick={() => decline(a)}>
                    <XCircle className="h-3.5 w-3.5 mr-1" /> Decline
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}