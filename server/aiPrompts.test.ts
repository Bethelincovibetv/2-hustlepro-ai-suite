import test from "node:test";
import assert from "node:assert/strict";
import {
  getToolSystemPrompt,
  buildExecutionTasksPrompt,
  buildExecutionFeedbackPrompt,
  buildOnboardingPrompt,
  buildExecutorPrompt,
  slugifyTitle,
  safeParseJson,
  mapNicheKeywords,
} from "./aiPrompts.ts";

test("getToolSystemPrompt returns tool-specific prompt and safe fallback", () => {
  const adCopyPrompt = getToolSystemPrompt("ad-copy");
  assert.match(adCopyPrompt, /advertising copywriter/i);
  assert.match(adCopyPrompt, /Do NOT use any hashtags/i);

  const fallbackPrompt = getToolSystemPrompt("unknown-tool");
  assert.match(fallbackPrompt, /marketing and business content creation/i);
});

test("buildExecutionTasksPrompt embeds goal details and 5-task sequence", () => {
  const { systemInstruction, userPrompt } = buildExecutionTasksPrompt({
    goal_type: "get_clients",
    business_type: "Web design agency",
    budget: 25,
    preferred_platform: "LinkedIn",
  });

  assert.match(systemInstruction, /revenue coach/i);
  assert.match(userPrompt, /Web design agency/);
  assert.match(userPrompt, /LinkedIn/);
  assert.match(userPrompt, /Return exactly 5 tasks/);
});

test("buildExecutionFeedbackPrompt includes metric numbers", () => {
  const { userPrompt } = buildExecutionFeedbackPrompt(
    { goal_type: "sell_product", preferred_platform: "WhatsApp" },
    { messages_sent: 18, replies_received: 6, sales_made: 2, revenue: 120 }
  );
  assert.match(userPrompt, /Messages sent: 18/);
  assert.match(userPrompt, /Replies received: 6/);
  assert.match(userPrompt, /Revenue: 120/);
});

test("buildOnboardingPrompt handles chat vs finalize modes", () => {
  const chat = buildOnboardingPrompt([{ role: "user", content: "I want more clients" }], false);
  assert.match(chat.systemInstruction, /ONBOARDING_COMPLETE/);
  assert.match(chat.userPrompt, /I want more clients/);

  const finalized = buildOnboardingPrompt([{ role: "user", content: "Coaching" }], true);
  assert.match(finalized.systemInstruction, /strict JSON object/i);
  assert.match(finalized.userPrompt, /strict JSON plan/i);
});

test("buildExecutorPrompt handles single action refresh vs full 6-action plan", () => {
  const plan = buildExecutorPrompt({
    mode: "plan",
    goal: { goal_type: "promote_business", business_type: "Skincare brand" },
    brand: { business_name: "GlowCo", primary_color: "#DC2626" },
  });
  assert.match(plan.userPrompt, /Return 6 actions/);
  assert.match(plan.userPrompt, /GlowCo/);

  const single = buildExecutorPrompt({
    mode: "action_assets",
    action: { title: "Send VIP follow-up", category: "followup" },
  });
  assert.match(single.userPrompt, /Return exactly 1 action/);
  assert.match(single.userPrompt, /Send VIP follow-up/);
});

test("safeParseJson strips markdown fences and recovers embedded JSON", () => {
  const parsed = safeParseJson('```json\n{"ok":true,"count":3}\n```', { ok: false, count: 0 });
  assert.deepEqual(parsed, { ok: true, count: 3 });

  const noisy = safeParseJson('Here is the result:\n["a", "b"]', [] as string[]);
  assert.deepEqual(noisy, ["a", "b"]);

  const invalid = safeParseJson("not json", { fallback: 1 });
  assert.deepEqual(invalid, { fallback: 1 });
});

test("slugifyTitle and mapNicheKeywords normalize strings cleanly", () => {
  assert.equal(slugifyTitle("Luxe Hair & Studio 2026!"), "luxe-hair-studio-2026");
  assert.equal(slugifyTitle("   "), "site");
  assert.match(mapNicheKeywords("Luxe Hair wigs for working women"), /beauty|fashion/);
  assert.match(mapNicheKeywords("7-Figure AI Automation Blueprint"), /artificial intelligence/);
});
