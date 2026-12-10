import type { BlogDraft } from "./types";
import { validFoodReviewFactPlan } from "./food-review";
import { validateObservedStylePlanProjection } from "./observed-style";

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function nonempty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
function strings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string");
}
function oneOf(value: unknown, choices: readonly string[]): boolean {
  return typeof value === "string" && choices.includes(value);
}
function optional(value: unknown, check: (value: unknown) => boolean): boolean {
  return value === undefined || check(value);
}
const isString = (value: unknown) => typeof value === "string";
const alignment = (value: unknown) => oneOf(value, ["left", "center"]);

function validStoredContentLayoutPlan(value: unknown, draftFactPlan: unknown): boolean {
  if (!object(value) || !object(value.source)) return false;
  if (validateObservedStylePlanProjection(value.observedStyle, value.source.observedStyle, value.source).length > 0) return false;
  const hasLayoutFactPlan = value.factPlan !== undefined;
  const hasDraftFactPlan = draftFactPlan !== undefined;
  const foodReviewScope = value.source.categoryId === "food" && value.source.presetId === "restaurant-review";
  if (foodReviewScope !== (hasLayoutFactPlan && hasDraftFactPlan)) return false;
  if (!foodReviewScope && (hasLayoutFactPlan || hasDraftFactPlan)) return false;
  if (foodReviewScope && (!validFoodReviewFactPlan(value.factPlan) || !validFoodReviewFactPlan(draftFactPlan)
    || JSON.stringify(value.factPlan) !== JSON.stringify(draftFactPlan))) return false;
  return true;
}

export function isValidStoredDraft(value: unknown): value is BlogDraft {
  if (!object(value) || !isString(value.title) || !isString(value.summary)
    || !strings(value.intro) || !strings(value.closing) || !strings(value.tags) || !strings(value.warnings)
    || !Array.isArray(value.sections) || !Array.isArray(value.images)
    || !optional(value.titleCandidates, strings)
    || !optional(value.factIntegrityPlan, validFoodReviewFactPlan)
    || !optional(value.contentLayoutPlan, (plan) => validStoredContentLayoutPlan(plan, value.factIntegrityPlan))
    || !["titlePurpose", "styleUsed", "structureUsed", "layoutFingerprint"].every((key) => optional(value[key], isString))) return false;
  if (!optional(value.presentation, (p) => object(p) && optional(p.titleAlign, alignment) && optional(p.introAlign, alignment)
    && optional(p.density, (v) => oneOf(v, ["airy", "balanced", "dense"])))) return false;
  const sectionIds = new Set<string>();
  for (const section of value.sections) {
    if (!object(section) || !nonempty(section.id) || sectionIds.has(section.id) || !isString(section.heading) || !strings(section.paragraphs)) return false;
    sectionIds.add(section.id);
    if (!optional(section.presentation, (p) => object(p) && optional(p.headingAlign, alignment) && optional(p.bodyAlign, alignment)
      && optional(p.visualStyle, (v) => oneOf(v, ["standard", "key-point", "callout", "quote", "glossary"]))
      && optional(p.emphasis, (v) => Array.isArray(v) && v.every((e) => object(e) && isString(e.phrase) && oneOf(e.kind, ["bold", "accent", "highlight"]))))) return false;
  }
  const imageIds = new Set<string>();
  for (const image of value.images) {
    if (!object(image) || !nonempty(image.id) || imageIds.has(image.id)
      || !["label", "placement", "size", "prompt"].every((key) => isString(image[key]))
      || !(image.afterSectionId === null || nonempty(image.afterSectionId))
      || !oneOf(image.role, ["HERO", "CONTEXT", "EXPLAINER", "PROCESS", "TIP", "CAUTION"])
      || !oneOf(image.ratio, ["16:9", "4:3", "1:1", "4:5", "3:2"])
      || !optional(image.continuityMode, (v) => oneOf(v, ["independent", "series"]))
      || !optional(image.continuityGroup, (v) => v === null || isString(v))
      || !optional(image.referenceImageId, (v) => v === null || isString(v))
      || !optional(image.subjectProfile, isString)
      || !optional(image.display, (v) => object(v) && typeof v.widthPercent === "number" && [25, 50, 75, 100].includes(v.widthPercent)
        && oneOf(v.align, ["left", "center", "right"]))) return false;
    imageIds.add(image.id);
  }
  return optional(value.knowledgeGrounding, (v) => object(v) && typeof v.enabled === "boolean" && typeof v.used === "boolean"
    && v.provider === "openai-file-search" && strings(v.sourceNames) && typeof v.resultCount === "number" && Number.isFinite(v.resultCount));
}
