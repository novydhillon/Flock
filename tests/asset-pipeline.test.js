import { measureRig, checkReference, measureExport } from '../scripts/measure-livestock.mjs';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { assetShape, validateAssets } from '../scripts/asset-pipeline.mjs';

const source = 'src/assets/actors/model.json';
const consumer = 'src/rendering/example.js';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'flock-assets-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'src/assets/actors'), { recursive: true });
  mkdirSync(join(root, 'src/rendering'), { recursive: true });
  const save = (path, content) => writeFileSync(join(root, path), JSON.stringify(content));
  const recipe = { pivot: [0, 0, 0], material: 'wood', rate: 0.5 };
  const catalog = {
    version: 1,
    maxGzipBytes: 128,
    licenses: { flock: { rightsHolder: 'Example', origin: 'Fixture', terms: 'Fixture only' } },
    assets: [{ id: 'model', source, consumers: [consumer], license: 'flock', maxBytes: 96 }],
  };
  const contracts = {
    model: {
      shape: assetShape(recipe),
      bindings: {
        vectors: [['pivot']],
        positive: [['rate']],
        references: [{ values: [['material']], allowed: ['wood', 'clay'] }],
      },
    },
  };
  writeFileSync(join(root, consumer), "import model from '../assets/actors/model.json' with { type: 'json' };");
  save(source, recipe);
  save('src/assets/catalog.json', catalog);
  save('src/assets/contracts.json', contracts);
  return { root, save, recipe, catalog };
}

test('compatible source swaps produce a new canonical hash while formatting changes do not', (t) => {
  const { root, save, recipe } = fixture(t);
  const [original] = validateAssets(root).assets;
  writeFileSync(join(root, source), JSON.stringify(recipe, null, 4) + '\n');
  assert.equal(validateAssets(root).assets[0].sha256, original.sha256);
  save(source, { ...recipe, pivot: [0, 0.25, 0], material: 'clay', rate: 0.65 });
  assert.notEqual(validateAssets(root).assets[0].sha256, original.sha256);
});

test('missing pivots, broken material links, invalid rates and absent sources identify the editable file', (t) => {
  const { root, save, recipe } = fixture(t);
  save(source, { material: 'wood', rate: 0.5 });
  assert.throws(() => validateAssets(root), /model\.json: \$\.pivot is required/);
  save(source, { ...recipe, material: 'missing' });
  assert.throws(() => validateAssets(root), /model\.json: material references unknown value "missing"/);
  save(source, { ...recipe, rate: -1 });
  assert.throws(() => validateAssets(root), /model\.json: rate must be positive/);
  rmSync(join(root, source));
  assert.throws(() => validateAssets(root), /model\.json: ENOENT/);
});

test('the build rejects stale consumers, unknown asset dependencies, missing licenses and excess payload', (t) => {
  const { root, catalog, save } = fixture(t);
  const entry = catalog.assets[0];
  const updateCatalog = () => save('src/assets/catalog.json', catalog);
  entry.dependencies = ['absent'];
  updateCatalog();
  assert.throws(() => validateAssets(root), /model\.json: missing runtime dependency absent/);
  entry.dependencies = ['model'];
  updateCatalog();
  assert.throws(() => validateAssets(root), /model\.json: cyclic asset dependency at model/);
  entry.dependencies = [];
  entry.consumers = ['src/rendering/other.js'];
  updateCatalog();
  assert.throws(() => validateAssets(root), /model\.json: consumer declarations must match static imports/);
  entry.consumers = [consumer];
  entry.license = 'missing';
  updateCatalog();
  assert.throws(() => validateAssets(root), /model\.json: unknown or incomplete license metadata/);
  entry.license = 'flock';
  entry.maxBytes = 2;
  updateCatalog();
  assert.throws(() => validateAssets(root), /model\.json: compiled payload .* exceeds 2/);
});

test('all checked-in authored recipes are valid and have unique source hashes', () => {
  const { assets } = validateAssets();
  assert.equal(new Set(assets.map(({ sha256 }) => sha256)).size, assets.length);
  assert.ok(assets.some(({ source }) => source.startsWith('src/assets/actors/')));
  assert.ok(assets.some(({ source }) => source.startsWith('src/assets/environment/')));
});

