import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import * as THREE from 'three';
import { createGaze, nearestAnimal } from '../src/rendering/animation/dog-gaze.js';
import { createDogModel } from '../src/rendering/border-collie.js';
import { loadModelAssets } from '../src/rendering/model-assets.js';
import { MeadowRenderer } from '../src/rendering/render.js';
import { createLevel } from '../src/simulation/simulation.js';
import { loadBakedDogs } from './helpers/dog-models.js';

before(loadBakedDogs);
after(() => loadModelAssets({}, { loadAsync() {} }));

const degrees = THREE.MathUtils.radToDeg;
const radians = THREE.MathUtils.degToRad;
const HEAD_LIMIT = 45;

/** A dog in a real level, drawn by the renderer's own update. Angles are in degrees from its heading, left positive. */
function watcher(catalogId = 'pip', { calm = false, ...actor } = {}) {
  const level = createLevel(0, 201);
  level.animals = [];
  const mesh = createDogModel({ catalogId }, { variant: 'gameplay' });
  mesh.scale.setScalar(mesh.userData.suggestedScale);
  const dog = { x: level.dog.x, z: level.dog.z, vx: 0, vz: 0, heading: 0, suppressIdlePoses: true, ...actor };
  const view = { level, barkEffects: [], reducedMotion: { matches: calm } };
  const { head, chest, legs, rig } = mesh.userData.parts;
  const forward = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const yawOf = (bone) => {
    forward.set(0, 0, 1).applyQuaternion(bone.getWorldQuaternion(turn));
    return degrees(Math.atan2(forward.x, forward.z) - dog.heading);
  };
  const neck = 0.42 * mesh.scale.x;
  return {
    level,
    dog,
    mesh,
    legs,
    rig,
    /** Put animal `id` at `angle` as seen from the dog's neck. */
    place(angle, distance = 4, id = 0, rest = {}) {
      const at = dog.heading + radians(angle);
      level.animals[id] = {
        id,
        x: dog.x + neck * Math.sin(dog.heading) + distance * Math.sin(at),
        z: dog.z + neck * Math.cos(dog.heading) + distance * Math.cos(at),
        ...rest,
      };
    },
    step(seconds, hz = 60, each = () => {}) {
      for (let frame = 1; frame <= Math.round(seconds * hz); frame++) {
        dog.x += dog.vx / hz;
        dog.z += dog.vz / hz;
        each(frame / hz);
        MeadowRenderer.prototype.updateDog.call(view, mesh, dog, 1 / hz, false);
        mesh.updateMatrixWorld(true);
      }
      return this.look();
    },
    // Measured on the drawn bones, not read from the state that drives them.
    look() {
      const [total, body] = [yawOf(head), chest ? yawOf(chest) : 0];
      return { total, chest: body, head: total - body };
    },
  };
}
const near = (value, expected, within, message) =>
  assert.ok(Math.abs(value - expected) <= within, `${message ?? 'angle'}: ${value}, expected ${expected}`);

test('the head points at the nearest animal, up to 45 degrees either way, with the body still', () => {
  for (const catalogId of ['pip', 'buddy', 'dog-3'])
    for (const angle of [0, 20, 44, -20, -44]) {
      const view = watcher(catalogId);
      view.place(angle);
      const { total, chest } = view.step(2);
      near(total, angle, 1.5, `${catalogId} looks at ${angle}`);
      near(chest, 0, 0.01, `${catalogId} chest`);
    }
});

test('the shoulders leave small excursions past 45 degrees to the head', () => {
  for (const angle of [50, 60, -60]) {
    const view = watcher();
    view.place(angle);
    const { head, chest } = view.step(4);
    near(chest, 0, 0.01, `chest at ${angle}`);
    near(Math.abs(head), HEAD_LIMIT, 1.5, `head at ${angle}`);
  }
});

