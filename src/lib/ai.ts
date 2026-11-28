import { supabase } from "@/integrations/supabase/client";

type FunctionErrorPayload = {
  error?: unknown;
  message?: unknown;
};

export async function invokeAIFunction<T>(
  functionName: string,
  body: Record<string, unknown>,
): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(functionName, { body });

  if (error) {
    let message = error.message || "AI request failed.";
    const context = (error as { context?: unknown }).context;

    if (context instanceof Response) {
      const payload = await context.clone().json().catch(() => null) as FunctionErrorPayload | null;
      const detail = payload?.error ?? payload?.message;
      if (typeof detail === "string" && detail.trim()) message = detail;
    }

    throw new Error(message);
  }

  if (data === null) throw new Error("AI returned no response.");

  const payload = data as { error?: unknown };
  if (typeof payload.error === "string" && payload.error.trim()) {
    throw new Error(payload.error);
  }

  return data;
}

export async function generateWithAI(toolType: string, userPrompt: string): Promise<string> {
  const data = await invokeAIFunction<{ content?: string }>("generate", { toolType, userPrompt });

  if (typeof data.content !== "string" || !data.content.trim()) {
    throw new Error("AI generation returned empty content");
  }

  return data.content;
}
