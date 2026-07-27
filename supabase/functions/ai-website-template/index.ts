// Generates a bespoke website template config for a user's business using
// Lovable AI (Gemini 3). The returned JSON drives the AI template renderer.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SCHEMA = {
  type: "object",
  properties: {
    style_name: { type: "string", description: "Short name of the style, e.g. 'Bold Editorial'" },
    industry: { type: "string" },
    palette: {
      type: "object",
      properties: {
        bg: { type: "string" },
        surface: { type: "string" },
        text: { type: "string" },
        muted: { type: "string" },
        primary: { type: "string" },
        accent: { type: "string" },
      },
      required: ["bg", "surface", "text", "muted", "primary", "accent"],
      additionalProperties: false,
    },
    fonts: {
      type: "object",
      properties: {
        heading: { type: "string", description: "Tailwind font-family class, e.g. 'font-serif' or 'font-sans'" },
        body: { type: "string" },
      },
      required: ["heading", "body"],
      additionalProperties: false,
    },
    hero_style: { type: "string", enum: ["split", "centered", "fullbleed", "minimal"] },
    section_order: {
      type: "array",
      items: { type: "string", enum: ["about", "products", "services", "contact"] },
    },
    animation: { type: "string", enum: ["fade", "slide", "scale", "none"] },
    tagline_prefix: { type: "string", description: "Short pre-headline label" },
    cta_label: { type: "string" },
  },
  required: ["style_name", "palette", "fonts", "hero_style", "section_order", "animation", "cta_label"],
  additionalProperties: false,
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const { business_name, category, tagline, about } = await req.json();
    const key = Deno.env.get("LOVABLE_API_KEY");
    if (!key) throw new Error("LOVABLE_API_KEY not configured");

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are a senior web designer. Design a bespoke, on-brand single-page website theme for the business described. Choose colors, fonts and layout that suit the industry. Return ONLY the tool call." },
          { role: "user", content: `Business: ${business_name}\nIndustry / category: ${category || "general"}\nTagline: ${tagline || "n/a"}\nAbout: ${about || "n/a"}` },
        ],
        tools: [{
          type: "function",
          function: { name: "build_template", description: "Return the template design.", parameters: SCHEMA },
        }],
        tool_choice: { type: "function", function: { name: "build_template" } },
      }),
    });

    if (!resp.ok) {
      const t = await resp.text();
      console.error("AI template error", resp.status, t);
      return new Response(JSON.stringify({ error: resp.status === 429 ? "Rate limited" : resp.status === 402 ? "AI credits exhausted" : "AI failed" }),
        { status: resp.status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const data = await resp.json();
    const call = data.choices?.[0]?.message?.tool_calls?.[0];
    const args = call ? JSON.parse(call.function.arguments) : null;
    if (!args) throw new Error("No template returned");

    return new Response(JSON.stringify({ template: args }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("ai-website-template error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});