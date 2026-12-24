import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { StaticShadows } from '../src/rendering/static-shadows.js';
import { createRoadMaterial } from '../src/rendering/surfaces.js';
import { getShared, materialPatches } from '../src/rendering/tsl/patch-registry.js';

// Substitutes the renderer's depth-bake hook (the GPU boundary); casters, bounds and holders are real.
function fixture() {
  const scene = new THREE.Scene(),
    terrain = new THREE.Group();
  scene.add(terrain);
  const material = new THREE.MeshStandardMaterial();
  const make = (parent) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 2), material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const bridge = make(terrain),
    fence = make(terrain),
    barn = make(terrain);
  bridge.position.set(-90, 3, 10);
  fence.position.set(110, 1, -20);
  barn.position.set(3, 4, 50);
  const panel = new THREE.Group();
  panel.name = 'gate-panel';
  terrain.add(panel);
  const movingGate = make(panel),
    actor = make(scene);
  const grass = make(terrain);
  grass.castShadow = false;
  const sun = new THREE.DirectionalLight();
  sun.position.set(-18, 35, 20);
  sun.castShadow = true;
  scene.add(sun, sun.target);
  const requests = [];
  let disposals = 0;
  const texture = { isTexture: true };
  const renderer = {
    coordinateSystem: THREE.WebGLCoordinateSystem,
    async flockDepthBake(options) {
      requests.push({ ...options, casters: new Set(options.casters), children: scene.children.length });
      return { texture, size: 2048, dispose: () => disposals++ };
    },
  };
  return {
    scene,
    terrain,
    material,
    bridge,
    fence,
    barn,
    movingGate,
    actor,
    grass,
    sun,
    renderer,
    texture,
    requests,
    get disposals() {
      return disposals;
    },
  };
}

const settle = () => new Promise((resolve) => setImmediate(resolve));

test('static bake captures complete static geometry once and reserves live sun for actors and moving panels', async () => {
  const f = fixture(),
    baked = new StaticShadows(),
    children = f.scene.children.length;
  baked.bake(f.renderer, f.scene, f.sun, f.terrain);
  for (const object of [f.bridge, f.fence, f.barn]) assert.equal(object.castShadow, false, 'off the live pass at once');
  assert.equal(f.actor.castShadow, true);
  assert.equal(f.movingGate.castShadow, true);
  await settle();
  assert.equal(f.requests.length, 1);
  const [request] = f.requests;
  assert.deepEqual([...request.casters], [f.bridge, f.fence, f.barn]);
  assert.equal(request.renderer, f.renderer);
  assert.equal(request.camera, baked.light.shadow.camera);
  assert.equal(request.camera.coordinateSystem, THREE.WebGLCoordinateSystem, 'the bake follows the backend');
  assert.equal(request.children, children, 'the bake light never enters the scene');
  assert.equal(f.scene.children.length, children);
  assert.equal(f.sun.castShadow, true);
  assert.equal(baked.uniforms.bakedShadowEnabled.value, 1);
  assert.equal(baked.uniforms.bakedShadowMap.value, f.texture);
  for (const object of [f.bridge, f.fence, f.barn]) assert.equal(object.userData.bakedStaticShadow, true);
  for (const object of [f.actor, f.movingGate, f.grass]) assert.equal(object.userData.bakedStaticShadow, undefined);
  const depthRange = baked.light.shadow.camera.far - baked.light.shadow.camera.near;
  assert.ok(
    Math.abs(baked.uniforms.bakedShadowBias.value * depthRange + 0.005) < 1e-12,
    'thin rails retain a 5mm world-depth bias at every map size',
  );
  const matrix = baked.uniforms.bakedShadowMatrix.value.clone();
  baked.bake(f.renderer, f.scene, f.sun, f.terrain);
  await settle();
  assert.equal(f.requests.length, 1, 'camera travel and later frames do not rebake');
  assert.deepEqual(baked.uniforms.bakedShadowMatrix.value, matrix);
  const box = new THREE.Box3().setFromObject(f.terrain),
    p = new THREE.Vector3();
  for (const x of [box.min.x, box.max.x])
    for (const y of [box.min.y, box.max.y])
      for (const z of [box.min.z, box.max.z]) {
        p.set(x, y, z).applyMatrix4(matrix);
        assert.ok(
          p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1 && p.z >= 0 && p.z <= 1,
          'full-world receivers fit, independent of the view',
        );
      }
  f.barn.castShadow = true;
  baked.enforceStaticCasters();
  assert.equal(f.barn.castShadow, false, 'cutaway cannot restore real-time static casting');
  assert.equal(f.actor.castShadow, true);
  assert.equal(f.movingGate.castShadow, true);
  baked.dispose();
  baked.dispose();
  assert.equal(f.disposals, 1);
  assert.equal(baked.uniforms.bakedShadowEnabled.value, 0);
  assert.equal(baked.uniforms.bakedShadowMap.value, null);
});

