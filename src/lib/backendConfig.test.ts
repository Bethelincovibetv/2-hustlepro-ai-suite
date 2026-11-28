import { afterEach, describe, expect, it, vi } from "vitest";
import { isSupabaseConfigured } from "./backendConfig";

afterEach(() => vi.unstubAllEnvs());

describe("managed backend configuration", () => {
  it("accepts the URL and publishable key used by the generated client", () => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://example.invalid");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
    expect(isSupabaseConfigured()).toBe(true);
  });

  it("does not treat the obsolete anon-key variable as a configured client", () => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://example.invalid");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "legacy-public-key");
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("requires a nonempty URL", () => {
    vi.stubEnv("VITE_SUPABASE_URL", " ");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
    expect(isSupabaseConfigured()).toBe(false);
  });
});
