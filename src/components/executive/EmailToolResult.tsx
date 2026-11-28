import { useState } from "react";
import { Mail, Send, Check, Copy, Pencil, Sparkles, CheckCircle2, Loader2, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import SendEmailDialog from "@/components/email/SendEmailDialog";
import { supabase } from "@/integrations/supabase/client";
import { isSupabaseConfigured } from "@/lib/backendConfig";
import { useAuth } from "@/contexts/AuthContext";

type EmailToolResultProps = {
  to?: string;
  subject?: string;
  body?: string;
  purpose?: string;
};

export default function EmailToolResult({
  to = "",
  subject = "",
  body = "",
  purpose = "AI Email Dispatch",
}: EmailToolResultProps) {
  const { user, session } = useAuth();
  const [recipient, setRecipient] = useState(to);
  const [emailSubject, setEmailSubject] = useState(subject);
  const [emailBody, setEmailBody] = useState(body);
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sendingDirect, setSendingDirect] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  const copy = async () => {
    const fullText = `To: ${recipient}\nSubject: ${emailSubject}\n\n${emailBody}`;
    await navigator.clipboard.writeText(fullText);
    setCopied(true);
    toast.success("Email copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleQuickSend = async () => {
    if (!user || !session) {
      toast.error("Please sign in to send emails.");
      return;
    }

    if (!recipient.trim() || !recipient.includes("@")) {
      // Open dialog so user can enter a valid recipient email address
      setDialogOpen(true);
      return;
    }

    if (!emailSubject.trim() || !emailBody.trim()) {
      toast.error("Email subject and body cannot be empty.");
      return;
    }

    if (!isSupabaseConfigured()) {
      toast.error("Connect Gmail and Supabase backend integration to dispatch live emails, or use Copy to paste your draft.");
      return;
    }

    setSendingDirect(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-gmail-message", {
        body: {
          action: "send",
          to: recipient.trim(),
          subject: emailSubject.trim(),
          body: emailBody.trim(),
        },
      });

      if (error) {
        let msg = error.message;
        try {
          if (error.context && typeof error.context.json === "function") {
            const parsed = await error.context.json();
            if (parsed?.error) msg = typeof parsed.error === "string" ? parsed.error : JSON.stringify(parsed.error);
          }
        } catch {}
        toast.error(msg || "Failed to send email. Check your connected Gmail.");
        return;
      }

      setSentSuccess(true);
      toast.success(`Email successfully sent to ${recipient} via ${data?.sender || "connected Gmail"}!`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to send email.");
    } finally {
      setSendingDirect(false);
    }
  };

  return (
    <Card className="mt-3 overflow-hidden border-primary/30 shadow-md bg-gradient-to-br from-card via-card to-primary/5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-muted/50 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Mail className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                {purpose || "AI Email Generator"}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-green-500/15 px-2 py-0.5 text-[10px] font-semibold text-green-600 dark:text-green-400">
                <Sparkles className="h-2.5 w-2.5" /> Ready to Send
              </span>
            </div>
            <p className="text-sm font-semibold truncate max-w-sm sm:max-w-md text-foreground">
              {emailSubject || "High-Converting Email Draft"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsEditing(!isEditing)}
            className="h-8 text-xs font-medium gap-1"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>{isEditing ? "Done Editing" : "Edit"}</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={copy}
            className="h-8 text-xs font-medium gap-1"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </Button>
        </div>
      </div>

      <CardContent className="p-4 space-y-3.5">
        {isEditing ? (
          <div className="space-y-3">
            <div>
              <Label className="text-xs font-semibold">Recipient Email</Label>
              <Input
                placeholder="client@example.com or lead email"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                className="mt-1 text-sm"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Subject Line</Label>
              <Input
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                className="mt-1 text-sm font-medium"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Email Body</Label>
              <Textarea
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                rows={7}
                className="mt-1 text-sm leading-relaxed"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {recipient && (
              <div className="flex items-center gap-2 rounded-md bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground border border-border/50">
                <span className="font-semibold text-foreground">To:</span>
                <span className="font-mono text-primary truncate">{recipient}</span>
              </div>
            )}
            <div className="rounded-md bg-muted/30 p-3 border border-border/60">
              <div className="text-xs font-semibold text-foreground mb-1.5 pb-1.5 border-b border-border/40">
                Subject: <span className="font-normal text-muted-foreground">{emailSubject}</span>
              </div>
              <p className="whitespace-pre-wrap text-sm text-muted-foreground leading-relaxed">
                {emailBody}
              </p>
            </div>
          </div>
        )}

        {sentSuccess ? (
          <div className="flex items-center justify-between rounded-xl border border-green-500/30 bg-green-500/10 p-3 text-green-700 dark:text-green-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0" />
              <div>
                <p className="text-xs font-bold">Email Dispatched Successfully</p>
                <p className="text-[11px] opacity-85">Delivered via your connected Gmail gateway.</p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSentSuccess(false)}
              className="h-7 text-xs"
            >
              Send Another
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/60">
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-accent" /> Powered by connected Gmail integration
            </span>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDialogOpen(true)}
                className="h-8 text-xs font-semibold"
              >
                Review & Customize <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Button>
              <Button
                size="sm"
                variant="hero"
                onClick={handleQuickSend}
                disabled={sendingDirect}
                className="h-8 text-xs font-bold gap-1.5 shadow-sm"
              >
                {sendingDirect ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    <span>Send via Gmail</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </CardContent>

      <SendEmailDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialTo={recipient.includes("@") ? recipient : ""}
        initialSubject={emailSubject}
        initialBody={emailBody}
      />
    </Card>
  );
}
