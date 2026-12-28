import OpenAI from "openai";
import type { StyleAnalysisProvider } from "../application/analyze-style";

type StyleAnalysisSettings = {
  readApiKey(): string | undefined;
  readModel(): string | undefined;
};

export function createOpenAiStyleAnalysisProvider(settings: StyleAnalysisSettings): StyleAnalysisProvider {
  return async ({ input, useWebSearch }) => {
    const apiKey = settings.readApiKey();
    if (!apiKey) return { kind: "unavailable" };
    const client = new OpenAI({ apiKey });
    const response = await client.responses.create({
      model: settings.readModel() || "gpt-5.6-luna",
      input,
      ...(useWebSearch ? { tools: [{ type: "web_search" } as never] } : {}),
      max_output_tokens: 1400,
    });
    return { kind: "completed", outputText: response.output_text };
  };
}
