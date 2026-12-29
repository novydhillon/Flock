import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test, { after, before } from 'node:test';
import { JSDOM } from 'jsdom';
import * as THREE from 'three';
import { KENNEL_CATALOG } from '../src/progression/kennel.js';
import { createDogModel } from '../src/rendering/border-collie.js';
import { applyDogPose, createPipMotionState, updatePipMotion } from '../src/rendering/animation/pip-motion.js';
import { mountDogPreview } from '../src/rendering/dog-preview.js';
import { WebGLBackend } from 'three/webgpu';
import { getModelAsset, loadModelAssets } from '../src/rendering/model-assets.js';
import { loadBakedDogs } from './helpers/dog-models.js';

const pip = { id: 'pip', catalogId: 'pip', model: 'pip', coat: 'black-white' };
const fern = { ...pip, id: 'fern', coat: 'auburn-white' };
const buddy = { id: 'buddy', catalogId: 'buddy', model: 'buddy', coat: 'buddy-original' };
const scout = { ...buddy, id: 'adoption-6', catalogId: 'dog-6', coat: 'black-blonde' };
const assetId = (catalogId, variant) => `dog-${catalogId}-${variant}`;

before(loadBakedDogs);

after(() => loadModelAssets({}, { loadAsync() {} }));

const settle = () => new Promise((resolve) => setImmediate(resolve));

// Substitutes the GPU renderer only. Like WebGPURenderer, it owns its canvas, starts
// asynchronously and its dispose waits for (and rejects with) a pending init.
async function fixture(solo, width = 360, height = 160, { init = async () => {}, suspended = false, onDispose } = {}) {
  const { window } = new JSDOM('<main></main>', { pretendToBeVisual: true });
  const stage = window.document.querySelector('main');
  Object.defineProperties(stage, { clientWidth: { value: width }, clientHeight: { value: height } });
  const preference = { matches: false };
  window.WebGL2RenderingContext = true;
  window.matchMedia = () => preference;
  let nextFrame;
  let now = 0;
  window.requestAnimationFrame = (callback) => {
    nextFrame = callback;
    return 1;
  };
  window.cancelAnimationFrame = () => (nextFrame = undefined);
  let dogs;
  let camera;
  let disposalCount = 0;
  let renderer, options, started;
  const preview = mountDogPreview(stage, {
    solo,
    suspended,
    onDispose,
    createRenderer: (received) =>
      (options = received) &&
      (renderer = {
        domElement: window.document.createElement('canvas'),
        init() {
          return (started = init());
        },
        setPixelRatio() {},
        setSize() {},
        render(scene, shot) {
          dogs = scene.children.filter((child) => child.userData.motion);
          camera = shot;
        },
        async dispose() {
          disposalCount++;
          await started;
        },
      }),
  });
  await settle();
  return {
    renderer,
    options,
    stage,
    preference,
    preview,
    get dogs() {
      return dogs;
    },
    get camera() {
      return camera;
    },
    get active() {
      return Boolean(nextFrame);
    },
    get disposalCount() {
      return disposalCount;
    },
    tick(frames = 1) {
      for (let i = 0; i < frames; i++) nextFrame((now += 34));
    },
  };
}

function dogSkin(dog) {
  const meshes = [];
  dog.traverse((part) => {
    if (part.isMesh) meshes.push(part);
  });
  assert.equal(meshes.length, 1, dog.name);
  assert.ok(meshes[0].isSkinnedMesh, dog.name);
  return meshes[0];
}

function geometrySignature({ geometry }) {
  const vertices = geometry.getAttribute('position');
  const positions = new Float32Array(vertices.count * 3);
  for (let i = 0; i < vertices.count; i++) {
    positions[3 * i] = vertices.getX(i);
    positions[3 * i + 1] = vertices.getY(i);
    positions[3 * i + 2] = vertices.getZ(i);
  }
  return createHash('sha256').update(Buffer.from(positions.buffer)).digest('hex');
}

