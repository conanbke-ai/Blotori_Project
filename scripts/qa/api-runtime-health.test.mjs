import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

function loadTs(url, imports = {}, env = {}) {
  const src = fs.readFileSync(url, "utf8");
  const out = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const exports = {};
  vm.runInNewContext(out, {
    exports, URL, Error, process: { env },
    require(name) {
      if (!Object.hasOwn(imports, name)) throw new Error("Unexpected import: " + name);
      return imports[name];
    },
  });
  return exports;
}

async function probe(env, verify, providerResult = "OK") {
  let constructed = 0;
  let called = 0;
  class ProviderStub {
    constructor({ apiKey }) {
      constructed++;
      assert.equal(apiKey, env.OPENAI_API_KEY);
      if (!env.OPENAI_API_KEY) throw new Error("Provider cannot be constructed without a key");
      this.responses = { create: async (request) => {
        called++;
        assert.equal(request.model, env.OPENAI_MODEL || "gpt-5.6-luna");
        assert.equal(request.input, "Reply with only OK.");
        assert.equal(request.max_output_tokens, 16);
        if (providerResult instanceof Error) throw providerResult;
        return { output_text: providerResult };
      } };
    }
  }
  const fromRoot = (path) => new URL("../../" + path, import.meta.url);
  const domain = loadTs(fromRoot("lib/domain/api-runtime-health.ts"));
  const application = loadTs(fromRoot("lib/application/api-runtime-health.ts"), {
    "../domain/api-runtime-health": domain,
  });
  const adapter = loadTs(fromRoot("lib/infrastructure/openai-health-adapter.ts"), {
    openai: ProviderStub,
  });
  const runtime = loadTs(fromRoot("lib/infrastructure/api-runtime-health-runtime.ts"), {
    "../application/api-runtime-health": application,
    "./openai-health-adapter": adapter,
  }, env);
  const imports = {
    "next/server": { NextResponse: { json:(payload, init={}) => new Response(JSON.stringify(payload), {status:init.status??200}) } },
    "../../../lib/infrastructure/api-runtime-health-runtime": runtime,
  };
  const routePath = process.env.BLOTORI_TEST_HEALTH_ROUTE;
  const { GET } = loadTs(routePath || new URL("../../app/api/health/route.ts", import.meta.url), imports, env);
  const response = await GET(new Request("http://fixture.local/api/health" + (verify ? "?verify=1" : "")));
  return { status:response.status, body:await response.json(), constructed, called };
}

for (const verify of [false, true]) {
  test("explicit mock without credentials never verifies a provider: verify=" + verify, async () => {
    const result = await probe({ BLOTORI_MOCK_MODE:"true" }, verify);
    assert.equal(result.status, 200);
    assert.equal(result.body.ok, true);
    assert.equal(result.body.mockMode, true);
    assert.equal(result.body.model, "local-mock");
    assert.equal(result.body.keyDetected, false);
    assert.equal(result.body.verified, false);
    assert.equal(result.body.knowledge.ready, false);
    assert.deepEqual([result.constructed, result.called], [0, 0]);
  });
}
for (const mode of [undefined, "false", "TRUE"]) {
  test("missing key is not ready without explicit mock: " + mode, async () => {
    const result = await probe(mode ? {BLOTORI_MOCK_MODE:mode} : {}, true);
    assert.equal(result.body.ok, false);
    assert.equal(result.body.verified, false);
    assert.equal(Object.hasOwn(result.body,"mockMode"), false);
    assert.deepEqual([result.constructed,result.called],[0,0]);
  });
}
test("a configured provider has priority, while not connecting on a normal status check", async () => {
  const result = await probe({ OPENAI_API_KEY:"fixture-not-a-real-key", BLOTORI_MOCK_MODE:"true" }, false);
  assert.equal(result.body.ok, true);
  assert.equal(result.body.keyDetected, true);
  assert.equal(result.body.verified, false);
  assert.deepEqual([result.constructed,result.called],[0,0]);
});
test("configured provider verify success and error use only the stub", async () => {
  const env = {OPENAI_API_KEY:"fixture-not-a-real-key", OPENAI_MODEL:"fixture-model", BLOTORI_MOCK_MODE:"true"};
  const success = await probe(env, true, "  " + "A".repeat(35) + "  ");
  const failure = await probe(env, true, new Error("fixture unavailable"));
  assert.equal(success.body.sample, "A".repeat(32));
  assert.equal(success.body.model, "fixture-model");
  assert.equal(success.constructed, 1);
  assert.equal(success.body.verified, true);
  assert.equal(success.called, 1);
  assert.equal(failure.status, 502);
  assert.equal(failure.body.ok, false);
  assert.equal(failure.body.verified, true);
  assert.equal(failure.body.message, "fixture unavailable");
  assert.equal(failure.called, 1);
});
