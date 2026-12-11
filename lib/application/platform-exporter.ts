import type { BlogDraft, PlatformExport, PlatformId } from "../domain/types";
import { projectPublicationBody, type PublicationBodyPart } from "../domain/publication-body";
import { getPlatformCapabilities } from "../domain/platform-capabilities";
import { canExportDraft } from "../domain/publication-export-policy";
import { buildImageGuide, naverFormattingGuide } from "./publication-editor-guide";
import { buildRichHtml, type EmbeddedImage } from "./publication-html";

export { canExportDraft } from "../domain/publication-export-policy";
export type { EmbeddedImage, EmbeddedImageMime } from "./publication-html";

function buildPlainBody(parts: PublicationBodyPart[], draft: BlogDraft, platformId: PlatformId) {
  const lines = parts.flatMap((part) => part.kind === "paragraph" ? [part.text]
    : part.kind === "image" ? [] : [part.section.heading, ...part.section.paragraphs]);
  if (platformId === "other") lines.push(`태그: ${draft.tags.map((tag) => `#${tag.replace(/^#/, "")}`).join(" ")}`);
  return lines.filter(Boolean).join("\n\n");
}

export function buildPlatformExport(
  draft: BlogDraft,
  platformId: PlatformId,
  embeddedImages: readonly EmbeddedImage[] = [],
  missingImageIds: readonly string[] = [],
): PlatformExport {
  if (!canExportDraft(draft)) {
    throw new Error("사실 확인이 완료되지 않은 원고는 검수 전 내보낼 수 없습니다.");
  }
  const capabilities = getPlatformCapabilities(platformId);
  const labels: Record<PlatformId, string> = { naver: "네이버 본문", tistory: "티스토리용 본문", blogger: "Blogger용 본문", wordpress: "WordPress용 본문", brunch: "브런치스토리용 본문", other: "범용 본문" };
  const parts = projectPublicationBody(draft);
  const rich = capabilities.richText === "unsupported" ? undefined
    : buildRichHtml(parts, draft, platformId, capabilities.serializer === "naver", embeddedImages);
  return {
    platformId, label: labels[platformId], titleText: draft.title,
    plainText: buildPlainBody(parts, draft, platformId),
    html: rich?.html,
    tagsText: draft.tags.map((tag) => `#${tag.replace(/^#/, "")}`).join(" "),
    imageGuideText: buildImageGuide(draft, rich?.includedImageIds, missingImageIds),
    formattingGuide: platformId === "naver" ? naverFormattingGuide(draft, parts) : undefined,
    clipboardMode: capabilities.defaultCopyMode,
    capabilities,
  };
}