function* stronglyWeightedVertices(skin, bone) {
  const joint = skin.skeleton.bones.indexOf(bone);
  assert.ok(joint >= 0, bone.name);
  const joints = skin.geometry.getAttribute('skinIndex');
  const weights = skin.geometry.getAttribute('skinWeight');
  for (let i = 0; i < joints.count; i++) {
    for (let slot = 0; slot < 4; slot++) {
      if (joints.getComponent(i, slot) === joint && weights.getComponent(i, slot) > 0.5) yield i;
    }
  }
}

function jointBounds(skin, joint) {
  const vertex = new THREE.Vector3();
  const bounds = new THREE.Box3();
  for (const index of stronglyWeightedVertices(skin, joint)) {
    bounds.expandByPoint(skin.getVertexPosition(index, vertex).applyMatrix4(skin.matrixWorld));
  }
  return bounds;
}

test('each kennel entry has separate textured gameplay and preview geometry with a single animated skin', () => {
  const signatures = new Set();
  for (const { id, model, coat } of KENNEL_CATALOG) {
    const selection = { id: 'owned-copy', catalogId: id, model, coat };
    const gameplay = dogSkin(createDogModel(selection));
    const preview = dogSkin(createDogModel(selection, { variant: 'preview' }));
    for (const [variant, skin] of [
      ['gameplay', gameplay],
      ['preview', preview],
    ]) {
      const instance = `${id} ${variant}`;
      const expected = dogSkin(getModelAsset(assetId(id, variant)).scene);
      const signature = geometrySignature(skin);
      assert.equal(signature, geometrySignature(expected), instance);
      assert.ok(!signatures.has(signature), `${instance} unexpectedly reuses another dog's geometry`);
      signatures.add(signature);
      assert.notEqual(skin.skeleton.bones[0], expected.skeleton.bones[0], instance);
      assert.ok(skin.geometry.hasAttribute('uv') && skin.material.map?.image.width > 0, instance);
    }
    assert.ok(preview.geometry.index.count > gameplay.geometry.index.count, id);
    assert.ok(preview.material.normalMap?.image.width > 0, id);
  }
});

test('the starter tails keep one skinned silhouette in both variants', () => {
  for (const selection of [pip, buddy]) {
    const widths = ['gameplay', 'preview'].map((variant) => {
      const dog = createDogModel(selection, { variant });
      dog.updateMatrixWorld(true);
      const bounds = jointBounds(dogSkin(dog), dog.userData.parts.tail);
      assert.ok(!bounds.isEmpty(), `${selection.id} ${variant}`);
      return bounds.max.x - bounds.min.x;
    });
    assert.ok(Math.abs(widths[1] / widths[0] - 1) < 0.05, `${selection.id} ${widths}`);
  }
});

test('both previews show the selected preview skin across aspect ratios with Pip and Buddy at head height', async (t) => {
  for (const [solo, width, height, selection] of [
    [true, 300, 235, [pip]],
    [true, 600, 135, [buddy]],
    [true, 330, 200, [scout]],
    [false, 300, 168, [pip, fern, buddy, scout]],
    [false, 600, 105, [pip, buddy]],
  ]) {
    const stage = await fixture(solo, width, height);
    t.after(stage.preview.dispose);
    stage.preference.matches = true;
    stage.preview.show(selection);
    stage.tick();
    const { camera, dogs } = stage;
    const direction = camera.getWorldDirection(new THREE.Vector3());
    assert.ok(direction.y < 0 && direction.y > -0.1);
    assert.equal(dogs.length, selection.length);
    for (const [i, dog] of dogs.entries()) {
      const { catalogId } = selection[i];
      const skin = dogSkin(dog);
      const expected = dogSkin(getModelAsset(assetId(catalogId, 'preview')).scene);
      assert.equal(geometrySignature(skin), geometrySignature(expected), catalogId);
      dog.updateMatrixWorld(true);
      const { min, max } = new THREE.Box3().setFromObject(dog, true);
      if (catalogId === 'pip' || catalogId === 'buddy') {
        const skull = jointBounds(skin, dog.userData.parts.head);
        // The camera is level with Pip's head, which puts it 2.5 cm above the skull of the shorter Buddy.
        const tolerance = 0.05;
        assert.ok(camera.position.y >= skull.min.y && camera.position.y <= skull.max.y + tolerance, dog.name);
      }
      for (const x of [min.x, max.x]) {
        for (const y of [min.y, max.y]) {
          for (const z of [min.z, max.z]) {
            const point = new THREE.Vector3(x, y, z).project(camera);
            assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1, dog.name);
          }
        }
      }
    }
  }
});

