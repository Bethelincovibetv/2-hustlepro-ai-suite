// OneSignal helper — works with the v16 page SDK loaded via index.html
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
