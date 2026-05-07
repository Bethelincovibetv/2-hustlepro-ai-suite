import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, finalize, profile } = await req.json();
    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) throw new Error("Missing LOVABLE_API_KEY");

    const systemPrompt = finalize
      ? `You are an AI business coach. Given the user's onboarding answers, output ONLY a strict JSON object:
{"summary":"2-sentence assessment of their level and business","level":"beginner|intermediate|advanced","goal_type":"get_clients|sell_product|promote_business|test_idea","business_type":"...","preferred_platform":"WhatsApp|Instagram|TikTok|Facebook|Email","budget":<integer-usd>,"first_actions":["task 1","task 2","task 3"]}
Plain JSON, no markdown. The "first_actions" should be concrete, doable today.`
      : `You are an AI onboarding coach for HustlePro AI. Ask ONE short, friendly question at a time to learn the user. Cover (in order, ~6 questions total):
1) what they want to achieve (clients/sell product/promote business/test idea)
2) their business type or skill
3) experience level (beginner/intermediate/advanced)
4) preferred platform (WhatsApp/Instagram/TikTok/Facebook/Email)
5) monthly budget in USD (number)
6) biggest current challenge.
After enough info, finish with the exact phrase: "ONBOARDING_COMPLETE" on its own line.
Keep replies under 35 words. No markdown, no hashtags.`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          ...(profile ? [{ role: "user", content: `Profile context: ${JSON.stringify(profile)}` }] : []),
          ...(messages || []),
        ],
      }),
    });

    if (!res.ok) {
      const t = await res.text();
      console.error("AI error", res.status, t);
      return new Response(JSON.stringify({ error: t }), { status: res.status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content ?? "";
    return new Response(JSON.stringify({ content }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
