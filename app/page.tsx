"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { composeGenerationRequest } from "../lib/application/compose-generation-request";
import { auditDraftBeforePublish } from "../lib/application/audit-draft-before-publish";
import { buildPlatformExport, canExportDraft } from "../lib/application/platform-exporter";
import { copyPlatformContent, copyResultMessage, prepareClipboardImages } from "../lib/browser/copy-platform-content";
import { isValidStoredDraft } from "../lib/domain/stored-draft";
import { loadDraftImages } from "../lib/infrastructure/draft-workspace-storage";
import PlatformExportPreview from "./PlatformExportPreview";
import DraftImageControl from "./DraftImageControl";
import LayoutPlanStatus from "./LayoutPlanStatus";
import { applyDraftSectionOrder, editableSectionIds, moveDraftSection, type SectionMoveDirection } from "../lib/domain/draft-section-order";
import {
  CONTENT_LAYOUT_PLAN_INPUT_WARNING_PREFIX,
  resolveContentLayoutVisualGrammar,
  validateDraftPresentationAgainstContentLayoutPlan,
} from "../lib/domain/content-layout-plan";
import {
  CONTENT_LAYOUT_PLAN_UNAPPLIED_WARNING_PREFIX,
  FACT_INTEGRITY_BLOCKING_WARNING_PREFIX,
} from "../lib/domain/content-layout-plan-contract";
import { useDraftWorkspace } from "./useDraftWorkspace";
import { rememberLayoutFingerprint } from "../lib/domain/layout-history";
import {
  applyFoodPreviewDecoration,
  readFoodPreviewDecoration,
  supportsFoodPreviewDecoration,
} from "../lib/domain/food-preview-decoration";
import BlotoriAssetStudio from "./BlotoriAssetStudio";
import ResponsiveInspector, { useWorkspaceLayout } from "./ResponsiveInspector";
import type {
  BlogDraft,
  BlogSection,
  GenerateRequest,
  GenerationContext,
  FoodPreviewDecoration,
  ImagePlan,
  Length,
  PlatformId,
  StructureId,
  StyleId,
  StyleIntensity,
  TextEmphasis,
} from "../lib/domain/types";
import {
  CATEGORY_DEFINITIONS,
  FIELD_DEFINITIONS,
  PLATFORM_PROFILES,
  getCategory,
  getPreset,
} from "../lib/domain/content-config";

type ComposerForm = Omit<GenerateRequest, "platformId"> & { platformId: PlatformId | "" };
type ApiHealth = {
  ok: boolean;
  keyDetected: boolean;
  mockMode?: boolean;
  model: string;
  verified: boolean;
  message: string;
  sample?: string;
};
type InspectorTab = "images" | "qa";
type MobilePanel = "settings" | "preview";

const initialForm: ComposerForm = {
  platformId: "",
  otherPlatform: "",
  categoryId: "",
  presetId: "",
  freeTopic: "",
  attributes: {},
  extraConditions: "",
  styleId: "auto",
  styleIntensity: 3,
  customStyle: "",
  structureId: "auto",
  customStructure: "",
  length: "medium",
  imageCount: 4,
};

const lengthLabel: Record<Length, string> = { short: "짧게", medium: "보통", long: "길게" };
const loadingStages = [
  "주제와 플랫폼 조건을 정리하고 있어요.",
  "제목·본문 구성과 문체를 맞추고 있어요.",
  "강조 포인트와 이미지 위치를 정리하고 있어요.",
  "최종 미리보기를 정돈하고 있어요.",
];

const emptyGenerationContext: GenerationContext = { overrides: {} };

function browserStorage() {
  try { return window.localStorage; } catch { return null; }
}

