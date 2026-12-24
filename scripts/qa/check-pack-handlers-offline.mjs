// QA-only fallback for environments without Chromium. Exit 1 on a regression.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const source = ts.createSourceFile('BlotoriAssetStudio.tsx',
  readFileSync(new URL('../../app/BlotoriAssetStudio.tsx', import.meta.url), 'utf8'),
  ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const storageSource = ts.createSourceFile('asset-studio-storage.ts',
  readFileSync(new URL('../../lib/infrastructure/asset-studio-storage.ts', import.meta.url), 'utf8'),
  ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const studio = source.statements.find(node => ts.isFunctionDeclaration(node)
  && node.name?.text === 'BlotoriAssetStudio');

function functionSource(nodes, name, file = source) {
  const node = nodes.find(node => ts.isFunctionDeclaration(node) && node.name?.text === name);
  assert.ok(node, `Missing production function: ${name}`);
  return node.getText(file);
}

function constantSource(name, file = source) {
  const declaration = file.statements.flatMap(node => ts.isVariableStatement(node)
    ? [...node.declarationList.declarations] : []).find(node => node.name.getText(file) === name);
  assert.ok(declaration, `Missing production constant: ${name}`);
  return `const ${declaration.getText(file)};`;
}

assert.ok(studio?.body);
const code = ts.transpileModule([
  constantSource('MAX_FILE_BYTES'),
  constantSource('STYLE_KEY', storageSource),
  ...['uid', 'dataUrlToBlob', 'readAsDataUrl'].map(name => functionSource(source.statements, name)),
  ...['browserStorage', 'loadStyles', 'persistImportedStyles']
    .map(name => functionSource(storageSource.statements, name, storageSource)),
  ...source.statements.filter(node => ts.isFunctionDeclaration(node)
    && node.name?.text === 'projectPackStyle').map(node => node.getText(source)),
  ...['importPack', 'exportPack'].map(name => functionSource(studio.body.statements, name)),
  '({ importPack, exportPack, loadStyles });',
].join('\n'), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;

const storage = new Map();
let materialStore = new Map();
const downloads = new Map();
const sandbox = {
  Blob, atob,
  categoryPresets: [], styleIntensity: 3,
  styles: [], materials: [], packStyleIds: [], packMaterialIds: [],
  window: {
    localStorage: { getItem: key => storage.get(key), setItem: (key, val) => storage.set(key, val) },
    setTimeout() {},
  },
  FileReader: class {
    async readAsDataURL(blob) {
      this.result = `data:${blob.type};base64,${Buffer.from(await blob.arrayBuffer()).toString('base64')}`;
      this.onload();
    }
  },
  URL: {
    createObjectURL(blob) {
      const url = `blob:synthetic-${downloads.size + 1}`;
      downloads.set(url, blob);
      return url;
    },
  },
  document: { createElement: () => ({ click() { sandbox.download = this.href; } }) },
  addPackMaterials: async items => {
    const next = new Map(materialStore);
    for (const item of items) {
      assert.ok(!next.has(item.id), 'Duplicate material ID');
      next.set(item.id, item);
    }
    materialStore = next;
  },
  listMaterials: async () => [...materialStore.values()],
  setStyles: styles => { sandbox.styles = styles; },
  setMaterials: materials => { sandbox.materials = materials; },
  setPackComposerOpen() {},
  setNotice: notice => { sandbox.notice = notice; },
};
const handlers = runInNewContext(code, sandbox);
const syntheticText = Buffer.from('synthetic reference only');
const syntheticManuscript = 'QA_UNRELATED_MANUSCRIPT_SENTINEL';
const dna = {
  version: 2, signature: 'synthetic DNA', confidence: 'medium', evidenceSummary: 'fixture',
  voice: {
    summary: 'voice', endings: ['ending'], sentenceRhythm: 'short', paragraphRhythm: 'short',
    transitions: ['next'], lexicalHabits: ['plain'], emotionPattern: 'calm', readerDistance: 'near',
    punctuationHabits: ['period'], avoid: ['jargon'],
    metrics: { avgSentenceChars: 12, avgParagraphSentences: 3, questionRate: 'low', exclamationRate: 'low', emoticonDensity: 'low' },
  },
  mood: {
    summary: 'mood', keywords: ['calm'], warmth: 'warm', energy: 'low', intimacy: 'near',
    informationDensity: 'low', visualMood: 'plain',
  },
  structure: {
    summary: 'structure', openingPatterns: ['intro'], sectionPatterns: ['section'],
    closingPatterns: ['close'], fixedPrinciples: ['plain'], flexiblePatterns: ['flexible'], contentBalance: 'balanced',
  },
  imageRhythm: {
    summary: 'rhythm', cadence: 'steady', grouping: 'single',
    placementRules: ['after'], rolePreferences: ['detail'], adaptationRules: ['adapt'],
  },
  visual: {
    summary: 'visual', alignment: 'left', emphasis: 'plain', whitespace: 'open',
    headingStyle: 'short', decorationHabits: ['plain'], avoid: ['dense'],
  },
  variation: {
    identityFidelity: 0.8, structureFreedom: 0.3, wordingFreedom: 0.6,
    imageFreedom: 0.5, antiRepetitionRules: ['rotate'],
  },
};
const contaminatedDna = {
  ...dna, manuscript: syntheticManuscript,
  voice: {
    ...dna.voice, endings: [...dna.voice.endings, { draft: syntheticManuscript }],
    metrics: { ...dna.voice.metrics, draft: syntheticManuscript },
  },
};
const style = {
  id: 'source-style', name: '합성 문체', signature: '테스트 전용',
  sourceType: 'post', sourceUrl: 'https://example.invalid/synthetic',
  blogDNA: contaminatedDna, defaultIntensity: 4, createdAt: '2020-01-01T00:00:00.000Z',
  updatedAt: '2020-02-01T00:00:00.000Z', manuscript: syntheticManuscript,
};
const material = {
  id: 'source-material', name: 'synthetic.txt', type: 'text/plain', size: syntheticText.length,
  updatedAt: style.updatedAt, dataUrl: `data:text/plain;base64,${syntheticText.toString('base64')}`,
};
const fixture = JSON.stringify({
  kind: 'blotori-pack', version: 1, styles: [style], materials: [{ ...material, draft: syntheticManuscript }],
  draft: syntheticManuscript,
});

async function importFixture() {
  const target = { files: [new Blob([fixture])], value: 'synthetic.blotori' };
  await handlers.importPack({ target });
  assert.match(sandbox.notice, /문체 1개와 자료 1개를 가져왔어요/);
  assert.equal(target.value, '');
  sandbox.styles = handlers.loadStyles(); // Simulate reload from persisted styles.
}

await importFixture();
const firstStyle = sandbox.styles[0];
const firstMaterial = sandbox.materials[0];
await importFixture();
const legacyStyle = { ...style, id: 'legacy-style' };
const persistedStyles = JSON.stringify(sandbox.styles);
// Simulate a profile persisted before this fix, bypassing the import handler.
const [styleKey] = storage.keys();
storage.set(styleKey, JSON.stringify([...sandbox.styles, legacyStyle]));
sandbox.styles = handlers.loadStyles();
sandbox.packStyleIds = sandbox.styles.map(item => item.id);
sandbox.packMaterialIds = sandbox.materials.map(item => item.id);
await handlers.exportPack();
assert.ok(sandbox.download, sandbox.notice);
const raw = await downloads.get(sandbox.download).text();
const exported = JSON.parse(raw);

const checks = [
  ['metadata and bytes', () => {
    assert.equal(exported.kind, 'blotori-pack');
    assert.equal(exported.version, 1);
    for (const item of exported.styles) {
      for (const key of ['name', 'signature', 'sourceType', 'sourceUrl', 'defaultIntensity', 'createdAt']) {
        assert.equal(item[key], style[key], key);
      }
      if (item.id === legacyStyle.id) continue;
      assert.notEqual(item.id, style.id);
      assert.notEqual(item.updatedAt, style.updatedAt);
      assert.ok(Number.isFinite(Date.parse(item.updatedAt)));
    }
    for (const item of exported.materials) {
      for (const key of ['name', 'type', 'size', 'dataUrl']) assert.equal(item[key], material[key], key);
      assert.notEqual(item.id, material.id);
      assert.notEqual(item.updatedAt, material.updatedAt);
      assert.ok(Number.isFinite(Date.parse(item.updatedAt)));
    }
  }],
  ['existing records preserved', () => {
    assert.equal(JSON.stringify(sandbox.styles.find(item => item.id === firstStyle.id)), JSON.stringify(firstStyle));
    assert.equal(materialStore.get(firstMaterial.id), firstMaterial);
  }],
  ['repeat import behavior preserved', () => {
    assert.deepEqual([JSON.parse(persistedStyles).length, exported.materials.length], [2, 2]);
    assert.equal(new Set(JSON.parse(persistedStyles).map(item => item.id)).size, 2);
    assert.equal(new Set(exported.materials.map(item => item.id)).size, 2);
  }],
  ['unrelated fields excluded on import', () => {
    assert.ok(!persistedStyles.includes(syntheticManuscript));
    assert.deepEqual(JSON.parse(persistedStyles)[0].blogDNA, dna);
  }],
  ['unrelated fields excluded on export, including legacy storage', () => {
    assert.equal(exported.styles.length, 3);
    assert.ok(!raw.includes(syntheticManuscript));
    assert.deepEqual(exported.styles.find(item => item.id === legacyStyle.id).blogDNA, dna);
    assert.ok(storage.get(styleKey).includes(syntheticManuscript), 'export must not rewrite legacy storage');
  }],
  ['malformed material type cannot carry unrelated data', async () => {
    const invalidType = { draft: syntheticManuscript };
    const rawPack = JSON.stringify({
      kind: 'blotori-pack', version: 1, styles: [], materials: [{ ...material, type: invalidType }],
    });
    const target = { files: [new Blob([rawPack])], value: 'synthetic.blotori' };
    await handlers.importPack({ target });
    assert.match(sandbox.notice, /문체 0개와 자료 1개를 가져왔어요/);
    const latestMaterial = sandbox.materials.at(-1);
    assert.equal(latestMaterial.type, 'text/plain');

    // A legacy record could already have persisted this malformed field.
    sandbox.materials = [{ ...latestMaterial, type: invalidType }];
    sandbox.packStyleIds = [];
    sandbox.packMaterialIds = [latestMaterial.id];
    sandbox.download = undefined;
    await handlers.exportPack();
    assert.ok(sandbox.download, sandbox.notice);
    const output = await downloads.get(sandbox.download).text();
    assert.ok(!output.includes(syntheticManuscript));
    assert.equal(JSON.parse(output).materials[0].type, 'text/plain');
    assert.equal(JSON.parse(output).materials[0].dataUrl, material.dataUrl);
  }],
];

for (const [label, check] of checks) {
  try {
    await check();
    console.log(`PASS ${label}`);
  } catch (error) {
    console.error(`FAIL ${label}: ${error.message}`);
    process.exitCode = 1;
  }
}
