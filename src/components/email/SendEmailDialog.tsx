import { useEffect, useState } from "react";
import { Mail, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { isSupabaseConfigured } from "@/lib/backendConfig";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type SendEmailDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTo?: string;
  initialSubject: string;
  initialBody: string;
};

async function getErrorMessage(error: any): Promise<string> {
  if (!error) return "An unknown error occurred.";
  try {
    if (error.context && typeof error.context.json === "function") {
      const data = await error.context.json();
      if (data?.error) {
        return typeof data.error === "string" ? data.error : JSON.stringify(data.error);
      }
      if (data?.message) {
        return typeof data.message === "string" ? data.message : JSON.stringify(data.message);
      }
      if (typeof data === "string") {
        return data;
      }
    }
  } catch {
    // If reading or parsing JSON fails, fallback to standard properties
  }
  return error.message || "An unexpected error occurred.";
}

export default function SendEmailDialog({
  open,
  onOpenChange,
  initialTo = "",
  initialSubject,
  initialBody,
}: SendEmailDialogProps) {
  const { user, session } = useAuth();
  const [to, setTo] = useState(initialTo);
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState(initialBody);
  const [sender, setSender] = useState<string | null>(null);
  const [loadingSender, setLoadingSender] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTo(initialTo);
    setSubject(initialSubject);
    setBody(initialBody);
    setSender(null);

    if (!user || !session) {
      setLoadingSender(false);
      toast.error("Please sign in to send emails.");
      return;
    }

    if (!isSupabaseConfigured()) {
      setSender(null);
      setLoadingSender(false);
      return;
    }

    setLoadingSender(true);

    supabase.functions
      .invoke("send-gmail-message", { body: { action: "profile" } })
      .then(async ({ data, error }) => {
        if (error) {
          const message = await getErrorMessage(error);
          toast.error(message || "Connect Gmail before sending email.");
          return;
        }
        setSender(data?.emailAddress ?? null);
      })
      .catch(async (error: any) => {
        const message = await getErrorMessage(error);
        toast.error(message || "Connect Gmail before sending email.");
      })
      .finally(() => setLoadingSender(false));
  }, [open, initialBody, initialSubject, initialTo, user, session]);

  const send = async () => {
    if (!user || !session) {
      toast.error("Please sign in to send emails.");
      return;
    }

    if (!to.trim() || !subject.trim() || !body.trim()) {
      toast.error("Add a recipient, subject and message first.");
      return;
    }

    if (!isSupabaseConfigured()) {
      toast.error("Connect Gmail and Supabase backend integration in Settings to send live emails.");
      return;
    }

    setSending(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-gmail-message", {
        body: { action: "send", to: to.trim(), subject: subject.trim(), body: body.trim() },
      });

      if (error) {
        const message = await getErrorMessage(error);
        toast.error(message || "The email could not be sent.");
        return;
      }

      toast.success(`Email sent from ${data?.sender || sender || "your connected Gmail"}.`);
      onOpenChange(false);
    } catch (err: any) {
      const message = await getErrorMessage(err);
      toast.error(message || "The email could not be sent.");
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" /> Review email before sending
          </DialogTitle>
          <DialogDescription>
            Check the details carefully. Gmail will send this only after you confirm.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm">
            <span className="text-muted-foreground">Sending from </span>
            <span className="font-medium">
              {loadingSender ? "Checking connected Gmail…" : sender || "Connected Gmail"}
            </span>
          </div>
          <div className="space-y-2">
            <Label htmlFor="email-recipient">Recipient email</Label>
            <Input
              id="email-recipient"
              type="email"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              placeholder="client@example.com"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email-subject">Subject</Label>
            <Input
              id="email-subject"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email-body">Message</Label>
            <Textarea
              id="email-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              className="min-h-48"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={send} disabled={sending || loadingSender || !sender || !user}>
            {sending ? <Loader2 className="animate-spin" /> : <Send />}
            {sending ? "Sending…" : "Confirm & send"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
