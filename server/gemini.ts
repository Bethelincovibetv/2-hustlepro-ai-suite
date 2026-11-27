import { GoogleGenAI, Type } from "@google/genai";
import {
  buildExecutionFeedbackPrompt,
  buildExecutionTasksPrompt,
  buildExecutorPrompt,
  buildGraphicDesignCopyPrompt,
  buildOnboardingPrompt,
  buildSalesPageTestimonialsPrompt,
  buildWebsiteDesignPrompt,
  buildWebsiteTemplatePrompt,
  getToolSystemPrompt,
  mapNicheKeywords,
  safeParseJson,
  type BrandProfileInput,
  type GoalInput,
  type OnboardingMessage,
  type ResultsInput,
} from "./aiPrompts.ts";

const TEXT_MODEL = "gemini-4-hydrogen";

const CURATED_PEXELS_URLS = [
  "https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
  "https://images.pexels.com/photos/3184325/pexels-photo-3184325.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
  "https://images.pexels.com/photos/3760067/pexels-photo-3760067.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
  "https://images.pexels.com/photos/3182812/pexels-photo-3182812.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
  "https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
  "https://images.pexels.com/photos/3183197/pexels-photo-3183197.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
];

const CURATED_AVATAR_URLS = [
  "https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=400",
  "https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=400",
  "https://images.pexels.com/photos/2182970/pexels-photo-2182970.jpeg?auto=compress&cs=tinysrgb&w=400",
  "https://images.pexels.com/photos/1181686/pexels-photo-1181686.jpeg?auto=compress&cs=tinysrgb&w=400",
];

const REVIEWERS = [
  { name: "Chinedu Okafor", role: "Lagos Entrepreneur" },
  { name: "Aisha Bello", role: "Abuja Boutique Owner" },
  { name: "Tunde Adeyemi", role: "Online Coach, Ibadan" },
  { name: "Ngozi Eze", role: "Digital Marketer, PH" },
];

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiError(
      500,
      "GEMINI_API_KEY is not configured. Please select or check your API key in Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function normalizeGeminiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;

  const rawMsg = err instanceof Error ? err.message : String(err || "AI request failed");
  const lower = rawMsg.toLowerCase();

  if (lower.includes("permission_denied") || lower.includes("403")) {
    return new ApiError(
      403,
      "Gemini API permission denied. Please verify your API key in Settings > Secrets."
    );
  }
  if (lower.includes("api_key_invalid") || lower.includes("api key not valid") || lower.includes("400")) {
    return new ApiError(
      400,
      "Gemini API key is invalid or request parameters were rejected. Check Settings > Secrets."
    );
  }
  if (lower.includes("resource_exhausted") || lower.includes("429") || lower.includes("quota")) {
    return new ApiError(
      429,
      "AI rate limit or quota reached. Please try again shortly or upgrade your key in Settings > Secrets."
    );
  }
  if (lower.includes("not_found") || lower.includes("404")) {
    return new ApiError(404, `Requested Gemini model was not found: ${rawMsg}`);
  }

  return new ApiError(500, rawMsg || "AI generation failed");
}

async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
      const transient = msg.includes("429") || msg.includes("503") || msg.includes("unavailable") || msg.includes("timeout");
      if (!transient || attempt === retries) {
        throw normalizeGeminiError(err);
      }
      await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
    }
  }
  throw normalizeGeminiError(lastErr);
}

async function searchPexelsImages(
  query: string,
  orientation: "landscape" | "portrait" | "square" = "square",
  perPage = 5
): Promise<string[]> {
  const apiKey = process.env.PEXELS_API_KEY || "BE4PxRfQYfOVpqhhWSFlDCHI9nWVHLRqRj4v7WTjPMjqVVysTr7ks2jr";
  const mapped = mapNicheKeywords(query);
  const params = new URLSearchParams({
    query: mapped,
    per_page: String(perPage),
    orientation,
  });

  try {
    const resp = await fetch(`https://api.pexels.com/v1/search?${params.toString()}`, {
      headers: { Authorization: apiKey },
    });
    if (!resp.ok) return CURATED_PEXELS_URLS.slice(0, perPage);
    const json = (await resp.json()) as {
      photos?: Array<{ src?: { large2x?: string; large?: string; landscape?: string; portrait?: string } }>;
    };
    const urls = (json.photos || [])
      .map((p) => {
        if (orientation === "landscape") return p.src?.landscape || p.src?.large2x || p.src?.large;
        if (orientation === "portrait") return p.src?.portrait || p.src?.large2x || p.src?.large;
        return p.src?.large2x || p.src?.large;
      })
      .filter((u): u is string => Boolean(u));
    return urls.length > 0 ? urls : CURATED_PEXELS_URLS.slice(0, perPage);
  } catch {
    return CURATED_PEXELS_URLS.slice(0, perPage);
  }
}

