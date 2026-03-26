import { supabase } from "@/integrations/supabase/client";

export async function generateWithAI(toolType: string, userPrompt: string): Promise<string> {
  const { data, error } = await supabase.functions.invoke("generate", {
    body: { toolType, userPrompt },
  });

  if (error) {
    console.error("AI generation error:", error);
    throw new Error(error.message || "AI generation failed");
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return data.content;
}
