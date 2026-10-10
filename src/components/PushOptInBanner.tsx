import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { optInToPush, getPushPermission } from "@/lib/onesignal";
import { toast } from "sonner";

const DISMISS_KEY = "push_optin_dismissed_at";

export function PushOptInBanner() {
  const { user } = useAuth();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const perm = await getPushPermission();
      if (perm !== "default") return; // already granted/denied/unsupported
      let dismissed: string | null = null;
      try {
        dismissed = typeof window !== "undefined" && window.localStorage ? localStorage.getItem(DISMISS_KEY) : null;
      } catch (e) {
        // Restricted storage
      }
      if (dismissed && Date.now() - parseInt(dismissed) < 1000 * 60 * 60 * 24 * 3) return;
      setTimeout(() => setShow(true), 1500);
    })();
  }, [user]);

  if (!show || !user) return null;

  const enable = async () => {
    setBusy(true);
    const ok = await optInToPush(user.id);
    setBusy(false);
    if (ok) {
      toast.success("Notifications enabled — you'll get tips, drops & reminders.");
      setShow(false);
    } else {
      toast.error("Permission blocked. Enable notifications in your browser settings.");
    }
  };

  const dismiss = () => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        localStorage.setItem(DISMISS_KEY, Date.now().toString());
      }
    } catch (e) {
      // Restricted storage
    }
    setShow(false);
  };

  return (
    <div className="fixed bottom-20 left-3 right-3 md:left-auto md:right-6 md:bottom-6 md:max-w-sm z-50 rounded-2xl border bg-card shadow-2xl p-4 animate-in slide-in-from-bottom-4">
      <button onClick={dismiss} className="absolute top-2 right-2 text-muted-foreground hover:text-foreground" aria-label="Dismiss">
        <X className="h-4 w-4" />
      </button>
      <div className="flex gap-3">
        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
          <Bell className="h-5 w-5 text-primary" />
        </div>
        <div className="flex-1">
          <p className="font-semibold text-sm">Turn on notifications</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Get daily tips, free credit drops, new tools & reminders to stay on track.
          </p>
          <Button size="sm" className="mt-3 w-full" onClick={enable} disabled={busy}>
            {busy ? "Enabling…" : "Enable notifications"}
          </Button>
        </div>
      </div>
    </div>
  );
}