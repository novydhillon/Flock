import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { bakeStaticDepth } from '../src/rendering/tsl/depth-bake.js';
import { addMaterialPatch } from '../src/rendering/tsl/patch-registry.js';

function renderer() {
  const log = { drawn: [], target: null, copies: 0 };
  return {
    log,
    getRenderTarget: () => log.target,
    setRenderTarget: (target) => (log.target = target),
    compileAsync: async () => {},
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

test('overlapping bakes run in order and leave the render target as they found it', async () => {
  const r = renderer(),
    camera = new THREE.OrthographicCamera(),
    mesh = () => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  await Promise.all([
    bakeStaticDepth({ renderer: r, casters: new Set([mesh()]), camera }),
    bakeStaticDepth({ renderer: r, casters: new Set([mesh(), mesh()]), camera }),
  ]);
  assert.deepEqual(r.log.drawn, [[1], [1, 1]]);
  assert.equal(r.log.target, null);
});

test('a rejected pipeline compile restores the render target and fails the bake', async () => {
  const r = renderer();
  r.compileAsync = async () => {
    throw new Error('compile failed');
  };
  await assert.rejects(
    bakeStaticDepth({ renderer: r, casters: new Set([instanced(2)]), camera: new THREE.OrthographicCamera() }),
    /compile failed/,
  );
  assert.equal(r.log.target, null);
  assert.deepEqual(r.log.drawn, []);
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
