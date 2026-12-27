import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import gameplay from '../src/config/gameplay.json' with { type: 'json' };
import motion from '../src/assets/actors/livestock-motion.json' with { type: 'json' };
import { livestockVariant, updateGait } from '../src/rendering/animation/livestock-gait.js';
import { BONE_TEXELS, createLivestockRig, footCycle, poseLivestock } from '../src/rendering/animation/livestock-rig.js';
import { getModelAsset } from '../src/rendering/model-assets.js';
import { loadBakedModels } from './helpers/baked-models.js';

const { sampleRate, skinned } = motion.livestock;
const LEGS = ['FL', 'FR', 'BL', 'BR'];
let mesh, rig, pose;

before(async () => {
  await loadBakedModels((id) => id === 'sheep');
  getModelAsset('sheep').scene.traverse((object) => {
    if (object.isSkinnedMesh) mesh = object;
  });
  rig = createLivestockRig('sheep', mesh.skeleton);
  pose = new Float32Array(rig.count * BONE_TEXELS * 4);
});

const sheep = (speed = 0, wander = null) => ({ type: 'sheep', vx: 0, vz: speed, wander });
/** Steps the gait; `each` runs after every step. `heading` turns at `turning` rad/s. */
function walk(state, animal, { seconds = 3, dt = 1 / 60, turning = 0, each } = {}) {
  for (let i = 1; i * dt <= seconds + 1e-9; i++) {
    state.turnSpeed = Math.abs(turning);
    updateGait(state, animal, i * dt * turning, dt, 0);
    each?.(i * dt);
  }
  return state;
}
const write = (state) => poseLivestock(rig, state, 0, pose, 0);
const move = (bone, point, out = new Vector3()) => {
  const at = rig.index.get(bone) * BONE_TEXELS * 4,
    row = (r) =>
      pose[at + r * 4] * point.x +
      pose[at + r * 4 + 1] * point.y +
      pose[at + r * 4 + 2] * point.z +
      pose[at + r * 4 + 3];
  return out.set(row(0), row(1), row(2));
};
const feet = () => rig.legs.map((leg, i) => move(LEGS[i] + 'Lower', leg.rest));
/** The skinned position of a vertex, on the CPU. */
const skinned3 = (index) => {
  const { position, skinIndex, skinWeight } = mesh.geometry.attributes,
    rest = new Vector3().fromBufferAttribute(position, index),
    sum = new Vector3();
  for (let k = 0; k < 4; k++) {
    const weight = skinWeight.getComponent(index, k);
    if (weight) sum.addScaledVector(move(mesh.skeleton.bones[skinIndex.getComponent(index, k)].name, rest), weight);
  }
  return sum;
};
const vertices = (...bones) => {
  const { skinIndex, skinWeight } = mesh.geometry.attributes,
    names = mesh.skeleton.bones.map(({ name }) => name),
    found = [];
  for (let i = 0; i < skinIndex.count; i++)
    for (let k = 0; k < 4; k++)
      if (skinWeight.getComponent(i, k) > 0.9 && bones.includes(names[skinIndex.getComponent(i, k)])) found.push(i);
  return found;
};

test('a resting animal keeps the modelled pose, breathing by millimetres', () => {
  const state = walk({}, sheep());
  write(state);
  for (let i = 0; i < mesh.geometry.attributes.position.count; i += 7) {
    const rest = new Vector3().fromBufferAttribute(mesh.geometry.attributes.position, i);
    assert.ok(skinned3(i).distanceTo(rest) < 0.02);
  }
  const early = pose.slice();
  state.herdPoseTime = 0.7;
  write(state);
  assert.ok(
    pose.some((value, i) => Math.abs(value - early[i]) > 1e-4),
    'breathing and shifting weight never stop',
  );
});

test('planted hooves stay where they were put down in the walk, the trot and the run', () => {
  const { sheepSpeed, boltSpeed } = gameplay.simulation;
  for (const [gait, speed] of [
    [0, 0.6],
    [1, 2.6],
    [2, sheepSpeed.value],
    [2, boltSpeed.value],
    // A small animal takes a bolt at more of its own body lengths.
    [2, boltSpeed.value / 0.95],
  ]) {
    const state = walk({}, sheep(speed)),
      { duty } = skinned.sheep.gaits[gait],
      dt = 1 / 480;
    let last,
      planted = 0,
      highest = 0;
    walk(state, sheep(speed), {
      dt,
      seconds: 1.5,
      each() {
        // The legs read a stepped copy of the phase; follow the live phase to see the path of a foot.
        state.gait.step.phase = state.gait.phase;
        write(state);
        const now = feet();
        now.forEach((foot, i) => {
          highest = Math.max(highest, foot.y - rig.legs[i].rest.y);
          if (!last) return;
          const { lift } = footCycle(state.gait.phase - skinned.sheep.gaits[gait].offsets[i], duty),
            before = footCycle(state.gait.phase - 0.01 - skinned.sheep.gaits[gait].offsets[i], duty).lift;
          if (lift || before) return;
          planted++;
          const slip = Math.abs((foot.z - last[i].z) / dt + speed);
          assert.ok(slip < speed * 0.15, `${speed} m/s: a hoof slips ${slip} m/s`);
        });
        last = now;
      },
    });
    assert.ok(planted > 50);
    assert.ok(highest > 0.03, 'swinging hooves clear the ground');
  }
});

