import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const suites = [
  "validate-dual-origin-draft-storage.mjs",
  "validate-pack-dual-origin.mjs",
  "validate-editorial-visual-dual-origin.mjs",
  "validate-editorial-visual-grammar.mjs",
  "validate-mobile-copy-toolbar.mjs",
  "validate-image-clipboard-dual-origin.mjs",
  "validate-layout-plan-feedback-dual-origin.mjs",
  "validate-food-preview-decoration-browser.mjs",
];

function privateIPv4(hostname) {
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(hostname)) return false;
  const [first, second] = hostname.split(".").map(Number);
  return first === 10 || (first === 172 && second >= 16 && second <= 31)
    || (first === 192 && second === 168);
}

function qaOrigin(name, local) {
  const input = process.env[name];
  if (!input) throw new Error(`${name} is required; start an isolated keyless mock server first.`);
  const url = new URL(input);
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password
      || url.pathname !== "/" || url.search || url.hash || (local ? !loopback : !privateIPv4(url.hostname))) {
    throw new Error(`${name} must be a plain ${local ? "loopback" : "private LAN IPv4"} origin.`);
  }
  return url.origin;
}

async function verifyKeylessServer(origin) {
  const result = await fetch(new URL("/api/ops/health", origin), {
    redirect: "error",
    signal: AbortSignal.timeout(6000),
  });
  // With no API key the existing endpoint returns 503, by design.
  const health = await result.json();
  if (result.status !== 503 || health.service !== "blotori" ||
      health.dependencies?.openai !== "missing" || health.dependencies?.rag !== "disabled") {
    throw new Error("QA server must have no OpenAI key and RAG must be disabled.");
  }
}

async function run() {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--list") {
    console.log(suites.join("\n"));
    return 0;
  }
  if (args.length) throw new Error("Usage: npm run qa:browser:dual [-- --list]");
  if (process.env.BLOTORI_MOCK_MODE !== "true" || process.env.BLOTORI_RAG_ENABLED !== "false") {
    throw new Error("Set BLOTORI_MOCK_MODE=true and BLOTORI_RAG_ENABLED=false with an isolated keyless test server.");
  }
  const local = qaOrigin("BLOTORI_LOCAL_URL", true);
  const network = qaOrigin("BLOTORI_NETWORK_URL", false);
  await Promise.all([verifyKeylessServer(local), verifyKeylessServer(network)]);

  for (const suite of suites) {
    console.log(`\n=== ${suite} ===`);
    const child = spawnSync(process.execPath, [`scripts/qa/${suite}`], {
      cwd: root, stdio: "inherit",
      env: { ...process.env, BLOTORI_LOCAL_URL: local, BLOTORI_NETWORK_URL: network },
    });
    if (child.error) throw child.error;
    if (child.status !== 0) {
      console.error(`${suite} did not pass${child.signal ? ` (${child.signal})` : ""}.`);
      return child.status ?? 1;
    }
  }
  return 0;
}

try {
  process.exitCode = await run();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
