import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const FORMAT_RULES = "Plain text only. No markdown, no asterisks, no hashtags, no bullet symbols. Use short direct sentences a beginner can act on immediately.";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { mode, goal, results } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    let systemPrompt = "";
    let userPrompt = "";
    let tools: any = undefined;
    let toolChoice: any = undefined;

    if (mode === "tasks") {
      systemPrompt = `You are a no-nonsense revenue coach. Every task you assign must move a naira / dollar into the user's account within 24-72 hours. Never suggest research, learning, planning, or brand strategy. Each task must specify: WHO to talk to, WHAT exact message/asset to use, and WHERE to do it. ${FORMAT_RULES}`;
      userPrompt = `Build TODAY's execution plan for this hustler:
Goal: ${goal?.goal_type || "Make money"}
Business / skill: ${goal?.business_type || "general"}
Daily budget: ${goal?.budget ?? 0}
Main platform: ${goal?.preferred_platform || "WhatsApp"}

Return exactly 5 tasks. Sequence them so completing task N makes task N+1 easier:
1. A warm outreach task naming a target audience (e.g. "Message 10 salon owners in your city with this pitch...").
2. A content task that creates one asset the outreach needs.
3. A distribution task (post/list/share) that surfaces the offer publicly.
4. A paid amplification OR follow-up task tied to the day's budget.
5. A close/collect task (send invoice, request testimonial, ask for referral).

Each task's description must contain a concrete script, list of targets, or exact copy the user can paste. Under 60 minutes each. If the task is about getting paid, sending a bill, requesting payment, collecting a deposit or chasing a debt, cta_link MUST be /tools/invoice with cta_label "Create Invoice". cta_link must be one of: /tools/invoice, /tools/email, /tools/proposal, /tools/ad-copy, /tools/captions, /tools/sales-page, /ads/create, /businesses, /community, /store, /my-website.`;
      tools = [{
        type: "function",
        function: {
          name: "set_today_tasks",
          description: "Return 5 daily action tasks",
          parameters: {
            type: "object",
            properties: {
              tasks: {
                type: "array",
                minItems: 5, maxItems: 5,
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    description: { type: "string" },
                    cta_label: { type: "string" },
                    cta_link: { type: "string", description: "Internal app path. One of: /tools/email, /tools/proposal, /tools/ad-copy, /tools/captions, /tools/sales-page, /ads/create, /businesses, /community, /store, /my-website" },
                  },
                  required: ["title", "description", "cta_label", "cta_link"],
                  additionalProperties: false,
                },
              },
            },
            required: ["tasks"],
            additionalProperties: false,
          },
        },
      }];
      toolChoice = { type: "function", function: { name: "set_today_tasks" } };
    } else if (mode === "feedback") {
      systemPrompt = `You are a sharp marketing analyst. Look at the numbers, find the biggest leak, and give 3 punchy insights with a fix for each. ${FORMAT_RULES}`;
      userPrompt = `Today's results:
Goal: ${goal?.goal_type || "n/a"}, business: ${goal?.business_type || "n/a"}, platform: ${goal?.preferred_platform || "n/a"}
Messages sent: ${results?.messages_sent ?? 0}
Replies received: ${results?.replies_received ?? 0}
Sales made: ${results?.sales_made ?? 0}
Revenue: ${results?.revenue ?? 0}

Write 3 numbered insights. For each: one short observation and one concrete next-step fix. Keep total under 180 words.`;
    } else {
      return new Response(JSON.stringify({ error: "invalid mode" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const body: any = {
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    };
    if (tools) { body.tools = tools; body.tool_choice = toolChoice; }

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!resp.ok) {
      if (resp.status === 429) return new Response(JSON.stringify({ error: "Rate limited. Try again shortly." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (resp.status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const t = await resp.text();
      console.error("AI error", resp.status, t);
      return new Response(JSON.stringify({ error: "AI request failed" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const data = await resp.json();
    if (mode === "tasks") {
      const call = data.choices?.[0]?.message?.tool_calls?.[0];
      const args = call ? JSON.parse(call.function.arguments) : { tasks: [] };
      return new Response(JSON.stringify(args), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    } else {
      const content = data.choices?.[0]?.message?.content || "No insights generated.";
      return new Response(JSON.stringify({ insights: content }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
  } catch (e) {
    console.error("execution-engine error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});