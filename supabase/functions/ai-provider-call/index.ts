import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function pick(obj: unknown, path?: string | null) {
  if (!path) return obj;
  return path.split(".").reduce<any>((acc, key) => (acc == null ? acc : acc[key]), obj);
}

/**
 * Modular external AI provider bridge.
 * New AI services (video, voice, avatar, app builders) are added as rows in ai_providers
 * — no platform code changes required.
 */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) return json({ error: "Not authenticated" }, 401);

    const { provider_key, payload } = await req.json();
    if (!provider_key) return json({ error: "provider_key is required" }, 400);

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: provider } = await admin
      .from("ai_providers")
      .select("*")
      .eq("provider_key", provider_key)
      .maybeSingle();

    if (!provider) return json({ error: "Provider not found" }, 404);
    if (!provider.is_active) return json({ connected: false, error: "This provider is not connected yet." }, 200);
    if (!provider.base_url) return json({ connected: false, error: "This provider has no endpoint configured." }, 200);

    const secret = provider.secret_name ? Deno.env.get(provider.secret_name) : undefined;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (secret) {
      headers[provider.auth_header || "Authorization"] =
        (provider.auth_header || "Authorization") === "Authorization" ? `Bearer ${secret}` : secret;
    }

    const url = `${provider.base_url.replace(/\/$/, "")}${provider.endpoint_path || ""}`;
    const body = { ...(provider.request_template ?? {}), ...(payload ?? {}) };

    const resp = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
    const text = await resp.text();
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch { parsed = { raw: text }; }

    if (!resp.ok) return json({ connected: true, error: `Provider returned ${resp.status}`, detail: parsed }, 200);

    return json({ connected: true, result: pick(parsed, provider.response_path) ?? parsed });
  } catch (e) {
    console.error("ai-provider-call error", e);
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});