import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { setPrefill } from "@/lib/prefill";
import SendEmailDialog from "@/components/email/SendEmailDialog";
import {
  MessageSquare, Mail, Facebook, Instagram, Linkedin, Megaphone, Video,
  FileText, Layout, Hash, Target, Copy, Check, Pencil, ExternalLink, Download,
} from "lucide-react";

export type CampaignAssets = Record<string, string | string[] | undefined>;

type FieldDef = {
  key: string;
  label: string;
  icon: any;
  tool?: { route: string; key: string; name: string; map: (v: string, all: CampaignAssets) => Record<string, string> };
};

const FIELDS: FieldDef[] = [
  { key: "strategy", label: "Strategy", icon: Target },
  { key: "whatsapp_message", label: "WhatsApp message", icon: MessageSquare },
  {
    key: "email_body", label: "Email campaign", icon: Mail,
    tool: {
      route: "/tools/email", key: "email", name: "Email Generator",
      map: (v, all) => ({ subject: String(all.email_subject ?? ""), body: v, product: String(all.email_subject ?? "") }),
    },
  },
  { key: "facebook_post", label: "Facebook post", icon: Facebook },
  {
    key: "instagram_caption", label: "Instagram caption", icon: Instagram,
    tool: { route: "/tools/captions", key: "captions", name: "Caption Generator", map: (v) => ({ topic: v, content: v }) },
  },
  { key: "linkedin_post", label: "LinkedIn post", icon: Linkedin },
  { key: "hashtags", label: "Hashtags", icon: Hash },
  {
    key: "ad_copy", label: "Ad copy", icon: Megaphone,
    tool: { route: "/tools/ad-copy", key: "ad-copy", name: "Ad Copy", map: (v) => ({ product: v, description: v }) },
  },
  {
    key: "video_script", label: "Promo video script", icon: Video,
    tool: { route: "/tools/video-script", key: "video-script", name: "Video Script", map: (v) => ({ topic: v, product: v }) },
  },
  {
    key: "landing_page_copy", label: "Landing page copy", icon: Layout,
    tool: { route: "/tools/sales-page", key: "sales-page", name: "Sales Page Builder", map: (v) => ({ description: v }) },
  },
  {
    key: "proposal_outline", label: "Proposal", icon: FileText,
    tool: { route: "/tools/proposal", key: "proposal", name: "Proposal Writer", map: (v) => ({ project: v, description: v }) },
  },
  { key: "follow_up_message", label: "Follow-up message", icon: MessageSquare },
  { key: "call_to_action", label: "Call to action", icon: Target },
  { key: "flyer_brief", label: "Flyer design brief", icon: Layout },
  { key: "target_list", label: "Who to contact", icon: Target },
];

function toText(value: string | string[] | undefined) {
  if (!value) return "";
  return Array.isArray(value) ? value.join(" ") : value;
}

export default function AssetPack({ subject, assets }: { subject: string; assets: CampaignAssets }) {
  const navigate = useNavigate();
  const [edited, setEdited] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [emailOpen, setEmailOpen] = useState(false);

  const valueOf = (key: string) => edited[key] ?? toText(assets[key]);

  const copy = async (key: string) => {
    await navigator.clipboard.writeText(valueOf(key));
    setCopied(key);
    toast.success("Copied");
    setTimeout(() => setCopied(null), 1500);
  };

  const downloadAll = () => {
    const body = FIELDS.filter((f) => valueOf(f.key))
      .map((f) => `${f.label.toUpperCase()}\n\n${valueOf(f.key)}\n`)
      .join("\n----------------------------------------\n\n");
    const url = URL.createObjectURL(new Blob([`${subject}\n\n${body}`], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${subject.slice(0, 40).replace(/\s+/g, "-").toLowerCase()}-campaign.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const share = async (key: string) => {
    const text = valueOf(key);
    if (navigator.share) {
      try { await navigator.share({ text }); return; } catch { /* cancelled */ }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  const active = FIELDS.filter((f) => valueOf(f.key));

  return (
    <Card className="mt-3 overflow-hidden border-primary/20">
      <div className="flex items-center justify-between gap-2 border-b bg-muted/40 px-4 py-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Prepared for you</p>
          <p className="truncate text-sm font-medium">{subject}</p>
        </div>
        <Button size="sm" variant="outline" onClick={downloadAll}>
          <Download className="mr-1.5 h-3.5 w-3.5" /> Download
        </Button>
      </div>
      <div className="divide-y">
        {active.map((f) => (
          <div key={f.key} className="p-4">
            <div className="mb-2 flex items-center gap-2">
              <f.icon className="h-4 w-4 text-primary" />
              <p className="text-sm font-semibold">{f.label}</p>
            </div>
            {editing === f.key ? (
              <Textarea
                autoFocus
                value={valueOf(f.key)}
                onChange={(e) => setEdited((p) => ({ ...p, [f.key]: e.target.value }))}
                onBlur={() => setEditing(null)}
                className="min-h-32 text-sm"
              />
            ) : (
              <p className="whitespace-pre-wrap text-sm text-muted-foreground">{valueOf(f.key)}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => copy(f.key)}>
                {copied === f.key ? <Check className="mr-1.5 h-3.5 w-3.5" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
                Copy
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing(editing === f.key ? null : f.key)}>
                <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
              </Button>
              <Button size="sm" variant="ghost" onClick={() => share(f.key)}>
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> Share
              </Button>
              {f.tool && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setPrefill(f.tool!.key, f.tool!.map(valueOf(f.key), assets));
                    navigate(f.tool!.route);
                  }}
                >
                  Open in {f.tool.name}
                </Button>
              )}
              {f.key === "email_body" && (
                <Button size="sm" variant="hero" onClick={() => setEmailOpen(true)}>
                  <Mail className="mr-1.5 h-3.5 w-3.5" /> Send via Gmail
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
      <SendEmailDialog
        open={emailOpen}
        onOpenChange={setEmailOpen}
        initialSubject={toText(assets.email_subject) || subject}
        initialBody={valueOf("email_body")}
      />
    </Card>
  );
}