test('the shoulders turn a little for an animal that stays far to one side, and not for one that passes', () => {
  const view = watcher();
  view.place(85);
  near(view.step(0.3).chest, 0, 0.01, 'at first only the head turns');
  const { head, chest, total } = view.step(3);
  near(head, HEAD_LIMIT, 1.5, 'head');
  near(chest, 25, 1, 'chest');
  assert.ok(total <= 90);

  // Once turned they hold through a wobble round the edge, and let go well inside it.
  view.place(62);
  assert.ok(view.step(3).chest > 12);
  view.place(50);
  near(view.step(3).chest, 0, 0.1, 'chest let go');

  const passing = watcher();
  passing.place(20);
  passing.step(1);
  let most = 0;
  passing.step(2, 60, (time) => {
    passing.place(time < 0.25 ? 85 : 20);
    most = Math.max(most, Math.abs(passing.look().chest));
  });
  near(most, 0, 0.01, 'chest for a passing animal');
});

for (const hz of [30, 60, 120]) {
  test(`an animal that walks round the dog never pulls the head past its limits or makes it flick at ${hz} Hz`, () => {
    for (const speed of [0, 1.2, 7]) {
      for (const way of [1, -1]) {
        const view = watcher('pip', { vz: speed });
        let previous;
        let [fastest, widest, turnedBack] = [0, 0, 0];
        const planted = new Map();
        view.step(12, hz, (time) => {
          const angle = way * time * 60;
          const now = view.look();
          assert.ok(Math.abs(now.head) < HEAD_LIMIT + 1.5, `head ${now.head} at ${angle}`);
          widest = Math.max(widest, Math.abs(now.total));
          if (previous) fastest = Math.max(fastest, Math.abs(now.total - previous.total) * hz);
          if (Math.abs((((angle % 360) + 540) % 360) - 180 - 180 * way) < 20)
            turnedBack = Math.max(turnedBack, Math.abs(now.total));
          previous = now;
          for (const leg of view.legs) {
            const paw = leg.paw.getWorldPosition(new THREE.Vector3());
            if (leg.planted && planted.has(leg))
              assert.ok(paw.distanceTo(planted.get(leg)) * hz < 0.015, 'a paw skates');
            if (leg.planted) planted.set(leg, paw);
            else planted.delete(leg);
          }
          view.place(angle);
        });
        assert.ok(widest < 90, `looks ${widest} degrees round`);
        assert.ok(widest > (speed === 7 ? 44 : 55), `looks only ${widest} degrees round`);
        assert.ok(fastest < 330, `the head turns ${fastest} degrees a second`);
        assert.ok(turnedBack < 35, `looks ${turnedBack} degrees round for an animal behind`);
      }
    }
  });
}

test('the look agrees at 30, 60 and 120 Hz', () => {
  const looks = [30, 60, 120].map((hz) => {
    const view = watcher();
    return [0.2, 0.3, 0.5, 1].map((seconds) => {
      view.place(80);
      return view.step(seconds, hz).total;
    });
  });
  looks[2].forEach((fine, i) => looks.forEach((look) => near(look[i], fine, 2.5, `moment ${i}`)));
});

test('an animal straight behind leaves the head forward, even when it wobbles from side to side', () => {
  const view = watcher();
  view.step(4, 60, (time) => {
    view.place(180 + 25 * Math.sin(time * 9));
    near(view.look().total, 0, 0.5, 'look');
  });
  // Having followed it to the back, the head comes forward instead of staying twisted.
  view.place(110);
  assert.ok(view.step(2).total > 60);
  view.place(178);
  near(view.step(2).total, 0, 1, 'look');
});

test('the dog keeps to one of two animals until the other is clearly nearer, then turns without a jump', () => {
  const view = watcher();
  view.place(-40, 4, 0);
  view.place(40, 4.6, 1);
  near(view.step(2).total, -40, 1.5);
  view.step(3, 60, (time) => {
    view.place(40, 4 + 0.35 * Math.sin(time * 11), 1);
    near(view.look().total, -40, 1.5, 'two animals at about the same distance');
  });
  view.place(40, 2.5, 1);
  let last = view.look().total;
  const end = view.step(2, 60, () => {
    const { total } = view.look();
    assert.ok(Math.abs(total - last) * 60 < 330, `jumps ${total - last} degrees in a frame`);
    last = total;
  });
  near(end.total, 40, 1.5);
});

