// Send a push via OneSignal REST API.
// Usage from client:
//   supabase.functions.invoke("send-push", { body: { title, message, url?, segment?, userIds?: string[] } })
// Auth: caller must be admin.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const ONESIGNAL_APP_ID = Deno.env.get("ONESIGNAL_APP_ID");
    const ONESIGNAL_REST_API_KEY = Deno.env.get("ONESIGNAL_REST_API_KEY");
    if (!ONESIGNAL_APP_ID || !ONESIGNAL_REST_API_KEY) {
      return new Response(JSON.stringify({ error: "OneSignal not configured" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const auth = req.headers.get("Authorization") || "";
    const token = auth.replace("Bearer ", "");

    const supabase = createClient(SUPABASE_URL, SERVICE);
    const { data: userResult } = await supabase.auth.getUser(token);
    const caller = userResult?.user;
    if (!caller) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { data: roleRow } = await supabase
      .from("user_roles").select("role").eq("user_id", caller.id).eq("role", "admin").maybeSingle();
    if (!roleRow) {
      return new Response(JSON.stringify({ error: "Admin only" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const title: string = (body.title || "HustlePro AI").toString().slice(0, 80);
    const message: string = (body.message || "").toString().slice(0, 240);
    const url: string | undefined = body.url;
    const imageUrl: string | undefined = body.imageUrl;
    const userIds: string[] | undefined = Array.isArray(body.userIds) ? body.userIds : undefined;
    const segment: string = body.segment || "Total Subscriptions";
    const logBlast: boolean = body.logBlast !== false;

    if (!message) {
      return new Response(JSON.stringify({ error: "message required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // If broadcasting to all opted-in users and no explicit userIds provided,
    // resolve the opted-in user list so we can record per-user deliveries.
    let targetUserIds: string[] = userIds || [];
    if (!userIds || userIds.length === 0) {
      const { data: optedIn } = await supabase
        .from("profiles")
        .select("user_id")
        .eq("push_opted_in", true);
      targetUserIds = (optedIn || []).map((r: any) => r.user_id);
    }

    const payload: Record<string, unknown> = {
      app_id: ONESIGNAL_APP_ID,
      headings: { en: title },
      contents: { en: message },
    };
    if (url) (payload as any).url = url;
    if (imageUrl) {
      // Large image on Android, image on iOS, hero image on Chrome web push
      (payload as any).big_picture = imageUrl;
      (payload as any).chrome_web_image = imageUrl;
      (payload as any).ios_attachments = { id1: imageUrl };
      (payload as any).huawei_big_picture = imageUrl;
    }
    if (targetUserIds.length) {
      (payload as any).include_aliases = { external_id: targetUserIds };
      (payload as any).target_channel = "push";
    } else {
      (payload as any).included_segments = [segment];
    }

    const res = await fetch("https://api.onesignal.com/notifications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Key ${ONESIGNAL_REST_API_KEY}`,
      },
      body: JSON.stringify(payload),
    });
    const json = await res.json();

    // Log blast + per-user delivery rows
    if (logBlast && res.ok) {
      try {
        const { data: blast } = await supabase
          .from("push_blasts")
          .insert({
            sent_by: caller.id,
            title, message,
            image_url: imageUrl || null,
            url: url || null,
            recipients: json?.recipients ?? targetUserIds.length,
            onesignal_id: json?.id || null,
            response: json,
            status: json?.errors ? "partial" : "sent",
          })
          .select("id").single();
        if (blast && targetUserIds.length) {
          const invalidExternal: string[] = Array.isArray(json?.errors?.invalid_external_user_ids)
            ? json.errors.invalid_external_user_ids : [];
          const rows = targetUserIds.map((uid) => ({
            blast_id: blast.id,
            user_id: uid,
            status: invalidExternal.includes(uid) ? "failed" : "sent",
            error: invalidExternal.includes(uid) ? "No active subscription" : null,
          }));
          // chunk inserts (Supabase limits ~1000 rows)
          for (let i = 0; i < rows.length; i += 500) {
            await supabase.from("push_deliveries").insert(rows.slice(i, i + 500));
          }
        }
      } catch (e) {
        console.warn("blast log failed", e);
      }
    }

    return new Response(JSON.stringify(json), {
      status: res.ok ? 200 : res.status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