export async function generateToolCopy(toolType: string, userPrompt: string): Promise<{ content: string }> {
  if (!userPrompt?.trim()) {
    throw new ApiError(400, "Please provide a prompt before generating.");
  }

  const ai = getGeminiClient();
  const systemInstruction = getToolSystemPrompt(toolType || "strategy");

  const content = await withRetry(async () => {
    const response = await ai.models.generateContent({
      model: TEXT_MODEL,
      contents: userPrompt,
      config: {
        systemInstruction,
      },
    });
    const text = response.text?.trim();
    if (!text) throw new Error("Gemini returned an empty response.");
    return text;
  });

  return { content };
}

export async function runExecutionEngine(payload: {
  mode?: string;
  goal?: GoalInput | null;
  results?: ResultsInput | null;
}): Promise<{ tasks?: Array<{ title: string; description: string; cta_label: string; cta_link: string }>; insights?: string }> {
  const ai = getGeminiClient();
  const mode = payload.mode;

  if (mode === "tasks") {
    const { systemInstruction, userPrompt } = buildExecutionTasksPrompt(payload.goal);
    const data = await withRetry(async () => {
      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    cta_label: { type: Type.STRING },
                    cta_link: { type: Type.STRING },
                  },
                  required: ["title", "description", "cta_label", "cta_link"],
                },
              },
            },
            required: ["tasks"],
          },
        },
      });
      const parsed = safeParseJson<{ tasks?: Array<{ title: string; description: string; cta_label: string; cta_link: string }> }>(
        response.text,
        { tasks: [] }
      );
      if (!Array.isArray(parsed.tasks) || parsed.tasks.length === 0) {
        throw new Error("AI did not return daily tasks.");
      }
      return { tasks: parsed.tasks.slice(0, 5) };
    });
    return data;
  }

  if (mode === "feedback") {
    const { systemInstruction, userPrompt } = buildExecutionFeedbackPrompt(payload.goal, payload.results);
    const insights = await withRetry(async () => {
      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: userPrompt,
        config: { systemInstruction },
      });
      const text = response.text?.trim();
      if (!text) throw new Error("AI did not return coaching feedback.");
      return text;
    });
    return { insights };
  }

  throw new ApiError(400, "Invalid execution-engine mode. Expected 'tasks' or 'feedback'.");
}

export async function runOnboardingTurn(payload: {
  messages?: OnboardingMessage[];
  finalize?: boolean;
  profile?: unknown;
}): Promise<{ content: string }> {
  const ai = getGeminiClient();
  const finalize = Boolean(payload.finalize);
  const { systemInstruction, userPrompt } = buildOnboardingPrompt(
    payload.messages || [],
    finalize,
    payload.profile
  );

  const content = await withRetry(async () => {
    const response = await ai.models.generateContent({
      model: TEXT_MODEL,
      contents: userPrompt,
      config: finalize
        ? {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING },
                level: { type: Type.STRING },
                goal_type: { type: Type.STRING },
                business_type: { type: Type.STRING },
                preferred_platform: { type: Type.STRING },
                budget: { type: Type.INTEGER },
                first_actions: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                "summary",
                "level",
                "goal_type",
                "business_type",
                "preferred_platform",
                "budget",
                "first_actions",
              ],
            },
          }
        : { systemInstruction },
    });
    const text = response.text?.trim();
    if (!text) throw new Error("Onboarding AI returned an empty reply.");
    return text;
  });

  return { content };
}

