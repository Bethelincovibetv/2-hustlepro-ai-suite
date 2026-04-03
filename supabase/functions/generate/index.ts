import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const toolPrompts: Record<string, string> = {
  "ad-copy": "You are an expert advertising copywriter. Generate high-converting ad copy based on the user's input. Be creative, persuasive, and platform-specific. Return only the ad copy text. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##. Write in clean, plain text only.",
  "proposal": "You are a professional business proposal writer. Create a polished, detailed client proposal. Include scope of work, timeline, deliverables, and pricing. Return only the proposal text. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##. Write in clean, plain text only. Use line breaks and spacing for structure.",
  "email": "You are an email marketing expert. Create a complete email campaign with subject line, preheader, body, and CTA. Make it compelling and conversion-focused. Return only the email text. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##. Write in clean, plain text only.",
  "captions": "You are a social media expert. Create engaging, platform-optimized captions with relevant emojis. Return only the caption text. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##. Write in clean, plain text only.",
  "strategy": "You are a marketing strategy consultant. Create a comprehensive marketing strategy with target audience analysis, channel recommendations, 90-day action plan, budget allocation, and KPIs. Return only the strategy text. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##. Write in clean, plain text only. Use line breaks and numbering for structure.",
  "business-ideas": "You are a business consultant and startup advisor. Generate a detailed, actionable business idea with concept, target audience, revenue model, startup costs, marketing strategy, and success metrics. Return only the business idea text. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##. Write in clean, plain text only.",
  "sales-page": "You are a conversion copywriter specializing in sales pages. Create compelling sales page copy with headline, subheadline, benefits, social proof, FAQ, and CTA sections. Return only the sales page content. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##.",
  "video-script": "You are a professional video scriptwriter and director. Create detailed, scene-by-scene video scripts optimized for AI video generation tools. Each scene must have specific visual descriptions, narration, timing, and production notes. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##.",
  "money-guide": "You are an expert online business consultant and money-making strategist. Create comprehensive, actionable guides on how to monetize any skill, hobby, or idea. Include specific platforms, realistic earnings, step-by-step plans, and scaling strategies. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##. Write in clean, plain text only with clear sections and numbering.",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { toolType, userPrompt } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = toolPrompts[toolType] || "You are a helpful AI assistant for marketing and business content creation.";

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Please try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please try again later." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI generation failed" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "Generation failed. Please try again.";

    return new Response(JSON.stringify({ content }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
