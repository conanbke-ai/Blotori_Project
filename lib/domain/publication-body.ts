import type { BlogDraft, BlogSection, ImagePlan, TextAlign } from "./types";

/** Remove machine-only image slot tokens without changing the canonical draft. */
function publicationTexts(values: string[]): string[] {
  // A code example may span several paragraphs within the same body section.
  let openFence: { marker: string; indent: string } | undefined;
  return values.map((value) => value.split(/\r?\n/).filter((line) => {
    // Inspect indentation without altering the text that is exported.
    const syntaxLine = line.replace(/^(?: {0,3}(?:[-+*]|\d{1,9}[.)]))?[ \t]*/, (prefix) =>
      [...prefix].reduce((expanded, char) => expanded + (char === "\t" ? " ".repeat(4 - expanded.length % 4) : char), "")
    );
    const prefix = openFence?.indent ?? /^ {0,3}(?:[-+*]|\d{1,9}[.)]) {1,4}(?! )/.exec(syntaxLine)?.[0] ?? "";
    const fence = syntaxLine.startsWith(prefix) ? /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(syntaxLine.slice(prefix.length)) : null;
    if (openFence) {
      if (fence && fence[1][0] === openFence.marker[0] && fence[1].length >= openFence.marker.length && /^[ \t]*$/.test(fence[2])) {
        openFence = undefined;
      }
      return true;
    }
    if (fence && (fence[1][0] === "~" || !fence[2].includes("`"))) {
      openFence = { marker: fence[1], indent: " ".repeat(prefix.length) };
    }
    if (/^\s*(?:IMG[-_](?:HERO|CONTEXT|EXPLAINER|PROCESS|DETAIL|TIP|CAUTION)(?:[-_][A-Z0-9]+)?)\s*$/i.test(line)) return false;
    return !/^\s*IMG-(?:0[1-9]|[1-9]\d+)-(?:HERO|CONTEXT|EXPLAINER|PROCESS|TIP|CAUTION|POSTURE)\s*$/i.test(line);
  }).join("\n").trim());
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
  for (const text of publicationTexts(draft.intro)) result.push({ kind: "paragraph", text, align: draft.presentation?.introAlign });
  for (const section of draft.sections.filter((item) => item.presentation?.visualStyle !== "glossary")) {
    result.push({ kind: "section", section: { ...section, paragraphs: publicationTexts(section.paragraphs).filter(Boolean) } }); addImages(section.id);
  }
  for (const text of publicationTexts(draft.closing)) result.push({ kind: "paragraph", text });
  for (const section of draft.sections.filter((item) => item.presentation?.visualStyle === "glossary")) {
    result.push({ kind: "section", section: { ...section, paragraphs: publicationTexts(section.paragraphs).filter(Boolean) } }); addImages(section.id);
  }
  // Preserve a slot even if an imported draft references a section that no longer exists.
  for (const image of draft.images.filter((item) => !placed.has(item.id))) result.push({ kind: "image", image });
  return result;
}