test('game recipes reject edits that exceed rendering budgets or lose a bound material', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'flock-game-assets-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const folder of ['assets', 'rendering']) {
    cpSync(new URL(`../src/${folder}`, import.meta.url), join(root, 'src', folder), { recursive: true });
  }
  for (const { area, asset, edit, error } of [
    {
      area: 'environment',
      asset: 'water',
      edit: (data) => {
        data.flow.texture.size = 10 ** 10;
      },
      error: /water\.json: flow\.texture\.size must be an integer/,
    },
    {
      area: 'environment',
      asset: 'meadow',
      edit: (data) => {
        data.terrain.textureRepeatMetres = 0;
      },
      error: /meadow\.json: terrain\.textureRepeatMetres must be positive/,
    },
    {
      area: 'environment',
      asset: 'meadow',
      edit: (data) => {
        data.destination.barn.materials.roof = 'missing';
      },
      error: /meadow\.json: destination\.barn\.materials\.roof references unknown value/,
    },
    {
      area: 'environment',
      asset: 'scenery',
      edit: (data) => {
        data.bridge.deck.rise = 0.25;
      },
      error: /scenery\.json: bridge\.deck\.rise must be a number between 0.12 and 0.12/,
    },
    {
      area: 'actors',
      asset: 'livestock-rigs',
      edit: (data) => {
        data.cowCoat.resolution[0] = 10 ** 10;
      },
      error: /livestock-rigs\.json: cowCoat\.resolution\.0 must be an integer/,
    },
    {
      area: 'environment',
      asset: 'gates',
      edit: (data) => {
        data.stoneWall.shape.bevel = 0;
      },
      error: /gates\.json: stoneWall\.shape\.bevel must be a number/,
    },
    {
      area: 'actors',
      asset: 'dog-motion',
      edit: (data) => {
        data.contactRecovery.trailAllowance = 0;
      },
      error: /dog-motion\.json: contactRecovery\.trailAllowance must be positive/,
    },
    {
      area: 'actors',
      asset: 'dog-motion',
      edit: (data) => {
        data.ears.rollover.leftBack.from = 1;
      },
      error: /dog-motion\.json: ears\.rollover\.leftBack\.from must be a number between/,
    },
    {
      area: 'environment',
      asset: 'rain',
      edit: (data) => {
        data.tiers.light.speed = 0;
      },
      error: /rain\.json: tiers\.light\.speed must be a number/,
    },
  ]) {
    const path = join(root, 'src/assets', area, `${asset}.json`);
    const original = readFileSync(path, 'utf8');
    const data = JSON.parse(original);
    edit(data);
    writeFileSync(path, JSON.stringify(data));
    assert.throws(() => validateAssets(root), error);
    writeFileSync(path, original);
  }
});

test('dimension references accept tolerance and reject tall, short, long and unknown assets', () => {
  const refs = { sheep: { height: 1, length: 2, tolerance: 0.1 } };
  assert.doesNotThrow(() => checkReference('fixture', { height: 1.05, length: 1.95 }, 'sheep', refs));
  for (const dimensions of [
    { height: 1.2, length: 2 },
    { height: 0.8, length: 2 },
    { height: 1, length: 2.4 },
  ]) {
    assert.throws(() => checkReference('fixture', dimensions, 'sheep', refs), /fixture: .*outside reference/);
  }
  assert.throws(
    () => checkReference('fixture', { height: 1, length: 2 }, 'missing', refs),
    /fixture: unknown reference/,
  );
  assert.throws(() => checkReference('fixture', { height: 0, length: 0 }, 'sheep', refs), /fixture: empty geometry/);
  const empty = measureExport({ scenes: [{ nodes: [] }] }, Buffer.alloc(28));
  assert.throws(() => checkReference('empty-asset', empty, 'sheep', refs), /empty-asset: empty geometry/);
});

test('tiny runtime rig measures vertices with head pivots and species scale', () => {
  // Torso spans Y [-1,1], Z [-3,3]; head spans Y [3,5], Z [0,2].
  // Overall unscaled height 6 and length 6; scale 2 doubles both.
  const rig = {
    scale: 2,
    torso: [{ primitive: 'sphere', at: [0, 0, 0], scale: [1, 1, 3], detail: 12 }],
    head: { pivot: [0, 4, 1], pieces: [{ primitive: 'sphere', at: [0, 0, 0], scale: [1, 1, 1], detail: 12 }] },
    legs: { pivots: [], pieces: [] },
  };
  const dimensions = measureRig(rig);
  assert.ok(Math.abs(dimensions.height - 12) < 1e-6);
  assert.ok(Math.abs(dimensions.length - 12) < 1e-6);
  assert.throws(
    () => measureRig({ scale: 1, torso: [], head: { pieces: [], pivot: [0, 0, 0] }, legs: { pivots: [], pieces: [] } }),
    /Empty rig geometry/,
  );
});

