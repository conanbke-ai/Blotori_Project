import type { BlogDraft, BlogSection, ImagePlan, TextAlign } from "./types";

/** Remove machine-only image slot tokens without changing the canonical draft. */
function publicationText(value: string): string {
  return value.split(/\r?\n/).filter((line) =>
    !/^\s*(?:IMG[-_](?:HERO|CONTEXT|EXPLAINER|PROCESS|DETAIL|TIP|CAUTION)(?:[-_][A-Z0-9]+)?)\s*$/i.test(line)
  ).join("\n").trim();
}

export type PublicationBodyPart = { kind: "paragraph"; text: string; align?: TextAlign }
  | { kind: "section"; section: BlogSection }
  | { kind: "image"; image: ImagePlan };

/** Pure projection: platform switching never rewrites the canonical draft or its metadata. */
export function projectPublicationBody(draft: BlogDraft): PublicationBodyPart[] {
  const result: PublicationBodyPart[] = [];
  const placed = new Set<string>();
  const addImages = (sectionId: string | null) => {
    for (const image of draft.images.filter((item) => item.afterSectionId === sectionId)) {
      result.push({ kind: "image", image }); placed.add(image.id);
    }
  };
  addImages(null);
  for (const text of draft.intro) result.push({ kind: "paragraph", text: publicationText(text), align: draft.presentation?.introAlign });
  for (const section of draft.sections.filter((item) => item.presentation?.visualStyle !== "glossary")) {
    result.push({ kind: "section", section: { ...section, paragraphs: section.paragraphs.map(publicationText).filter(Boolean) } }); addImages(section.id);
  }
  for (const text of draft.closing) result.push({ kind: "paragraph", text: publicationText(text) });
  for (const section of draft.sections.filter((item) => item.presentation?.visualStyle === "glossary")) {
    result.push({ kind: "section", section: { ...section, paragraphs: section.paragraphs.map(publicationText).filter(Boolean) } }); addImages(section.id);
  }
  // Preserve a slot even if an imported draft references a section that no longer exists.
  for (const image of draft.images.filter((item) => !placed.has(item.id))) result.push({ kind: "image", image });
  return result;
}
