import type { BlogDraft } from "./types";
import { FACT_INTEGRITY_BLOCKING_WARNING_PREFIX } from "./content-layout-plan-contract";
import { validFoodReviewFactPlan, validateFoodReviewDraftFacts } from "./food-review";

/** 플랫폼별 렌더링에 앞서 기존 발행 가능 여부를 판정한다. */
export function canExportDraft(draft: BlogDraft): boolean {
  if (draft.contentLayoutPlan) {
    const source = draft.contentLayoutPlan.source;
    const foodReviewScope = source.categoryId === "food" && source.presetId === "restaurant-review";
    const layoutFactPlan = draft.contentLayoutPlan.factPlan;
    const draftFactPlan = draft.factIntegrityPlan;
    if (foodReviewScope) {
      if (!validFoodReviewFactPlan(layoutFactPlan) || !validFoodReviewFactPlan(draftFactPlan)
        || JSON.stringify(layoutFactPlan) !== JSON.stringify(draftFactPlan)) return false;
    } else if (layoutFactPlan !== undefined || draftFactPlan !== undefined) return false;
  }
  if (draft.factIntegrityPlan !== undefined) return validFoodReviewFactPlan(draft.factIntegrityPlan)
    && validateFoodReviewDraftFacts(draft, draft.factIntegrityPlan).length === 0;
  return !draft.warnings.some((warning) => warning.startsWith(FACT_INTEGRITY_BLOCKING_WARNING_PREFIX));
}
