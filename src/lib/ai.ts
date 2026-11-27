export async function generateWithAI(toolType: string, userPrompt: string): Promise<string> {
  const response = await fetch("/api/ai/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ toolType, userPrompt }),
  });

  let data: { content?: string; error?: string } = {};
  try {
    data = await response.json();
  } catch {
    // Non-JSON response handled below
  }

  if (!response.ok || data?.error) {
    const message = data?.error || `AI generation failed (${response.status})`;
    console.error("AI generation error:", message);
    throw new Error(message);
  }

  if (!data?.content) {
    throw new Error("AI generation returned empty content");
  }

  return data.content;
}