test('solo preview runs the old dog off right and brings the latest selection in from the left', async () => {
  const stage = await fixture(true);
  stage.preview.show([pip]);
  stage.tick();
  const first = stage.dogs[0];
  stage.preview.show([fern]);
  stage.tick(4);
  assert.ok(first.position.x > 0);
  assert.ok(first.userData.motion.speed > 0);
  stage.preview.show([buddy]);
  stage.tick(22);
  assert.equal(stage.dogs.length, 1);
  assert.ok(stage.dogs[0].userData.motion.puppy);
  assert.ok(stage.dogs[0].position.x < 0);
  stage.preference.matches = true;
  stage.tick();
  assert.ok(Math.abs(stage.dogs[0].rotation.y) <= Math.PI / 6);
  assert.equal(stage.dogs[0].position.x, 0);
  stage.preview.dispose();
  assert.equal(stage.active, false);
});

test('solo preview stands in place before stepping out of each idle pose', async (t) => {
  for (const [pose, index, selection, random] of [
    ['sit', 0, pip, 0.01],
    ['play bow', 1, buddy, 0.01],
    ['lie down', 2, pip, 0.01],
    ['scratch', 3, pip, 0.99],
  ]) {
    const stage = await fixture(true);
    t.after(stage.preview.dispose);
    stage.preview.show([selection]);
    stage.tick();
    const [dog] = stage.dogs;
    const { motion, parts } = dog.userData;
    const standingHeight = parts.rig.position.y;
    motion.random = () => random;

    for (let frame = 0; frame < 760 && motion.poseWeights[index] < 1; frame++) stage.tick();
    assert.equal(motion.poseWeights[index], 1, pose);
    const idleHeight = parts.rig.position.y;
    const startX = dog.position.x;

    stage.preview.show([fern]);
    stage.tick();
    assert.ok(motion.poseWeights[index] > 0 && motion.poseWeights[index] < 1, pose);
    assert.notEqual(parts.rig.position.y, idleHeight, pose);
    assert.equal(dog.position.x, startX, pose);
    for (let frame = 0; frame < 30 && motion.idleWeight > 0; frame++) {
      stage.tick();
      assert.equal(dog.position.x, startX, pose);
      assert.ok(motion.effort < 0.001, pose);
    }
    assert.equal(motion.idleWeight, 0, pose);
    assert.ok(Math.abs(parts.rig.position.y - standingHeight) < 0.0001, pose);

    stage.tick();
    assert.ok(dog.position.x > startX, pose);
    assert.ok(motion.speed > 0, pose);
    assert.equal(motion.idleWeight, 0, pose);
  }
});

// A repeatable sequence that visits every branch of the idle choice.
const chances = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test('no dog rolls over in a preview, solo or crew, and the other idle poses all still play', async (t) => {
  const catalog = KENNEL_CATALOG.filter(({ model }) => ['pip', 'buddy'].includes(model));
  assert.equal(catalog.length, 10);
  const dogs = catalog.map(({ id, model, coat }) => ({ id, catalogId: id, model, coat }));
  for (const [solo, selections] of [
    [true, dogs.map((dog) => [dog])],
    [false, [dogs.slice(0, 4)]],
  ]) {
    for (const selection of selections) {
      const stage = await fixture(solo);
      t.after(stage.preview.dispose);
      stage.preview.show(selection);
      stage.tick();
      stage.dogs.forEach((dog, i) => (dog.userData.motion.random = chances(101 + i)));
      const seen = stage.dogs.map(() => new Set());
      // Five minutes at least, and as long as it takes to see the other five.
      for (let frame = 0; frame < 9000 || (frame < 40000 && seen.some(({ size }) => size < 5)); frame++) {
        stage.tick();
        stage.dogs.forEach(({ userData: { motion } }, i) => {
          assert.equal(motion.poseWeights[4], 0, `${selection[i].id} rolls over after ${frame} frames`);
          seen[i].add(motion.poseIndex);
        });
      }
      seen.forEach((poses, i) => assert.deepEqual([...poses].sort(), [-1, 0, 1, 2, 3], selection[i].id));
    }
  }
});

