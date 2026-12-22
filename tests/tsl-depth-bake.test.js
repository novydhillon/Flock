import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { bakeStaticDepth } from '../src/rendering/tsl/depth-bake.js';
import { addMaterialPatch } from '../src/rendering/tsl/patch-registry.js';

function renderer() {
  const log = { compiled: 0, drawn: [], target: null, copies: 0 };
  return {
    log,
    getRenderTarget: () => log.target,
    setRenderTarget: (target) => (log.target = target),
    compileAsync: async () => {
      log.compiled++;
    },
    render: (scene) => log.drawn.push(scene.children.map((o) => (o.isInstancedMesh ? o.count : 1))),
    copyTextureToTexture: () => log.copies++,
  };
}

function instanced(count) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial(), 8);
  mesh.count = count;
  return mesh;
}

test('proxies are snapshotted when the bake is requested, before scenery is culled', async () => {
  const trees = instanced(5),
    r = renderer(),
    camera = new THREE.OrthographicCamera();
  const pending = bakeStaticDepth({ renderer: r, casters: new Set([trees]), camera });
  trees.count = 1; // the renderer culls to the first frustum right after load
  const baked = await pending;
  assert.deepEqual(r.log.drawn, [[5]]);
  assert.equal(r.log.copies, 1);
  assert.equal(baked.size, 2048);
});

test('a superseded queued bake never compiles or renders; the current one does and restores the target', async () => {
  const r = renderer(),
    camera = new THREE.OrthographicCamera(),
    mesh = () => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  let releaseFirst;
  let calls = 0;
  r.compileAsync = async () => {
    r.log.compiled++;
    if (++calls === 1) await new Promise((resolve) => (releaseFirst = resolve));
  };
  const first = bakeStaticDepth({ renderer: r, casters: new Set([mesh()]), camera });
  // Wait a microtask so `first` enters compileAsync; then queue a superseded middle bake and the newest bake.
  await Promise.resolve();
  const superseded = bakeStaticDepth({ renderer: r, casters: new Set([mesh(), mesh()]), camera });
  const current = bakeStaticDepth({ renderer: r, casters: new Set([mesh(), mesh(), mesh()]), camera });
  releaseFirst();
  await Promise.all([first, superseded, current]);
  // `first` was superseded mid-compile (no render/copy), `superseded` was skipped before compile, only `current` rendered.
  assert.equal(r.log.compiled, 2);
  assert.deepEqual(r.log.drawn, [[1, 1, 1]]);
  assert.equal(r.log.copies, 1);
  assert.equal(r.log.target, null);
});

test('a bake whose level is disposed before it runs is skipped without compiling or rendering', async () => {
  const r = renderer(),
    camera = new THREE.OrthographicCamera();
  let alive = true;
  const pending = bakeStaticDepth({
    renderer: r,
    casters: new Set([instanced(3)]),
    camera,
    isCurrent: () => alive,
  });
  alive = false;
  await pending;
  assert.equal(r.log.compiled, 0);
  assert.deepEqual(r.log.drawn, []);
  assert.equal(r.log.copies, 0);
  assert.equal(r.log.target, null);
});

test('a rejected pipeline compile restores the render target, fails that bake, and does not block the next', async () => {
  const r = renderer(),
    camera = new THREE.OrthographicCamera();
  let attempt = 0;
  r.compileAsync = async () => {
    r.log.compiled++;
    if (++attempt === 1) throw new Error('compile failed');
  };
  await assert.rejects(bakeStaticDepth({ renderer: r, casters: new Set([instanced(2)]), camera }), /compile failed/);
  assert.equal(r.log.target, null);
  assert.deepEqual(r.log.drawn, []);
  await bakeStaticDepth({ renderer: r, casters: new Set([instanced(4)]), camera });
  assert.deepEqual(r.log.drawn, [[4]]);
  assert.equal(r.log.copies, 1);
  assert.equal(r.log.target, null);
});

test('an empty caster set still produces a cleared map', async () => {
  const r = renderer();
  await bakeStaticDepth({ renderer: r, casters: new Set(), camera: new THREE.OrthographicCamera() });
  assert.deepEqual(r.log.drawn, [[]]);
});

test('casters with a vertex deformer are drawn with their own deforming override', async () => {
  const wide = new THREE.MeshStandardMaterial();
  wide.userData.treeWidth = { value: 1 };
  addMaterialPatch(wide, { name: 'treeWidth' });
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(), wide),
    plain = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()),
    other = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()),
    r = renderer();
  let drawn;
  r.render = (scene) => (drawn = scene.children.map((o) => o.material));
  await bakeStaticDepth({
    renderer: r,
    casters: new Set([trunk, plain, other]),
    camera: new THREE.OrthographicCamera(),
  });
  assert.equal(drawn[1], drawn[2]);
  assert.notEqual(drawn[0], drawn[1]);
  assert.equal(drawn[0].positionNode.isNode, true);
  assert.equal(drawn[1].positionNode, null);
});
