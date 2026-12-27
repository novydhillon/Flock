import { bakeModelAssets } from '../scripts/model-assets.mjs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Scene, Matrix4, SkinnedMesh } from 'three';
import { MeadowNature } from '../src/rendering/environment/nature.js';
import { pastureRockGeometry } from '../src/rendering/pasture-view.js';
import { createLevel } from '../src/world/world.js';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getModelNode } from '../src/rendering/model-assets.js';
import { measureExport } from '../scripts/measure-livestock.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { ensureModelAsset, getModelAsset, loadModelAssets } from '../src/rendering/model-assets.js';
import sceneryAsset from '../src/assets/environment/scenery.json' with { type: 'json' };

function installCanvas(t) {
  const original = globalThis.document;
  globalThis.document = {
    createElement(name) {
      assert.equal(name, 'canvas');
      return {
        getContext() {
          return {
            createImageData: (width, height) => ({ data: new Uint8ClampedArray(width * height * 4) }),
            putImageData() {},
          };
        },
      };
    },
  };
  t.after(() => {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  });
}

test('the scene cache publishes a complete batch and names the asset on a failed load', async () => {
  const original = { scene: {}, animations: [] };
  await loadModelAssets({ butterfly: 'first.glb' }, { loadAsync: async () => original });
  assert.equal(getModelAsset('butterfly'), original);
  const replaced = { scene: {}, animations: [] };
  const failure = new Error('connection lost');
  await assert.rejects(
    loadModelAssets(
      { butterfly: 'second.glb', 'pasture-rock': 'missing.glb' },
      {
        async loadAsync(url) {
          if (url === 'missing.glb') throw failure;
          return replaced;
        },
      },
    ),
    (error) => /"pasture-rock"/.test(error.message) && error.cause === failure,
  );
  assert.equal(getModelAsset('butterfly'), original);
  assert.equal(getModelAsset('pasture-rock'), undefined);
  await loadModelAssets({ butterfly: 'second.glb' }, { loadAsync: async () => replaced });
  assert.equal(getModelAsset('butterfly'), replaced);
});

test('deferred previews are fetched only on demand, deduplicated and retryable', async (t) => {
  const previewId = 'dog-pip-preview';
  const gameplay = { scene: {}, animations: [] };
  const preview = { scene: {}, animations: [] };
  let failPreview;
  let previewFetches = 0;
  await loadModelAssets(
    { 'dog-pip-gameplay': 'gameplay.glb' },
    {
      async loadAsync(url) {
        if (url === 'gameplay.glb') return gameplay;
        assert.equal(url, 'preview.glb');
        previewFetches++;
        if (previewFetches > 1) return preview;
        return new Promise((_, reject) => (failPreview = reject));
      },
    },
    { [previewId]: 'preview.glb' },
  );
  t.after(() => loadModelAssets({}, { loadAsync() {} }));
  assert.equal(getModelAsset(previewId), undefined);
  assert.equal(previewFetches, 0);
  const pending = ensureModelAsset(previewId);
  const concurrent = ensureModelAsset(previewId);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(previewFetches, 1);
  const checks = [pending, concurrent].map((request) => assert.rejects(request, /"dog-pip-preview"/));
  failPreview(new Error('preview connection lost'));
  await Promise.all(checks);
  assert.equal(getModelAsset('dog-pip-gameplay'), gameplay);
  assert.equal(getModelAsset(previewId), undefined);
  await ensureModelAsset(previewId);
  assert.equal(ensureModelAsset(previewId), undefined);
  assert.equal(getModelAsset(previewId), preview);
  assert.equal(previewFetches, 2);
});

