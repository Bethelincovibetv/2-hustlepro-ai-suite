import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { brand, goal, platform, style, topic } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const imagePrompt = `Design a high-converting ${platform || "social media"} post graphic in a ${style || "modern, bold"} style.
Brand: ${brand}
Goal: ${goal}
Topic: ${topic}
Square 1:1 ratio. Eye-catching layout, balanced typography, clean composition, premium colors. Include short bold headline text on the design.`;

    const imgRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image",
        messages: [{ role: "user", content: imagePrompt }],
        modalities: ["image", "text"],
      }),
    });

    if (!imgRes.ok) {
      if (imgRes.status === 429) return new Response(JSON.stringify({ error: "Rate limited. Try again soon." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (imgRes.status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const t = await imgRes.text();
      console.error("image gen error", imgRes.status, t);
      return new Response(JSON.stringify({ error: "Image generation failed" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const imgData = await imgRes.json();
    const imageUrl = imgData.choices?.[0]?.message?.images?.[0]?.image_url?.url || null;

    // Generate caption + ranked hashtags
    const copyRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You write social media captions and ranking hashtags. Return JSON only." },
          { role: "user", content: `Write a punchy ${platform || "Instagram"} caption (2-4 short lines, with emojis, no markdown) and 12 ranking hashtags ordered by reach for: brand "${brand}", goal "${goal}", topic "${topic}".` },
        ],
        tools: [{
          type: "function",
          function: {
            name: "post_copy",
            description: "Returns caption and hashtags",
            parameters: {
              type: "object",
              properties: {
                caption: { type: "string" },
                hashtags: { type: "array", items: { type: "string" } },
              },
              required: ["caption", "hashtags"],
              additionalProperties: false,
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "post_copy" } },
      }),
    });

    let caption = "";
    let hashtags: string[] = [];
    if (copyRes.ok) {
      const cd = await copyRes.json();
      const args = cd.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
      if (args) {
        try {
          const parsed = JSON.parse(args);
          caption = parsed.caption || "";
          hashtags = parsed.hashtags || [];
        } catch (e) { console.error("parse caption", e); }
      }
    }

    return new Response(JSON.stringify({ imageUrl, caption, hashtags }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("graphic-design error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});