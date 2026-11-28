import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "site";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace("Bearer ", "");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey);
    const publicKey = req.headers.get("apikey") || Deno.env.get("SUPABASE_ANON_KEY");
    if (!publicKey) throw new Error("Backend public key is not configured.");
    const userClient = createClient(supabaseUrl, publicKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userRes } = await admin.auth.getUser(token);
    const user = userRes?.user;
    if (!user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const body = await req.json().catch(() => ({}));
    const businessHint = body?.businessHint || "";

    const { data: profile } = await admin.from("profiles").select("display_name, onboarding_data").eq("user_id", user.id).single();
    const onboarding = (profile?.onboarding_data as any) || {};
    const displayName = profile?.display_name || user.email?.split("@")[0] || "My Business";
    const businessDesc = businessHint || onboarding.businessType || onboarding.description || displayName;

    // Generate site copy via Lovable AI
    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "You design premium small-business websites. Output ONLY valid JSON. No markdown." },
          { role: "user", content: `Create a website plan for: ${businessDesc}. Owner: ${displayName}. Return JSON with keys: business_name, tagline (under 12 words), about (2-3 sentences), seo_title (under 60 chars), seo_description (under 155 chars), theme: { primary (hex), accent (hex) }, sections (array of {title, body}, 3 items: Why Choose Us, Our Process, Our Promise).` },
        ],
      }),
    });
    if (!aiRes.ok) {
      const t = await aiRes.text();
      return new Response(JSON.stringify({ error: "AI failed", detail: t }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const aiJson = await aiRes.json();
    let plan: any = {};
    try {
      const raw = aiJson.choices?.[0]?.message?.content || "{}";
      const cleaned = raw.replace(/```json|```/g, "").trim();
      plan = JSON.parse(cleaned);
    } catch { plan = {}; }

    // Generate hero image
    let heroUrl: string | null = null;
    try {
      const imgRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-image",
          messages: [{ role: "user", content: `Premium website hero image, 16:9, modern, clean, branded, for: ${businessDesc}. No text overlays.` }],
          modalities: ["image", "text"],
        }),
      });
      const ij = await imgRes.json();
      const dataUrl = ij.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      if (dataUrl?.startsWith("data:image")) {
        const base64 = dataUrl.split(",")[1];
        const bin = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        const path = `websites/${user.id}/hero-${Date.now()}.png`;
        const up = await admin.storage.from("app-uploads").upload(path, bin, { contentType: "image/png", upsert: true });
        if (!up.error) {
          const { data: pub } = admin.storage.from("app-uploads").getPublicUrl(path);
          heroUrl = pub.publicUrl;
        }
      }
    } catch (e) { console.error("hero img", e); }

    // Spend five credits atomically, using the signed-in user's wallet.
    const { error: spendError } = await userClient.rpc("spend_credits", { _amount: 5 });
    if (spendError) {
      const insufficient = spendError.message.toLowerCase().includes("insufficient credits");
      return new Response(JSON.stringify({ error: insufficient ? "Not enough credits." : "Could not update your credits." }), {
        status: insufficient ? 402 : 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Upsert site
    const { data: existing } = await admin.from("user_websites").select("id, slug").eq("user_id", user.id).maybeSingle();
    let slug = existing?.slug;
    if (!slug) {
      const base = slugify(plan.business_name || displayName);
      slug = base;
      let n = 0;
      while (true) {
        const { data: clash } = await admin.from("user_websites").select("id").eq("slug", slug).maybeSingle();
        if (!clash) break;
        n++; slug = `${base}-${n}`;
      }
    }

    const payload: any = {
      user_id: user.id,
      slug,
      business_name: plan.business_name || displayName,
      tagline: plan.tagline || "",
      about: plan.about || "",
      seo_title: plan.seo_title || plan.business_name || displayName,
      seo_description: plan.seo_description || plan.tagline || "",
      theme: { primary: plan.theme?.primary || "#DC2626", accent: plan.theme?.accent || "#F59E0B", font: "Inter" },
      sections: Array.isArray(plan.sections) ? plan.sections : [],
      is_published: true,
    };
    if (heroUrl) payload.hero_image_url = heroUrl;

    if (existing) {
      await admin.from("user_websites").update(payload).eq("id", existing.id);
    } else {
      await admin.from("user_websites").insert(payload);
    }

    return new Response(JSON.stringify({ ok: true, slug }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("website-design", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});