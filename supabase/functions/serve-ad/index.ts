import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const url = new URL(req.url);
    const action = url.searchParams.get("action");

    // Track click
    if (action === "click") {
      const adId = url.searchParams.get("id");
      if (adId) {
        try { await supabase.rpc("increment_ad_clicks", { ad_id: adId }); } catch {}
        // Get target link
        const { data: ad } = await supabase
          .from("ad_campaigns")
          .select("target_link")
          .eq("id", adId)
          .single();
        if (ad?.target_link) {
          return new Response(null, {
            status: 302,
            headers: { ...corsHeaders, Location: ad.target_link },
          });
        }
      }
      return new Response("Not found", { status: 404, headers: corsHeaders });
    }

    // Serve random active ad
    const now = new Date().toISOString();
    const { data: ads } = await supabase
      .from("ad_campaigns")
      .select("id, title, banner_url, target_link")
      .eq("status", "active")
      .gt("expires_at", now);

    if (!ads || ads.length === 0) {
      return new Response(JSON.stringify({ ad: null }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Pick random ad
    const ad = ads[Math.floor(Math.random() * ads.length)];

    // Increment impressions
    try { await supabase.rpc("increment_ad_impressions", { ad_id: ad.id }); } catch {}

    const projectRef = supabaseUrl.replace("https://", "").split(".")[0];
    const clickUrl = `${supabaseUrl}/functions/v1/serve-ad?action=click&id=${ad.id}`;

    // Return ad with watermark
    const html = `
      <div style="position:relative;display:inline-block;max-width:728px;width:100%;font-family:sans-serif;">
        <a href="${clickUrl}" target="_blank" rel="noopener" style="display:block;">
          <img src="${ad.banner_url}" alt="${ad.title}" style="width:100%;height:auto;border-radius:8px;display:block;" />
        </a>
        <div style="position:absolute;bottom:4px;right:4px;background:rgba(0,0,0,0.7);color:#fff;font-size:9px;padding:2px 6px;border-radius:4px;letter-spacing:0.5px;">
          GGD AD NETWORK
        </div>
      </div>
    `;

    // Check if requesting JSON or embed script
    const format = url.searchParams.get("format");
    if (format === "json") {
      return new Response(JSON.stringify({ ad: { ...ad, click_url: clickUrl } }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Return embeddable JS
    const script = `
      (function(){
        var c = document.getElementById('ggd-ad-container') || document.currentScript.parentElement;
        if(c) c.innerHTML = ${JSON.stringify(html)};
      })();
    `;

    return new Response(script, {
      headers: { ...corsHeaders, "Content-Type": "application/javascript" },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