test('committed livestock reference dimensions match the current runtime recipes', () => {
  const rigs = JSON.parse(readFileSync(new URL('../src/assets/actors/livestock-rigs.json', import.meta.url)));
  const references = JSON.parse(readFileSync(new URL('../art/reference-dimensions.json', import.meta.url)));
  for (const id of ['sheep', 'cow']) {
    const { tolerance, ...dimensions } = references[id];
    assert.deepEqual(measureRig(rigs[id]), dimensions, id);
  }
});

test('export measurement composes nested translation, rotation and scale on actual GLB vertices', () => {
  // Child scale maps (0,0,0),(1,2,3),(-1,-2,-3) to (0,0,0),(2,6,12),(-2,-6,-12).
  // A +90 degree X rotation then translation (0,1,2) gives Y [-11,13], Z [-4,8].
  // Parent scale (1,2,3), translation (0,10,20) gives Y [-12,36], Z [8,44].
  const model = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [
      { translation: [0, 10, 20], scale: [1, 2, 3], children: [1] },
      { translation: [0, 1, 2], rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2], children: [2] },
      { scale: [2, 3, 4], mesh: 0 },
    ],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' }],
    bufferViews: [{ buffer: 0, byteLength: 36 }],
    buffers: [{ byteLength: 36 }],
  };
  const text = Buffer.from(JSON.stringify(model));
  const length = Math.ceil(text.length / 4) * 4;
  const payload = Buffer.alloc(28 + length + 36);
  payload.write('glTF');
  payload.writeUInt32LE(2, 4);
  payload.writeUInt32LE(payload.length, 8);
  payload.writeUInt32LE(length, 12);
  payload.write('JSON', 16);
  payload.fill(32, 20, 20 + length);
  text.copy(payload, 20);
  payload.writeUInt32LE(36, 20 + length);
  payload.write('BIN\0', 24 + length);
  [0, 0, 0, 1, 2, 3, -1, -2, -3].forEach((value, i) => payload.writeFloatLE(value, 28 + length + i * 4));
  const parsed = JSON.parse(payload.toString('utf8', 20, 20 + payload.readUInt32LE(12)));
  const result = measureExport(parsed, payload);
  assert.ok(Math.abs(result.height - 48) < 1e-10);
  assert.ok(Math.abs(result.length - 36) < 1e-10);
});

import { measureModelBudget, checkModelBudget, checkSetBudget } from '../scripts/model-budgets.mjs';

function budgetFixture(textured = true) {
  // An actual one-pixel PNG, embedded after a three-vertex float position buffer.
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jk1sAAAAASUVORK5CYII=',
    'base64',
  );
  const binary = Buffer.concat([Buffer.alloc(36), ...(textured ? [png] : [])]);
  const model = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, material: 0 }] }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 36 }],
    buffers: [{ byteLength: binary.length }],
    materials: [{}],
  };
  if (textured) {
    model.bufferViews.push({ buffer: 0, byteOffset: 36, byteLength: png.length });
    model.images = [{ bufferView: 1, mimeType: 'image/png' }];
    model.textures = [{ source: 0 }];
    model.materials[0].pbrMetallicRoughness = { baseColorTexture: { index: 0 } };
  }
  const json = Buffer.from(JSON.stringify(model));
  const jsonLength = Math.ceil(json.length / 4) * 4;
  const binLength = Math.ceil(binary.length / 4) * 4;
  const payload = Buffer.alloc(28 + jsonLength + binLength);
  payload.write('glTF');
  payload.writeUInt32LE(2, 4);
  payload.writeUInt32LE(payload.length, 8);
  payload.writeUInt32LE(jsonLength, 12);
  payload.write('JSON', 16);
  payload.fill(0x20, 20, 20 + jsonLength);
  json.copy(payload, 20);
  payload.writeUInt32LE(binLength, 20 + jsonLength);
  payload.write('BIN\0', 24 + jsonLength);
  binary.copy(payload, 28 + jsonLength);
  return { model, payload };
}

