import OpenAI from "openai";

/** Run the explicit health probe through the provider SDK. */
export async function probeOpenAIHealth(apiKey: string, model: string): Promise<string> {
  const client = new OpenAI({ apiKey });
  const response = await client.responses.create({
    model,
    input: "Reply with only OK.",
    max_output_tokens: 16,
  });
  return response.output_text;
}
