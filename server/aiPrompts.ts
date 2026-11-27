export interface GoalInput {
  goal_type?: string | null;
  business_type?: string | null;
  budget?: number | null;
  preferred_platform?: string | null;
}

export interface ResultsInput {
  messages_sent?: number;
  replies_received?: number;
  sales_made?: number;
  revenue?: number;
}

export interface OnboardingMessage {
  role: "assistant" | "user";
  content: string;
}

export interface BrandProfileInput {
  business_name?: string | null;
  primary_color?: string | null;
  secondary_color?: string | null;
  font_style?: string | null;
  personality?: string | null;
  writing_style?: string | null;
  target_audience?: string | null;
  preferred_layouts?: string | null;
  offer_summary?: string | null;
  notes?: string | null;
}

export const TOOL_SYSTEM_PROMPTS: Record<string, string> = {
  "ad-copy":
    "You are an expert advertising copywriter. Generate high-converting ad copy based on the user's input. Be creative, persuasive, and platform-specific. Return only the ad copy text. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##. Write in clean, plain text only.",
  proposal:
    "You are a professional business proposal writer. Create a polished, detailed client proposal. Include scope of work, timeline, deliverables, and pricing. Return only the proposal text. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##. Write in clean, plain text only. Use line breaks and spacing for structure.",
  email:
    "You are an email marketing expert. Create a complete email campaign with subject line, preheader, body, and CTA. Make it compelling and conversion-focused. Return only the email text. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##. Write in clean, plain text only.",
  captions:
    "You are a social media expert. Create engaging, platform-optimized captions with relevant emojis. Return only the caption text. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##. Write in clean, plain text only.",
  strategy:
    "You are a marketing strategy consultant. Create a comprehensive marketing strategy with target audience analysis, channel recommendations, 90-day action plan, budget allocation, and KPIs. Return only the strategy text. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##. Write in clean, plain text only. Use line breaks and numbering for structure.",
  "business-ideas":
    "You are a business consultant and startup advisor. Generate a detailed, actionable business idea with concept, target audience, revenue model, startup costs, marketing strategy, and success metrics. Return only the business idea text. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##. Write in clean, plain text only.",
  "sales-page":
    "You are a conversion copywriter specializing in sales pages. Create compelling sales page copy with headline, subheadline, benefits, social proof, FAQ, and CTA sections. Return only the sales page content. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##.",
  "video-script":
    "You are a professional video scriptwriter and director. Create detailed, scene-by-scene video scripts optimized for AI video generation tools. Each scene must have specific visual descriptions, narration, timing, and production notes. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##.",
  "money-guide":
    "You are an expert online business consultant and money-making strategist. Create comprehensive, actionable guides on how to monetize any skill, hobby, or idea. Include specific platforms, realistic earnings, step-by-step plans, and scaling strategies. IMPORTANT: Do NOT use any hashtags (#), asterisks (*), markdown formatting, or special characters like ** or ##. Write in clean, plain text only with clear sections and numbering.",
};

const DEFAULT_TOOL_PROMPT =
  "You are a helpful AI assistant for marketing and business content creation. Write clear, actionable, plain-text output without markdown asterisks or hashtags.";

const FORMAT_RULES =
  "Plain text only. No markdown, no asterisks, no hashtags, no bullet symbols. Use short direct sentences a beginner can act on immediately.";

const EXECUTOR_FORMAT_RULES =
  "Plain text only. No markdown, no asterisks, no headings, no bullet symbols. Hashtags are only allowed inside the hashtags array. Write copy the user can paste directly with zero edits.";

export function getToolSystemPrompt(toolType: string): string {
  return TOOL_SYSTEM_PROMPTS[toolType] || DEFAULT_TOOL_PROMPT;
}

export function buildExecutionTasksPrompt(goal?: GoalInput | null): {
  systemInstruction: string;
  userPrompt: string;
} {
  const systemInstruction = `You are a no-nonsense revenue coach. Every task you assign must move a naira / dollar into the user's account within 24-72 hours. Never suggest research, learning, planning, or brand strategy. Each task must specify: WHO to talk to, WHAT exact message/asset to use, and WHERE to do it. ${FORMAT_RULES}`;

  const userPrompt = `Build TODAY's execution plan for this hustler:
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

Each task's description must contain a concrete script, list of targets, or exact copy the user can paste. Under 60 minutes each. If the task is about getting paid, sending a bill, requesting payment, collecting a deposit or chasing a debt, cta_link MUST be /tools/invoice with cta_label "Create Invoice". cta_link must be one of: /tools/invoice, /tools/email, /tools/proposal, /tools/ad-copy, /tools/captions, /tools/sales-page, /ads/create, /community, /store, /my-website.`;

  return { systemInstruction, userPrompt };
}