test('a renderer without a depth-bake hook leaves every caster on the live sun shadow', () => {
  const f = fixture(),
    baked = new StaticShadows();
  baked.bake({}, f.scene, f.sun, f.terrain);
  assert.equal(baked.light, null);
  assert.equal(baked.staticCasters.size, 0);
  assert.equal(baked.uniforms.bakedShadowEnabled.value, 0);
  baked.enforceStaticCasters();
  for (const object of [f.bridge, f.fence, f.barn]) assert.equal(object.castShadow, true);
});

test('receivers record one static-shadow patch, keyed apart from plain materials', () => {
  const baked = new StaticShadows(),
    material = new THREE.MeshStandardMaterial(),
    plain = new THREE.MeshStandardMaterial();
  const version = material.version;
  baked.install(material);
  baked.install(material);
  new StaticShadows().install(material);
  assert.deepEqual(
    materialPatches(material).map((p) => p.name),
    ['staticShadow'],
  );
  assert.equal(getShared(materialPatches(material)[0].uniforms), baked.uniforms, 'one page-lifetime holder set');
  assert.match(material.customProgramCacheKey(), /:static-shadow-bake-v2$/);
  assert.doesNotMatch(material.customProgramCacheKey(), /static-shadow-bake-v2.*static-shadow-bake-v2/);
  assert.notEqual(material.customProgramCacheKey(), plain.customProgramCacheKey());
  assert.ok(material.version > version);
  for (const unlit of [new THREE.MeshBasicMaterial(), null]) {
    baked.install(unlit);
    if (unlit) assert.deepEqual(materialPatches(unlit), []);
  }
});

test('road clones of installed sources carry one static-shadow patch next to their road fade', () => {
  const source = new THREE.MeshStandardMaterial(),
    first = new StaticShadows();
  first.install(source);
  for (const bake of [first, new StaticShadows()]) {
    bake.install(source);
    const road = createRoadMaterial(source);
    bake.install(road);
    assert.deepEqual(
      materialPatches(road).map((p) => p.name),
      ['staticShadow', 'roadFade'],
    );
    assert.equal(getShared(materialPatches(road)[0].uniforms), bake.uniforms);
    bake.dispose();
    assert.equal(bake.uniforms.bakedShadowEnabled.value, 0);
    road.dispose();
  }
});

test('explicit static water-effect rocks join the bake and bounds without capturing external wildlife', async () => {
  const f = fixture(),
    baked = new StaticShadows();
  const waterEffects = new THREE.Group();
  f.scene.add(waterEffects);
  const rock = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), new THREE.MeshStandardMaterial());
  rock.name = 'Seeded river rocks';
  rock.position.set(350, 2, -90);
  rock.castShadow = rock.receiveShadow = true;
  rock.userData.staticEnvironment = true;
  waterEffects.add(rock);
  const bird = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
  bird.position.set(10000, 5, 0);
  bird.castShadow = bird.receiveShadow = true;
  f.scene.add(bird);
  baked.bake(f.renderer, f.scene, f.sun, f.terrain);
  await settle();
  assert.ok(f.requests[0].casters.has(rock), 'external tagged static rock participates in the depth bake');
  assert.equal(f.requests[0].casters.has(bird), false, 'live wildlife is excluded from the baked map');
  baked.enforceStaticCasters();
  assert.equal(rock.castShadow, false);
  assert.equal(bird.castShadow, true);
  const position = new THREE.Vector3();
  rock.getWorldPosition(position);
  position.applyMatrix4(baked.uniforms.bakedShadowMatrix.value);
  assert.ok(
    position.x > 0 && position.x < 1 && position.y > 0 && position.y < 1 && position.z > 0 && position.z < 1,
    'bake projection includes an external fixed rock',
  );
  bird.getWorldPosition(position);
  position.applyMatrix4(baked.uniforms.bakedShadowMatrix.value);
  assert.ok(
    position.x > 1 || position.x < 0 || position.y > 1 || position.y < 0,
    'distant moving wildlife cannot inflate the static bake bounds',
  );
  baked.dispose();
});

