/**
 * Cross-tool prefill bus used by HustlePro Executor.
 * The Executor writes fully prepared content, then opens the matching tool
 * with every field already filled in — no copy and paste.
 */
const KEY = "hustlepro_prefill";

export type PrefillPayload = Record<string, string | undefined>;

export function setPrefill(tool: string, data: PrefillPayload) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ tool, data, ts: Date.now() }));
  } catch {
    /* storage unavailable */
  }
}

/** Reads and clears the pending prefill if it targets this tool. */
export function consumePrefill(tool: string): PrefillPayload | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.tool !== tool) return null;
    sessionStorage.removeItem(KEY);
    return (parsed.data || {}) as PrefillPayload;
  } catch {
    return null;
  }
}