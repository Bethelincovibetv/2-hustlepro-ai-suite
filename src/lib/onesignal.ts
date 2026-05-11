// OneSignal helper — works with the v16 page SDK loaded via index.html
import { supabase } from "@/integrations/supabase/client";

declare global {
  interface Window {
    OneSignalDeferred?: Array<(os: any) => void>;
  }
}

function withOneSignal(fn: (os: any) => void) {
  if (typeof window === "undefined") return;
  window.OneSignalDeferred = window.OneSignalDeferred || [];
  window.OneSignalDeferred.push(fn);
}

export function identifyOneSignalUser(userId: string, email?: string) {
  withOneSignal(async (OneSignal) => {
    try {
      await OneSignal.login(userId);
      if (email) {
        try { await OneSignal.User.addEmail(email); } catch {}
      }
    } catch (e) {
      console.warn("OneSignal login failed", e);
    }
  });
}

export function logoutOneSignal() {
  withOneSignal(async (OneSignal) => {
    try { await OneSignal.logout(); } catch {}
  });
}

export function promptForPush() {
  withOneSignal(async (OneSignal) => {
    try { await OneSignal.Notifications.requestPermission(); } catch {}
  });
}

// Returns whether the browser currently has push permission.
export async function getPushPermission(): Promise<"granted" | "denied" | "default" | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission as any;
}

// One-click opt-in: prompt the user, then mirror status to profiles.push_opted_in
export async function optInToPush(userId: string): Promise<boolean> {
  return new Promise((resolve) => {
    withOneSignal(async (OneSignal) => {
      try {
        // Ensure external_id alias is bound so admin can target this user.
        try { await OneSignal.login(userId); } catch {}
        // Request OS-level permission
        await OneSignal.Notifications.requestPermission();
        const granted = (typeof Notification !== "undefined" && Notification.permission === "granted");
        if (!granted) { resolve(false); return; }
        // Force-subscribe in OneSignal (v16 requires explicit opt-in)
        try { await OneSignal.User.PushSubscription.optIn(); } catch {}
        // Poll briefly for an active subscription id (token registration is async)
        let subId: string | undefined;
        for (let i = 0; i < 20; i++) {
          subId = OneSignal.User?.PushSubscription?.id;
          const optedIn = OneSignal.User?.PushSubscription?.optedIn;
          if (subId && optedIn) break;
          await new Promise((r) => setTimeout(r, 250));
        }
        await supabase
          .from("profiles")
          .update({ push_opted_in: true, push_opted_in_at: new Date().toISOString() } as any)
          .eq("user_id", userId);
        resolve(true);
      } catch (e) {
        console.warn("optInToPush failed", e);
        resolve(false);
      }
    });
  });
}