test('the baked Blender exports drive live batch geometry, procedural bush materials and wing motion', async (t) => {
  const { models } = await bakeModelAssets();
  const scenery = models.filter(({ id }) => ['butterfly', 'pasture-rock', 'meadow-bush'].includes(id));
  const files = new Map(scenery.map(({ id, payload }) => [id, payload]));
  const loader = new GLTFLoader();
  await loadModelAssets(Object.fromEntries(scenery.map(({ id }) => [id, id])), {
    loadAsync(id) {
      const bytes = files.get(id);
      return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
    },
  });
  t.after(() => loadModelAssets({}, { loadAsync() {} }));
  installCanvas(t);
  const { createBush, createMaterials } = await import('../src/rendering/models.js?untextured-bush-fixture');
  const bushAsset = getModelAsset('meadow-bush');
  const materials = createMaterials();
  for (let variant = 0; variant < sceneryAsset.bush.materialVariants.length; variant++) {
    const bush = createBush(variant);
    const expected = [
      materials[sceneryAsset.bush.stem.material],
      materials[sceneryAsset.bush.materialVariants[variant]],
    ];
    assert.equal(bush.children.length, expected.length);
    for (const [index, name] of ['BushBark', `BushLeaves${variant}`].entries()) {
      const authored = getModelNode(bushAsset, name).material;
      assert.equal(authored.map, null);
      assert.equal(authored.normalMap, null);
      assert.equal(authored.roughnessMap, null);
      assert.equal(bush.children[index].material, expected[index]);
      assert.ok(bush.children[index].material.map.isCanvasTexture);
    }
  }
  const rock = pastureRockGeometry();
  assert.equal((rock.index?.count ?? rock.attributes.position.count) / 3, 80);
  assert.ok(rock.hasAttribute('color'));
  rock.dispose();
  const nature = new MeadowNature(new Scene());
  t.after(() => nature.dispose());
  const level = { ...createLevel(8), weather: 'sun' };
  nature.setLevel(level);
  const asset = getModelAsset('butterfly');
  const wings = nature.batches.butterflyWing;
  assert.equal(wings.geometry, asset.scene.getObjectByName('ButterflyWing').geometry);
  const right = wings.geometry.attributes.position;
  const left = nature.batches.butterflyWingLeft.geometry.attributes.position;
  const index = Array.from({ length: right.count }, (_, i) => i).find((i) => right.getX(i) > 0.01);
  assert.equal(left.getX(index), -right.getX(index));
  assert.equal(left.getY(index), right.getY(index));
  const butterfly = nature.wildlife.find(({ kind }) => kind === 'butterfly');
  const matrix = new Matrix4();
  butterfly.phase = 0;
  nature.time = Math.PI / 36;
  nature.update(0);
  function relativeWingHeight() {
    wings.getMatrixAt(butterfly.slot, matrix);
    const height = matrix.elements[13];
    nature.batches.butterflyBody.getMatrixAt(butterfly.slot, matrix);
    return height - matrix.elements[13];
  }
  const up = relativeWingHeight();
  nature.time = (3 * Math.PI) / 36;
  nature.update(0);
  assert.ok(up - relativeWingHeight() > 0.2);
});

test('a DCC export edit changes the baked GLB and missing sidecars name the export', async (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'flock-dcc-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const source = 'art/models/actors/butterfly/butterfly.gltf';
  cpSync(new URL('../art/', import.meta.url), join(directory, 'art'), { recursive: true });
  const before = await bakeModelAssets(directory);
  const path = join(directory, source);
  const asset = JSON.parse(readFileSync(path, 'utf8'));
  asset.nodes.find(({ name }) => name === 'ButterflyWing').scale[2] *= 0.95;
  const alternate = asset.nodes.push({ name: 'WingHinge' }) - 1;
  asset.scenes.push({ nodes: [alternate] });
  writeFileSync(path, JSON.stringify(asset));
  await assert.rejects(bakeModelAssets(directory), /export a single active asset scene/);
  asset.scenes.pop();
  asset.nodes.pop();
  const collision = asset.nodes.push({ name: 'WingHinge.' }) - 1;
  asset.nodes.find(({ name }) => name === 'Butterfly').children.unshift(collision);
  writeFileSync(path, JSON.stringify(asset));
  const after = await bakeModelAssets(directory);
  const changed = after.models.filter((model, index) => model.sha256 !== before.models[index].sha256);
  assert.deepEqual(
    changed.map(({ id }) => id),
    ['butterfly'],
  );
  assert.notEqual(changed[0].output, before.models.find(({ id }) => id === 'butterfly').output);
  const { payload } = changed[0];
  const gltf = await new GLTFLoader().parseAsync(
    payload.buffer.slice(payload.byteOffset, payload.byteOffset + payload.length),
    '',
  );
  const hinge = getModelNode(gltf, 'WingHinge');
  assert.equal(hinge.children.length, 1);
  assert.ok(gltf.animations[0].tracks.some(({ name }) => name === `${hinge.name}.quaternion`));
  rmSync(join(directory, 'art/models/actors/butterfly', asset.buffers[0].uri));
  await assert.rejects(bakeModelAssets(directory), /butterfly\.gltf:.*butterfly\.bin:.*ENOENT/);
});

