/** Filesystem-independent routing for the local knowledge organizer. */
import path from "node:path";

export const CANONICAL_DIRECTORIES = [
  "_meta/source-links",
  "_incoming/unclassified",
  "_research-only",
  "rehabilitation/guidelines",
  "rehabilitation/anatomy-kinesiology",
  "rehabilitation/cervical-neck",
  "rehabilitation/thoracic",
  "rehabilitation/shoulder",
  "rehabilitation/lumbar",
  "rehabilitation/hip-pelvis",
  "rehabilitation/knee",
  "rehabilitation/ankle-foot",
  "rehabilitation/posture",
  "rehabilitation/exercise/general",
  "rehabilitation/exercise/workplace",
  "patient-education/general",
  "patient-education/behavior-change",
  "patient-education/health-literacy",
  "pain-science/chronic-pain",
  "pain-science/central-sensitization",
  "pain-science/multimodal",
  "seo/naver",
  "seo/tistory",
  "seo/wordpress",
  "seo/writing-psychology",
];

const ROOT_META_FILES = new Set([
  "SOURCES.csv",
  "RAG_INGESTION_POLICY.md",
  "README_KO.md",
  "LICENSES.md",
]);

function slug(value) {
  return (value || "").toLowerCase().replace(/[_\s]+/g, "-");
}

function resolveFromManifest(row) {
  const domain = slug(row.domain);
  const topic = slug(row.topic);
  const commercialStatus = (row.commercial_status || "").toUpperCase();

  if (commercialStatus === "RESEARCH_ONLY") return "_research-only";

  if (domain === "rehabilitation") {
    if (topic.includes("guideline")) return "rehabilitation/guidelines";
    if (topic.includes("neck") || topic.includes("cervical")) return "rehabilitation/cervical-neck";
    if (topic.includes("thoracic")) return "rehabilitation/thoracic";
    if (topic.includes("shoulder") || topic.includes("rotator")) return "rehabilitation/shoulder";
    if (topic.includes("lumbar") || topic.includes("low-back")) return "rehabilitation/lumbar";
    if (topic.includes("hip") || topic.includes("pelvis")) return "rehabilitation/hip-pelvis";
    if (topic.includes("knee")) return "rehabilitation/knee";
    if (topic.includes("ankle") || topic.includes("foot")) return "rehabilitation/ankle-foot";
    if (topic.includes("posture")) return "rehabilitation/posture";
    if (topic.includes("workplace") || topic.includes("office")) return "rehabilitation/exercise/workplace";
    if (topic.includes("exercise")) return "rehabilitation/exercise/general";
    if (topic.includes("anatom") || topic.includes("kines")) return "rehabilitation/anatomy-kinesiology";
    return "rehabilitation/exercise/general";
  }

  if (domain === "patient-education") {
    if (topic.includes("behaviour") || topic.includes("behavior") || topic.includes("motivational")) return "patient-education/behavior-change";
    if (topic.includes("literacy")) return "patient-education/health-literacy";
    return "patient-education/general";
  }

  if (domain === "pain-science") {
    if (topic.includes("central-sensit")) return "pain-science/central-sensitization";
    if (topic.includes("multimodal") || topic.includes("psychological")) return "pain-science/multimodal";
    return "pain-science/chronic-pain";
  }

  if (domain === "seo") {
    if (topic.includes("naver")) return "seo/naver";
    if (topic.includes("tistory")) return "seo/tistory";
    if (topic.includes("wordpress")) return "seo/wordpress";
    return "seo/writing-psychology";
  }

  return null;
}

function resolveByKeywords(fileName) {
  const name = fileName.toLowerCase().replace(/[_-]+/g, " ");
  const has = (...terms) => terms.some((term) => name.includes(term));

  if (has("naver", "네이버")) return "seo/naver";
  if (has("tistory", "티스토리")) return "seo/tistory";
  if (has("wordpress")) return "seo/wordpress";
  if (has("copywriting", "writing psychology", "psychology of writing", "작문", "글쓰기", "대화기술", "심리학")) return "seo/writing-psychology";

  if (has("patient education", "환자교육")) return "patient-education/general";
  if (has("motivational interviewing", "behaviour change", "behavior change", "동기강화")) return "patient-education/behavior-change";
  if (has("health literacy", "low literacy", "건강문해")) return "patient-education/health-literacy";

  if (has("central sensitization", "central sensitisation", "중추감작")) return "pain-science/central-sensitization";
  if (has("pain neuroscience", "chronic pain", "통증과학", "만성통증")) return "pain-science/chronic-pain";
  if (has("psychological treatment", "multimodal", "multidisciplinary")) return "pain-science/multimodal";

  if (has("guideline", "clinical practice guideline", "who package", "가이드라인")) return "rehabilitation/guidelines";
  if (has("cervical", "neck pain", "forward head", "목통증", "거북목", "전방머리")) return "rehabilitation/cervical-neck";
  if (has("thoracic", "흉추")) return "rehabilitation/thoracic";
  if (has("shoulder", "rotator cuff", "견관절", "어깨", "회전근개")) return "rehabilitation/shoulder";
  if (has("lumbar", "low back", "back pain", "요통", "허리")) return "rehabilitation/lumbar";
  if (has("hip", "pelvis", "고관절", "골반")) return "rehabilitation/hip-pelvis";
  if (has("knee", "무릎")) return "rehabilitation/knee";
  if (has("ankle", "foot", "발목", "족부")) return "rehabilitation/ankle-foot";
  if (has("posture", "자세")) return "rehabilitation/posture";
  if (has("workplace", "office worker", "사무직")) return "rehabilitation/exercise/workplace";
  if (has("exercise", "rehabilitation program", "운동", "재활")) return "rehabilitation/exercise/general";
  if (has("anatomy", "kinesiology", "biomechanics", "해부학", "운동학", "생체역학")) return "rehabilitation/anatomy-kinesiology";

  return "_incoming/unclassified";
}

function extractSourceId(fileName, manifest) {
  const match = fileName.toUpperCase().match(/^([A-Z]{1,4}\d{1,4})(?:[_\-\s.]|$)/);
  if (!match) return null;
  return manifest.has(match[1]) ? match[1] : null;
}

export function classifyKnowledgeFile(fileName, manifest) {
  if (path.extname(fileName).toLowerCase() === ".url") {
    return { destinationDir: "_meta/source-links", reason: "source link" };
  }
  if (ROOT_META_FILES.has(fileName)) {
    return { destinationDir: "_meta", reason: "knowledge metadata" };
  }
  const sourceId = extractSourceId(fileName, manifest);
  if (!sourceId) {
    return { destinationDir: resolveByKeywords(fileName), reason: "filename keyword fallback" };
  }
  const destinationDir = resolveFromManifest(manifest.get(sourceId));
  return destinationDir
    ? { destinationDir, reason: `manifest ${sourceId}` }
    : { destinationDir: "_incoming/unclassified", reason: `manifest ${sourceId}: unknown domain` };
}
