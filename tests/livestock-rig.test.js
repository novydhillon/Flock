import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { Quaternion, Vector3 } from 'three';
import gameplay from '../src/config/gameplay.json' with { type: 'json' };
import motion from '../src/assets/actors/livestock-motion.json' with { type: 'json' };
import { livestockVariant, updateGait } from '../src/rendering/animation/livestock-gait.js';
import { BONE_TEXELS, createLivestockRig, footCycle, poseLivestock } from '../src/rendering/animation/livestock-rig.js';
import { getModelAsset } from '../src/rendering/model-assets.js';
import { loadBakedModels } from './helpers/baked-models.js';
import { animalScale, COW_SCALES } from '../src/simulation/animal-size.js';

const { sampleRate, skinned } = motion.livestock;
const LEGS = ['FL', 'FR', 'BL', 'BR'];
// What the two exports differ in: a point on the nose and on the crown at rest (metres), and the drawn sizes and
// fastest ordinary speed of the species.
const SPECIES = {
  sheep: { nose: [0, 0.66, 0.6], crown: [0, 0.9, 0.36], speed: gameplay.simulation.sheepSpeed.value, sizes: [0.95] },
  cow: {
    nose: [0, 0.96, 1.18],
    crown: [0, 1.42, 0.76],
    speed: gameplay.simulation.cowSpeed.value,
    sizes: [0.92, 1.35],
  },
};
const models = {};
let type, mesh, rig, pose;

before(async () => {
  await loadBakedModels((id) => id in SPECIES);
  for (const name of Object.keys(SPECIES))
    getModelAsset(name).scene.traverse((object) => {
      if (object.isSkinnedMesh) models[name] = object;
    });
});

/** One test per species, on its own export. */
function each(title, body) {
  for (const name of Object.keys(SPECIES))
    test(`${name}: ${title}`, (t) => {
      type = name;
      mesh = models[name];
      rig = createLivestockRig(name, mesh);
      pose = new Float32Array(rig.count * BONE_TEXELS * 4);
      body(SPECIES[name], skinned[name], t);
    });
}