test('a replacement dog export with an incompatible paw joint names the offending source', async (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'flock-dog-dcc-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  cpSync(new URL('../art/', import.meta.url), join(directory, 'art'), { recursive: true });
  const source = join(directory, 'art/models/actors/dogs/buddy/preview.glb');
  const asset = readFileSync(source);
  const original = '"ForeLeftPaw"';
  const offset = asset.subarray(20, 20 + asset.readUInt32LE(12)).indexOf(original);
  assert.ok(offset >= 0);
  // Preserve the GLB layout so this is a valid glTF with an incompatible Flock rig.
  assert.equal(asset.write('"ElseLeftPaw"', 20 + offset), original.length);
  writeFileSync(source, asset);
  await assert.rejects(bakeModelAssets(directory), /buddy\/preview\.glb:.*ForeLeftPaw/);
});

test('a dog may leave out the tail and ear tips, but not hang them from the wrong bone', async (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'flock-dog-tips-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  cpSync(new URL('../art/', import.meta.url), join(directory, 'art'), { recursive: true });
  const source = join(directory, 'art/models/actors/dogs/pip/gameplay.glb');
  const original = readFileSync(source);
  const jsonLength = original.readUInt32LE(12);
  const bakeWith = (change) => {
    const model = JSON.parse(original.toString('utf8', 20, 20 + jsonLength));
    change((name) => model.nodes.find((node) => node.name === name), model);
    const text = Buffer.from(JSON.stringify(model));
    const json = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, ' ')]);
    const asset = Buffer.concat([original.subarray(0, 20), json, original.subarray(20 + jsonLength)]);
    asset.writeUInt32LE(asset.length, 8);
    asset.writeUInt32LE(json.length, 12);
    writeFileSync(source, asset);
    return bakeModelAssets(directory);
  };
  await bakeWith((node) => {
    for (const name of ['Chest', 'TailTip', 'EarLeftTip', 'EarRightTip']) node(name).name = `Unused${name}`;
  });
  // One ear can't swing without the other.
  for (const [missing, present] of [
    ['EarLeftTip', 'EarRightTip'],
    ['EarRightTip', 'EarLeftTip'],
  ])
    await assert.rejects(
      bakeWith((node) => (node(missing).name = `Unused${missing}`)),
      new RegExp(`pip/gameplay\\.glb:.*${present} needs ${missing}`),
    );
  await assert.rejects(
    bakeWith((node, { nodes }) => {
      const tip = nodes.indexOf(node('TailTip'));
      delete node('Tail').children;
      node('Rig').children.push(tip);
    }),
    /pip\/gameplay\.glb:.*"Tail" must directly contain TailTip/,
  );
  await assert.rejects(
    bakeWith((node) => (node('EarLeftTip').rotation = [0.5, 0, 0, Math.sqrt(0.75)])),
    /pip\/gameplay\.glb:.*"EarLeftTip" must use neutral local axes/,
  );
});

test('dog budget overrides raise one dog, fail over the raised limit and reject unknown dogs', async (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'flock-dog-budget-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  cpSync(new URL('../art/', import.meta.url), join(directory, 'art'), { recursive: true });
  const path = join(directory, 'art/catalog.json');
  const original = readFileSync(path, 'utf8');
  const bakeWith = (change) => {
    const catalog = JSON.parse(original);
    change(catalog.dogs);
    writeFileSync(path, JSON.stringify(catalog));
    return bakeModelAssets(directory);
  };
  await bakeWith(() => {});
  // Without its override, the shared limit applies again.
  await assert.rejects(
    bakeWith((dogs) => delete dogs.overrides.pip.gameplay),
    /pip\/gameplay\.glb/,
  );
  await assert.rejects(
    bakeWith((dogs) => (dogs.overrides.buddy.preview.maxTriangles = 100)),
    /buddy\/preview\.glb/,
  );
  await assert.rejects(
    bakeWith((dogs) => (dogs.overrides.rex = dogs.overrides.pip)),
    /unknown IDs: rex/,
  );
});