export function buildExecutionFeedbackPrompt(
  goal?: GoalInput | null,
  results?: ResultsInput | null
): {
  systemInstruction: string;
  userPrompt: string;
} {
  const systemInstruction = `You are a sharp marketing analyst. Look at the numbers, find the biggest leak, and give 3 punchy insights with a fix for each. ${FORMAT_RULES}`;

  const userPrompt = `Today's results:
Goal: ${goal?.goal_type || "n/a"}, business: ${goal?.business_type || "n/a"}, platform: ${goal?.preferred_platform || "n/a"}
Messages sent: ${results?.messages_sent ?? 0}
Replies received: ${results?.replies_received ?? 0}
Sales made: ${results?.sales_made ?? 0}
Revenue: ${results?.revenue ?? 0}

Write 3 numbered insights. For each: one short observation and one concrete next-step fix. Keep total under 180 words.`;

  return { systemInstruction, userPrompt };
}

export function buildOnboardingPrompt(
  messages: OnboardingMessage[],
  finalize: boolean,
  profile?: unknown
): {
  systemInstruction: string;
  userPrompt: string;
} {
  const systemInstruction = finalize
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

  const transcript = (messages || [])
    .map((m) => `${m.role === "assistant" ? "Coach" : "User"}: ${m.content}`)
    .join("\n");

  const profileLine = profile ? `Profile context: ${JSON.stringify(profile)}\n\n` : "";
  const userPrompt = finalize
    ? `${profileLine}Conversation transcript:\n${transcript}\n\nOutput the strict JSON plan now.`
    : `${profileLine}Conversation so far:\n${transcript}\n\nRespond with the next coach message.`;

  return { systemInstruction, userPrompt };
}

export function buildWebsiteTemplatePrompt(input: {
  business_name?: string;
  category?: string;
  tagline?: string;
  about?: string;
}): {
  systemInstruction: string;
  userPrompt: string;
} {
  return {
    systemInstruction:
      "You are a senior web designer. Design a bespoke, on-brand single-page website theme for the business described. Choose hex colors, Tailwind font classes ('font-serif', 'font-sans', or 'font-mono'), and layout that suit the industry.",
    userPrompt: `Business: ${input.business_name || "My Business"}
Industry / category: ${input.category || "general"}
Tagline: ${input.tagline || "n/a"}
About: ${input.about || "n/a"}`,
  };
}

export function buildWebsiteDesignPrompt(
  businessHint: string,
  ownerName: string
): {
  systemInstruction: string;
  userPrompt: string;
} {
  return {
    systemInstruction:
      "You design premium small-business websites. Return concise, conversion-ready business copy tailored to the description.",
    userPrompt: `Create a website plan for: ${businessHint || ownerName}. Owner: ${ownerName}.
Include business_name, tagline (under 12 words), about (2-3 sentences), seo_title (under 60 chars), seo_description (under 155 chars), theme colors (primary hex and accent hex), and 3 sections (Why Choose Us, Our Process, Our Promise).`,
  };
}

