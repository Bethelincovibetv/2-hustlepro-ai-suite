import test from "node:test";
import assert from "node:assert/strict";
import { getIcon3DClasses, getToneForRoute, type Icon3DTone } from "./iconThemes";

const ALL_TONES: Icon3DTone[] = [
  "primary",
  "amber",
  "blue",
  "emerald",
  "purple",
  "pink",
  "cyan",
  "orange",
  "indigo",
  "slate",
];

test("getIcon3DClasses returns valid 3D bevel and shadow styles for every tone", () => {
  for (const tone of ALL_TONES) {
    const active = getIcon3DClasses(tone, "sm", true);
    const idle = getIcon3DClasses(tone, "md", false);

    assert.ok(active.container.includes("bg-gradient-to-b"), `${tone} active should use gradient`);
    assert.ok(active.container.includes("shadow-["), `${tone} active should include 3D lip shadow`);
    assert.ok(idle.container.includes("h-10 w-10"), `${tone} md size should be 40px`);
    assert.ok(active.icon.length > 0 && idle.icon.length > 0);
  }
});

test("getToneForRoute maps primary app routes to distinct colorful 3D tones", () => {
  assert.equal(getToneForRoute("/"), "primary");
  assert.equal(getToneForRoute("/ai"), "purple");
  assert.equal(getToneForRoute("/tools"), "amber");
  assert.equal(getToneForRoute("/store"), "pink");
  assert.equal(getToneForRoute("/academy"), "blue");
  assert.equal(getToneForRoute("/tools/invoice"), "emerald");
  assert.equal(getToneForRoute("/unknown-route"), "primary");
});
