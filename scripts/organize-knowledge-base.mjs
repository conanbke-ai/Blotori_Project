import { existsSync, promises as fs, readFileSync } from "node:fs";
import path from "node:path";
import { CANONICAL_DIRECTORIES, classifyKnowledgeFile } from "./knowledge/organization-policy.mjs";

const projectRoot = process.cwd();
const knowledgeRoot = path.resolve(projectRoot, process.env.BLOTORI_KNOWLEDGE_DIR || "knowledge-base");
const manifestPath = path.join(knowledgeRoot, "_meta", "SOURCES.csv");
const apply = process.argv.includes("--apply");

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];
    if (char === '"' && quoted && next === '"') {
      field += '"';
      i += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(field);
      field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") i += 1;
      row.push(field);
      field = "";
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
    } else {
      field += char;
    }
  }

  if (field || row.length) {
    row.push(field);
    if (row.some((value) => value.trim())) rows.push(row);
  }

  if (!rows.length) return [];
  const headers = rows[0].map((value) => value.trim());
  return rows.slice(1).map((values) => Object.fromEntries(headers.map((header, index) => [header, (values[index] ?? "").trim()])));
}

function loadManifest() {
  if (!existsSync(manifestPath)) return new Map();
  const rows = parseCsv(readFileSync(manifestPath, "utf8"));
  return new Map(rows.filter((row) => row.source_id).map((row) => [row.source_id.toUpperCase(), row]));
}

function isCanonicalPath(relativePath) {
  const normalized = relativePath.split(path.sep).join("/");
  return CANONICAL_DIRECTORIES.some((dir) => normalized === dir || normalized.startsWith(`${dir}/`));
}

async function collectCandidates(root) {
  const files = [];
  async function walk(current) {
    for (const entry of await fs.readdir(current, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue;
      const full = path.join(current, entry.name);
      const relative = path.relative(root, full);
      if (entry.isDirectory()) {
        if (isCanonicalPath(relative)) continue;
        await walk(full);
        continue;
      }
      if (relative === "README.md") continue;
      files.push(full);
    }
  }
  await walk(root);
  return files;
}

async function uniqueDestination(directory, fileName) {
  const parsed = path.parse(fileName);
  let target = path.join(directory, fileName);
  let counter = 2;
  while (existsSync(target)) {
    target = path.join(directory, `${parsed.name}_${counter}${parsed.ext}`);
    counter += 1;
  }
  return target;
}

if (!existsSync(knowledgeRoot)) throw new Error(`knowledge-base를 찾지 못했습니다: ${knowledgeRoot}`);
const manifest = loadManifest();
const candidates = await collectCandidates(knowledgeRoot);
const plan = [];

for (const sourcePath of candidates) {
  const fileName = path.basename(sourcePath);
  const relative = path.relative(knowledgeRoot, sourcePath).split(path.sep).join("/");
  const { destinationDir, reason } = classifyKnowledgeFile(fileName, manifest);

  const destination = path.join(knowledgeRoot, destinationDir, fileName);
  if (path.resolve(sourcePath) === path.resolve(destination)) continue;
  plan.push({ sourcePath, relative, destinationDir, fileName, reason });
}

console.log(`Blotori Knowledge Base organizer · ${apply ? "APPLY" : "DRY RUN"}`);
console.log(`root: ${knowledgeRoot}`);
console.log(`files to organize: ${plan.length}`);
console.log("");

for (const item of plan) {
  console.log(`- ${item.relative}`);
  console.log(`  -> ${item.destinationDir}/${item.fileName} (${item.reason})`);
}

if (!apply) {
  console.log("\n실제 이동 전 미리보기입니다. 적용하려면 `npm run knowledge:organize`를 실행하세요.");
  process.exit(0);
}

for (const directory of CANONICAL_DIRECTORIES) {
  await fs.mkdir(path.join(knowledgeRoot, directory), { recursive: true });
}

for (const item of plan) {
  const directory = path.join(knowledgeRoot, item.destinationDir);
  await fs.mkdir(directory, { recursive: true });
  const target = await uniqueDestination(directory, item.fileName);
  await fs.rename(item.sourcePath, target);
}

console.log(`\n정리 완료: ${plan.length}개 파일 이동`);
console.log("분류되지 않은 파일은 knowledge-base/_incoming/unclassified에서 확인하세요.");