test('a steady speed settles on one whole gait, whichever side it came from', () => {
  const used = new Set();
  for (let speed = 0.2; speed <= 6; speed += 0.1)
    for (const from of [0, 6]) {
      const state = walk({}, sheep(from));
      walk(state, sheep(speed));
      assert.ok(Number.isInteger(state.gait.blend), `${speed.toFixed(1)} m/s from ${from}: blend ${state.gait.blend}`);
      used.add(state.gait.blend);
      assert.equal(state.gait.step.blend, state.gait.blend);
    }
  assert.deepEqual([...used].sort(), [0, 1, 2]);
});

test('an animal keeps its gait while its speed wavers about the change', () => {
  for (const { from } of skinned.sheep.gaits.slice(1)) {
    const state = walk({}, sheep(from + 0.5)),
      { blend } = state.gait;
    for (let i = 0; i < 20; i++) {
      walk(state, sheep(from + (i % 2 ? 0.2 : -0.2)), { seconds: 0.2 });
      assert.equal(state.gait.blend, blend);
    }
  }
});

test('faster animals change from a walk to a trot to a bounding run, and fright forces the run', () => {
  const blend = (speed, wander) => walk({}, sheep(speed, wander)).gait.blend;
  assert.ok(blend(0.8) < 0.05);
  assert.ok(Math.abs(blend(2.7) - 1) < 0.1);
  assert.ok(blend(5) > 1.9);
  assert.ok(blend(1, { bolting: true }) > 1.9);
  const phases = skinned.sheep.gaits.map(({ offsets }) => offsets);
  assert.equal(new Set(phases[0]).size, 4, 'a walk has four beats');
  assert.equal(phases[1][0], phases[1][3], 'a trot moves diagonal legs together');
  assert.ok(Math.abs(phases[2][2] - phases[2][3]) < 0.1 && Math.abs(phases[2][0] - phases[2][2]) > 0.4);
});

test('starting and stopping ease in and out, and lean the body', () => {
  const state = walk({}, sheep());
  walk(state, sheep(3), { seconds: 0.15 });
  assert.ok(state.gait.moving > 0.3 && state.gait.moving < 1 && state.gait.lean > 0.02, 'it leans into the start');
  walk(state, sheep(3));
  assert.ok(Math.abs(state.gait.lean) < 0.01);
  walk(state, sheep(), { seconds: 0.15 });
  assert.ok(state.gait.lean < -0.02, 'it leans back to stop');
  walk(state, sheep());
  write(state);
  feet().forEach((foot, i) => assert.ok(foot.distanceTo(rig.legs[i].rest) < 0.005, 'it stops on its rest stance'));
});

test('turning bends the animal towards the turn and steps on the spot', () => {
  const nose = new Vector3(0, 0.66, 0.6);
  for (const side of [1, -1]) {
    const state = walk({}, sheep(), { turning: side * 2 });
    write(state);
    assert.ok(move('Head', nose).x * side > 0.05, 'the head leads');
    const spots = new Set();
    walk(state, sheep(), {
      turning: side * 2,
      seconds: 0.6,
      each: () => (write(state), spots.add(feet()[0].x.toFixed(2) + feet()[0].z.toFixed(2))),
    });
    assert.ok(spots.size > 3, 'the hooves step round');
    assert.equal(state.gait.travel, 0, 'without walking off');
  }
});

test('grazing brings the muzzle into the grass with every hoof on the ground', () => {
  const state = walk({ graze: 1, grazeTime: 0 }, sheep());
  write(state);
  const muzzle = Math.min(...vertices('Head', 'Jaw').map((i) => skinned3(i).y));
  assert.ok(muzzle > 0 && muzzle < 0.1, `muzzle ${muzzle} m up`);
  feet().forEach((foot, i) => assert.ok(foot.distanceTo(rig.legs[i].rest) < 0.01));
  write({ ...state, graze: 0 });
  assert.ok(Math.min(...vertices('Head', 'Jaw').map((i) => skinned3(i).y)) > 0.5);
});