test('a dog that idles in the meadow still rolls over', () => {
  for (const puppy of [false, true]) {
    const state = createPipMotionState(puppy, chances(101));
    let rolled = 0;
    for (let frame = 0; frame < 12000; frame++) {
      updatePipMotion(state, { x: 0, z: 0, vx: 0, vz: 0, heading: 0, nearbyAnimals: [1] }, 1 / 30);
      rolled = Math.max(rolled, state.poseWeights[4]);
    }
    assert.equal(rolled, 1);
  }
});

test('crew preview keeps independent rigs, and a lost device cleans up and restores portrait fallback', async () => {
  const stage = await fixture(false);
  stage.preview.show([pip, fern, buddy]);
  stage.tick();
  const [first, second, third] = stage.dogs;
  assert.equal(stage.dogs.length, 3);
  assert.ok(first.position.x < second.position.x && second.position.x < third.position.x);
  assert.ok(third.scale.x < first.scale.x);
  const firstSkin = dogSkin(first);
  const secondSkin = dogSkin(second);
  assert.notEqual(firstSkin.skeleton, secondSkin.skeleton);
  assert.notEqual(first.userData.parts.jaw, second.userData.parts.jaw);
  const jawVertex = stronglyWeightedVertices(firstSkin, first.userData.parts.jaw).next().value;
  assert.ok(Number.isInteger(jawVertex));
  const positionOf = (dog, skin) => {
    dog.updateMatrixWorld(true);
    return skin.getVertexPosition(jawVertex, new THREE.Vector3());
  };
  const firstBefore = positionOf(first, firstSkin);
  const secondBefore = positionOf(second, secondSkin);
  first.userData.motion.bark = 1;
  applyDogPose(first);
  assert.ok(firstBefore.distanceTo(positionOf(first, firstSkin)) > 0.01);
  assert.deepEqual(secondBefore, positionOf(second, secondSkin));
  stage.tick(10);
  assert.ok(first.userData.motion.time > 0);
  stage.preference.matches = true;
  stage.tick();
  assert.equal(first.userData.motion.time, 0);
  // WebGPURenderer reports a lost device (or, on its WebGL 2 backend, a lost context) here.
  stage.renderer.onDeviceLost({ api: 'WebGPU', message: 'lost' });
  assert.equal(stage.stage.querySelector('canvas'), null);
  assert.equal(stage.stage.classList.contains('dog-preview-active'), false);
  assert.equal(stage.active, false);
  stage.preview.show([pip]);
  stage.preview.dispose();
  assert.equal(stage.disposalCount, 1);
});

test('a late preview model never replaces a newer kennel selection', async (t) => {
  const pipId = assetId(pip.catalogId, 'preview');
  const scoutId = assetId(scout.catalogId, 'preview');
  const assets = new Map([
    [pipId, getModelAsset(pipId)],
    [scoutId, getModelAsset(scoutId)],
  ]);
  const finish = new Map();
  await loadModelAssets(
    {},
    {
      async loadAsync(id) {
        await new Promise((resolve) => finish.set(id, resolve));
        return assets.get(id);
      },
    },
    { [pipId]: pipId, [scoutId]: scoutId },
  );
  const stage = await fixture(true);
  t.after(stage.preview.dispose);
  stage.preference.matches = true;
  stage.preview.show([pip]);
  stage.preview.show([scout]);
  await settle();
  finish.get(pipId)();
  await settle();
  stage.tick();
  assert.equal(stage.dogs?.length ?? 0, 0);
  finish.get(scoutId)();
  await settle();
  stage.tick();
  assert.equal(stage.dogs.length, 1);
  assert.equal(geometrySignature(dogSkin(stage.dogs[0])), geometrySignature(dogSkin(assets.get(scoutId).scene)));
});

