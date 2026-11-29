import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import * as THREE from 'three';
import { createBuddy, createPip } from '../src/rendering/border-collie.js';
import { mountDogPreview } from '../src/rendering/dog-preview.js';

const pip = { id: 'pip', model: 'pip', coat: 'black-white' };
const fern = { id: 'fern', model: 'pip', coat: 'auburn-white' };
const buddy = { id: 'buddy', model: 'buddy', coat: 'buddy-original' };

function fixture(solo, width = 360, height = 160) {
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
  const preview = mountDogPreview(stage, {
    solo,
    createRenderer: () => ({
      setPixelRatio() {},
      setSize() {},
      render(scene, shot) {
        dogs = scene.children.filter((child) => child.userData.motion);
        camera = shot;
      },
      dispose() {
        disposalCount++;
      },
      forceContextLoss() {},
    }),
  });
  return {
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

function trianglesByPart(dog) {
  const triangles = [];
  dog.traverse((part) => {
    if (part.isMesh) triangles.push(part.geometry.index.count / 3);
  });
  return triangles;
}

test('both previews show the full high-detail models from head height across aspect ratios', (t) => {
  const gameplay = [trianglesByPart(createPip()), trianglesByPart(createBuddy())];
  for (const [solo, width, height, selection] of [
    [true, 300, 235, [pip]],
    [true, 600, 135, [buddy]],
    [false, 300, 168, [pip, fern, buddy, { ...buddy, id: 'second-buddy' }]],
    [false, 600, 105, [pip, buddy]],
  ]) {
    const stage = fixture(solo, width, height);
    t.after(stage.preview.dispose);
    stage.preference.matches = true;
    stage.preview.show(selection);
    stage.tick();
    const { camera, dogs } = stage;
    const direction = camera.getWorldDirection(new THREE.Vector3());
    assert.ok(direction.y < 0 && direction.y > -0.1);
    assert.equal(dogs.length, selection.length);
    for (const dog of dogs) {
      const standard = gameplay[Number(dog.userData.motion.puppy)];
      const preview = trianglesByPart(dog);
      assert.equal(preview.length, standard.length);
      assert.ok(preview.every((triangles, index) => triangles >= 3 * standard[index]));
      const { min, max } = new THREE.Box3().setFromObject(dog, true);
      const head = new THREE.Box3().setFromObject(dog.userData.parts.head, true);
      assert.ok(camera.position.y >= head.min.y && camera.position.y <= head.max.y, dog.name);
      const bottomLeft = new THREE.Vector3(min.x, min.y, max.z).project(camera);
      const topRight = new THREE.Vector3(max.x, max.y, min.z).project(camera);
      assert.ok(bottomLeft.x > -1 && bottomLeft.y > -1 && topRight.x < 1 && topRight.y < 1, dog.name);
    }
  }
});

test('solo preview runs the old dog off right and brings the latest selection in from the left', () => {
  const stage = fixture(true);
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

test('solo preview stands in place before stepping out of each idle pose', (t) => {
  for (const [pose, index, selection, random] of [
    ['sit', 0, pip, 0.01],
    ['play bow', 1, buddy, 0.01],
    ['lie down', 2, pip, 0.01],
    ['scratch', 3, pip, 0.99],
    ['roll over', 4, pip, 0.3],
  ]) {
    const stage = fixture(true);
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

test('crew preview keeps independent rigs, and WebGL loss cleans up and restores portrait fallback', () => {
  const stage = fixture(false);
  stage.preview.show([pip, fern, buddy]);
  stage.tick();
  const [first, second, third] = stage.dogs;
  assert.equal(stage.dogs.length, 3);
  assert.ok(first.position.x < second.position.x && second.position.x < third.position.x);
  assert.ok(third.scale.x < first.scale.x);
  stage.tick(10);
  assert.ok(first.userData.motion.time > 0);
  stage.preference.matches = true;
  stage.tick();
  assert.equal(first.userData.motion.time, 0);
  const event = new stage.stage.ownerDocument.defaultView.Event('webglcontextlost');
  stage.stage.querySelector('canvas').dispatchEvent(event);
  assert.equal(stage.stage.classList.contains('dog-preview-active'), false);
  assert.equal(stage.active, false);
  stage.preview.show([pip]);
  stage.preview.dispose();
  assert.equal(stage.disposalCount, 1);
});
