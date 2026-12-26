import assert from 'node:assert/strict';
import test from 'node:test';
import { ensureModelAsset, getModelAsset, loadModelAssets } from '../src/rendering/model-assets.js';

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

test('the baked Blender exports drive live batch geometry and wing motion', async (t) => {
  const { bakeModelAssets } = await import('../scripts/model-assets.mjs');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { Scene, Matrix4 } = await import('three');
  const { MeadowNature } = await import('../src/rendering/environment/nature.js');
  const { pastureRockGeometry } = await import('../src/rendering/pasture-view.js');
  const { createLevel } = await import('../src/world/world.js');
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
  const { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { bakeModelAssets } = await import('../scripts/model-assets.mjs');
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
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { getModelNode } = await import('../src/rendering/model-assets.js');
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
  const { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { bakeModelAssets } = await import('../scripts/model-assets.mjs');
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
  const { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { bakeModelAssets } = await import('../scripts/model-assets.mjs');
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
  const { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { bakeModelAssets } = await import('../scripts/model-assets.mjs');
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
  const { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { bakeModelAssets } = await import('../scripts/model-assets.mjs');
  const { measureExport } = await import('../scripts/measure-livestock.mjs');
  const directory = mkdtempSync(join(tmpdir(), 'flock-reference-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  cpSync(new URL('../art/', import.meta.url), join(directory, 'art'), { recursive: true });
  const baked = await bakeModelAssets(directory);
  const rock = baked.models.find(({ id }) => id === 'pasture-rock');
  const model = JSON.parse(rock.payload.toString('utf8', 20, 20 + rock.payload.readUInt32LE(12)));
  const dimensions = measureExport(model, rock.payload);
  const catalogPath = join(directory, 'art/catalog.json');
  const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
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