test('every herd reaction and idle gesture moves its own part', () => {
  const state = walk({}, sheep());
  write(state);
  const rest = pose.slice(),
    moved = (herdPose) => {
      write({ ...state, herdPose });
      return mesh.skeleton.bones
        .map(({ name }) => name)
        .filter((name) => {
          const at = rig.index.get(name) * BONE_TEXELS * 4;
          return pose.subarray(at, at + 12).some((value, i) => Math.abs(value - rest[at + i]) > 1e-3);
        })
        .sort();
    };
  assert.deepEqual(moved({ ear: 0.23 }), ['EarL', 'EarR']);
  assert.deepEqual(moved({ tail: 0.22 }), ['Tail1', 'Tail2']);
  assert.deepEqual(moved({ blink: 0.94 }), ['LidL', 'LidR']);
  assert.deepEqual(moved({ chew: 0.014 }), ['Jaw']);
  const head = ['EarL', 'EarR', 'Head', 'Jaw', 'LidL', 'LidR', 'Neck'];
  assert.deepEqual(moved({ headYaw: 0.38, headLift: 0.055 }), head);
  assert.ok(moved({ weightShift: 0.035 }).includes('Body'));

  const crown = new Vector3(0, 0.9, 0.36),
    before = move('Head', crown).y;
  write({ ...state, herdPose: { headLift: 0.055 } });
  assert.ok(move('Head', crown).y > before + 0.01, `an alert head comes up ${move('Head', crown).y - before} m`);
});

test('a blink brings the lid down over the pupil and an open lid leaves it clear', () => {
  const state = walk({}, sheep()),
    { userData } = mesh.skeleton.bones[rig.index.get('LidL')],
    ball = rig.joints[rig.index.get('LidL')],
    hinge = new Vector3(...userData.flockBoneAxis),
    gaze = hinge
      .clone()
      .cross(new Vector3(0, 1, 0))
      .normalize(),
    // How far the lid's middle hangs below the pupil's height, where it covers the front of the ball.
    edge = () =>
      Math.min(
        ...vertices('LidL')
          .map((i) => skinned3(i).sub(ball))
          .filter((point) => point.dot(gaze) > 0.012 && Math.abs(point.dot(hinge)) < 0.015)
          .map(({ y }) => y),
      );
  write(state);
  assert.ok(edge() > 0.01, `open ${edge()}`);
  write({ ...state, herdPose: { blink: 0.94 } });
  assert.ok(edge() < -0.012, `closed ${edge()}`);
});

test('legs, bob and roll step at the stop-motion rate while the live phase runs on', () => {
  const state = {},
    seen = [];
  walk(state, sheep(1.5), { seconds: 2, dt: 1 / 120, each: () => seen.push(state.gait.step.phase) });
  const steps = seen.filter((phase, i) => i && phase !== seen[i - 1]).length;
  assert.ok(Math.abs(steps - 2 * sampleRate) <= 1, `${steps} steps in two seconds`);
});

test('a pause, a bad time step and wild input never break a pose', () => {
  const state = walk({}, sheep(2)),
    frozen = structuredClone(state);
  for (const dt of [0, -1, NaN, Infinity]) updateGait(state, sheep(2), 1, dt, 0);
  assert.deepEqual(state, frozen);
  for (const animal of [{ type: 'sheep' }, sheep(80), { ...sheep(3), vx: -40 }]) {
    const wild = walk({ graze: 1 }, animal, { turning: 40, dt: 0.05 });
    write({ ...wild, herdPose: { headYaw: 9, headLift: 1, weightShift: 1, ear: 1, tail: 1, blink: 1, chew: 1 } });
    assert.ok(pose.every(Number.isFinite));
  }
  updateGait({}, sheep(), 0, 0, 3);
  write({ gait: updateGait({}, sheep(), 0, 0, 3) });
  assert.ok(pose.every(Number.isFinite), 'an animal can be drawn before its first step');
});

test('posing reads simulation state without changing it and repeats exactly', () => {
  const animal = Object.freeze(sheep(2)),
    one = walk({}, animal),
    two = walk({}, animal);
  write(one);
  const first = pose.slice();
  write(two);
  assert.deepEqual(pose, first);
});

test('variants are seeded per level, keep their animal and use all five looks evenly', () => {
  const count = skinned.sheep.variants.length;
  assert.equal(count, 5);
  const seen = Array(count).fill(0);
  let differ = 0;
  for (let id = 0; id < 2000; id++) {
    const variant = livestockVariant('sheep', 77, id);
    assert.equal(variant, livestockVariant('sheep', 77, id));
    seen[variant]++;
    differ += variant !== livestockVariant('sheep', 78, id);
  }
  assert.ok(
    seen.every((n) => n > 300),
    seen.join(),
  );
  assert.ok(differ > 1000);
});

test('the cream sheep reuses the brown-faced sheep and differs only in its coat', () => {
  const { variants } = skinned.sheep,
    [brown, , , , cream] = variants;
  assert.deepEqual({ ...cream, coat: brown.coat }, brown);
  assert.equal(new Set(variants.map((variant) => JSON.stringify(variant))).size, 5);
});