export async function generateWebsiteTemplateConfig(input: {
  business_name?: string;
  category?: string;
  tagline?: string;
  about?: string;
}): Promise<{ template: Record<string, unknown> }> {
  const ai = getGeminiClient();
  const { systemInstruction, userPrompt } = buildWebsiteTemplatePrompt(input);

  const template = await withRetry(async () => {
    const response = await ai.models.generateContent({
      model: TEXT_MODEL,
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            style_name: { type: Type.STRING },
            industry: { type: Type.STRING },
            palette: {
              type: Type.OBJECT,
              properties: {
                bg: { type: Type.STRING },
                surface: { type: Type.STRING },
                text: { type: Type.STRING },
                muted: { type: Type.STRING },
                primary: { type: Type.STRING },
                accent: { type: Type.STRING },
              },
              required: ["bg", "surface", "text", "muted", "primary", "accent"],
            },
            fonts: {
              type: Type.OBJECT,
              properties: {
                heading: { type: Type.STRING },
                body: { type: Type.STRING },
              },
              required: ["heading", "body"],
            },
            hero_style: { type: Type.STRING },
            section_order: { type: Type.ARRAY, items: { type: Type.STRING } },
            animation: { type: Type.STRING },
            tagline_prefix: { type: Type.STRING },
            cta_label: { type: Type.STRING },
          },
          required: ["style_name", "palette", "fonts", "hero_style", "section_order", "animation", "cta_label"],
        },
      },
    });
    const parsed = safeParseJson<Record<string, unknown> | null>(response.text, null);
    if (!parsed || !parsed.style_name) {
      throw new Error("AI did not return a valid website template.");
    }
    return parsed;
  });

  return { template };
}

export async function generateWebsitePlan(input: {
  businessHint?: string;
  ownerName?: string;
}): Promise<{
  plan: {
    business_name: string;
    tagline: string;
    about: string;
    seo_title: string;
    seo_description: string;
    theme: { primary: string; accent: string };
    sections: Array<{ title: string; body: string }>;
  };
  heroImageUrl: string;
}> {
  const ai = getGeminiClient();
  const businessHint = input.businessHint?.trim() || "";
  const ownerName = input.ownerName?.trim() || "My Business";
  const { systemInstruction, userPrompt } = buildWebsiteDesignPrompt(businessHint, ownerName);

  const [plan, photos] = await Promise.all([
    withRetry(async () => {
      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              business_name: { type: Type.STRING },
              tagline: { type: Type.STRING },
              about: { type: Type.STRING },
              seo_title: { type: Type.STRING },
              seo_description: { type: Type.STRING },
              theme: {
                type: Type.OBJECT,
                properties: {
                  primary: { type: Type.STRING },
                  accent: { type: Type.STRING },
                },
                required: ["primary", "accent"],
              },
              sections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    body: { type: Type.STRING },
                  },
                  required: ["title", "body"],
                },
              },
            },
            required: ["business_name", "tagline", "about", "seo_title", "seo_description", "theme", "sections"],
          },
        },
      });
      const parsed = safeParseJson<any>(response.text, null);
      if (!parsed || !parsed.business_name) {
        throw new Error("AI did not return a website design plan.");
      }
      return parsed;
    }),
    searchPexelsImages(businessHint || ownerName, "landscape", 2),
  ]);

  return {
    plan,
    heroImageUrl: photos[0] || CURATED_PEXELS_URLS[0],
  };
}

export async function runExecutorEngine(payload: {
  mode?: string;
  goal?: GoalInput | null;
  brand?: BrandProfileInput | null;
  action?: { title?: string; why?: string; category?: string; assets?: { flyer_prompt?: string; call_to_action?: string } } | null;
  extra?: string;
}): Promise<{ mission?: string; focus?: string; actions?: unknown[]; imageUrl?: string }> {
  const mode = payload.mode;

  if (mode === "flyer") {
    const query =
      payload.action?.assets?.flyer_prompt ||
      payload.action?.title ||
      payload.brand?.offer_summary ||
      payload.brand?.business_name ||
      "business launch promotion";
    const photos = await searchPexelsImages(query, "square", 2);
    return { imageUrl: photos[0] || CURATED_PEXELS_URLS[0] };
  }

  if (mode !== "plan" && mode !== "action_assets") {
    throw new ApiError(400, "Invalid executor mode.");
  }

  const ai = getGeminiClient();
  const { systemInstruction, userPrompt } = buildExecutorPrompt({
    mode,
    goal: payload.goal,
    brand: payload.brand,
    action: payload.action,
    extra: payload.extra,
  });

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: TEXT_MODEL,
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            mission: { type: Type.STRING },
            focus: { type: Type.STRING },
            actions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  title: { type: Type.STRING },
                  why: { type: Type.STRING },
                  priority: { type: Type.NUMBER },
                  suggested_time: { type: Type.STRING },
                  assets: {
                    type: Type.OBJECT,
                    properties: {
                      whatsapp_message: { type: Type.STRING },
                      email_subject: { type: Type.STRING },
                      email_body: { type: Type.STRING },
                      facebook_post: { type: Type.STRING },
                      instagram_caption: { type: Type.STRING },
                      linkedin_post: { type: Type.STRING },
                      hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                      call_to_action: { type: Type.STRING },
                      call_script: { type: Type.STRING },
                      follow_up_message: { type: Type.STRING },
                      proposal_outline: { type: Type.STRING },
                      ad_copy: { type: Type.STRING },
                      product_description: { type: Type.STRING },
                      video_script: { type: Type.STRING },
                      flyer_prompt: { type: Type.STRING },
                      target_list: { type: Type.STRING },
                    },
                  },
                },
                required: ["category", "title", "why", "priority", "suggested_time", "assets"],
              },
            },
          },
          required: ["mission", "focus", "actions"],
        },
      },
    });
    const parsed = safeParseJson<{ mission?: string; focus?: string; actions?: unknown[] } | null>(response.text, null);
    if (!parsed || !Array.isArray(parsed.actions) || parsed.actions.length === 0) {
      throw new Error("AI did not return executor actions.");
    }
    return parsed;
  });
}