test('a preview draws nothing until its renderer has started', async (t) => {
  let start;
  const stage = await fixture(true, 360, 160, { init: () => new Promise((resolve) => (start = resolve)) });
  t.after(stage.preview.dispose);
  stage.preview.show([pip]);
  stage.tick(3);
  assert.equal(stage.dogs, undefined, 'render before init would throw on WebGPURenderer');
  start();
  await settle();
  stage.tick();
  assert.equal(stage.dogs.length, 1);
});

test('a preview whose renderer cannot start disposes itself and leaves the portrait', async (t) => {
  const unhandled = [];
  const record = (reason) => unhandled.push(reason);
  process.on('unhandledRejection', record);
  t.after(() => process.off('unhandledRejection', record));
  const stage = await fixture(true, 360, 160, {
    init: async () => {
      throw new Error('no adapter and no WebGL 2');
    },
  });
  await settle();
  assert.deepEqual(unhandled, [], 'the rejected dispose is handled');
  assert.equal(stage.disposalCount, 1);
  assert.equal(stage.active, false);
  assert.equal(stage.stage.querySelector('canvas'), null);
  stage.preview.show([pip]);
  stage.preview.dispose();
  assert.equal(stage.disposalCount, 1, 'disposal happens once');
  assert.equal(stage.stage.classList.contains('dog-preview-active'), false);
});

test('a preview lets three own its canvas so disposal releases the WebGL 2 context', async () => {
  const stage = await fixture(true);
  assert.equal(stage.options.canvas, undefined);
  const canvas = stage.stage.querySelector('canvas');
  assert.equal(canvas, stage.renderer.domElement, 'the stage shows the renderer canvas');
  assert.equal(canvas.getAttribute('aria-hidden'), 'true');
  stage.preview.dispose();
  assert.equal(stage.stage.querySelector('canvas'), null);

  // three's own WebGL 2 backend, with the options the preview passes: it loses the context on
  // dispose only when it created the canvas. Its GL services are substituted after construction.
  const lost = async (parameters) => {
    const backend = new WebGLBackend(parameters);
    let losses = 0;
    backend.extensions = { get: (name) => (name === 'WEBGL_lose_context' ? { loseContext: () => losses++ } : null) };
    backend.renderer = { domElement: { removeEventListener() {} } };
    await backend.dispose();
    return losses;
  };
  assert.equal(await lost({ ...stage.options }), 1, 'the preview context is released');
  assert.equal(await lost({ ...stage.options, canvas: {} }), 0, 'a supplied canvas would keep its context alive');
});

test('a prepared crew is drawn before attachment and transfers without another renderer', async (t) => {
  const stage = await fixture(false);
  t.after(stage.preview.dispose);
  stage.preview.show([pip, buddy]);
  assert.equal(stage.dogs?.length, 2, 'cached crew must be drawn immediately, before the dialog paints');
  const destination = stage.stage.ownerDocument.createElement('div');
  Object.defineProperties(destination, { clientWidth: { value: 600 }, clientHeight: { value: 105 } });
  assert.equal(stage.preview.attach(destination), true);
  assert.equal(destination.querySelector('canvas'), stage.renderer.domElement);
  assert.equal(stage.stage.querySelector('canvas'), null);
  assert.equal(stage.dogs.length, 2);
  stage.preview.dispose();
  assert.equal(destination.querySelector('canvas'), null);
  assert.equal(stage.disposalCount, 1);
});

test('preparing a crew waits for initialization and disposal prevents a late frame', async () => {
  let start;
  const stage = await fixture(false, 360, 160, { init: () => new Promise((resolve) => (start = resolve)) });
  const prepared = stage.preview.prepare([pip]);
  let finished = false;
  prepared.then(() => (finished = true));
  await settle();
  assert.equal(finished, false);
  stage.preview.dispose();
  start();
  assert.equal(await prepared, false);
  assert.equal(stage.dogs, undefined);
  assert.equal(stage.stage.querySelector('canvas'), null);
  assert.equal(stage.disposalCount, 1);
  assert.equal(stage.active, false);
});