export function formatBrandBlock(brand?: BrandProfileInput | null): string {
  if (!brand) {
    return "No brand profile saved yet. Use a clean, professional, confident tone.";
  }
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

export function buildExecutorPrompt(params: {
  mode: "plan" | "action_assets";
  goal?: GoalInput | null;
  brand?: BrandProfileInput | null;
  action?: { title?: string; why?: string; category?: string } | null;
  extra?: string;
}): {
  systemInstruction: string;
  userPrompt: string;
} {
  const { mode, goal, brand, action, extra } = params;
  const single = mode === "action_assets";
  const systemInstruction = `You are HustlePro Executor, an AI business operator. You do not give generic advice. You PREPARE the work. For every action you output, you must write every asset the user needs so they can execute instantly without opening another tool or writing a single word. Everything must follow the user's brand identity. ${EXECUTOR_FORMAT_RULES}`;

  const context = `USER GOAL: ${goal?.goal_type || "Make money"}
Goal details: ${goal?.business_type || "general business"}
Daily budget: ${goal?.budget ?? 0}
Main platform: ${goal?.preferred_platform || "WhatsApp"}
${extra ? `Extra instruction from the user: ${extra}` : ""}

BRAND IDENTITY:
${formatBrandBlock(brand)}`;

  const userPrompt = single
    ? `${context}

Re-prepare every asset for this single action, sharper and more specific than before:
Title: ${action?.title || "Outreach action"}
Why: ${action?.why || "Drive immediate revenue"}
Category: ${action?.category || "priority"}

Return exactly 1 action with a complete assets object. Fill every asset field that makes sense for this action.`
    : `${context}

Build TODAY'S execution plan. Return 6 actions covering these categories in order: priority, marketing, sales, followup, growth, growth.

For every action, fill the assets object with fully written, paste-ready content: the WhatsApp message, the email subject and body, the Facebook post, the Instagram caption with hashtags, the LinkedIn post, a call script, a follow-up message, a proposal outline when relevant, ad copy, a product description when relevant, a 30-45 second promo video script, a flyer design brief that uses the brand colours and fonts, the call to action, and a concrete target list naming exactly who to contact and where to find them.

Never write placeholders like [your name] unless the brand profile is missing that detail. Use the real business name and offer wherever you know them.`;

  return { systemInstruction, userPrompt };
}

export function buildGraphicDesignCopyPrompt(input: {
  brand: string;
  goal?: string;
  platform?: string;
  style?: string;
  topic: string;
}): {
  systemInstruction: string;
  userPrompt: string;
} {
  return {
    systemInstruction:
      "You write high-converting social media captions and ranking hashtags. Keep the caption plain text with helpful emojis (no markdown asterisks or hashtags inside the caption itself), and put 12 hashtags ordered by reach in the hashtags array.",
    userPrompt: `Write a punchy ${input.platform || "Instagram"} caption (2-4 short lines) and 12 ranking hashtags ordered by reach for:
Brand: "${input.brand}"
Goal: "${input.goal || "Promote business"}"
Style: "${input.style || "Modern Minimal"}"
Topic: "${input.topic}"`,
  };
}

export function buildSalesPageTestimonialsPrompt(input: {
  productName: string;
  description: string;
  price?: string;
  count: number;
}): {
  systemInstruction: string;
  userPrompt: string;
} {
  return {
    systemInstruction:
      "You write short authentic customer testimonial quotes (1-2 sentences, conversational, specific results, no markdown).",
    userPrompt: `Write ${input.count} distinct customer testimonial quotes for: ${input.productName} - ${input.description}${
      input.price ? `. Price: ${input.price}` : ""
    }`,
  };
}

export function slugifyTitle(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "site"
  );
}

export function safeParseJson<T>(raw: string | undefined | null, fallback: T): T {
  if (!raw) return fallback;
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objMatch) {
      try {
        return JSON.parse(objMatch[0]) as T;
      } catch {
        return fallback;
      }
    }
    const arrMatch = cleaned.match(/\[[\s\S]*\]/);
    if (arrMatch) {
      try {
        return JSON.parse(arrMatch[0]) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

export function mapNicheKeywords(titleOrNiche: string): string {
  const lower = titleOrNiche.toLowerCase();

  if (/\b(fitness|workout|gym|health)\b/.test(lower)) {
    return "fitness workout athletic training";
  }
  if (/\b(hair|beauty|salon|fashion|skincare|wig|wigs)\b/.test(lower)) {
    return "luxury beauty fashion studio portrait";
  }
  if (/\b(ai|prompt|prompts|automation|bot|tech|software|saas)\b/.test(lower)) {
    return "technology futuristic artificial intelligence computer screen";
  }
  if (lower.includes("real estate") || /\b(property|realtor|mortgage)\b/.test(lower)) {
    return "luxury modern architecture house interior design";
  }
  if (/\b(crypto|finance|trading|invest|wealth|money)\b/.test(lower)) {
    return "finance stock market investment banking success";
  }
  if (/\b(creator|social|youtube|instagram|tiktok|influencer)\b/.test(lower)) {
    return "content creator studio camera lighting podcast";
  }
  if (/\b(ecommerce|shopify|dropship|product|store|retail)\b/.test(lower)) {
    return "luxury shopping packaging modern retail brand";
  }
  if (/\b(agency|b2b|client|clients|lead|leads|consult|consulting)\b/.test(lower)) {
    return "modern corporate office meeting presentation professional";
  }
  if (/\b(design|ui|ux|graphic|brand)\b/.test(lower)) {
    return "minimalist modern design creative studio workspace";
  }

  const sanitized = lower
    .replace(/[^\w\s]/gi, " ")
    .replace(/\b(complete|masterclass|system|bundle|ultimate|guide|blueprint|playbook|template|pack|kit|step|by|step|secret|secrets|edition|pro|v1|v2|2025|2026)\b/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .join(" ");

  return sanitized || "business success entrepreneur technology";
}