const budgetEntry = { id: 'fixture-sheep', family: 'sheep', variant: 'gameplay' };
const budgetLimits = {
  maxTriangles: 2,
  maxBytes: 4096,
  maxTextureSize: 2,
  maxTextureCount: 2,
  maxMaterials: 2,
  maxDrawCalls: 2,
};

test('family budgets accept a measured textured asset under every cap and exactly at each cap', () => {
  const { model, payload } = budgetFixture();
  const metrics = measureModelBudget(model, payload);
  assert.equal(metrics.triangles, 1);
  assert.equal(metrics.bytes, payload.length);
  assert.equal(metrics.textureSize, 1);
  assert.equal(metrics.textureCount, 1);
  assert.equal(metrics.materials, 1);
  assert.equal(metrics.drawCalls, 1);
  assert.ok(metrics.gpuBytes >= 40);
  assert.doesNotThrow(() => checkModelBudget(budgetEntry, metrics, { sheep: { gameplay: budgetLimits } }));
  const atCaps = Object.fromEntries(
    Object.keys(budgetLimits).map((limit) => [limit, metrics[limit[3].toLowerCase() + limit.slice(4)]]),
  );
  assert.doesNotThrow(() => checkModelBudget(budgetEntry, metrics, { sheep: { gameplay: atCaps } }));
});

for (const [metric, limit] of Object.entries({
  triangles: 'maxTriangles',
  bytes: 'maxBytes',
  textureSize: 'maxTextureSize',
  textureCount: 'maxTextureCount',
  materials: 'maxMaterials',
  drawCalls: 'maxDrawCalls',
})) {
  test(`exceeding ${limit} identifies the asset and the limit`, () => {
    const { model, payload } = budgetFixture();
    const metrics = measureModelBudget(model, payload);
    const limits = { ...budgetLimits, [limit]: metrics[metric] };
    assert.throws(
      () =>
        checkModelBudget(budgetEntry, { ...metrics, [metric]: metrics[metric] + 1 }, { sheep: { gameplay: limits } }),
      (error) => error.message.includes('fixture-sheep') && error.message.includes(limit),
    );
  });
}

test('unknown families fail even when the asset is below all numeric caps', () => {
  const { model, payload } = budgetFixture();
  assert.throws(
    () => checkModelBudget({ ...budgetEntry, family: 'missing' }, measureModelBudget(model, payload), {}),
    /fixture-sheep: .*family.*missing|fixture-sheep: .*missing.*family/,
  );
});

test('untextured geometry passes zero texture caps without inventing texture memory', () => {
  const { model, payload } = budgetFixture(false);
  const metrics = measureModelBudget(model, payload);
  assert.equal(metrics.textureCount, 0);
  assert.equal(metrics.textureSize, 0);
  assert.doesNotThrow(() =>
    checkModelBudget(budgetEntry, metrics, {
      sheep: { gameplay: { ...budgetLimits, maxTextureCount: 0, maxTextureSize: 0 } },
    }),
  );
});

test('set budgets share geometry across herd instances but charge transforms, joints and rendered triangles', () => {
  const models = [{ id: 'fixture-sheep', triangles: 2, bytes: 100, gpuBytes: 200, instanceCount: 48, jointCount: 3 }];
  const budget = { maxDownloadBytes: 100, maxGpuBytes: 200 + 48 * (64 + 3 * 64), maxSceneTriangles: 96 };
  assert.doesNotThrow(() => checkSetBudget(models, budget));
  for (const limit of Object.keys(budget)) {
    assert.throws(
      () => checkSetBudget(models, { ...budget, [limit]: budget[limit] - 1 }),
      (error) => error.message.includes(limit),
    );
  }
  assert.doesNotThrow(() => checkSetBudget([], { maxDownloadBytes: 0, maxGpuBytes: 0, maxSceneTriangles: 0 }));
});

test('texture sampler variants charge a decoded allocation for each texture object', () => {
  const { model, payload } = budgetFixture();
  const original = measureModelBudget(model, payload);
  model.textures.push({ source: 0, sampler: 1 });
  const measured = measureModelBudget(model, payload);
  assert.equal(measured.textureCount, 2);
  assert.equal(measured.gpuBytes, original.gpuBytes + 4);
});