const animal = (speed = 0, wander = null) => ({ type, vx: 0, vz: speed, wander });
/** Steps the gait; `each` runs after every step. `heading` turns at `turning` rad/s. */
function walk(state, moving, { seconds = 3, dt = 1 / 60, turning = 0, scale = 1, each } = {}) {
  for (let i = 1; i * dt <= seconds + 1e-9; i++) {
    state.turnSpeed = Math.abs(turning);
    updateGait(state, moving, i * dt * turning, dt, 0, scale);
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

each(
  'enlarged species and every size variant keep planted hooves stationary in world space',
  (_, { variants, gaits }) => {
    for (const perCow of type === 'cow' ? COW_SCALES : [1])
      for (const variant of variants)
        for (const speed of [0.6, 2.6, gameplay.simulation.boltSpeed.value]) {
          const scale = animalScale({ type, scale: perCow }) * variant.scale,
            dt = 1 / 480,
            state = walk({}, animal(speed), { scale });
          let last,
            samples = 0;
          walk(state, animal(speed), {
            scale,
            dt,
            seconds: 0.8,
            each() {
              state.gait.step.phase = state.gait.phase;
              write(state);
              const now = feet(),
                gait = gaits[state.gait.blend];
              now.forEach((foot, i) => {
                if (
                  last &&
                  !footCycle(state.gait.phase - gait.offsets[i], gait.duty).lift &&
                  !footCycle(state.gait.phase - 0.01 - gait.offsets[i], gait.duty).lift
                ) {
                  samples++;
                  const slip = Math.abs(((foot.z - last[i].z) * scale) / dt + speed);
                  assert.ok(slip < speed * 0.15, `${type} scale ${scale}: hoof slip ${slip} m/s`);
                }
              });
              last = now;
            },
          });
          assert.ok(samples > 20, `${type} scale ${scale}: planted samples ${samples}`);
        }
  },
);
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

/** The height of the lowest point of each hoof, from every vertex that mostly follows the leg's last bone. */
const soles = (() => {
  const cache = new Map();
  return () => {
    if (!cache.has(type)) {
      const { skinIndex, skinWeight } = mesh.geometry.attributes,
        follows = (bone, i) =>
          [0, 1, 2, 3].some((k) => skinIndex.getComponent(i, k) === bone && skinWeight.getComponent(i, k) > 0.5);
      cache.set(
        type,
        LEGS.map((name) =>
          Array.from({ length: skinIndex.count }, (_, i) => i).filter((i) => follows(rig.index.get(name + 'Lower'), i)),
        ),
      );
    }
    return cache.get(type).map((hoof) => Math.min(...hoof.map((i) => skinned3(i).y)));
  };
})();

each('a resting animal keeps the modelled pose, breathing by millimetres', () => {
  const state = walk({}, animal());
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

each('idle and lowering the head to graze keep every leg link continuous', (_, __, t) => {
  const state = walk({}, animal()),
    bones = rig.legs.flatMap(({ upper, lower }) => [upper, lower]);
  const results = [];
  for (const [action, seconds, bound] of [
    ['idle', 30, 0.5],
    ['graze', 1, 3.5],
  ]) {
    let last,
      worst = 0,
      deepest = Infinity,
      highest = -Infinity,
      slip = 0;
    for (let frame = 0; frame <= seconds * 60; frame++) {
      updateGait(state, animal(), 0, 1 / 60, 0);
      state.herdPoseTime = (action === 'idle' ? 0 : 30) + frame / 60;
      state.graze = action === 'graze' ? frame / 60 : 0;
      state.grazeTime = 0;
      write(state);
      const now = bones.map((bone) => new Quaternion().setFromRotationMatrix(rig.world[bone]));
      if (last) now.forEach((rotation, i) => (worst = Math.max(worst, (rotation.angleTo(last[i]) * 180) / Math.PI)));
      last = now;
      soles().forEach((sole) => {
        deepest = Math.min(deepest, sole);
        highest = Math.max(highest, sole);
      });
      feet().forEach((foot, i) => {
        const { x, z } = rig.legs[i].rest;
        slip = Math.max(slip, Math.hypot(foot.x - x, foot.z - z));
      });
    }
    const message = `${action}: worst link step ${worst.toFixed(3)} degrees (limit ${bound}), soles ${(deepest * 100).toFixed(3)} to ${(highest * 100).toFixed(3)} cm, hoof drift ${(slip * 100).toFixed(4)} cm`;
    t.diagnostic(message);
    results.push({ worst, bound, deepest, highest, slip, message });
  }
  for (const { worst, bound, deepest, highest, slip, message } of results) {
    assert.ok(worst < bound, message);
    assert.ok(deepest > -0.01 && highest < 0.01, message);
    assert.ok(slip < 0.001, message);
  }
});

each(
  'planted hooves stay where they were put down in the walk, the trot and the run',
  ({ speed: ordinary, sizes }, { gaits }) => {
    const bolt = gameplay.simulation.boltSpeed.value;
    // A small animal takes a speed at more of its own body lengths, a large one at fewer.
    for (const speed of [0.6, 2.6, ordinary, bolt, ...sizes.map((size) => bolt / size)]) {
      const state = walk({}, animal(speed)),
        gait = state.gait.blend,
        { duty } = gaits[gait],
        dt = 1 / 480;
      let last,
        planted = 0,
        highest = 0;
      walk(state, animal(speed), {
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
            const { lift } = footCycle(state.gait.phase - gaits[gait].offsets[i], duty),
              before = footCycle(state.gait.phase - 0.01 - gaits[gait].offsets[i], duty).lift;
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
  },
);

each(
  'hooves stand on the grass through every stance and never sink into it',
  ({ speed: ordinary, sizes }, { gaits }, t) => {
    const bolt = gameplay.simulation.boltSpeed.value;
    const results = [];
    const cases = [0.6, 1.4, 2.6, ordinary, 4.2, bolt, ...sizes.map((size) => bolt / size)].map((speed) => ({
      speed,
      turning: 0,
    }));
    for (const turning of [-2, 2]) cases.push({ speed: 0, turning }, { speed: 1.4, turning });
    for (const { speed, turning } of cases) {
      let deepest = Infinity,
        highest = -Infinity;
      const state = walk({}, animal(speed), { turning }),
        gait = gaits[state.gait.blend];
      for (let i = 0; i < 60; i++) {
        state.gait.step.phase = i / 60;
        write(state);
        soles().forEach((sole, leg) => {
          deepest = Math.min(deepest, sole);
          if (!footCycle(i / 60 - gait.offsets[leg], gait.duty).lift) highest = Math.max(highest, sole);
        });
      }
      const message = `${speed} m/s, ${turning} rad/s: soles from ${(deepest * 100).toFixed(1)} to ${(highest * 100).toFixed(1)} cm`;
      results.push({ deepest, highest, message });
    }
    t.diagnostic(
      `stance soles: ${(Math.min(...results.map(({ deepest }) => deepest)) * 100).toFixed(3)} to ${(Math.max(...results.map(({ highest }) => highest)) * 100).toFixed(3)} cm`,
    );
    assert.ok(
      results.every(({ deepest, highest }) => deepest > -0.01 && highest < 0.01),
      results.map(({ message }) => message).join('\n'),
    );
  },
);

each('a steady speed settles on one whole gait, whichever side it came from', () => {
  const used = new Set();
  for (let speed = 0.2; speed <= 6; speed += 0.1)
    for (const from of [0, 6]) {
      const state = walk({}, animal(from));
      walk(state, animal(speed));
      assert.ok(Number.isInteger(state.gait.blend), `${speed.toFixed(1)} m/s from ${from}: blend ${state.gait.blend}`);
      used.add(state.gait.blend);
      assert.equal(state.gait.step.blend, state.gait.blend);
    }
  assert.deepEqual([...used].sort(), [0, 1, 2]);
});

each('an animal keeps its gait while its speed wavers about the change', (_, { gaits }) => {
  for (const { from } of gaits.slice(1)) {
    const state = walk({}, animal(from + 0.5)),
      { blend } = state.gait;
    for (let i = 0; i < 20; i++) {
      walk(state, animal(from + (i % 2 ? 0.2 : -0.2)), { seconds: 0.2 });
      assert.equal(state.gait.blend, blend);
    }
  }
});

each('faster animals change from a walk to a trot to a bounding run, and fright forces the run', (_, { gaits }) => {
  const blend = (speed, wander) => walk({}, animal(speed, wander)).gait.blend;
  assert.ok(blend(0.8) < 0.05);
  assert.ok(Math.abs(blend(2.7) - 1) < 0.1);
  assert.ok(blend(5) > 1.9);
  assert.ok(blend(1, { bolting: true }) > 1.9);
  const phases = gaits.map(({ offsets }) => offsets);
  assert.equal(new Set(phases[0]).size, 4, 'a walk has four beats');
  assert.equal(phases[1][0], phases[1][3], 'a trot moves diagonal legs together');
  assert.ok(Math.abs(phases[2][2] - phases[2][3]) < 0.1 && Math.abs(phases[2][0] - phases[2][2]) > 0.4);
});

each('starting and stopping ease in and out, and lean the body', () => {
  const state = walk({}, animal());
  walk(state, animal(3), { seconds: 0.15 });
  assert.ok(state.gait.moving > 0.3 && state.gait.moving < 1 && state.gait.lean > 0.02, 'it leans into the start');
  walk(state, animal(3));
  assert.ok(Math.abs(state.gait.lean) < 0.01);
  walk(state, animal(), { seconds: 0.15 });
  assert.ok(state.gait.lean < -0.02, 'it leans back to stop');
  walk(state, animal());
  write(state);
  feet().forEach((foot, i) => assert.ok(foot.distanceTo(rig.legs[i].rest) < 0.005, 'it stops on its rest stance'));
});

each('moving turns bend the animal and drive stepping with translation', (species) => {
  const nose = new Vector3(...species.nose);
  for (const side of [1, -1]) {
    const state = walk({}, animal(2), { turning: side * 2 });
    write(state);
    assert.ok(move('Head', nose).x * side > 0.05, 'the head leads');
    const spots = new Set();
    walk(state, animal(2), {
      turning: side * 2,
      seconds: 0.6,
      each: () => (write(state), spots.add(feet()[0].x.toFixed(2) + feet()[0].z.toFixed(2))),
    });
    assert.ok(spots.size > 3, 'the hooves step round');
    assert.ok(state.gait.travel > 0, 'turn stepping requires travel');
  }
});

each('grazing brings the muzzle into the grass with every hoof on the ground', () => {
  const state = walk({ graze: 1, grazeTime: 0 }, animal());
  write(state);
  const muzzle = Math.min(...vertices('Head', 'Jaw').map((i) => skinned3(i).y));
  assert.ok(muzzle > 0 && muzzle < 0.1, `muzzle ${muzzle} m up`);
  feet().forEach((foot, i) => {
    const { x, z } = rig.legs[i].rest;
    assert.ok(Math.hypot(foot.x - x, foot.z - z) < 0.01, 'no hoof slides away');
  });
  soles().forEach((sole) => assert.ok(Math.abs(sole) < 0.01, `a sole is ${(sole * 100).toFixed(1)} cm off the grass`));
  write({ ...state, graze: 0 });
  assert.ok(Math.min(...vertices('Head', 'Jaw').map((i) => skinned3(i).y)) > 0.5);
});

each('every herd reaction and idle gesture moves its own part', (species) => {
  const state = walk({}, animal());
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

  const crown = new Vector3(...species.crown),
    before = move('Head', crown).y;
  write({ ...state, herdPose: { headLift: 0.055 } });
  assert.ok(move('Head', crown).y > before + 0.01, `an alert head comes up ${move('Head', crown).y - before} m`);
});

each('a blink brings the lid down over the pupil and an open lid leaves it clear', () => {
  const state = walk({}, animal()),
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

each('legs, bob and roll step at the stop-motion rate while the live phase runs on', () => {
  const state = {},
    seen = [];
  walk(state, animal(1.5), { seconds: 2, dt: 1 / 120, each: () => seen.push(state.gait.step.phase) });
  const steps = seen.filter((phase, i) => i && phase !== seen[i - 1]).length;
  assert.ok(Math.abs(steps - 2 * sampleRate) <= 1, `${steps} steps in two seconds`);
});

each('a pause, a bad time step and wild input never break a pose', () => {
  const state = walk({}, animal(2)),
    frozen = structuredClone(state);
  for (const dt of [0, -1, NaN, Infinity]) updateGait(state, animal(2), 1, dt, 0);
  assert.deepEqual(state, frozen);
  for (const moving of [{ type }, animal(80), { ...animal(3), vx: -40 }]) {
    const wild = walk({ graze: 1 }, moving, { turning: 40, dt: 0.05 });
    write({ ...wild, herdPose: { headYaw: 9, headLift: 1, weightShift: 1, ear: 1, tail: 1, blink: 1, chew: 1 } });
    assert.ok(pose.every(Number.isFinite));
  }
  updateGait({}, animal(), 0, 0, 3);
  write({ gait: updateGait({}, animal(), 0, 0, 3) });
  assert.ok(pose.every(Number.isFinite), 'an animal can be drawn before its first step');
});

each('posing reads simulation state without changing it and repeats exactly', () => {
  const frozen = Object.freeze(animal(2)),
    one = walk({}, frozen),
    two = walk({}, frozen);
  write(one);
  const first = pose.slice();
  write(two);
  assert.deepEqual(pose, first);
});

each('variants are seeded per level, keep their animal and use every look evenly', (_, { variants }) => {
  const count = variants.length;
  assert.equal(count, { sheep: 5, cow: 4 }[type]);
  const seen = Array(count).fill(0);
  let differ = 0;
  for (let id = 0; id < 2000; id++) {
    const variant = livestockVariant(type, 77, id);
    assert.equal(variant, livestockVariant(type, 77, id));
    seen[variant]++;
    differ += variant !== livestockVariant(type, 78, id);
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

test('the four cows have a coat each and horns that differ: short, long, none and stubs', () => {
  const { variants } = skinned.cow;
  assert.deepEqual(
    variants.map(({ coat }) => coat),
    [0, 1, 2, 3],
  );
  assert.deepEqual(
    variants.map(({ accessory }) => accessory),
    [1, 2, 0, 3],
  );
  assert.ok(variants[1].scale > variants[0].scale && variants[2].scale < variants[0].scale);
});

test('a skinned cow keeps the coat its level seed gave the recipe cow', () => {
  // Coats of cows 0 to 11 on two level seeds, recorded from the recipe cow before the skinned one.
  for (const [seed, coats] of [
    [123, [1, 3, 0, 1, 2, 0, 2, 0, 3, 0, 3, 2]],
    [77, [1, 3, 0, 1, 1, 0, 1, 1, 1, 0, 2, 2]],
  ])
    assert.deepEqual(
      coats.map((_, id) => livestockVariant('cow', seed, id)),
      coats,
    );
});
