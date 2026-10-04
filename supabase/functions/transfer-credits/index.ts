import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Only POST is supported." }, 405);

  try {
    const authorization = request.headers.get("Authorization");
    if (!authorization) return json({ error: "Please sign in before transferring credits." }, 401);

    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) return json({ error: "Wallet transfers are temporarily unavailable." }, 500);

    const userClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return json({ error: "Please sign in before transferring credits." }, 401);

    const payload: unknown = await request.json();
    if (typeof payload !== "object" || payload === null) return json({ error: "Enter a valid recipient and amount." }, 400);
    const { recipient, amount } = payload as { recipient?: unknown; amount?: unknown };
    if (typeof recipient !== "string" || !Number.isInteger(amount) || Number(amount) <= 0) {
      return json({ error: "Enter a valid recipient and whole-number amount." }, 400);
    }

    const adminClient = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await adminClient.rpc("transfer_credits_service", {
      _sender: user.id,
      _recipient_identifier: recipient,
      _amount: Number(amount),
    });
    if (error) return json({ error: error.message }, 400);
    return json(data);
  } catch (error) {
    console.error("transfer-credits error", error);
    return json({ error: error instanceof Error ? error.message : "Transfer failed. Please try again." }, 500);
  }
});