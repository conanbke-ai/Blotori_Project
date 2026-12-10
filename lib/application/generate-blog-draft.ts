import { buildContentLayoutPlan } from "../domain/content-layout-plan";
import type { BlogDraft, GenerateRequest } from "../domain/types";
import type { ContentGenerationPort, GenerationMode } from "./content-generation-port";
import { applyContentLayoutPlanToGeneratedDraft } from "./finalize-generated-draft";

export type { GenerationMode } from "./content-generation-port";
export { applyContentLayoutPlanToGeneratedDraft } from "./finalize-generated-draft";

export interface GenerateBlogDraftResult {
  draft: BlogDraft;
  mode: GenerationMode;
}

export async function generateBlogDraft(
  input: GenerateRequest,
  provider: ContentGenerationPort,
): Promise<GenerateBlogDraftResult> {
  const { plan, generationInput, warnings } = buildContentLayoutPlan(input);
  const generated = await provider.generate(generationInput, plan);
  return {
    draft: applyContentLayoutPlanToGeneratedDraft(generated, input.imageCount, plan, warnings, generationInput),
    mode: provider.mode,
  };
}
