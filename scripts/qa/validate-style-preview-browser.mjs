import assert from "node:assert/strict";
import { chromium } from "playwright";

const app = new URL(process.argv[2] ?? "http://127.0.0.1:3100/");
assert.ok(["http:", "https:"].includes(app.protocol) && ["localhost", "127.0.0.1"].includes(app.hostname));
assert.ok(!app.username && !app.password && app.pathname === "/" && !app.search && !app.hash);

const savedStyle = {
  id: "style-preview-fixture",
  name: "합성 저장 문체",
  sourceType: "manual",
  signature: "미리보기 검사에만 쓰는 합성 문체",
  defaultIntensity: 4,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
  const blockedRequests = [];
  await context.route("**/*", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== app.origin || (url.pathname.startsWith("/api/") && request.method() !== "GET")) {
      blockedRequests.push({ external: url.origin !== app.origin, method: request.method() });
      return route.abort();
    }
    if (url.pathname === "/api/health") {
      return route.fulfill({ json: { ok: true, keyDetected: false, verified: false, message: "Isolated style preview QA" } });
    }
    return route.continue();
  });
  await context.addInitScript((profile) => {
    localStorage.setItem("blotori.style-profiles.v1", JSON.stringify([profile]));
  }, savedStyle);

  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  const response = await page.goto(app.href, { waitUntil: "domcontentloaded" });
  assert.equal(response?.status(), 200);
  await page.locator('.draftStorageStatus[data-state="ready"]').waitFor();

  const fieldSelect = (label) => page.locator("label.field")
    .filter({ has: page.getByText(label, { exact: true }) }).locator("select");
  const style = fieldSelect("스타일 선택");
  const intensity = fieldSelect("문체 강도");
  const preview = page.locator(".stylePreviewFloating");
  const settings = page.getByRole("button", { name: "작성 설정 열기 또는 접기" });
  const mildTitle = "공복 커피가 속을 불편하게 만들 수 있는 이유";
  const strongTitle = "공복 커피가 속을 긁는 느낌이라면? ‘커피 탓’보다 먼저 볼 4가지";

  await style.focus();
  await style.selectOption("builtin:auto");
  await preview.getByText(/자동 추천은 실제 주제와 목적/).waitFor();

  await style.selectOption("builtin:easy-expert");
  await intensity.focus();
  await intensity.selectOption("1");
  await preview.getByText(mildTitle, { exact: true }).waitFor();
  await preview.getByText("강도 1 · 절제됨", { exact: true }).waitFor();
  await intensity.selectOption("5");
  await preview.getByText(strongTitle, { exact: true }).waitFor();
  await preview.getByText("강도 5 · 개성 강함", { exact: true }).waitFor();

  await style.focus();
  await style.selectOption("builtin:custom");
  await preview.getByText(/직접 설정 문체는/).waitFor();
  await style.selectOption("builtin:easy-expert");
  await preview.getByText(strongTitle, { exact: true }).waitFor();

  await style.selectOption("saved:" + savedStyle.id);
  await page.locator(".selectedStyleCard").getByText(savedStyle.name, { exact: true }).waitFor();
  await preview.waitFor({ state: "detached" });

  await fieldSelect("상위 카테고리").selectOption("health");
  const categoryOption = style.locator('option[value^="category:"]').first();
  const categoryValue = await categoryOption.getAttribute("value");
  assert.ok(categoryValue);
  await style.focus();
  await style.selectOption(categoryValue);
  await page.locator(".categoryPresetCard").waitFor();
  await preview.waitFor({ state: "detached" });

  await style.selectOption("builtin:easy-expert");
  await intensity.selectOption("1");
  await intensity.focus();
  await preview.getByText(mildTitle, { exact: true }).waitFor();
  // At this width the desktop settings disclosure is visible.
  await page.setViewportSize({ width: 1160, height: 900 });
  await settings.click();
  await style.waitFor({ state: "detached" });
  await preview.waitFor({ state: "detached" });
  await settings.click();
  await style.hover();
  await preview.getByText(mildTitle, { exact: true }).waitFor();
  await page.mouse.move(0, 0);
  await preview.waitFor({ state: "detached" });
  await style.focus();
  await preview.getByText(mildTitle, { exact: true }).waitFor();

  assert.deepEqual(pageErrors, []);
  assert.deepEqual(blockedRequests, []);
  console.log("PASS real composer style preview: builtin, intensity, auto, custom, saved, category, settings remount");
} finally {
  await browser.close();
}
