import { analyzeStyle } from "../application/analyze-style";
import { createOpenAiStyleAnalysisProvider } from "./openai-style-analysis-adapter";

const styleAnalysisProvider = createOpenAiStyleAnalysisProvider({
  readApiKey: () => process.env.OPENAI_API_KEY,
  readModel: () => process.env.OPENAI_MODEL,
});

export function resolveStyleAnalysis(body: Parameters<typeof analyzeStyle>[0]) {
  return analyzeStyle(body, styleAnalysisProvider);
}
