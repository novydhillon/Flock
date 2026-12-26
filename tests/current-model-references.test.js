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
