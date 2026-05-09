import { toast } from "sonner";

/**
 * Friendly notification when a user runs out of credits.
 * Prompts them to top up via a credit vendor instead of showing a raw error.
 */
export function notifyOutOfCredits(action?: string) {
  toast.warning("You're out of credits", {
    description: action
      ? `You need credits to ${action}. Buy more from a trusted vendor in seconds.`
      : "Buy more credits from a trusted vendor to keep going.",
    duration: 8000,
    action: {
      label: "Chat a vendor",
      onClick: () => {
        window.location.href = "/vendors";
      },
    },
  });
}