test('delivered animals, an empty meadow and a finished level leave the head forward', () => {
  const view = watcher();
  near(view.step(1).total, 0, 0.01, 'no animals');
  view.place(40, 2, 0, { saved: true });
  near(view.step(1).total, 0, 0.01, 'a delivered animal');
  view.place(-30, 4.5, 1);
  near(view.step(2).total, -30, 1.5, 'the animal still out');
  view.level.animals[1].saved = true;
  near(view.step(2).total, 0, 0.5, 'delivered while watched');
  view.level.animals[1].saved = false;
  view.step(2);
  view.level.completed = true;
  near(view.step(2).total, 0, 0.5, 'finished level');
});

test('an animal on top of the dog, a pause and a new level are safe', () => {
  const view = watcher();
  view.place(0, 0);
  assert.ok(Number.isFinite(view.step(1).total));
  view.place(40);
  view.step(2);
  const held = view.look().total;
  MeadowRenderer.prototype.updateDog.call({ level: view.level, barkEffects: [] }, view.mesh, view.dog, 0, false);
  near(view.look().total, held, 1e-9, 'paused');
  const look = createGaze();
  assert.equal(nearestAnimal(look, [{ id: 7, x: 1, z: 0 }], { x: 0, z: 0 }).id, 7);
  assert.equal(nearestAnimal(look, [{ id: 3, x: 4, z: 0 }], { x: 0, z: 0 }).id, 3, 'an animal of the next level');
  assert.equal(nearestAnimal(look, [], { x: 0, z: 0 }), undefined);
  assert.equal(look.animal, null);
});

test('only an animal within 5 m is watched', () => {
  const look = createGaze();
  const dog = { x: 0, z: 0 };
  assert.equal(nearestAnimal(look, [{ id: 1, x: 5, z: 0 }], dog).id, 1, 'at the edge of the range');
  assert.equal(nearestAnimal(look, [{ id: 1, x: 5.01, z: 0 }], dog), undefined, 'walked out of range');
  assert.equal(look.animal, null);
  assert.equal(nearestAnimal(look, [{ id: 2, x: 3, z: 4.1 }], dog), undefined, 'measured in both directions');
});

test('drawing the look changes nothing in the simulation', () => {
  const view = watcher();
  view.place(80);
  const before = structuredClone({ animals: view.level.animals, dog: view.dog });
  view.step(3);
  assert.deepEqual({ animals: view.level.animals, dog: view.dog }, before);
});

test('a bow, a scratch and a rollover keep the head to themselves, a sit only the shoulders', () => {
  const posture = (weights) => {
    const view = watcher();
    view.place(85);
    view.step(3);
    const { motion } = view.mesh.userData;
    view.dog.suppressIdlePoses = false;
    const pose = weights.indexOf(1);
    Object.assign(motion, { poseIndex: pose, blendTime: 0, poseTime: 0, poseDuration: 99, random: () => 0.9 });
    view.step(1);
    return { yaw: motion.look.headYaw, chest: motion.look.chestYaw };
  };
  for (const weights of [
    [0, 1],
    [0, 0, 0, 1],
    [0, 0, 0, 0, 1],
  ]) {
    const { yaw, chest } = posture(weights);
    near(degrees(yaw), 0, 0.01, `head in pose ${weights.indexOf(1)}`);
    near(degrees(chest), 0, 0.01, `chest in pose ${weights.indexOf(1)}`);
  }
  for (const weights of [[1], [0, 0, 1]]) {
    const { yaw, chest } = posture(weights);
    near(degrees(yaw), HEAD_LIMIT, 1, `head in pose ${weights.indexOf(1)}`);
    near(degrees(chest), 0, 0.01, `chest in pose ${weights.indexOf(1)}`);
  }
});

test('reduced motion keeps the shoulders still while the head still follows', () => {
  const view = watcher('pip', { calm: true });
  view.place(85);
  const { head, chest } = view.step(3);
  near(head, HEAD_LIMIT, 1.5, 'head');
  near(chest, 0, 0.01, 'chest');
});

test('a dog without a chest bone turns its head alone', () => {
  const view = watcher('dog-3');
  assert.equal(view.mesh.userData.parts.chest, undefined);
  view.place(85);
  near(view.step(3).total, HEAD_LIMIT, 1.5);
});
