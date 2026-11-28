import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const NIGERIAN_NAMES = [
  { name: "Chinedu Okafor", role: "Lagos Entrepreneur" },
  { name: "Aisha Bello", role: "Abuja Boutique Owner" },
  { name: "Tunde Adeyemi", role: "Online Coach, Ibadan" },
  { name: "Ngozi Eze", role: "Affiliate Marketer, PH" },
  { name: "Emeka Obi", role: "Forex Trader, Enugu" },
  { name: "Funke Adebayo", role: "Course Creator, Lagos" },
];

async function genImage(apiKey: string, prompt: string): Promise<string | null> {
  try {
    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image",
        messages: [{ role: "user", content: prompt }],
        modalities: ["image", "text"],
      }),
    });
    if (!res.ok) {
      console.error("Image gen failed:", res.status, await res.text());
      return null;
    }
    const data = await res.json();
    return data?.choices?.[0]?.message?.images?.[0]?.image_url?.url ?? null;
  } catch (e) {
    console.error("genImage error", e);
    return null;
  }
}

async function uploadToBucket(supabase: any, userId: string, dataUrl: string, label: string): Promise<string | null> {
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const path = `${userId}/sales-creatives/${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.png`;
    const { error } = await supabase.storage.from("app-uploads").upload(path, blob, { contentType: "image/png", upsert: true });
    if (error) { console.error("upload err", error); return null; }
    return supabase.storage.from("app-uploads").getPublicUrl(path).data.publicUrl;
  } catch (e) { console.error(e); return null; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) throw new Error("LOVABLE_API_KEY not configured");

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const publicKey = req.headers.get("apikey") || Deno.env.get("SUPABASE_ANON_KEY");
    if (!publicKey) throw new Error("Backend public key is not configured.");
    const userClient = createClient(Deno.env.get("SUPABASE_URL")!, publicKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user } } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
    if (!user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const { productName, description, price } = await req.json();
    if (!productName || !description) {
      return new Response(JSON.stringify({ error: "productName and description required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Charge through the atomic wallet operation, consuming daily allowance first.
    const { error: spendError } = await userClient.rpc("spend_credits", { _amount: 5 });
    if (spendError) {
      const insufficient = spendError.message.toLowerCase().includes("insufficient credits");
      return new Response(JSON.stringify({ error: insufficient ? "Need 5 credits for full creative pack" : "Could not update your credits." }), {
        status: insufficient ? 402 : 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const ctx = `Product: ${productName}. Description: ${description}.`;

    // Generate everything in parallel
    const prompts = {
      hero: `Photorealistic high-converting product hero shot for a sales page. ${ctx} Clean studio lighting, premium feel, social media ready, 16:9, no text overlay.`,
      mockup1: `Lifestyle mockup of someone successfully using/holding the product or its result. ${ctx} Bright, aspirational, real-world setting. No text.`,
      mockup2: `Phone mockup showing the product on a smartphone screen, with a beautiful clean background. ${ctx} High quality 3D render style.`,
      mockup3: `Dashboard / interface mockup on a laptop screen showing the product in use. ${ctx} Modern UI, clean.`,
      proofChat: `Realistic WhatsApp chat screenshot conversation showing a Nigerian customer thanking the seller after buying the product. Green WhatsApp bubbles, mobile style. Conversation about: ${productName}. Looks 100% authentic.`,
      proofPayment: `Realistic mobile banking payment alert notification screenshot from a Nigerian bank (GTB, Access, Opay style) showing money received for ${productName}. Naira amount visible. Looks authentic.`,
      proofReview: `Screenshot of a glowing 5-star customer review/testimonial card on social media about ${productName}. Modern UI, looks like Instagram/Facebook review.`,
    };

    const reviewerPrompts = NIGERIAN_NAMES.slice(0, 4).map((p) =>
      `Photorealistic friendly headshot of a real Nigerian ${p.role.includes("Lagos") || p.role.includes("Abuja") ? "person" : "young adult"}, smiling, professional but warm, well-lit, square portrait, looks 100% real not AI. Person named ${p.name}.`
    );

    const [hero, m1, m2, m3, pc, pp, pr, ...reviewers] = await Promise.all([
      genImage(apiKey, prompts.hero),
      genImage(apiKey, prompts.mockup1),
      genImage(apiKey, prompts.mockup2),
      genImage(apiKey, prompts.mockup3),
      genImage(apiKey, prompts.proofChat),
      genImage(apiKey, prompts.proofPayment),
      genImage(apiKey, prompts.proofReview),
      ...reviewerPrompts.map((p) => genImage(apiKey, p)),
    ]);

    // Upload all (sequential to avoid bucket throttling)
    const heroUrl = hero ? await uploadToBucket(supabase, user.id, hero, "hero") : null;
    const mockups: string[] = [];
    for (const [i, m] of [m1, m2, m3].entries()) {
      if (m) { const u = await uploadToBucket(supabase, user.id, m, `mockup-${i}`); if (u) mockups.push(u); }
    }
    const proofs: string[] = [];
    for (const [i, p] of [pc, pp, pr].entries()) {
      if (p) { const u = await uploadToBucket(supabase, user.id, p, `proof-${i}`); if (u) proofs.push(u); }
    }
    const reviewerCards: any[] = [];
    for (let i = 0; i < reviewers.length; i++) {
      const img = reviewers[i];
      if (!img) continue;
      const url = await uploadToBucket(supabase, user.id, img, `reviewer-${i}`);
      if (url) {
        reviewerCards.push({
          name: NIGERIAN_NAMES[i].name,
          role: NIGERIAN_NAMES[i].role,
          avatar_url: url,
          quote: "",
          source: "ai",
        });
      }
    }

    // Generate quotes for reviewers via text model
    if (reviewerCards.length > 0) {
      const quoteRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: "You write short authentic Nigerian customer testimonial quotes (1-2 sentences, casual tone, mention specific results). Reply ONLY with a JSON array of strings." },
            { role: "user", content: `Write ${reviewerCards.length} different testimonial quotes for: ${productName} - ${description}${price ? `. Price: ${price}` : ""}` },
          ],
        }),
      });
      try {
        const qData = await quoteRes.json();
        const text = qData?.choices?.[0]?.message?.content || "";
        const m = text.match(/\[[\s\S]*\]/);
        const quotes = m ? JSON.parse(m[0]) : [];
        reviewerCards.forEach((r, i) => { r.quote = quotes[i] || `${productName} changed everything for me. Worth every naira!`; });
      } catch { reviewerCards.forEach((r) => { r.quote = `${productName} delivered amazing results. Highly recommended!`; }); }
    }

    return new Response(JSON.stringify({
      hero_image: heroUrl,
      mockup_images: mockups,
      proof_screenshots: proofs,
      reviewer_avatars: reviewerCards,
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e: any) {
    console.error("sales-page-creative error:", e);
    return new Response(JSON.stringify({ error: e?.message || "Failed" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});