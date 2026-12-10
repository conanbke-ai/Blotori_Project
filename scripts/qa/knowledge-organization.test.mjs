import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { classifyKnowledgeFile } from "../knowledge/organization-policy.mjs";

test("source manifest wins over a conflicting filename keyword", () => {
  const manifest = new Map([["R01", { domain: "rehabilitation", topic: "cervical" }]]);
  assert.deepEqual(classifyKnowledgeFile("R01_naver.pdf", manifest),
    { destinationDir: "rehabilitation/cervical-neck", reason: "manifest R01" });
});

test("research-only and link routing remain separate", () => {
  const manifest = new Map([["R01", { domain: "rehabilitation", commercial_status: "RESEARCH_ONLY" }]]);
  assert.equal(classifyKnowledgeFile("R01_naver.pdf", manifest).destinationDir, "_research-only");
  assert.equal(classifyKnowledgeFile("R01.URL", manifest).destinationDir, "_meta/source-links");
});

test("metadata, filename fallback, and unclassified fallback retain exact destinations", () => {
  const empty = new Map();
  assert.equal(classifyKnowledgeFile("LICENSES.md", empty).destinationDir, "_meta");
  assert.equal(classifyKnowledgeFile("회전근개.pdf", empty).destinationDir, "rehabilitation/shoulder");
  assert.equal(classifyKnowledgeFile("mystery.pdf", empty).destinationDir, "_incoming/unclassified");
});

test("unknown manifest domain is not promoted by a suggestive filename", () => {
  const manifest = new Map([["R01", { domain: "unknown", topic: "cervical" }]]);
  assert.deepEqual(classifyKnowledgeFile("R01_naver.pdf", manifest), {
    destinationDir: "_incoming/unclassified",
    reason: "manifest R01: unknown domain",
  });
});

test("dry-run reports unknown manifest domain without moving or writing any file", (t) => {
  const root = mkdtempSync(path.join(os.tmpdir(), "blotori-knowledge-test-"));
  t.after(() => rmSync(root, { recursive: true }));
  mkdirSync(path.join(root, "_meta"));
  writeFileSync(path.join(root, "_meta", "SOURCES.csv"),
    "source_id,domain,topic,commercial_status\nR01,unknown,cervical,\nR02,rehabilitation,cervical,RESEARCH_ONLY\n");
  writeFileSync(path.join(root, "R01_naver.pdf"), "synthetic placeholder only");
  writeFileSync(path.join(root, "R02_naver.pdf"), "synthetic placeholder only");
  const snapshot = () => Object.fromEntries(readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile()).map((entry) => {
      const full = path.join(entry.parentPath ?? entry.path, entry.name);
      return [path.relative(root, full), [readFileSync(full).toString("hex"), statSync(full).mtimeMs]];
    }));
  const before = snapshot();
  const pathsBefore = readdirSync(root, { recursive: true }).sort();
  const command = fileURLToPath(new URL("../organize-knowledge-base.mjs", import.meta.url));
  const output = execFileSync(process.execPath, [command], {
    env: { ...process.env, BLOTORI_KNOWLEDGE_DIR: root }, encoding: "utf8",
  });
  assert.match(output, /_incoming\/unclassified\/R01_naver\.pdf/);
  assert.match(output, /_research-only\/R02_naver\.pdf/);
  assert.deepEqual(snapshot(), before);
  assert.deepEqual(readdirSync(root, { recursive: true }).sort(), pathsBefore);
});