export async function generateGraphicDesignPost(input: {
  brand?: string;
  goal?: string;
  platform?: string;
  style?: string;
  topic?: string;
}): Promise<{ imageUrl: string; caption: string; hashtags: string[] }> {
  const brand = input.brand?.trim() || "";
  const topic = input.topic?.trim() || "";
  if (!brand || !topic) {
    throw new ApiError(400, "Brand and topic are required.");
  }

  const ai = getGeminiClient();
  const { systemInstruction, userPrompt } = buildGraphicDesignCopyPrompt({
    brand,
    goal: input.goal,
    platform: input.platform,
    style: input.style,
    topic,
  });

  const [copyResult, photos] = await Promise.all([
    withRetry(async () => {
      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              caption: { type: Type.STRING },
              hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["caption", "hashtags"],
          },
        },
      });
      const parsed = safeParseJson<{ caption?: string; hashtags?: string[] } | null>(response.text, null);
      if (!parsed?.caption) {
        throw new Error("AI did not return a social post caption.");
      }
      return {
        caption: parsed.caption,
        hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags : [],
      };
    }),
    searchPexelsImages(`${brand} ${topic}`, "square", 3),
  ]);

  return {
    imageUrl: photos[0] || CURATED_PEXELS_URLS[0],
    caption: copyResult.caption,
    hashtags: copyResult.hashtags,
  };
}

export async function generateSalesPageCreativePack(input: {
  productName?: string;
  description?: string;
  price?: string;
}): Promise<{
  hero_image: string;
  mockup_images: string[];
  proof_screenshots: string[];
  reviewer_avatars: Array<{
    name: string;
    role: string;
    avatar_url: string;
    quote: string;
    source: string;
  }>;
}> {
  const productName = input.productName?.trim() || "";
  const description = input.description?.trim() || "";
  if (!productName || !description) {
    throw new ApiError(400, "Product name and description are required.");
  }

  const ai = getGeminiClient();
  const { systemInstruction, userPrompt } = buildSalesPageTestimonialsPrompt({
    productName,
    description,
    price: input.price,
    count: REVIEWERS.length,
  });

  const [quotes, heroPhotos, workspacePhotos] = await Promise.all([
    withRetry(async () => {
      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              quotes: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["quotes"],
          },
        },
      });
      const parsed = safeParseJson<{ quotes?: string[] }>(response.text, { quotes: [] });
      if (!Array.isArray(parsed.quotes) || parsed.quotes.length === 0) {
        throw new Error("AI did not return reviewer quotes.");
      }
      return parsed.quotes;
    }),
    searchPexelsImages(`${productName} ${description}`, "landscape", 4),
    searchPexelsImages("laptop dashboard analytics entrepreneur workspace", "landscape", 4),
  ]);

  const hero_image = heroPhotos[0] || CURATED_PEXELS_URLS[0];
  const mockup_images = [
    heroPhotos[1] || workspacePhotos[0] || CURATED_PEXELS_URLS[1],
    workspacePhotos[1] || CURATED_PEXELS_URLS[2],
    heroPhotos[2] || CURATED_PEXELS_URLS[3],
  ].filter(Boolean);
  const proof_screenshots = [
    workspacePhotos[2] || CURATED_PEXELS_URLS[4],
    workspacePhotos[3] || CURATED_PEXELS_URLS[5],
  ].filter(Boolean);

  const reviewer_avatars = REVIEWERS.map((r, i) => ({
    name: r.name,
    role: r.role,
    avatar_url: CURATED_AVATAR_URLS[i % CURATED_AVATAR_URLS.length],
    quote: quotes[i] || quotes[0],
    source: "ai",
  }));

  return {
    hero_image,
    mockup_images,
    proof_screenshots,
    reviewer_avatars,
  };
}
