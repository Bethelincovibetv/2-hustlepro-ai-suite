import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const FORMAT_RULES =
  "Plain text only. No markdown, no asterisks, no headings, no bullet symbols. Hashtags are only allowed inside the hashtags array. Write copy the user can paste directly with zero edits.";

const GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";

function brandBlock(brand: any) {
  if (!brand) return "No brand profile saved yet. Use a clean, professional, confident tone.";
  return `Business name: ${brand.business_name || "n/a"}
Brand colors: ${brand.primary_color || "n/a"} / ${brand.secondary_color || "n/a"}
Fonts / typography feel: ${brand.font_style || "n/a"}
Brand personality: ${brand.personality || "n/a"}
Writing style: ${brand.writing_style || "n/a"}
Target audience: ${brand.target_audience || "n/a"}
Preferred layouts: ${brand.preferred_layouts || "n/a"}
Offer summary: ${brand.offer_summary || "n/a"}
Extra brand notes: ${brand.notes || "n/a"}`;
}

const assetProps = {
  whatsapp_message: { type: "string", description: "Ready-to-send WhatsApp message" },
  email_subject: { type: "string" },
  email_body: { type: "string" },
  facebook_post: { type: "string" },
  instagram_caption: { type: "string" },
  linkedin_post: { type: "string" },
  hashtags: { type: "array", items: { type: "string" } },
  call_to_action: { type: "string" },
  call_script: { type: "string", description: "Short phone/voice-note script" },
  follow_up_message: { type: "string" },
  proposal_outline: { type: "string" },
  ad_copy: { type: "string" },
  product_description: { type: "string" },
  video_script: { type: "string", description: "30-45 second promo video script with scenes" },
  flyer_prompt: { type: "string", description: "Visual design brief for the branded flyer" },
  target_list: { type: "string", description: "Exactly who to contact and where to find them" },
};

const actionSchema = {
  type: "object",
  properties: {
    mission: { type: "string", description: "Today's one-line mission" },
    focus: { type: "string", description: "The single metric that matters today" },
    actions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          category: { type: "string", description: "One of: priority, marketing, sales, followup, growth" },
          title: { type: "string" },
          why: { type: "string", description: "One sentence on how this moves the goal" },
          priority: { type: "number" },
          suggested_time: { type: "string", description: "Best time of day to do it" },
          assets: { type: "object", properties: assetProps, additionalProperties: false },
        },
        required: ["category", "title", "why", "priority", "suggested_time", "assets"],
        additionalProperties: false,
      },
    },
  },
  required: ["mission", "focus", "actions"],
  additionalProperties: false,
};

async function callGateway(body: any) {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");
  const resp = await fetch(GATEWAY, {
    method: "POST",
    headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return resp;
}

function errorResponse(status: number, message: string) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { mode, goal, brand, action, extra } = await req.json();

    if (mode === "plan" || mode === "action_assets") {
      const single = mode === "action_assets";
      const systemPrompt = `You are HustlePro Executor, an autonomous AI business employee. You do not give advice. You PREPARE the work. For every action you output, you must write every asset the user needs so they can execute instantly without opening another tool or writing a single word. Everything must follow the user's brand identity. ${FORMAT_RULES}`;

      const context = `USER GOAL: ${goal?.goal_type || "Make money"}
Goal details: ${goal?.business_type || "general business"}
Daily budget: ${goal?.budget ?? 0}
Main platform: ${goal?.preferred_platform || "WhatsApp"}
${extra ? `Extra instruction from the user: ${extra}` : ""}

BRAND IDENTITY:
${brandBlock(brand)}`;

      const userPrompt = single
        ? `${context}

Re-prepare every asset for this single action, sharper and more specific than before:
Title: ${action?.title}
Why: ${action?.why}
Category: ${action?.category}

Return exactly 1 action with a complete assets object. Fill every asset field that makes sense for this action.`
        : `${context}

Build TODAY'S execution plan. Return 6 actions covering these categories in order: priority, marketing, sales, followup, growth, growth.

For every action, fill the assets object with fully written, paste-ready content: the WhatsApp message, the email subject and body, the Facebook post, the Instagram caption with hashtags, the LinkedIn post, a call script, a follow-up message, a proposal outline when relevant, ad copy, a product description when relevant, a 30-45 second promo video script, a flyer design brief that uses the brand colours and fonts, the call to action, and a concrete target list naming exactly who to contact and where to find them.

Never write placeholders like [your name] unless the brand profile is missing that detail. Use the real business name and offer wherever you know them.`;

      const resp = await callGateway({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [{
          type: "function",
          function: {
            name: "set_execution_plan",
            description: "Return today's mission and fully prepared actions",
            parameters: actionSchema,
          },
        }],
        tool_choice: { type: "function", function: { name: "set_execution_plan" } },
      });

      if (!resp.ok) {
        if (resp.status === 429) return errorResponse(429, "Rate limited. Try again shortly.");
        if (resp.status === 402) return errorResponse(402, "AI credits exhausted.");
        console.error("executor AI error", resp.status, await resp.text());
        return errorResponse(500, "AI request failed");
      }

      const data = await resp.json();
      const args = data.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
      if (!args) return errorResponse(500, "AI returned no plan");
      let parsed: any;
      try { parsed = JSON.parse(args); } catch { return errorResponse(500, "AI returned malformed plan"); }
      parsed.actions = Array.isArray(parsed.actions) ? parsed.actions : [];
      return new Response(JSON.stringify(parsed), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (mode === "flyer") {
      const prompt = `Design a premium, high-converting promotional flyer graphic.
Design brief: ${action?.assets?.flyer_prompt || action?.title || "Promotional flyer"}
Headline idea: ${action?.title || ""}
Call to action on the design: ${action?.assets?.call_to_action || "Message us today"}
Brand identity to follow strictly:
${brandBlock(brand)}
Square 1:1 ratio. Use the brand colours as the dominant palette. Bold readable typography, clean premium layout, real-world quality, no lorem ipsum, no watermark.`;

      const resp = await callGateway({
        model: "google/gemini-2.5-flash-image",
        messages: [{ role: "user", content: prompt }],
        modalities: ["image", "text"],
      });

      if (!resp.ok) {
        if (resp.status === 429) return errorResponse(429, "Rate limited. Try again shortly.");
        if (resp.status === 402) return errorResponse(402, "AI credits exhausted.");
        console.error("executor flyer error", resp.status, await resp.text());
        return errorResponse(500, "Flyer generation failed");
      }
      const imgData = await resp.json();
      const imageUrl = imgData.choices?.[0]?.message?.images?.[0]?.image_url?.url || null;
      return new Response(JSON.stringify({ imageUrl }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return errorResponse(400, "invalid mode");
  } catch (e) {
    console.error("hustlepro-executor error", e);
    return errorResponse(500, e instanceof Error ? e.message : "Unknown error");
  }
});