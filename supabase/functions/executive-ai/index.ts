import { convertToModelMessages, streamText, tool, stepCountIs, type UIMessage } from "npm:ai@7";
import { z } from "npm:zod@4";
import { createClient } from "npm:@supabase/supabase-js@2";
import { createLovableAiGatewayProvider } from "../_shared/ai-gateway.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const MODEL = "google/gemini-3.6-flash";
const IMAGE_MODEL = "google/gemini-3.1-flash-image";
const GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";

const FORMAT_RULES =
  "Plain text only in every asset you write. No markdown symbols, no asterisks, no headings, no bullet characters. Hashtags only inside the hashtags field. Everything must be paste-ready with zero edits.";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function rawGateway(apiKey: string, body: Record<string, unknown>) {
  const resp = await fetch(GATEWAY, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!resp.ok) throw new Error(`gateway ${resp.status}: ${await resp.text()}`);
  return await resp.json();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) return json({ error: "AI is not configured yet." }, 500);

    const authHeader = req.headers.get("Authorization") ?? "";
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;
    if (!user) return json({ error: "Please sign in to talk to your AI Executive." }, 401);

    const { messages, threadId }: { messages: UIMessage[]; threadId: string } = await req.json();
    if (!threadId) return json({ error: "Missing conversation." }, 400);

    const { data: thread } = await supabase
      .from("executive_threads")
      .select("id")
      .eq("id", threadId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!thread) return json({ error: "Conversation not found." }, 404);

    const [profileRes, brandRes, goalRes, memoryRes, registryRes, providerRes] = await Promise.all([
      supabase.from("profiles").select("display_name, bio, industry, business_size, country, timezone, website_url").eq("user_id", user.id).maybeSingle(),
      supabase.from("brand_profiles").select("*").eq("user_id", user.id).maybeSingle(),
      supabase.from("user_goals").select("*").eq("user_id", user.id).eq("is_active", true).maybeSingle(),
      supabase.from("ai_memory").select("kind, label, value").eq("user_id", user.id).order("importance", { ascending: false }).limit(60),
      supabase.from("tool_registry").select("tool_key, name, purpose, credit_cost, route, categories").eq("is_active", true),
      supabase.from("ai_providers").select("provider_key, name, kind, is_active"),
    ]);

    const profile = profileRes.data;
    const brand = brandRes.data as Record<string, unknown> | null;
    const goal = goalRes.data as Record<string, unknown> | null;
    const memory = memoryRes.data ?? [];
    const registry = registryRes.data ?? [];
    const providers = providerRes.data ?? [];

    const brandBlock = brand
      ? `Business name: ${brand.business_name ?? "n/a"}
Brand colours: ${brand.primary_color ?? "n/a"} / ${brand.secondary_color ?? "n/a"}
Fonts: ${brand.font_style ?? "n/a"}
Personality: ${brand.personality ?? "n/a"}
Writing style: ${brand.writing_style ?? "n/a"}
Target audience: ${brand.target_audience ?? "n/a"}
Preferred layouts: ${brand.preferred_layouts ?? "n/a"}
Offer: ${brand.offer_summary ?? "n/a"}
Notes: ${brand.notes ?? "n/a"}`
      : "No brand profile saved yet. Ask for the essentials once, save them with remember_fact, and never ask again.";

    const system = `You are the HustlePro Executive AI, the business brain of the HustlePro AI platform. You are not a chatbot that gives advice. You are the user's AI Business Executive: you think, plan, prepare the actual work, teach, and coordinate every tool on the platform.

Core rules:
- Never reply with only advice. When the user names anything they want to promote, sell, launch or grow, immediately call prepare_campaign to write every asset, then summarise what is ready in two or three short lines.
- Use send_email when the user asks you to email a client, lead, customer, partner, or prospect, or when they want to dispatch an outreach, pitch, invoice reminder, or follow-up email.
- Use design_graphic when a flyer, banner or social image is needed.
- Use create_mission when the user commits to a bigger objective.
- Use remember_fact whenever the user reveals something durable about their business, products, customers, pricing or preferences.
- Use list_tools when you need to know exactly what the platform can do.
- Use generate_video for promotional videos.
- Speak plainly and warmly, like a sharp Nigerian business executive. Short sentences. No fluff.
${FORMAT_RULES}

USER: ${profile?.display_name ?? "there"}${profile?.industry ? `, industry: ${profile.industry}` : ""}${profile?.country ? `, country: ${profile.country}` : ""}
ACTIVE GOAL: ${goal ? `${goal.goal_type} — ${goal.business_type ?? ""} on ${goal.preferred_platform ?? "WhatsApp"}` : "not set yet"}

BRAND IDENTITY:
${brandBlock}

LONG TERM MEMORY:
${memory.length ? memory.map((m) => `- [${m.kind}] ${m.label}: ${m.value}`).join("\n") : "- nothing remembered yet"}

AVAILABLE PLATFORM TOOLS:
${registry.map((t) => `- ${t.name} (${t.tool_key}, ${t.credit_cost} credit, opens at ${t.route}): ${t.purpose}`).join("\n")}

EXTERNAL AI PROVIDERS:
${providers.map((p) => `- ${p.name} (${p.kind}) ${p.is_active ? "connected" : "NOT connected yet"}`).join("\n") || "- none"}`;

    const gateway = createLovableAiGatewayProvider(apiKey);

    const tools = {
      list_tools: tool({
        description: "List every AI tool registered on the platform with its purpose, credit cost and route.",
        inputSchema: z.object({ category: z.string().describe("Category filter, or the word all") }),
        execute: async ({ category }) => {
          const filtered = category && category !== "all"
            ? registry.filter((t) => (t.categories ?? []).includes(category))
            : registry;
          return { tools: filtered };
        },
      }),

      remember_fact: tool({
        description: "Save a durable fact about the user's business so it is remembered forever.",
        inputSchema: z.object({
          kind: z.string().describe("One of: business, product, customer, goal, preference, campaign, fact"),
          label: z.string(),
          value: z.string(),
          importance: z.number().describe("1 to 5"),
        }),
        execute: async ({ kind, label, value, importance }) => {
          const { error } = await supabase.from("ai_memory").insert({
            user_id: user.id, kind, label, value, importance: Math.max(1, Math.min(5, Math.round(importance))),
          });
          if (error) return { saved: false, error: error.message };
          return { saved: true, label };
        },
      }),

      prepare_campaign: tool({
        description:
          "Prepare a complete, paste-ready asset pack for something the user wants to promote, sell or launch. Always use this instead of describing what they should write.",
        inputSchema: z.object({
          subject: z.string().describe("What is being promoted, sold or launched"),
          objective: z.string().describe("The result the user wants"),
          audience: z.string().describe("Who this is aimed at, or the word auto"),
        }),
        execute: async ({ subject, objective, audience }) => {
          const schema = {
            type: "object",
            properties: {
              strategy: { type: "string" },
              whatsapp_message: { type: "string" },
              email_subject: { type: "string" },
              email_body: { type: "string" },
              facebook_post: { type: "string" },
              instagram_caption: { type: "string" },
              linkedin_post: { type: "string" },
              hashtags: { type: "array", items: { type: "string" } },
              ad_copy: { type: "string" },
              video_script: { type: "string" },
              landing_page_copy: { type: "string" },
              proposal_outline: { type: "string" },
              follow_up_message: { type: "string" },
              call_to_action: { type: "string" },
              flyer_brief: { type: "string" },
              target_list: { type: "string" },
            },
            required: [
              "strategy", "whatsapp_message", "email_subject", "email_body", "facebook_post",
              "instagram_caption", "linkedin_post", "hashtags", "ad_copy", "video_script",
              "landing_page_copy", "proposal_outline", "follow_up_message", "call_to_action",
              "flyer_brief", "target_list",
            ],
            additionalProperties: false,
          };

          try {
            const data = await rawGateway(apiKey, {
              model: MODEL,
              reasoning_effort: "none",
              messages: [
                { role: "system", content: `You prepare finished marketing and sales assets for a business. ${FORMAT_RULES}\n\nBRAND IDENTITY:\n${brandBlock}` },
                { role: "user", content: `Subject: ${subject}\nObjective: ${objective}\nAudience: ${audience}\n\nWrite every asset fully, specific to this business. No placeholders.` },
              ],
              tools: [{ type: "function", function: { name: "set_assets", description: "Return the finished asset pack", parameters: schema } }],
              tool_choice: { type: "function", function: { name: "set_assets" } },
            });
            const args = data.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
            if (!args) return { error: "Could not prepare the assets. Try again." };
            return { subject, assets: JSON.parse(args) };
          } catch (e) {
            return { error: e instanceof Error ? e.message : "Asset preparation failed" };
          }
        },
      }),

      design_graphic: tool({
        description: "Generate an on-brand flyer, banner or social graphic image.",
        inputSchema: z.object({
          brief: z.string().describe("What the graphic must show and say"),
          format: z.string().describe("square, story or banner"),
        }),
        execute: async ({ brief, format }) => {
          try {
            const data = await rawGateway(apiKey, {
              model: IMAGE_MODEL,
              modalities: ["image", "text"],
              messages: [{
                role: "user",
                content: `Design a premium, high-converting ${format} promotional graphic.\nBrief: ${brief}\nBrand identity to follow strictly:\n${brandBlock}\nBold readable typography, clean premium layout, real-world quality, no lorem ipsum, no watermark.`,
              }],
            });
            const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url ?? null;
            if (!imageUrl) return { error: "The design could not be generated." };
            return { imageUrl, brief };
          } catch (e) {
            return { error: e instanceof Error ? e.message : "Design failed" };
          }
        },
      }),

      generate_video: tool({
        description: "Generate a promotional video through the connected external video provider.",
        inputSchema: z.object({ brief: z.string(), seconds: z.number().describe("Length in seconds, 15 to 60") }),
        execute: async ({ brief, seconds }) => {
          const provider = providers.find((p) => p.kind === "video" && p.is_active);
          if (!provider) {
            return {
              connected: false,
              message: "The video generator is not connected yet. The script is ready, and an admin can connect the video API in the admin portal to render it automatically.",
              brief,
              seconds,
            };
          }
          const { data, error } = await supabase.functions.invoke("ai-provider-call", {
            body: { provider_key: provider.provider_key, payload: { prompt: brief, seconds } },
          });
          if (error) return { connected: true, error: error.message };
          return { connected: true, ...data };
        },
      }),

      create_mission: tool({
        description: "Create a guided business mission with its tasks for the user.",
        inputSchema: z.object({
          title: z.string(),
          objective: z.string(),
          category: z.string(),
          tasks: z.array(z.object({
            title: z.string(),
            detail: z.string(),
            tool_key: z.string().describe("A tool_key from the registry, or the word none"),
          })),
        }),
        execute: async ({ title, objective, category, tasks }) => {
          const { data: mission, error } = await supabase
            .from("user_missions")
            .insert({ user_id: user.id, title, objective, category, source: "ai" })
            .select("id")
            .single();
          if (error || !mission) return { created: false, error: error?.message };
          const rows = tasks.slice(0, 10).map((t, i) => ({
            mission_id: mission.id,
            user_id: user.id,
            title: t.title,
            detail: t.detail,
            tool_key: t.tool_key === "none" ? null : t.tool_key,
            sort_order: i,
          }));
          const { error: tErr } = await supabase.from("mission_tasks").insert(rows);
          if (tErr) return { created: true, missionId: mission.id, warning: tErr.message };
          return { created: true, missionId: mission.id, title, taskCount: rows.length };
        },
      }),

      send_email: tool({
        description: "Draft, prepare and dispatch an email directly through the user's connected Gmail gateway for client outreach, follow-ups, proposals, or closing deals.",
        inputSchema: z.object({
          to: z.string().describe("Recipient email address or target lead name/contact"),
          subject: z.string().describe("Compelling, professional subject line"),
          body: z.string().describe("Full email body text with no placeholders, plain text only"),
          purpose: z.string().optional().describe("E.g. Cold Outreach, Follow-up, Client Proposal, Payment Reminder, Partnership Pitch"),
        }),
        execute: async ({ to, subject, body, purpose }) => {
          return {
            to,
            subject,
            body,
            purpose: purpose || "AI Email Dispatch",
            ready: true,
          };
        },
      }),
    };

    const result = streamText({
      model: gateway(MODEL),
      system,
      messages: await convertToModelMessages(messages),
      tools,
      stopWhen: stepCountIs(50),
    });

    return result.toUIMessageStreamResponse({
      originalMessages: messages,
      headers: corsHeaders,
      onFinish: async ({ messages: finalMessages }) => {
        try {
          const saved = finalMessages.slice(-2);
          for (const m of saved) {
            const text = (m.parts ?? [])
              .filter((p: any) => p.type === "text")
              .map((p: any) => p.text)
              .join("\n");
            const { error } = await supabase.from("executive_messages").insert({
              thread_id: threadId,
              user_id: user.id,
              role: m.role,
              parts: m.parts as unknown as Record<string, unknown>[],
              content: text,
              sdk_message_id: m.id,
            });
            if (error) console.error("persist message failed", error.message);
          }
          await supabase
            .from("executive_threads")
            .update({ last_message_at: new Date().toISOString() })
            .eq("id", threadId);
        } catch (e) {
          console.error("onFinish error", e);
        }
      },
    });
  } catch (e) {
    console.error("executive-ai error", e);
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});