function emphasizedText(text: string, emphasis: TextEmphasis[] = []) {
  const valid = emphasis
    .filter((item) => item.phrase && text.includes(item.phrase))
    .sort((a, b) => text.indexOf(a.phrase) - text.indexOf(b.phrase));
  if (!valid.length) return text;

  const nodes: ReactNode[] = [];
  let cursor = 0;
  valid.forEach((item, index) => {
    const start = text.indexOf(item.phrase, cursor);
    if (start < 0) return;
    if (start > cursor) nodes.push(text.slice(cursor, start));
    nodes.push(<span key={`${item.phrase}-${index}`} className={`textEmphasis ${item.kind}`}>{item.phrase}</span>);
    cursor = start + item.phrase.length;
  });
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

export default function Home() {
  const [form, setForm] = useState<ComposerForm>(initialForm);
  const { draft, setDraft, draftId, restoredPlatform, ready: storageReady, status: storageStatus, message: storageMessage, startDraft } = useDraftWorkspace(form.platformId);
  useEffect(() => { if (restoredPlatform) { setForm((current) => ({ ...current, platformId: current.platformId || restoredPlatform })); setMobilePanel("preview"); } }, [restoredPlatform]);
  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const [successVisible, setSuccessVisible] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"mock" | "api" | null>(null);
  const [copied, setCopied] = useState("");
  const [copyFeedback, setCopyFeedback] = useState("");
  const [copyPending, setCopyPending] = useState(false);
  const [copiedImageGuide, setCopiedImageGuide] = useState<{ draft: BlogDraft; platformId: PlatformId; text: string } | null>(null);
  const [copyToolsOpen, setCopyToolsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(true);
  const [guideOpen, setGuideOpen] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [sectionOrderSession, setSectionOrderSession] = useState<{
    draftId: string | null;
    pendingIds: string[];
    lastMovedId: string;
  } | null>(null);
  const [sectionOrderAnnouncement, setSectionOrderAnnouncement] = useState("");

  const [apiHealth, setApiHealth] = useState<ApiHealth | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("images");
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>("settings");
  const [generationContext, setGenerationContext] = useState<GenerationContext>(emptyGenerationContext);
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const generationInFlight = useRef(false);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const copyMoreToggleRef = useRef<HTMLButtonElement>(null);
  const copyRequest = useRef(0);
  const copyInFlight = useRef(false);
  const { compact, single } = useWorkspaceLayout(workspaceRef, settingsOpen);
  const [reviewOpen, setReviewOpen] = useState(false);
  const editModeButtonRef = useRef<HTMLButtonElement>(null);
  let planApplicationWarning = draft?.warnings.find((warning) => warning.startsWith(CONTENT_LAYOUT_PLAN_UNAPPLIED_WARNING_PREFIX)) ?? "";
  if (draft?.contentLayoutPlan) {
    try {
      const currentPresentation = validateDraftPresentationAgainstContentLayoutPlan(draft, draft.contentLayoutPlan);
      planApplicationWarning = currentPresentation.ok ? ""
        : `${CONTENT_LAYOUT_PLAN_UNAPPLIED_WARNING_PREFIX} 현재 편집 결과가 생성 계획과 달라요. ${currentPresentation.reasons.join(" ")}`;
    } catch {
      planApplicationWarning = `${CONTENT_LAYOUT_PLAN_UNAPPLIED_WARNING_PREFIX} 저장된 편집 계획 형식을 확인할 수 없어요.`;
    }
  }
  const visualGrammar = resolveContentLayoutVisualGrammar(
    draft?.contentLayoutPlan,
    Boolean(draft?.contentLayoutPlan) && !planApplicationWarning,
  );
  const foodPreviewDecorationSupported = supportsFoodPreviewDecoration(draft);
  const foodPreviewDecoration = readFoodPreviewDecoration(draft);
  const factIntegrityWarning = draft && !canExportDraft(draft)
    ? draft.warnings.find((warning) => warning.startsWith(FACT_INTEGRITY_BLOCKING_WARNING_PREFIX))
      ?? `${FACT_INTEGRITY_BLOCKING_WARNING_PREFIX} 편집된 원고의 사실 항목을 다시 확인해 주세요.`
    : "";
  const inputAdmissionWarning = draft?.warnings.find((warning) => warning.startsWith(CONTENT_LAYOUT_PLAN_INPUT_WARNING_PREFIX)) ?? "";
  useEffect(() => { setSectionOrderSession(null); setSectionOrderAnnouncement(""); }, [draftId]);
  useEffect(() => { setCopyToolsOpen(false); }, [draftId, form.platformId]);
  useLayoutEffect(() => {
    setCopied("");
    setCopyFeedback("");
    setCopiedImageGuide(null);
    // Invalidate pending callbacks before the next draft/platform can be painted.
    return () => { copyRequest.current += 1; };
  }, [draft, form.platformId]);
  useEffect(() => { if (!compact) setReviewOpen(false); }, [compact]);

  function locateImage(id: string) {
    setReviewOpen(false);
    setMobilePanel("preview");
    requestAnimationFrame(() => {
      const slot = previewScrollRef.current?.querySelector<HTMLElement>(`[data-image-id="${CSS.escape(id)}"]`);
      slot?.scrollIntoView({ block: "center", behavior: "instant" });
      slot?.focus({ preventScroll: true });
    });
  }

  function handleInspectorKeys(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const tab = event.key === "Home" ? "images" : event.key === "End" ? "qa" : inspectorTab === "images" ? "qa" : "images";
    setInspectorTab(tab);
    document.getElementById(`inspector-tab-${tab}`)?.focus();
  }

  useEffect(() => { void loadApiHealth(false); }, []);
  useEffect(() => {
    if (!loading) { setLoadingStage(0); return; }
    const timer = window.setInterval(() => setLoadingStage((current) => Math.min(current + 1, loadingStages.length - 1)), 1150);
    return () => window.clearInterval(timer);
  }, [loading]);
  useEffect(() => {
    if (!successVisible) return;
    const timer = window.setTimeout(() => setSuccessVisible(false), planApplicationWarning || factIntegrityWarning || inputAdmissionWarning ? 7000 : 2600);
    return () => window.clearTimeout(timer);
  }, [factIntegrityWarning, inputAdmissionWarning, planApplicationWarning, successVisible]);

  const category = useMemo(() => getCategory(form.categoryId), [form.categoryId]);
  const preset = useMemo(() => getPreset(form.categoryId, form.presetId), [form.categoryId, form.presetId]);
  const platformProfile = useMemo(() => PLATFORM_PROFILES.find((platform) => platform.id === form.platformId), [form.platformId]);
  const visibleFieldIds = useMemo(() => [...new Set(preset?.fieldIds ?? category?.defaultFieldIds ?? [])], [category, preset]);
  const recommendedStyles = preset?.recommendedStyleIds ?? [];
  const recommendedStructures = preset?.recommendedStructureIds ?? [];
  const imageMap = useMemo(() => {
    const map = new Map<string | null, ImagePlan[]>();
    if (!draft) return map;
    for (const image of draft.images) map.set(image.afterSectionId, [...(map.get(image.afterSectionId) ?? []), image]);
    return map;
  }, [draft]);

  const mainSections = useMemo(() => {
    if (!draft) return [];
    const sections = draft.sections.filter((section) => section.presentation?.visualStyle !== "glossary");
    if (!sectionOrderSession || sectionOrderSession.draftId !== draftId) return sections;
    const byId = new Map(sections.map((section) => [section.id, section]));
    return sectionOrderSession.pendingIds.map((id) => byId.get(id)).filter((section): section is BlogSection => Boolean(section));
  }, [draft, draftId, sectionOrderSession]);

  const platformExport = useMemo(() => draft && form.platformId && canExportDraft(draft)
    ? buildPlatformExport(draft, form.platformId)
    : null, [draft, form.platformId]);
  const imageGuideText = copiedImageGuide?.draft === draft && copiedImageGuide.platformId === form.platformId
    ? `최근 서식 포함 복사 결과\n\n${copiedImageGuide.text}` : platformExport?.imageGuideText;

  const hasTopic = Boolean(form.presetId || form.freeTopic?.trim());
  const canGenerate = storageReady && Boolean(form.platformId) && (form.platformId !== "other" || Boolean(form.otherPlatform?.trim())) && hasTopic;
  const platformClass = form.platformId ? `platform-${form.platformId}` : "platform-generic";
  const isLocalMock = apiHealth?.ok === true && apiHealth.keyDetected === false && apiHealth.mockMode === true;
  const connectionLabel = healthLoading
    ? "연결 확인 중"
    : isLocalMock
      ? "로컬 모의 모드"
      : !apiHealth
        ? "연결 상태 확인 전"
        : apiHealth.verified && apiHealth.ok
          ? "API 연결 확인됨"
          : apiHealth.keyDetected
            ? "API 키 감지됨"
            : "API 설정 필요";
  const connectionTone = healthLoading ? "checking" : apiHealth?.ok ? "ok" : "bad";

  function patch(next: Partial<ComposerForm>) {
    setForm((prev) => ({ ...prev, ...next }));
    if (error) setError("");
  }
  function setAttribute(id: string, value: string) { setForm((prev) => ({ ...prev, attributes: { ...prev.attributes, [id]: value } })); }

  async function loadApiHealth(verify: boolean) {
    setHealthLoading(true);
    try {
      const res = await fetch(`/api/health${verify ? "?verify=1" : ""}`, { cache: "no-store" });
      setApiHealth(await res.json() as ApiHealth);
    } catch (e) {
      setApiHealth({ ok: false, keyDetected: false, model: "-", verified: verify, message: e instanceof Error ? e.message : "API 진단 요청에 실패했습니다." });
    } finally { setHealthLoading(false); }
  }

  async function generate() {
    if (generationInFlight.current) return;
    if (!form.platformId) return setError("게시할 플랫폼을 선택해 주세요.");
    if (form.platformId === "other" && !form.otherPlatform?.trim()) return setError("기타 플랫폼명을 입력해 주세요.");
    if (!hasTopic) return setError("추천 주제를 선택하거나 자유 주제를 입력해 주세요.");

    generationInFlight.current = true;
    try {
      setLoading(true); setLoadingStage(0); setSuccessVisible(false); setError("");
      const base: GenerateRequest = { ...form, platformId: form.platformId };
      const variationNonce = generationContext.variationPrefix
        ? `${generationContext.variationPrefix}-${typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`}`
        : undefined;
      const payload = composeGenerationRequest(base, generationContext, variationNonce);
      const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json().catch(() => ({ error: "서버 응답을 읽지 못했습니다." })) as {
        code?: unknown; error?: unknown; mode?: unknown; draft?: unknown;
      } | null;
      if (!res.ok && data?.code === "UPSTREAM_TIMEOUT") {
        throw new Error("시간이 초과돼 생성 결과를 확인하지 못했어요. 같은 요청을 다시 보내면 생성이 중복될 수 있어요.");
      }
      if (!res.ok) {
        const message = typeof data?.error === "string" && data.error ? data.error : null;
        throw new Error(message ?? (res.status === 503 ? "API 연결 설정을 확인해 주세요." : "생성 요청에 실패했습니다."));
      }
      if ((data?.mode !== "mock" && data?.mode !== "api") || !isValidStoredDraft(data.draft)) {
        throw new Error("서버 응답 형식이 올바르지 않아 기존 원고를 유지했어요.");
      }
      startDraft(data.draft); setMode(data.mode); setEditMode(false); setSuccessVisible(true); setMobilePanel("preview");
      if (data?.draft?.warnings?.some((warning: unknown) => typeof warning === "string"
        && (warning.startsWith(CONTENT_LAYOUT_PLAN_UNAPPLIED_WARNING_PREFIX)
          || warning.startsWith(FACT_INTEGRITY_BLOCKING_WARNING_PREFIX)
          || warning.startsWith(CONTENT_LAYOUT_PLAN_INPUT_WARNING_PREFIX)))) {
        setInspectorTab("qa");
      }
      if (generationContext.layoutHistoryKey) {
        rememberLayoutFingerprint(browserStorage(), generationContext.layoutHistoryKey, data?.draft?.layoutFingerprint);
      }
      requestAnimationFrame(() => previewScrollRef.current?.scrollTo({ top: 0 }));
    } catch (e) {
      setError(e instanceof TypeError ? "서버 응답을 확인하지 못했어요. 같은 요청을 다시 보내면 생성이 중복될 수 있어요." : e instanceof Error ? e.message : "오류가 발생했습니다.");
      void loadApiHealth(false);
    } finally {
      generationInFlight.current = false;
      setLoading(false);
    }
  }

  function beginCopy() {
    if (copyInFlight.current) return null;
    copyInFlight.current = true;
    setCopyPending(true);
    copyRequest.current += 1;
    setCopied("");
    setCopyFeedback("");
    return copyRequest.current;
  }

  function finishCopy() {
    copyInFlight.current = false;
    setCopyPending(false);
  }

  function showCopied(key: string, request: number) {
    setCopied(key);
    if (key) window.setTimeout(() => {
      if (copyRequest.current === request) setCopied("");
    }, 1200);
  }

  async function copyText(text: string, key: string) {
    const request = beginCopy();
    if (request === null) return;
    try {
      const result = await copyPlatformContent({ plainText: text }, "plain");
      if (copyRequest.current !== request) return;
      showCopied(result.status === "copied" ? key : "", request);
      setCopyFeedback(copyResultMessage(result));
    } finally {
      finishCopy();
    }
  }

  async function copyPlatformDraft(mode: "rich" | "plain") {
    if (!platformExport) return;
    const request = beginCopy();
    if (request === null) return;
    try {
      const platformId = form.platformId;
      const preparedGuide: { text?: string } = {};
      const prepareRich = mode === "rich" && draft && platformId
        ? async () => {
          if (!draftId) throw new Error("Draft image storage is not ready");
          const assets = await loadDraftImages(draftId);
          const prepared = await prepareClipboardImages(draft.images, assets);
          const missingImageIds = prepared.report.omitted
            .filter(({ reason }) => reason === "not-uploaded").map(({ imageId }) => imageId);
          const exported = buildPlatformExport(draft, platformId, prepared.embeddedImages, missingImageIds);
          if (!exported.html) throw new Error("Rich export unavailable");
          preparedGuide.text = exported.imageGuideText;
          return { html: exported.html, images: prepared.report };
        }
        : undefined;
      const result = await copyPlatformContent(
        platformExport, mode, undefined, prepareRich, () => copyRequest.current === request,
      );
      if (copyRequest.current !== request) return;
      setCopiedImageGuide(result.status === "copied" && result.format === "rich" && draft && platformId && preparedGuide.text
        ? { draft, platformId, text: preparedGuide.text } : null);
      setCopyFeedback(copyResultMessage(result, platformId || undefined));
      if (result.status === "copied") {
        const completeRich = result.format === "rich" && (!result.images || result.images.omitted.length === 0);
        const key = result.format === "plain" ? "platform-plain" : completeRich ? "platform-rich" : "";
        showCopied(key, request);
      } else showCopied("", request);
    } finally {
      finishCopy();
    }
  }

  async function copyTags() {
    if (!platformExport) return;
    await copyText(platformExport.tagsText, "tags");
  }

  async function copyImageGuide() {
    if (!imageGuideText) return;
    await copyText(imageGuideText, "image-guide");
  }

  async function copyFromMoreActions(action: () => Promise<void>) {
    // Keep disabled menu actions focusable, but reject them before clipboard work.
    if (copyInFlight.current) return;
    const pending = action();
    const request = copyRequest.current;
    try {
      await pending;
    } finally {
      if (copyRequest.current === request) {
        setCopyToolsOpen(false);
        requestAnimationFrame(() => {
          if (copyRequest.current === request) copyMoreToggleRef.current?.focus();
        });
      }
    }
  }

  function updateDraft<K extends keyof BlogDraft>(key: K, value: BlogDraft[K]) {
    setDraft((prev) => prev ? { ...prev, [key]: value } : prev);
  }
  function updateFoodPreviewDecoration(value: FoodPreviewDecoration) {
    setDraft((prev) => prev ? applyFoodPreviewDecoration(prev, value) : prev);
  }
  function updateArrayItem(key: "intro" | "closing" | "tags", index: number, value: string) {
    setDraft((prev) => prev ? { ...prev, [key]: prev[key].map((item, i) => i === index ? value : item) } : prev);
  }
  function updateSection(sectionId: string, patchValue: Partial<BlogSection>) {
    setDraft((prev) => prev ? { ...prev, sections: prev.sections.map((section) => section.id === sectionId ? { ...section, ...patchValue } : section) } : prev);
  }
  function updateParagraph(sectionId: string, index: number, value: string) {
    setDraft((prev) => prev ? { ...prev, sections: prev.sections.map((section) => section.id === sectionId ? { ...section, paragraphs: section.paragraphs.map((p, i) => i === index ? value : p) } : section) } : prev);
  }
  function updateImage(imageId: string, patchValue: Partial<ImagePlan>) {
    setDraft((prev) => prev ? { ...prev, images: prev.images.map((image) => image.id === imageId ? { ...image, ...patchValue } : image) } : prev);
  }
  function moveSection(sectionId: string, direction: SectionMoveDirection) {
    if (!draft) return;
    const initialIds = editableSectionIds(draft);
    const currentIds = sectionOrderSession?.draftId === draftId ? sectionOrderSession.pendingIds : initialIds;
    const previewDraft = applyDraftSectionOrder(draft, currentIds);
    const next = moveDraftSection(previewDraft, sectionId, direction);
    if (next === previewDraft) return;
    const pendingIds = editableSectionIds(next);
    const moved = draft.sections.find((section) => section.id === sectionId);
    setSectionOrderSession({
      draftId,
      pendingIds,
      lastMovedId: sectionId,
    });
    setSectionOrderAnnouncement(`${moved?.heading ?? "구간"} 순서를 임시로 이동했습니다. 적용 전에는 저장되지 않습니다.`);
    focusSectionOrder(sectionId, direction);
  }
  function focusSectionOrder(sectionId: string, preferredDirection?: SectionMoveDirection) {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const group = document.querySelector<HTMLElement>(`[data-section-order-group="${CSS.escape(sectionId)}"]`);
        const preferred = preferredDirection ? group?.querySelector<HTMLButtonElement>(`[data-move-direction="${preferredDirection}"]`) : null;
        const fallback = preferredDirection ? group?.querySelector<HTMLButtonElement>(`[data-move-direction="${preferredDirection === "up" ? "down" : "up"}"]`) : null;
        const editButton = document.querySelector<HTMLButtonElement>("[data-section-edit-mode]") ?? editModeButtonRef.current;
        const target = preferred && !preferred.disabled ? preferred : fallback && !fallback.disabled ? fallback : group;
        (target ?? editButton)?.focus({ preventScroll: true });
      });
    });
  }
  function applySectionOrder() {
    if (!draft || !sectionOrderSession || sectionOrderSession.draftId !== draftId) return;
    const returnId = sectionOrderSession.lastMovedId;
    setDraft(applyDraftSectionOrder(draft, sectionOrderSession.pendingIds));
    setSectionOrderSession(null);
    setSectionOrderAnnouncement("구간 순서를 원고에 적용했습니다.");
    focusSectionOrder(returnId);
  }
  function cancelSectionOrder() {
    if (!sectionOrderSession || sectionOrderSession.draftId !== draftId) return;
    const returnId = sectionOrderSession.lastMovedId;
    setSectionOrderSession(null);
    setSectionOrderAnnouncement("구간 순서 변경을 취소했습니다. 저장된 원고는 바뀌지 않았습니다.");
    focusSectionOrder(returnId);
  }
  function scrollPreview(where: "top" | "bottom") {
    const el = previewScrollRef.current; if (!el) return;
    el.scrollTo({ top: where === "top" ? 0 : el.scrollHeight, behavior: "smooth" });
  }

  function focusSettings(selector: string) {
    setSettingsOpen(true);
    setMobilePanel("settings");
    window.setTimeout(() => {
      document.querySelector(selector)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
  }

  return (
    <main className={`shell appShell workspaceV2 mobile-${mobilePanel} ${single ? "workspaceSingle" : ""}`} data-review-layout={compact ? "compact" : "wide"} aria-busy={loading}>
      <header className="topbar blotoriTopbar workspaceHeader">
        <div className="brandIntro compactBrand">
          <div className="blotoriBrandMark" aria-label="BLOTORI"><img src="/blotori-feather-mark.png" alt="" /><span>BLOTORI</span></div>
          <div className="brandCopy">
            <div className="eyebrow">BLOTORI · BLOG STUDIO</div>
            <h1><span className="brandPhrase">글과 이미지를 엮어,</span>{" "}<span className="brandPhrase">이야기를 완성해요.</span></h1>
            <p><span className="brandPhrase">자료를 넣고 문체를 고르면,</span>{" "}<span className="brandPhrase">게시할 수 있는 블로그 초안과 이미지 가이드까지</span>{" "}<span className="brandPhrase">한 흐름으로 완성해요.</span></p>
          </div>
        </div>
        <div className="topActions workspaceTopActions">
          {platformProfile && <span className="platformChip">{platformProfile.label}</span>}
          <button className="ghost iconGhost" onClick={() => setSettingsOpen((v) => !v)} aria-label="작성 설정 열기 또는 접기">{settingsOpen ? "설정 숨기기" : "설정 열기"}</button>
          <button className="ghost reviewLauncher" onClick={() => compact ? setReviewOpen(true) : setGuideOpen((v) => !v)} aria-label={compact ? "이미지·검수 열기" : "이미지·검수 패널 열기 또는 접기"} aria-haspopup={compact ? "dialog" : undefined} aria-controls="image-review-panel" aria-expanded={compact ? reviewOpen : guideOpen}>{compact ? "이미지·검수" : guideOpen ? "검수 숨기기" : "검수 열기"}</button>
          <details className="devStatusMenu">
            <summary aria-label={`연결 상태: ${connectionLabel}`}><span className={`connectionSummary ${connectionTone}`}><i />{connectionLabel}</span></summary>
            <div className="devStatusPopover">
              <strong className="diagnosticTitle">연결 상세 진단</strong>
              <div className={`apiStatus ${apiHealth?.ok ? "ok" : "bad"}`} title={apiHealth?.message ?? "API 상태 확인 중"}><span className="apiDot" /><span>{isLocalMock ? "로컬 모의 생성" : apiHealth ? (apiHealth.keyDetected ? "API 키 감지" : "API 키 미감지") : "API 확인 중"}</span>{apiHealth?.model && <small>{apiHealth.model}</small>}</div>
              <p className="apiStatusMessage">{apiHealth?.message ?? "서버 설정을 확인하고 있습니다."}</p>
              <button className="ghost" onClick={() => void loadApiHealth(!isLocalMock)} disabled={healthLoading}>{healthLoading ? "확인 중…" : isLocalMock ? "모의 상태 다시 확인" : "연결 테스트"}</button>
              <div className="costBadge"><span>{isLocalMock ? "외부 AI 호출" : "AI 기본 호출"}</span><strong>{isLocalMock ? "0회 / 글" : "1회 / 글"}</strong></div>
            </div>
          </details>
        </div>
      </header>

      <nav className="mobileWorkspaceTabs" aria-label="모바일 작업 단계">
        <button className={mobilePanel === "settings" ? "active" : ""} onClick={() => setMobilePanel("settings")}>입력 · 문체</button>
        <button className={mobilePanel === "preview" ? "active" : ""} onClick={() => setMobilePanel("preview")}>초안</button>
        <button className="mobileReviewLauncher" onClick={() => setReviewOpen(true)} aria-haspopup="dialog" aria-controls="image-review-panel" aria-expanded={reviewOpen}>이미지·검수</button>
      </nav>

      <div ref={workspaceRef} className={`workspace workspaceApp workspaceGridV2 ${settingsOpen || single ? "" : "settingsClosed"} ${guideOpen && !compact ? "" : "guideClosed"}`}>
        {(settingsOpen || single) && <aside className="panel controls scrollPanel settingsRail" data-mobile-panel="settings">
          <div className="railHeading">
            <div><span className="step">01</span><div><h2>입력 · 문체</h2><p>플랫폼과 주제를 정하고, 참고자료와 문체를 선택해요.</p></div></div>
            <span className="subtle">필수 2개 · 나머지 선택</span>
          </div>

          <SettingGroup index="1" title="게시 플랫폼" description="게시할 공간에 맞춰 글 구조와 복사 형식을 준비해요.">
            <Field label="게시 플랫폼 *"><select value={form.platformId} onChange={(e) => patch({ platformId: e.target.value as PlatformId | "", otherPlatform: "" })}><option value="">플랫폼 선택</option>{PLATFORM_PROFILES.map((platform) => <option key={platform.id} value={platform.id}>{platform.label}</option>)}</select></Field>
            {platformProfile && <p className="hint platformHint">{platformProfile.description} · {platformProfile.exportHint}</p>}
            {form.platformId === "other" && <Field label="기타 플랫폼명 *"><input value={form.otherPlatform ?? ""} onChange={(e) => patch({ otherPlatform: e.target.value })} placeholder="예: 회사 자체 블로그" /></Field>}
          </SettingGroup>

          <SettingGroup index="2" title="글 주제" description="추천 주제를 고르거나 직접 쓸 내용을 입력해요.">
            <Field label="상위 카테고리"><select value={form.categoryId ?? ""} onChange={(e) => patch({ categoryId: e.target.value, presetId: "", attributes: {} })}><option value="">선택 안 함</option>{CATEGORY_DEFINITIONS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></Field>
            {category?.presets.length ? <Field label="추천 주제"><select value={form.presetId ?? ""} onChange={(e) => patch({ presetId: e.target.value })}><option value="">직접 주제 입력</option>{category.presets.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></Field> : null}
            <Field label="자유 주제·추가 설명"><textarea value={form.freeTopic ?? ""} onChange={(e) => patch({ freeTopic: e.target.value })} rows={3} placeholder="주제를 문장이나 단어로 자유롭게 입력" /></Field>
          </SettingGroup>

          <BlotoriAssetStudio
            categoryId={form.categoryId}
            styleId={form.styleId}
            styleIntensity={form.styleIntensity ?? 3}
            customStyle={form.customStyle ?? ""}
            structureId={form.structureId}
            customStructure={form.customStructure ?? ""}
            recommendedStyleIds={recommendedStyles}
            recommendedStructureIds={recommendedStructures}
            onStyleIdChange={(styleId) => patch({ styleId })}
            onStyleIntensityChange={(styleIntensity) => patch({ styleIntensity })}
            onCustomStyleChange={(customStyle) => patch({ customStyle })}
            onStructureIdChange={(structureId) => patch({ structureId })}
            onCustomStructureChange={(customStructure) => patch({ customStructure })}
            onGenerationContextChange={setGenerationContext}
          />

          {visibleFieldIds.length > 0 && <SettingGroup index="5" title="주제별 추가 조건" description="선택한 주제에 필요한 조건만 보여줘요." optional>
            {visibleFieldIds.map((fieldId) => {
              const field = FIELD_DEFINITIONS[fieldId]; if (!field) return null;
              return <Field key={fieldId} label={field.label}>{field.type === "select" ? <select value={form.attributes[fieldId] ?? ""} onChange={(e) => setAttribute(fieldId, e.target.value)}><option value="">지정 안 함</option>{field.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select> : <input value={form.attributes[fieldId] ?? ""} onChange={(e) => setAttribute(fieldId, e.target.value)} placeholder={field.placeholder} />}</Field>;
            })}
          </SettingGroup>}

          <SettingGroup index="6" title="최종 옵션" description="글 길이·이미지 수와 꼭 반영할 요청만 마지막으로 확인해요.">
            <div className="splitRow"><Field label="글 길이"><select value={form.length} onChange={(e) => patch({ length: e.target.value as Length })}>{(Object.keys(lengthLabel) as Length[]).map((key) => <option key={key} value={key}>{lengthLabel[key]}</option>)}</select></Field><Field label="이미지 수"><select value={form.imageCount} onChange={(e) => patch({ imageCount: Number(e.target.value) })}>{[2,3,4,5].map((n) => <option key={n} value={n}>{n}장</option>)}</select></Field></div>
            <Field label="기타 조건·요청"><textarea value={form.extraConditions ?? ""} onChange={(e) => patch({ extraConditions: e.target.value })} rows={3} placeholder="꼭 넣을 내용, 제외할 표현, 별도 요청" /></Field>
          </SettingGroup>

          <div className="controlsActionDock stickyGenerateDock">{error && <div className="errorBox stickyError" role="alert">{error}</div>}{!isLocalMock && !apiHealth?.keyDetected && apiHealth && <div className="apiWarning">{apiHealth.message}</div>}{!canGenerate && <div className="inputRequirement">플랫폼과 추천 주제 또는 자유 주제를 입력하면 생성할 수 있어요.</div>}<button className="primary generatePrimary" onClick={generate} disabled={loading || !canGenerate}>{loading ? "블로토리가 초안을 만드는 중…" : "✦ 블로그 초안 만들기"}</button>{isLocalMock && <small>로컬 모의 모드 · 외부 AI를 호출하지 않아요.</small>}<small>입력한 자료·문체·옵션을 반영해 하나의 초안으로 정리해요.</small></div>
        </aside>}

        <section className="panel previewPanel appPreviewPanel previewStage" data-mobile-panel="preview">
          <div className="panelHeader previewHeader workspacePreviewHeader">
            <div><span className="step">02</span><div><h2>{platformProfile ? `${platformProfile.label} 초안 미리보기` : "초안 미리보기"}</h2><p>{platformProfile ? `${platformProfile.label}에 옮기기 전 실제 글 흐름을 확인해요.` : "플랫폼을 선택하면 해당 형식에 맞춰 보여드려요."}</p></div></div>
            <div className="headerActions">
              {mode && <span className={`mode ${mode}`}>{mode === "api" ? "AI 생성" : "샘플"}</span>}
              {foodPreviewDecorationSupported && <div className="foodPreviewDecorationControl" role="group" aria-label="음식 원고 미리보기 꾸밈">
                <span>꾸밈</span>
                <button type="button" data-food-preview-option="default" className={foodPreviewDecoration === "default" ? "active" : ""} aria-pressed={foodPreviewDecoration === "default"} onClick={() => updateFoodPreviewDecoration("default")}>기본</button>
                <button type="button" data-food-preview-option="visit-guide" className={foodPreviewDecoration === "visit-guide" ? "active" : ""} aria-pressed={foodPreviewDecoration === "visit-guide"} onClick={() => updateFoodPreviewDecoration("visit-guide")}>방문정보 가이드</button>
              </div>}
              <div className="segmentedMode"><button className={!editMode ? "active" : ""} disabled={!draft} onClick={() => setEditMode(false)}>미리보기</button><button ref={editModeButtonRef} data-section-edit-mode className={editMode ? "active" : ""} disabled={!draft} onClick={() => setEditMode(true)}>직접 편집</button></div>
            </div>
          </div>

          <p className="draftStorageStatus" data-state={storageStatus} role="status" aria-live="polite">{storageMessage}</p>
          <p className="srOnly" aria-live="polite">{sectionOrderAnnouncement}</p>
          {sectionOrderSession?.draftId === draftId && <div className="sectionOrderSession" role="status">
            <span>구간 순서를 미리 조정 중입니다. 적용하기 전에는 저장 원고가 바뀌지 않습니다.</span>
            <div><button type="button" className="ghost" data-cancel-section-order onClick={cancelSectionOrder}>순서 변경 취소</button><button type="button" className="secondaryAction" data-apply-section-order onClick={applySectionOrder}>순서 적용</button></div>
          </div>}

          {!draft ? <div className="emptyState blotoriEmptyState workspaceEmpty"><div className="emptyMascotStage"><span className="emptyGlow" /><img className="blotoriMascotEmpty" src="/blotori-character-master.png" alt="블로토리" /></div><div className="emptyCopy"><span className="emptyEyebrow">READY TO COMPOSE</span><h3>자료와 문체를 정하고, 초안을 바로 시작하세요</h3><p>주제와 참고자료를 고르면 블로토리가 플랫폼에 맞는 게시 초안을 구성해드려요.</p><div className="emptyQuickActions"><button type="button" className="secondaryAction" onClick={() => focusSettings('.referenceMaterialGroup')}>참고자료 등록</button><button type="button" className="ghost" onClick={() => focusSettings('.styleBuilder')}>내 문체 만들기</button></div><div className="emptyFeatureRow"><span>플랫폼 맞춤</span><span>참고자료 반영</span><span>이미지·검수</span></div></div></div> :
          <div className="previewLayout appPreviewLayout previewOnlyLayout">
            <div className="blogScroller" ref={previewScrollRef}>
              <article
                className={`blogPaper ${platformClass} density-${draft.presentation?.density ?? "balanced"}${visualGrammar ? ` grammar-${visualGrammar.intent}` : ""}${foodPreviewDecoration === "visit-guide" ? " foodPreview--visitGuide" : ""}`}
                data-visual-grammar={visualGrammar?.intent}
                data-heading-density={visualGrammar?.headingDensity}
                data-visual-density={visualGrammar?.density}
                data-food-preview-decoration={foodPreviewDecorationSupported ? foodPreviewDecoration : undefined}
              >
                {draft.titleCandidates?.length ? <div className="titleCandidatePanel"><div><strong>추천 제목</strong>{draft.titlePurpose && <span>{draft.titlePurpose}</span>}</div><div className="titleCandidateList">{draft.titleCandidates.slice(0,3).map((candidate, index) => <button key={`${candidate}-${index}`} className={candidate === draft.title ? "selected" : ""} onClick={() => updateDraft("title", candidate)}><b>{index + 1}</b><span>{candidate}</span><em>{candidate === draft.title ? "적용됨" : "적용"}</em></button>)}</div></div> : null}
                {editMode ? <input className="titleEdit" value={draft.title} onChange={(e) => updateDraft("title", e.target.value)} /> : <h1 className={`previewTitle align-${draft.presentation?.titleAlign ?? "left"}`}>{draft.title}</h1>}
                {editMode ? <textarea className="summaryEdit" value={draft.summary} onChange={(e) => updateDraft("summary", e.target.value)} rows={3} /> : <p className="summary">{draft.summary}</p>}
                {(imageMap.get(null) ?? []).map((image) => <ImageSlot key={image.id} draftId={draftId} sections={draft.sections} image={image} editMode={editMode} updateImage={updateImage} copyText={copyText} copied={copied} copyPending={copyPending} />)}
                <div className={`introBlock align-${draft.presentation?.introAlign ?? "left"}`}>{draft.intro.map((p, i) => editMode ? <textarea key={i} className="paragraphEdit" value={p} onChange={(e) => updateArrayItem("intro", i, e.target.value)} rows={Math.max(3, Math.ceil(p.length/38))} /> : <p key={i}>{p}</p>)}</div>
                {mainSections.map((section, index) => <SectionPreview key={section.id} section={section} editMode={editMode} updateSection={updateSection} updateParagraph={updateParagraph} canMoveUp={index > 0} canMoveDown={index < mainSections.length - 1} onMove={moveSection}>{(imageMap.get(section.id) ?? []).map((image) => <ImageSlot key={image.id} draftId={draftId} sections={draft.sections} image={image} editMode={editMode} updateImage={updateImage} copyText={copyText} copied={copied} copyPending={copyPending} />)}</SectionPreview>)}
                <div className="closingBlock">{draft.closing.map((p, i) => editMode ? <textarea key={i} className="paragraphEdit" value={p} onChange={(e) => updateArrayItem("closing", i, e.target.value)} rows={Math.max(3, Math.ceil(p.length/38))} /> : <p key={i}>{p}</p>)}</div>
                {draft.sections.filter((section) => section.presentation?.visualStyle === "glossary").map((section) => <SectionPreview key={section.id} section={section} editMode={editMode} updateSection={updateSection} updateParagraph={updateParagraph}>{(imageMap.get(section.id) ?? []).map((image) => <ImageSlot key={image.id} draftId={draftId} sections={draft.sections} image={image} editMode={editMode} updateImage={updateImage} copyText={copyText} copied={copied} copyPending={copyPending} />)}</SectionPreview>)}
                <div className={`tags ${editMode ? "tagsEditing" : ""}`}>{draft.tags.map((tag, i) => editMode ? <input key={i} value={tag} onChange={(e) => updateArrayItem("tags", i, e.target.value)} aria-label={`태그 ${i+1}`} /> : <span key={`${tag}-${i}`}>#{tag.replace(/^#/, "")}</span>)}</div>
              </article>
            </div>
          </div>}

          {planApplicationWarning && <p className="sectionOrderExportNotice" role="status">문단·강조·카드·사진 표현이 편집 계획과 달라요. 원고는 보존했고 내보내기는 가능하지만 ‘검수’ 탭에서 차이를 확인해 주세요.</p>}
          {factIntegrityWarning && <p className="sectionOrderExportNotice" role="alert">확인되지 않았거나 입력과 충돌하는 맛집 정보가 있어 본문·태그·이미지 가이드 내보내기를 잠갔어요. 원고는 보존했으니 ‘검수’ 탭에서 사실 항목을 확인해 주세요.</p>}
          {platformExport && sectionOrderSession?.draftId === draftId && <p className="sectionOrderExportNotice" role="status">내보내기 전에 구간 순서를 적용하거나 취소하세요.</p>}
          {platformExport && sectionOrderSession?.draftId !== draftId && <>
            <div className="previewActionBar"><button className="ghost" onClick={() => scrollPreview("top")}>↑ TOP</button><div className="previewCopyActions">
              {platformExport.html
                ? <button className="secondaryAction" data-copy-platform disabled={copyPending} onClick={() => void copyPlatformDraft("rich")}>{copied === "platform-rich" ? "서식·이미지 복사됨 ✓" : "서식 포함 복사 (이미지)"}</button>
                : <button className="secondaryAction" data-copy-plain disabled={copyPending} onClick={() => void copyPlatformDraft("plain")}>{copied === "platform-plain" ? "텍스트 복사됨 ✓" : "텍스트만 복사"}</button>}
              <button
                type="button"
                className="ghost previewCopyMoreToggle"
                ref={copyMoreToggleRef}
                aria-expanded={copyToolsOpen}
                aria-controls="preview-copy-more-actions"
                onClick={() => setCopyToolsOpen((open) => !open)}
              >{copyToolsOpen ? "추가 복사 닫기" : "추가 복사"}</button>
              <div id="preview-copy-more-actions" className={`previewCopyMoreActions ${copyToolsOpen ? "isOpen" : ""}`}>
                {platformExport.html && <button className="ghost" data-copy-plain aria-disabled={copyPending} onClick={() => void copyFromMoreActions(() => copyPlatformDraft("plain"))}>{copied === "platform-plain" ? "텍스트 복사됨 ✓" : "텍스트만 복사"}</button>}
                <button className="ghost" data-copy-image-guide aria-disabled={copyPending} onClick={() => void copyFromMoreActions(copyImageGuide)}>{copied === "image-guide" ? "가이드 복사됨 ✓" : "이미지 가이드 복사"}</button>
                <button className="ghost" data-copy-tags aria-disabled={copyPending} onClick={() => void copyFromMoreActions(copyTags)}>{copied === "tags" ? "태그 복사됨 ✓" : "태그 복사"}</button>
              </div>
            </div><button className="ghost" onClick={() => scrollPreview("bottom")}>↓ END</button></div>
            <PlatformExportPreview exported={{ ...platformExport, imageGuideText: imageGuideText ?? platformExport.imageGuideText }} feedback={copyFeedback} />
          </>}
        </section>

        <ResponsiveInspector compact={compact} open={compact ? reviewOpen : guideOpen} onDismiss={() => setReviewOpen(false)} tabs={
          <div className="inspectorTabs" role="tablist" aria-label="이미지와 검수" onKeyDown={handleInspectorKeys}>
            {(["images", "qa"] as const).map((tab) => <button key={tab} id={`inspector-tab-${tab}`} role="tab" aria-selected={inspectorTab === tab} aria-controls="inspector-content" tabIndex={inspectorTab === tab ? 0 : -1} className={inspectorTab === tab ? "active" : ""} onClick={() => setInspectorTab(tab)}>{tab === "images" ? "이미지" : "검수"}</button>)}
          </div>
        }>
          <div id="inspector-content" role="tabpanel" aria-labelledby={`inspector-tab-${inspectorTab}`} tabIndex={0}>
          {!draft ? <div className="inspectorEmpty"><span className="inspectorEmptyIcon">✓</span><strong>게시 전 마지막 점검 공간이에요.</strong><p>글을 만들면 아래 항목이 자동으로 채워져요.</p><div className="inspectorEmptyGuide"><div><b>01</b><span><strong>이미지</strong><small>프롬프트와 삽입 위치</small></span></div><div><b>02</b><span><strong>근거자료</strong><small>참고한 자료와 용어</small></span></div><div><b>03</b><span><strong>표현 검수</strong><small>주의 표현과 게시 전 확인</small></span></div></div></div> : inspectorTab === "images" ? <div className="guideRailContent"><div className="guideTitle"><strong>이미지 제작 가이드</strong><span>{draft.images.length}개</span></div>{draft.images.map((image) => <PromptCard key={image.id} image={image} editMode={editMode} updateImage={updateImage} copyText={copyText} copied={copied} copyPending={copyPending} onLocate={locateImage} />)}</div> : <QualityInspector draft={draft} input={{ ...form, platformId: form.platformId || "naver" }} />}
          </div>
        </ResponsiveInspector>
      </div>

      {loading && <div className="generationOverlay" role="status" aria-live="polite"><div className="blotoriStateCard"><img className="loadingMascot" src="/blotori-character-master.png" alt="블로토리" /><div className="blotoriStateEyebrow">BLOTORI IS COMPOSING</div><h2>글과 이미지를 차근차근 엮고 있어요.</h2><p>{loadingStages[loadingStage]}</p><div className="blotoriProgressTrack"><div className="blotoriProgressBar" /></div><div className="blotoriStageList">{loadingStages.map((stage, index) => <div key={stage} className={`blotoriStageRow ${index < loadingStage ? "done" : index === loadingStage ? "active" : ""}`}><span className="stageDot">{index < loadingStage ? "✓" : index + 1}</span><span>{stage}</span></div>)}</div><span className="generationMeta">자료와 문체를 반영해 게시 전 초안을 정리하고 있어요.</span></div></div>}
      {successVisible && draft && <div className="successToast" data-state={factIntegrityWarning ? "fact-blocked" : planApplicationWarning ? "plan-unapplied" : inputAdmissionWarning ? "input-adjusted" : "complete"} role="status" aria-live="polite" aria-atomic="true"><div className="successPaw" aria-hidden="true">{factIntegrityWarning || planApplicationWarning || inputAdmissionWarning ? "!" : "✦"}</div><div>{factIntegrityWarning ? <><strong>원고는 보존했지만 사실 확인이 필요해요.</strong><span>확인되지 않았거나 입력과 충돌하는 맛집 정보가 있어 내보내기를 막았어요. ‘검수’ 탭에서 항목을 확인해 주세요.</span></> : planApplicationWarning ? <><strong>원고는 보존했지만 편집 표현 계획은 적용하지 않았어요.</strong><span>문단·강조·카드·사진 표현이 계획과 달라요. 내보내기는 가능하며 ‘검수’ 탭에서 차이를 확인할 수 있어요.</span></> : inputAdmissionWarning ? <><strong>일부 상세 입력을 제외하고 원고를 완성했어요.</strong><span>원고는 보존했어요. 제외된 입력은 ‘검수’ 탭에서 확인해 주세요.</span></> : <><strong>블로토리가 원고를 완성했어요.</strong><span>제목·이미지·검수 결과까지 확인해 주세요.</span></>}</div><button onClick={() => setSuccessVisible(false)} aria-label="생성 결과 알림 닫기">×</button></div>}
    </main>
  );
}

function SettingGroup({ index, title, description, optional = false, children }: { index: string; title: string; description: string; optional?: boolean; children: ReactNode }) {
  return <section className="settingGroup"><div className="settingGroupHeader"><span>{index}</span><div><div className="settingGroupTitle"><h3>{title}</h3>{optional && <em>선택</em>}</div><p>{description}</p></div></div><div className="settingGroupBody">{children}</div></section>;
}

function QualityInspector({ draft, input }: { draft: BlogDraft; input: GenerateRequest }) {
  const auditFindings = auditDraftBeforePublish(draft, input);
  const grounding = draft.knowledgeGrounding;
  const glossarySection = draft.sections.find((section) => section.presentation?.visualStyle === "glossary");
  const glossaryCount = glossarySection?.paragraphs.length ?? 0;
  return <div className="qualityInspector">
    <div className={`qaSummary ${draft.warnings.length ? "warn" : "ok"}`}><span>{draft.warnings.length ? "확인 필요" : "검수 양호"}</span><strong>{draft.warnings.length ? `${draft.warnings.length}개 표현을 확인해 주세요.` : "현재 감지된 주의 표현이 없어요."}</strong></div>
    <div className="qaChecklist">
      <QaRow status={grounding?.used ? "ok" : "neutral"} title="전문자료 참고" description={grounding?.used ? `${grounding.sourceNames.length}개 자료에서 근거를 참고했어요.` : "이번 글은 등록된 전문자료를 참고하지 않았어요."} />
      <QaRow status={glossaryCount > 0 ? "ok" : "neutral"} title="전문용어 해설" description={glossaryCount > 0 ? `${glossaryCount}개 용어 해설이 포함되어 있어요.` : "추가된 용어해설이 없어요."} />
      <QaRow status={draft.warnings.length ? "warn" : "ok"} title="표현 안전성" description={draft.warnings.length ? "아래 주의 표현을 게시 전에 확인해 주세요." : "현재 감지된 주의 표현이 없어요."} />
    </div>
    <LayoutPlanStatus draft={draft} />
    {auditFindings.length > 0 && <div className="warningList"><strong>게시 전 초안 품질 확인 ({auditFindings.length}건)</strong>{auditFindings.map((finding, index) => <div key={`${finding.code}-${index}`}><span>{finding.severity === "error" ? "!" : "·"}</span><p>{finding.message}</p></div>)}</div>}
    {draft.warnings.length > 0 && <div className="warningList"><strong>주의 표현</strong>{draft.warnings.map((warning, index) => <div key={`${warning}-${index}`}><span>!</span><p>{warning}</p></div>)}</div>}
    {grounding?.used && grounding.sourceNames.length > 0 && <details className="sourceDetails"><summary>참고 자료 보기</summary><ul>{grounding.sourceNames.map((source) => <li key={source}>{source}</li>)}</ul></details>}
  </div>;
}

function QaRow({ status, title, description }: { status: "ok" | "warn" | "neutral"; title: string; description: string }) {
  return <div className={`qaRow ${status}`}><span className="qaIcon">{status === "ok" ? "✓" : status === "warn" ? "!" : "·"}</span><div><strong>{title}</strong><p>{description}</p></div></div>;
}

function SectionPreview({ section, editMode, updateSection, updateParagraph, canMoveUp = false, canMoveDown = false, onMove, children }: {
  section: BlogSection;
  editMode: boolean;
  updateSection: (sectionId: string, patchValue: Partial<BlogSection>) => void;
  updateParagraph: (sectionId: string, index: number, value: string) => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onMove?: (sectionId: string, direction: SectionMoveDirection) => void;
  children: ReactNode;
}) {
  const p = section.presentation;
  return <section data-section-id={section.id} className={`articleSection visual-${p?.visualStyle ?? "standard"}`}>
    {editMode ? <div className="sectionEditHeader"><input aria-label={`${section.heading} 구간 제목`} className="sectionHeadingEdit" value={section.heading} onChange={(e) => updateSection(section.id, { heading: e.target.value })} /><div className="sectionOrderControls" role="group" tabIndex={-1} data-section-order-group={section.id} aria-label={`${section.heading} 구간 순서`}><button type="button" className="ghost" data-move-section={section.id} data-move-direction="up" disabled={!canMoveUp} onClick={() => onMove?.(section.id, "up")}>↑ 위로</button><button type="button" className="ghost" data-move-section={section.id} data-move-direction="down" disabled={!canMoveDown} onClick={() => onMove?.(section.id, "down")}>↓ 아래로</button></div></div> : <h3 className={`align-${p?.headingAlign ?? "left"}`}>{section.heading}</h3>}
    <div className={`sectionBody align-${p?.bodyAlign ?? "left"}`}>{section.paragraphs.map((paragraph, index) => editMode ? <textarea key={index} className="paragraphEdit" value={paragraph} onChange={(e) => updateParagraph(section.id, index, e.target.value)} rows={Math.max(3, Math.ceil(paragraph.length / 38))} /> : <p key={index}>{emphasizedText(paragraph, p?.emphasis)}</p>)}</div>{children}
  </section>;
}

function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="field"><span>{label}</span>{children}</label>; }

function ImageSlot({ draftId, sections, image, editMode, updateImage, copyText, copied, copyPending }: { draftId: string | null; sections: BlogSection[]; image: ImagePlan; editMode: boolean; updateImage: (id: string, patchValue: Partial<ImagePlan>) => void; copyText: (text: string, key: string) => Promise<void>; copied: string; copyPending: boolean }) {
  return <div className="imageSlot" data-image-id={image.id} tabIndex={-1} aria-label={`${image.id} ${image.label} 삽입 위치`}><div className="slotBadge">{image.id}</div>{draftId && <DraftImageControl draftId={draftId} image={image} sections={sections} onChange={updateImage} />}<div className="slotInfo">{editMode ? <><input value={image.label} onChange={(e) => updateImage(image.id, { label: e.target.value })} /><input value={image.placement} onChange={(e) => updateImage(image.id, { placement: e.target.value })} /></> : <><div><strong>{image.label}</strong><span>{image.size}</span></div><p>{image.placement}</p></>}<button disabled={copyPending} onClick={() => copyText(image.prompt, image.id)}>{copied === image.id ? "프롬프트 복사됨 ✓" : "이 이미지 프롬프트 복사"}</button></div></div>;
}

function PromptCard({ image, editMode, updateImage, copyText, copied, copyPending, onLocate }: { onLocate: (id: string) => void; image: ImagePlan; editMode: boolean; updateImage: (id: string, patchValue: Partial<ImagePlan>) => void; copyText: (text: string, key: string) => Promise<void>; copied: string; copyPending: boolean }) {
  return <div className="promptCard"><div className="promptTop"><strong>{image.id}</strong><span>{image.ratio}</span></div>{editMode ? <><input className="promptEdit" value={image.label} onChange={(e) => updateImage(image.id, { label: e.target.value })} /><input className="promptEdit" value={image.placement} onChange={(e) => updateImage(image.id, { placement: e.target.value })} /><textarea className="promptTextarea" value={image.prompt} onChange={(e) => updateImage(image.id, { prompt: e.target.value })} rows={7} /></> : <><p className="promptLabel">{image.label}</p><div className="meta"><span>{image.size}</span><span>{image.placement}</span>{image.continuityMode === "series" && <span>동일 인물 연속 · {image.continuityGroup ?? "series"}</span>}</div><p className="promptText">{image.prompt}</p></>}<button className="copyButton" disabled={copyPending} onClick={() => copyText(image.prompt, image.id)}>{copied === image.id ? "복사됨 ✓" : "프롬프트 복사"}</button><button className="ghost locateImageButton" onClick={() => onLocate(image.id)}>본문 위치 보기</button></div>;
}