test('an empty prepared crew stays inactive and can later show a dog', async (t) => {
  const stage = await fixture(false);
  t.after(stage.preview.dispose);
  await stage.preview.prepare([]);
  assert.equal(stage.stage.classList.contains('dog-preview-active'), false);
  stage.preview.show([pip]);
  assert.equal(stage.dogs.length, 1);
});

test('cold crew preparation waits for decoded models and draws before resolving', async (t) => {
  const id = assetId(pip.catalogId, 'preview');
  const asset = getModelAsset(id);
  let finish;
  await loadModelAssets(
    {},
    {
      async loadAsync() {
        await new Promise((resolve) => (finish = resolve));
        return asset;
      },
    },
    { [id]: id },
  );
  const stage = await fixture(false);
  t.after(stage.preview.dispose);
  let complete = false;
  const prepared = stage.preview.prepare([pip]).then(() => (complete = true));
  await settle();
  assert.equal(complete, false);
  assert.equal(stage.stage.classList.contains('dog-preview-active'), false);
  finish();
  await prepared;
  assert.equal(stage.dogs.length, 1);
  assert.equal(stage.stage.classList.contains('dog-preview-active'), true);
});

test('failed preparation rejects so the owner can release the unused renderer', async () => {
  const id = assetId(pip.catalogId, 'preview');
  await loadModelAssets(
    {},
    {
      async loadAsync() {
        throw new Error('offline');
      },
    },
    { [id]: id },
  );
  const stage = await fixture(false);
  await assert.rejects(stage.preview.prepare([pip]), /Could not load/);
  stage.preview.dispose();
  assert.equal(stage.active, false);
  assert.equal(stage.disposalCount, 1);
  assert.equal(stage.stage.querySelector('canvas'), null);
});

test('a parked prepared crew does not run an animation loop until attached', async (t) => {
  await loadBakedDogs();
  const stage = await fixture(false, 360, 160, { suspended: true });
  t.after(stage.preview.dispose);
  assert.equal(await stage.preview.prepare([pip]), true);
  assert.equal(stage.dogs.length, 1);
  assert.equal(stage.active, false);
  assert.equal(stage.preview.attach(stage.stage), true);
  assert.equal(stage.active, true);
  stage.preview.dispose();
  assert.equal(stage.active, false);
});

test('a failed parked renderer reports failed preparation and attachment', async () => {
  let onDisposeCalls = 0;
  const stage = await fixture(false, 360, 160, {
    suspended: true,
    onDispose: () => onDisposeCalls++,
    init: async () => {
      throw new Error('no adapter');
    },
  });
  assert.equal(onDisposeCalls, 1);
  assert.equal(await stage.preview.prepare([pip]), false);
  assert.equal(stage.preview.attach(stage.stage), false);
  assert.equal(stage.active, false);
  assert.equal(stage.disposalCount, 1);
});

test('a parked preview that loses its device invokes onDispose and refuses attachment', async () => {
  let onDisposeCalls = 0;
  const stage = await fixture(false, 360, 160, {
    suspended: true,
    onDispose: () => onDisposeCalls++,
  });
  assert.equal(await stage.preview.prepare([pip]), true);
  assert.equal(onDisposeCalls, 0);
  stage.renderer.onDeviceLost({ api: 'WebGPU', message: 'lost' });
  assert.equal(onDisposeCalls, 1);
  assert.equal(stage.disposalCount, 1);
  const destination = stage.stage.ownerDocument.createElement('div');
  Object.defineProperties(destination, { clientWidth: { value: 360 }, clientHeight: { value: 160 } });
  assert.equal(stage.preview.attach(destination), false);
  assert.equal(destination.querySelector('canvas'), null);
  assert.equal(destination.classList.contains('dog-preview-active'), false);
  assert.equal(stage.active, false);
});

test('a preview without graphics support reports failed preparation and attachment', async () => {
  const { window } = new JSDOM('<main></main>');
  const stage = window.document.querySelector('main');
  const preview = mountDogPreview(stage, { suspended: true });
  assert.equal(await preview.prepare([pip]), false);
  assert.equal(preview.attach(stage), false);
  window.close();
});
