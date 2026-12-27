import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Mesh, BoxGeometry, MeshBasicMaterial, BufferGeometry, Float32BufferAttribute } from 'three';
import { exportModel } from '../scripts/lib/reference-export.mjs';

test('exports transformed real triangles and material colour in metres', () => {
  const root = new Group();
  const mesh = new Mesh(new BoxGeometry(2, 3, 4), new MeshBasicMaterial({ color: 0xff0000 }));
  root.add(mesh);
  root.scale.setScalar(2);
  mesh.position.y = 5;
  const result = exportModel(root);
  assert.deepEqual(result.dimensions, { height: 6, length: 8, width: 4 });
  assert.equal(result.min[1], 7);
  assert.equal(result.pieces[0].uv.length, mesh.geometry.attributes.position.count);
  assert.deepEqual(result.pieces[0].uv[0], [mesh.geometry.attributes.uv.getX(0), mesh.geometry.attributes.uv.getY(0)]);
  assert.equal(result.pieces[0].indices.length, 36);
  assert.deepEqual(result.pieces[0].materials[0].color, [1, 0, 0]);
});
test('rejects malformed geometry and non-finite transforms', () => {
  const mesh = new Mesh(new BufferGeometry(), new MeshBasicMaterial());
  assert.throws(() => exportModel(mesh), /no positions/);
  mesh.geometry = new BoxGeometry();
  mesh.geometry.setIndex([0, 1, 999]);
  assert.throws(() => exportModel(mesh), /Invalid triangle index/);
  mesh.geometry = new BoxGeometry();
  mesh.position.x = NaN;
  assert.throws(() => exportModel(mesh), /Non-finite/);
});
test('empty models fail; a coincident triangle exports zero dimensions', () => {
  assert.throws(() => exportModel(new Group()), /Empty/);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(new Array(9).fill(0), 3));
  assert.deepEqual(exportModel(new Mesh(geometry, new MeshBasicMaterial())).dimensions, {
    height: 0,
    length: 0,
    width: 0,
  });
});

test('real procedural inventory exports finite measurements matching livestock references', async () => {
  const { buildCurrentModels } = await import('../scripts/lib/current-models.mjs');
  const { readFileSync } = await import('node:fs');
  const references = JSON.parse(readFileSync(new URL('../art/reference-dimensions.json', import.meta.url)));
  const entries = await buildCurrentModels();
  assert.equal(new Set(entries.map(({ id }) => id)).size, entries.length);
  for (const entry of entries) {
    const data = exportModel(entry.object);
    for (const value of Object.values(data.dimensions)) assert.ok(Number.isFinite(value) && value >= 0, entry.id);
    if (references[entry.id])
      for (const axis of ['height', 'length'])
        assert.ok(Math.abs(data.dimensions[axis] - references[entry.id][axis]) < 0.00001, `${entry.id} ${axis}`);
    const count = data.pieces.reduce((sum, piece) => sum + piece.indices.length, 0);
    assert.ok(count > 0, entry.id);
  }
});
import { readFileSync } from 'node:fs';
import scenery from '../src/assets/environment/scenery.json' with { type: 'json' };
import water from '../src/assets/environment/water.json' with { type: 'json' };

test('river rock specimen retains the runtime water rock geometry, material and proportions', async () => {
  const { buildCurrentModels } = await import('../scripts/lib/current-models.mjs');
  const entry = (await buildCurrentModels()).find(({ id }) => id === 'river-rock');
  assert.ok(entry, 'missing seeded river rock specimen');
  const mesh = entry.object;
  assert.equal(mesh.geometry.type, 'IcosahedronGeometry');
  assert.deepEqual([mesh.geometry.parameters.radius, mesh.geometry.parameters.detail], water.riverRock.geometry);
  assert.equal(mesh.material.color.getHexString(), water.riverRock.material.color.slice(1));
  assert.equal(mesh.material.roughness, water.riverRock.material.roughness);
  assert.ok(Math.abs(mesh.scale.y / mesh.scale.x - water.riverRock.scaleY) < 1e-6);
  assert.ok(Math.abs(mesh.scale.z / mesh.scale.x - water.riverRock.scaleZ) < 1e-6);
});

test('fence specimen uses runtime posts, caps and rails for every section', async () => {
  const { buildCurrentModels } = await import('../scripts/lib/current-models.mjs');
  const entry = (await buildCurrentModels()).find(({ id }) => id === 'fence');
  assert.equal(entry.source, 'src/rendering/render.js');
  const { post, rail, span } = scenery.fence;
  const sections = Math.ceil(4 / span);
  const meshes = entry.object.children;
  assert.equal(meshes.length, (sections + 1) * 2 + sections * rail.heights.length);
  for (let i = 0; i <= sections; i++) {
    const [shaft, cap] = meshes.slice(i * 2, i * 2 + 2);
    assert.equal(shaft.position.x, -2 + (4 * i) / sections);
    assert.equal(shaft.position.y, post.centerY);
    assert.equal(shaft.geometry.parameters.radiusTop, post.radius);
    assert.equal(shaft.geometry.parameters.height, post.height);
    assert.equal(cap.geometry.type, 'SphereGeometry');
    assert.equal(cap.position.y, post.capPosition);
    assert.deepEqual(cap.scale.toArray(), post.capSize);
  }
  for (const mesh of meshes.slice((sections + 1) * 2)) {
    assert.ok(Math.abs(mesh.scale.x - (4 / sections + rail.overhang)) < 1e-10);
    assert.ok(rail.heights.includes(mesh.position.y));
    assert.equal(mesh.geometry.parameters.height, rail.height);
    assert.equal(mesh.geometry.parameters.depth, rail.depth);
  }
});

test('runtime and reference capture import one shared dog placement scale', () => {
  for (const file of ['../src/rendering/render.js', '../scripts/capture-current-models.mjs']) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.match(source, /import\s*\{ DOG_MODEL_SCALE \}\s*from ['"].*dog-model-scale\.js['"]/);
    assert.doesNotMatch(source, /1\.35\s*\*\s*0\.75/);
    assert.match(source, /setScalar\(DOG_MODEL_SCALE\s*\*/);
  }
});
