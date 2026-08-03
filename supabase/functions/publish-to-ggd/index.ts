// Server-side proxy for publishing an ad to the external GGD Ad Network.
// Runs from a Deno edge function so the browser doesn't need to handle
// cross-project auth headers, CORS, or opaque failures.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const GGD_ENDPOINT = "https://sdgxpquruczhkpyhjaxn.supabase.co/functions/v1/ad-network-api";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const apiKey = body?.api_key;
    if (!apiKey) {
      return json({ ok: false, error: "Missing api_key" }, 400);
    }

    const payloadBody = {
      title: body?.title,
      description: body?.description ?? body?.title,
      target_url: body?.target_url,
      image_url: body?.image_url,
      duration_days: body?.duration_days ?? 30,
    };

    const resp = await fetch(GGD_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // GGD authenticates via the x-api-key header.
        "x-api-key": apiKey,
        "Accept": "application/json",
      },
      body: JSON.stringify(payloadBody),
    });

    const text = await resp.text();
    let payload: unknown = text;
    try { payload = JSON.parse(text); } catch { /* not JSON */ }

    if (!resp.ok) {
      console.error("GGD publish failed", resp.status, text);
      return json({ ok: false, status: resp.status, error: payload }, 502);
    }

    return json({ ok: true, result: payload });
  } catch (e) {
    console.error("publish-to-ggd error", e);
    return json({ ok: false, error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}