test('catalog references check actual exported geometry during asset compilation', async (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'flock-reference-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  cpSync(new URL('../art/', import.meta.url), join(directory, 'art'), { recursive: true });
  const baked = await bakeModelAssets(directory);
  const rock = baked.models.find(({ id }) => id === 'pasture-rock');
  const model = JSON.parse(rock.payload.toString('utf8', 20, 20 + rock.payload.readUInt32LE(12)));
  const dimensions = measureExport(model, rock.payload);
  const catalogPath = join(directory, 'art/catalog.json');
  const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
  for (const asset of catalog.assets) delete asset.reference;
  catalog.assets.find(({ id }) => id === 'pasture-rock').reference = 'fixture';
  writeFileSync(catalogPath, JSON.stringify(catalog));
  const saveReference = (dimensions) =>
    writeFileSync(
      join(directory, 'art/reference-dimensions.json'),
      JSON.stringify({ fixture: { ...dimensions, tolerance: 0.1 } }),
    );
  saveReference(dimensions);
  await assert.doesNotReject(bakeModelAssets(directory));
  for (const altered of [
    { ...dimensions, height: dimensions.height / 1.2 },
    { ...dimensions, height: dimensions.height / 0.8 },
    { ...dimensions, length: dimensions.length / 1.2 },
  ]) {
    saveReference(altered);
    await assert.rejects(bakeModelAssets(directory), /pasture-rock: .*outside reference/);
  }
  writeFileSync(join(directory, 'art/reference-dimensions.json'), '{}');
  await assert.rejects(bakeModelAssets(directory), /pasture-rock: unknown reference fixture/);
});

