import { supabase } from "@/integrations/supabase/client";

/** Fire-and-forget activity timeline logging. Never blocks the UI. */
export async function logActivity(
  userId: string | undefined,
  eventType: string,
  label: string,
  meta: Record<string, unknown> = {},
) {
  if (!userId) return;
  try {
    await supabase.from("activity_log").insert({
      user_id: userId,
      event_type: eventType,
      label,
      meta: meta as never,
    });
  } catch {
    /* activity logging must never break a user flow */
  }
}