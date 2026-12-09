import type { BlogDraft, ImagePlan, PlatformExport, PlatformId } from "../domain/types";
import { projectPublicationBody, type PublicationBodyPart } from "../domain/publication-body";
import { getPlatformCapabilities } from "../domain/platform-capabilities";
import { canExportDraft } from "../domain/publication-export-policy";
import { buildRichHtml, type EmbeddedImage } from "./publication-html";

export { canExportDraft } from "../domain/publication-export-policy";
export type { EmbeddedImage, EmbeddedImageMime } from "./publication-html";

function imageDisplayGuide(image: ImagePlan) {
  return image.display
    ? `표시 너비 ${image.display.widthPercent}% · ${image.display.align === "left" ? "왼쪽" : image.display.align === "right" ? "오른쪽" : "가운데"} 정렬`
    : "표시 너비·정렬은 게시 편집기에서 확인";
}
function buildPlainBody(parts: PublicationBodyPart[], draft: BlogDraft, platformId: PlatformId) {
  const lines = parts.flatMap((part) => part.kind === "paragraph" ? [part.text]
    : part.kind === "image" ? [] : [part.section.heading, ...part.section.paragraphs]);
  if (platformId === "other") lines.push(`태그: ${draft.tags.map((tag) => `#${tag.replace(/^#/, "")}`).join(" ")}`);
  return lines.filter(Boolean).join("\n\n");
}

function naverFormattingGuide(draft: BlogDraft) {
  const lines = [
    "기본 색상·강조·정렬은 서식 포함 복사로 전달합니다. 네이버에서 유지되는지는 붙여넣은 뒤 확인해 주세요.",
    "이 브라우저에 원본이 저장된 이미지는 서식 포함 복사의 HTML에 함께 넣습니다. 네이버 스마트에디터의 Base64/인라인 이미지 수용 여부는 확인되지 않았으므로 붙여넣은 뒤 반드시 확인해 주세요.",
  ];
  if (draft.presentation?.titleAlign === "center") lines.push("제목 입력란: 가운데 정렬 권장");
  for (const section of draft.sections) {
    const treatments: string[] = [];
    const p = section.presentation;
    if (p?.headingAlign === "center") treatments.push("소제목 가운데 정렬");
    if (p?.visualStyle && !["standard", "glossary"].includes(p.visualStyle)) treatments.push(`${p.visualStyle === "key-point" ? "핵심 포인트" : p.visualStyle === "callout" ? "안내" : "인용"} 강조는 인라인 서식으로 복사됨; 네이버 편집기에 붙인 후 보존 여부 확인`);
    for (const emphasis of p?.emphasis ?? []) {
      if (section.paragraphs.some((text) => text.includes(emphasis.phrase))) treatments.push(`${emphasis.kind === "bold" ? "굵게" : emphasis.kind === "accent" ? "포인트색" : "하이라이트"}: “${emphasis.phrase}”`);
    }
    if (treatments.length) lines.push(`${section.heading}: ${treatments.join(" · ")}`);
  }
  return lines.join("\n");
}

function buildImageGuide(draft: BlogDraft) {
  const sectionNames = new Map(draft.sections.map((section) => [section.id, section.heading]));
  const lines = [
    "이미지 가이드 (게시용 본문과 별도)",
    "이 가이드는 편집자용이며 본문 복사에는 포함되지 않습니다.",
    "서식 포함 복사는 이 브라우저에 저장된 지원 형식·크기의 원본만 HTML에 포함합니다. 파일이 없는 슬롯과 제한을 넘는 파일은 포함하지 않습니다.",
    "게시 편집기가 Base64/인라인 이미지를 받지 않으면 보관된 원본을 직접 업로드해 주세요.",
  ];
  if (!draft.images.length) return [...lines, "계획된 이미지 슬롯이 없습니다."].join("\n");
  for (const [index, image] of draft.images.entries()) {
    const anchor = image.afterSectionId === null
      ? "도입 전(대표 이미지)"
      : sectionNames.get(image.afterSectionId) ? `‘${sectionNames.get(image.afterSectionId)}’ 섹션 뒤` : `삭제되거나 찾을 수 없는 섹션(${image.afterSectionId}) 뒤`;
    lines.push(
      "",
      `${index + 1}. ${image.label} · ${image.role}`,
      `- 내부 슬롯: ${image.id}`,
      `- 배치: ${image.placement} / 앵커: ${anchor}`,
      `- 권장 규격: ${image.size} / 비율 ${image.ratio}`,
      `- 표시: ${imageDisplayGuide(image)}`,
      `- 이미지 제작 프롬프트: ${image.prompt}`,
    );
  }
  return lines.join("\n");
}

export function buildPlatformExport(draft: BlogDraft, platformId: PlatformId, embeddedImages: readonly EmbeddedImage[] = []): PlatformExport {
  if (!canExportDraft(draft)) {
    throw new Error("사실 확인이 완료되지 않은 원고는 검수 전 내보낼 수 없습니다.");
  }
  const capabilities = getPlatformCapabilities(platformId);
  const labels: Record<PlatformId, string> = { naver: "네이버 본문", tistory: "티스토리용 본문", blogger: "Blogger용 본문", wordpress: "WordPress용 본문", brunch: "브런치스토리용 본문", other: "범용 본문" };
  const parts = projectPublicationBody(draft);
  return {
    platformId, label: labels[platformId], titleText: draft.title,
    plainText: buildPlainBody(parts, draft, platformId),
    html: capabilities.richText === "unsupported" ? undefined : buildRichHtml(parts, draft, platformId, capabilities.serializer === "naver", embeddedImages),
    tagsText: draft.tags.map((tag) => `#${tag.replace(/^#/, "")}`).join(" "),
    imageGuideText: buildImageGuide(draft),
    formattingGuide: platformId === "naver" ? naverFormattingGuide(draft) : undefined,
    clipboardMode: capabilities.defaultCopyMode,
    capabilities,
  };
}
