import type { BlogDraft, BlogSection, ImagePlan, PlatformId, TextAlign, TextEmphasis } from "../domain/types";
import type { PublicationBodyPart } from "../domain/publication-body";

export type EmbeddedImageMime = "image/png" | "image/jpeg" | "image/webp";
export interface EmbeddedImage {
  imageId: string;
  src: string;
  mimeType: EmbeddedImageMime;
  byteLength: number;
}

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}
function alignStyle(align?: TextAlign) { return align === "center" ? "text-align:center;" : "text-align:left;"; }

/** Match against source text, never against already generated HTML or attributes. */
function applyHtmlEmphasis(text: string, emphasis: TextEmphasis[] = []) {
  const valid = emphasis.filter((item) => item.phrase && ["bold", "accent", "highlight"].includes(item.kind));
  let cursor = 0;
  let html = "";
  while (cursor < text.length) {
    const match = valid.map((item) => ({ item, start: text.indexOf(item.phrase, cursor) }))
      .filter(({ start }) => start >= 0)
      .sort((a, b) => a.start - b.start || b.item.phrase.length - a.item.phrase.length)[0];
    if (!match) return html + escapeHtml(text.slice(cursor));
    html += escapeHtml(text.slice(cursor, match.start));
    const style = match.item.kind === "accent" ? "font-weight:700;color:#2D8FA0;"
      : match.item.kind === "highlight" ? "background-color:#FFF0A8;font-weight:700;" : "font-weight:700;";
    html += `<span style="${style}">${escapeHtml(match.item.phrase)}</span>`;
    cursor = match.start + match.item.phrase.length;
  }
  return html;
}

const paragraphStyle = "font-size:16px;line-height:1.9;color:#3d4653;margin:0 0 18px;";
function richSection(section: BlogSection, naver: boolean) {
  const presentation = section.presentation;
  const glossary = presentation?.visualStyle === "glossary";
  const headingStyle = `${alignStyle(presentation?.headingAlign)}font-size:${glossary ? 12 : 20}px;font-weight:700;line-height:1.6;margin:0 0 16px;color:${glossary ? "#7b8794" : "#29313b"};`;
  // Naver receives simple paragraph/span styles. It does not receive app-specific card CSS.
  const heading = naver ? `<p style="${headingStyle}"><strong>${escapeHtml(section.heading)}</strong></p>`
    : `<h2 style="${headingStyle}">${escapeHtml(section.heading)}</h2>`;
  const paragraphs = section.paragraphs.filter(Boolean).map((text) => `<p style="${paragraphStyle}${alignStyle(presentation?.bodyAlign)}${glossary ? "font-size:11px;color:#7b8794;" : ""}">${applyHtmlEmphasis(text, presentation?.emphasis)}</p>`).join("\n");
  if (naver) {
    // Conservative inline formatting: no app CSS dependency. Actual SmartEditor
    // paste fidelity still requires real-editor acceptance testing.
    const treatments: Record<string, string> = {
      "key-point": "background-color:#edf8f7;border-left:3px solid #62aab0;padding:14px 16px;",
      callout: "background-color:#fff7ed;border-left:3px solid #c29b65;padding:14px 16px;",
      quote: "border-top:1px solid #d8e0e2;border-bottom:1px solid #d8e0e2;padding:14px 10px;",
    };
    const decoration = treatments[presentation?.visualStyle ?? ""];
    if (!decoration) return `${heading}\n${paragraphs}`;
    // Keep heading and text as editable paragraphs instead of a nonportable div/card.
    const accentedHeading = `<p style="${headingStyle}${decoration}"><strong>${escapeHtml(section.heading)}</strong></p>`;
    return `${accentedHeading}\n${paragraphs}`;
  }
  const styles: Record<string, string> = {
    "key-point": "padding:20px;background-color:#f0fafb;border:1px solid #cfe8ec;",
    callout: "padding:20px;background-color:#fff7f3;border-left:4px solid #c9ad7d;",
    quote: "padding:20px;border-top:1px solid #e7eaed;border-bottom:1px solid #e7eaed;",
    glossary: "border-top:1px solid #e7eaed;padding-top:14px;",
  };
  return `<section style="margin:28px 0;${styles[presentation?.visualStyle ?? ""] ?? ""}">${heading}\n${paragraphs}</section>`;
}
const embeddedSourcePattern = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]*={0,2}$/;
function richImage(image: ImagePlan, embedded?: EmbeddedImage) {
  if (!embedded || embedded.imageId !== image.id || embedded.byteLength <= 0
    || !["image/png", "image/jpeg", "image/webp"].includes(embedded.mimeType)
    || !embedded.src.startsWith(`data:${embedded.mimeType};base64,`)
    || !embeddedSourcePattern.test(embedded.src)) return "";
  const width = [25, 50, 75, 100].includes(image.display?.widthPercent ?? 100) ? image.display?.widthPercent ?? 100 : 100;
  const align = ["left", "center", "right"].includes(image.display?.align ?? "center") ? image.display?.align ?? "center" : "center";
  const alt = image.label.trim() || "본문 이미지";
  return `<p style="margin:24px 0;text-align:${align};"><img src="${escapeHtml(embedded.src)}" alt="${escapeHtml(alt)}" style="display:inline-block;width:${width}%;max-width:100%;height:auto;vertical-align:middle;" /></p>`;
}
export function buildRichHtml(parts: PublicationBodyPart[], draft: BlogDraft, platformId: PlatformId, naver: boolean, embeddedImages: readonly EmbeddedImage[]) {
  const embeddedById = new Map(embeddedImages.map((image) => [image.imageId, image]));
  const body = parts.map((part) => {
    if (part.kind === "section") return richSection(part.section, naver);
    if (part.kind === "image") return richImage(part.image, embeddedById.get(part.image.id));
    return `<p style="${paragraphStyle}${alignStyle(part.align)}">${escapeHtml(part.text)}</p>`;
  }).filter(Boolean);
  if (platformId === "other") body.push(`<p style="${paragraphStyle}">${draft.tags.map((tag) => `#${escapeHtml(tag.replace(/^#/, ""))}`).join(" ")}</p>`);
  return body.join("\n");
}