// Real glTF parsing and materials; only browser fetch/image decoding are replaced.
test('textured detail slots share maps across clones, bushes and batches', async (t) => {
  const { cloneModelAsset, instanceModelAsset } = await import('../src/rendering/model-assets.js');
  const { pastureRockMaterial } = await import('../src/rendering/pasture-view.js');
  const { StaticShadows } = await import('../src/rendering/static-shadows.js');
  const { FlockStandardNodeMaterial } = await import('../src/rendering/tsl/flock-node-materials.js');
  const directory = mkdtempSync(join(tmpdir(), 'flock-texture-slots-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  cpSync(new URL('../art/', import.meta.url), join(directory, 'art'), { recursive: true });
  const catalogPath = join(directory, 'art/catalog.json');
  const catalog = JSON.parse(readFileSync(catalogPath));
  const original = catalog.assets.find(({ id }) => id === 'meadow-bush');
  catalog.assets = [];
  delete catalog.dogs;
  const folder = join(directory, 'art/models/environment/meadow-bush');
  const model = JSON.parse(readFileSync(join(folder, 'meadow-bush.gltf')));
  // A one-pixel test image is not a replacement art asset.
  writeFileSync(
    join(folder, 'fixture.png'),
    Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZ1cAAAAASUVORK5CYII=',
      'base64',
    ),
  );
  model.images = [{ uri: 'fixture.png' }];
  model.textures = [{ source: 0 }];
  for (const material of model.materials) {
    material.pbrMetallicRoughness.baseColorTexture = { index: 0 };
    material.pbrMetallicRoughness.metallicRoughnessTexture = { index: 0 };
    material.normalTexture = { index: 0 };
  }
  for (const variant of ['gameplay', 'preview']) {
    const source = original.source.replace('meadow-bush.gltf', `fixture-${variant}.gltf`);
    writeFileSync(join(directory, source), JSON.stringify(model));
    catalog.assets.push({ ...original, id: `fixture-${variant}`, slot: 'fixture', variant, source });
  }
  writeFileSync(catalogPath, JSON.stringify(catalog));
  const baked = await bakeModelAssets(directory);
  const payloads = new Map(baked.models.map(({ id, payload }) => [id, payload]));
  const originalFetch = globalThis.fetch;
  const oldSelf = globalThis.self;
  const oldBitmap = globalThis.createImageBitmap;
  const oldProgress = globalThis.ProgressEvent;
  globalThis.self = globalThis;
  globalThis.ProgressEvent = class {
    constructor(type, init) {
      Object.assign(this, { type }, init);
    }
  };
  globalThis.createImageBitmap = async () => ({ width: 1, height: 1 });
  let requests = 0;
  let release;
  const slow = new Promise((resolve) => (release = resolve));
  globalThis.fetch = async (request) => {
    if (request.url?.startsWith('https://flock.invalid/')) {
      requests++;
      await slow;
      const id = request.url.split('/').at(-1);
      return new Response(payloads.get(id), { headers: { 'Content-Type': 'model/gltf-binary' } });
    }
    return originalFetch(request);
  };
  t.after(async () => {
    globalThis.fetch = originalFetch;
    globalThis.self = oldSelf;
    globalThis.createImageBitmap = oldBitmap;
    globalThis.ProgressEvent = oldProgress;
    await loadModelAssets({}, new GLTFLoader());
  });
  const gameplayUrl = 'https://flock.invalid/fixture-gameplay';
  let ready = false;
  const loading = loadModelAssets(
    { 'fixture-gameplay': gameplayUrl },
    new GLTFLoader(),
    { 'fixture-preview': 'https://flock.invalid/fixture-preview' },
    baked.slots,
  ).then(() => {
    ready = true;
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(ready, false);
  assert.equal(getModelAsset('fixture'), undefined);
  assert.equal(requests, 1);
  release();
  await loading;
  assert.equal(getModelAsset('fixture', 'preview'), undefined);
  await Promise.all([ensureModelAsset('fixture', 'preview'), ensureModelAsset('fixture', 'preview')]);
  assert.equal(requests, 2);
  assert.notEqual(getModelAsset('fixture'), getModelAsset('fixture', 'preview'));
  for (const detail of ['gameplay', 'preview']) {
    const template = getModelNode(getModelAsset('fixture', detail), 'BushBark');
    const first = cloneModelAsset('fixture', detail);
    const second = cloneModelAsset('fixture', detail);
    const part = first.getObjectByName(template.name);
    assert.equal(part.geometry, second.getObjectByName(template.name).geometry);
    assert.equal(part.material, template.material);
    assert.equal(part.castShadow, true);
    assert.equal(part.receiveShadow, true);
    assert.ok(part.material.map.isTexture);
    assert.ok(part.material.normalMap.isTexture);
    assert.ok(part.material.roughnessMap.isTexture);
    const batch = instanceModelAsset('fixture', 48, detail);
    assert.equal(batch.children.length, 4);
    assert.equal(batch.children[0].count, 48);
    assert.equal(batch.children[0].material.map, part.material.map);
    let textureDisposals = 0,
      geometryDisposals = 0;
    part.material.map.addEventListener('dispose', () => textureDisposals++);
    const geometry = batch.children[0].geometry;
    geometry.addEventListener('dispose', () => geometryDisposals++);
    const scene = new Scene();
    scene.add(batch);
    const shadows = new StaticShadows();
    shadows.prepare(scene, batch);
    assert.ok(shadows.staticCasters.has(batch.children[0]));
    assert.equal(batch.children[0].receiveShadow, true);
    const node = new FlockStandardNodeMaterial();
    node.copy(part.material);
    assert.equal(node.map, part.material.map);
    assert.equal(node.normalMap, part.material.normalMap);
    assert.equal(node.roughnessMap, part.material.roughnessMap);
    batch.traverse((object) => {
      if (object.userData.ownedGeometry) object.geometry.dispose();
      if (object.isInstancedMesh) object.dispose();
    });
    shadows.dispose();
    assert.equal(geometryDisposals, 1);
    assert.equal(textureDisposals, 0);
    assert.equal(cloneModelAsset('fixture', detail).getObjectByName(template.name).material.map, part.material.map);
    const empty = instanceModelAsset('fixture', 0, detail);
    assert.equal(empty.children[0].count, 0);
    for (const batch of empty.children) {
      batch.geometry.dispose();
      batch.dispose();
    }
  }
  for (const count of [-1, NaN, Infinity, 1.5])
    assert.throws(() => instanceModelAsset('fixture', count), /instance count/);
  const mirroredSource = getModelNode(getModelAsset('fixture'), 'BushBark');
  mirroredSource.scale.x = -1;
  const mirrored = instanceModelAsset('fixture', 1);
  const mirroredMesh = mirrored.children.find(({ name }) => name === mirroredSource.name);
  const sourceIndex = mirroredSource.geometry.index;
  assert.deepEqual(Array.from(mirroredMesh.geometry.index.array.slice(0, 3)), [
    sourceIndex?.getX(0) ?? 0,
    sourceIndex?.getX(2) ?? 2,
    sourceIndex?.getX(1) ?? 1,
  ]);
  for (const batch of mirrored.children) {
    batch.geometry.dispose();
    batch.dispose();
  }
  mirroredSource.scale.x = 1;
  const scene = getModelAsset('fixture').scene;
  const skin = new SkinnedMesh();
  scene.add(skin);
  assert.throws(() => instanceModelAsset('fixture', 48), /ADR 0005 skinned instance path/);
  scene.remove(skin);
  skin.geometry.dispose();
  skin.material.dispose();
  assert.throws(() => cloneModelAsset('absent'), /absent.*not loaded/);
  assert.throws(() => getModelAsset('fixture', 'ultra'), /Unknown model detail/);
  await loadModelAssets({ 'meadow-bush': gameplayUrl }, new GLTFLoader());
  installCanvas(t);
  const { createBush } = await import('../src/rendering/models.js?textured-bush-fixture');
  for (let variant = 0; variant < sceneryAsset.bush.materialVariants.length; variant++) {
    const bush = createBush(variant);
    assert.equal(bush.children.length, 2);
    for (const [index, name] of ['BushBark', `BushLeaves${variant}`].entries()) {
      const authored = getModelNode(getModelAsset('meadow-bush'), name).material;
      const material = bush.children[index].material;
      assert.equal(material, authored);
      for (const map of ['map', 'normalMap', 'roughnessMap']) {
        assert.ok(authored[map].isTexture);
        assert.equal(material[map], authored[map]);
      }
    }
  }
  // Textured rock consumers clone the material but retain the shared maps.
  await loadModelAssets({ 'pasture-rock': gameplayUrl }, new GLTFLoader());
  const rock = getModelAsset('pasture-rock');
  rock.parser.json.nodes.find((node) => node.name === 'BushBark').name = 'PastureRock';
  const material = pastureRockMaterial();
  assert.equal(material.map, getModelNode(rock, 'PastureRock').material.map);
  material.dispose();
  globalThis.createImageBitmap = async () => {
    throw new Error('image decode failed');
  };
  await assert.rejects(
    loadModelAssets({ broken: gameplayUrl }, new GLTFLoader()),
    (error) => /broken/.test(error.message) && /Missing decoded/.test(error.cause.message),
  );
  // Catalog shape errors fail before attempting exports.
  const saveCatalog = (change) => {
    const copy = structuredClone(catalog);
    change(copy);
    writeFileSync(catalogPath, JSON.stringify(copy));
    return bakeModelAssets(directory);
  };
  await assert.rejects(
    saveCatalog((copy) => (copy.assets[1].slot = null)),
    /invalid declaration for fixture-preview/,
  );
  await assert.rejects(
    saveCatalog((copy) => (copy.assets[1].variant = 'ultra')),
    /invalid declaration for fixture-preview/,
  );
  await assert.rejects(
    saveCatalog((copy) => (copy.assets[1].variant = 'gameplay')),
    /invalid declaration for fixture-preview/,
  );
  await assert.rejects(
    saveCatalog((copy) => copy.assets.shift()),
    /slot fixture needs gameplay/,
  );
  writeFileSync(catalogPath, JSON.stringify(catalog));
  // Every invalid or missing new export must fail the same build-time compiler.
  const badSource = join(folder, 'fixture-gameplay.gltf');
  writeFileSync(badSource, '{}');
  await assert.rejects(bakeModelAssets(directory), /fixture-gameplay.gltf:.*expected glTF/);
  rmSync(badSource);
  await assert.rejects(bakeModelAssets(directory), /fixture-gameplay.gltf:.*ENOENT/);
  writeFileSync(badSource, JSON.stringify(model));
  rmSync(join(folder, 'fixture.png'));
  await assert.rejects(bakeModelAssets(directory), /fixture-gameplay.gltf:.*fixture.png:.*ENOENT/);
  writeFileSync(join(folder, 'fixture.png'), 'invalid image');
  await assert.rejects(bakeModelAssets(directory), /fixture-gameplay.gltf:.*(image|texture|Image|PNG)/);
});
