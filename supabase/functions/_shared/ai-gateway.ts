import { createOpenAICompatible } from "npm:@ai-sdk/openai-compatible@3";

/**
 * Lovable AI Gateway provider for the AI SDK.
 * Never use createOpenAI here — the gateway authenticates on the Lovable-API-Key header.
 */
export function createLovableAiGatewayProvider(apiKey: string) {
  return createOpenAICompatible({
    name: "lovable",
    baseURL: "https://ai.gateway.lovable.dev/v1",
    headers: {
      "Lovable-API-Key": apiKey,
      "X-Lovable-AIG-SDK": "vercel-ai-sdk",
    },
  });
}