test('a failed node bake leaves static casters on the live shadow pass and allows a retry', async () => {
  const f = fixture(),
    baked = new StaticShadows(),
    logged = test.mock.method(console, 'error', () => {});
  const working = f.renderer.flockDepthBake;
  f.renderer.flockDepthBake = async () => {
    throw new Error('device lost');
  };
  baked.bake(f.renderer, f.scene, f.sun, f.terrain);
  await settle();
  logged.mock.restore();
  assert.equal(logged.mock.callCount(), 1);
  assert.equal(baked.uniforms.bakedShadowEnabled.value, 0);
  assert.equal(baked.light, null);
  assert.equal(baked.staticCasters.size, 0);
  for (const object of [f.bridge, f.fence, f.barn]) assert.equal(object.castShadow, true);
  f.renderer.flockDepthBake = working;
  baked.bake(f.renderer, f.scene, f.sun, f.terrain);
  await settle();
  assert.equal(baked.bakes, 1, 'a later bake retries');
  assert.equal(baked.uniforms.bakedShadowEnabled.value, 1);
  baked.dispose();
});

test('a node bake that finishes after the level was replaced is discarded', async () => {
  const f = fixture(),
    baked = new StaticShadows();
  let finish,
    disposed = 0;
  f.renderer.flockDepthBake = () => new Promise((resolve) => (finish = resolve));
  baked.bake(f.renderer, f.scene, f.sun, f.terrain);
  baked.dispose();
  finish({ texture: {}, size: 2048, dispose: () => disposed++ });
  await settle();
  assert.equal(disposed, 1);
  assert.equal(baked.uniforms.bakedShadowEnabled.value, 0);
});

test('optional coverage bounds tighten static shadow resolution while preserving upstream casters', async () => {
  const f = fixture(),
    baked = new StaticShadows();
  const distant = new THREE.Mesh(new THREE.BoxGeometry(2, 20, 2), f.material);
  distant.position.set(-220, 10, 200);
  distant.castShadow = distant.receiveShadow = true;
  f.terrain.add(distant);
  const coverage = new THREE.Box3(new THREE.Vector3(-40, -4, -40), new THREE.Vector3(40, 18, 40));
  baked.bake(f.renderer, f.scene, f.sun, f.terrain, coverage);
  await settle();
  const cam = baked.light.shadow.camera;
  assert.ok(cam.right - cam.left < 140, 'tight coverage keeps shadow map width bounded despite distant casters');
  assert.equal(distant.castShadow, false, 'distant static casters stay off the live shadow pass');
  baked.dispose();
});

test('each bake request says whether its level is still the one on screen', async () => {
  const f = fixture(),
    baked = new StaticShadows();
  baked.bake(f.renderer, f.scene, f.sun, f.terrain);
  const [first] = f.requests;
  assert.equal(first.isCurrent(), true, 'the live level is current');
  baked.dispose();
  assert.equal(first.isCurrent(), false, 'a disposed level is not');
  baked.bake(f.renderer, f.scene, f.sun, f.terrain);
  assert.equal(f.requests.length, 2);
  assert.equal(f.requests[1].isCurrent(), true, 'its replacement is');
  assert.equal(first.isCurrent(), false, 'and the old request stays stale');
  await settle();
  baked.dispose();
});
