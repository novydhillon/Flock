import test from 'node:test';
import assert from 'node:assert/strict';
import { stepSimulation, stepSavedRoaming, createLevel } from '../src/simulation/simulation.js';
import { temperament, familiarNeighbor } from '../src/simulation/herd-behavior.js';
import { animalRadius, movingHeading } from '../src/simulation/animal-size.js';
import { evaluateWanderOpportunity, prepareWanderCohort } from '../src/simulation/wandering.js';
import { updateAnimalTurn } from '../src/rendering/animation/animal-turn.js';
import { updateGrazing } from '../src/rendering/animation/grazing.js';
import { canOccupy, containsTarget, targetWorldPoint, targetLocalPoint, targetFootprint } from '../src/world/world.js';

function meadow() {
  const animals = Array.from({ length: 12 }, (_, id) => ({
    id,
    type: id % 3 ? 'sheep' : 'cow',
    scale: [1, 13 / 12, 7 / 6, 1.25][id % 4],
    x: ((id % 4) - 1.5) * 2.2,
    z: (Math.floor(id / 4) - 1) * 2.2,
    vx: 0,
    vz: 0,
    saved: false,
    nextWanderCheck: 1e9,
  }));
  return {
    index: 23,
    time: 0,
    seed: 42,
    reward: 300,
    animals,
    bounds: { minX: -60, maxX: 60, minZ: -60, maxZ: 60 },
    dog: { x: -50, z: -50 },
    target: { x: 45, z: 45, radius: 7, type: 'field', heading: 0 },
    rivers: [],
    fenceSegments: [],
    gates: [],
    obstacles: [],
    routes: [],
    roads: [],
  };
}
const run = (l, seconds) => {
  for (let i = 0; i < seconds * 20; i++) stepSimulation(l, l.dog, {}, 0.05);
};
function spread(l) {
  const c = l.animals.reduce((p, a) => ({ x: p.x + a.x / l.animals.length, z: p.z + a.z / l.animals.length }), {
    x: 0,
    z: 0,
  });
  return Math.sqrt(l.animals.reduce((v, a) => v + (a.x - c.x) ** 2 + (a.z - c.z) ** 2, 0) / l.animals.length);
}

test('personalities and familiar pairs are seeded without changing generated world or wander clocks', () => {
  const a = createLevel(23, 203),
    b = createLevel(23, 203),
    before = structuredClone(a);
  const traits = a.animals.map((v) => ({ ...temperament(a, v) }));
  assert.deepEqual(
    traits,
    b.animals.map((v) => ({ ...temperament(b, v) })),
  );
  assert.ok(new Set(traits.map((v) => v.confidence)).size > 1);
  for (const t of traits) {
    assert.ok(t.confidence >= 0.94 && t.confidence <= 1.06);
    assert.ok(t.curiosity >= 0.9 && t.curiosity <= 1.1);
    assert.ok(t.follow >= 0.94 && t.follow <= 1);
  }
  assert.deepEqual(
    a.animals.map(({ temperament, ...v }) => v),
    before.animals,
  );
  assert.deepEqual(a.obstacles, b.obstacles);
  assert.deepEqual(a.roads, b.roads);
  assert.equal(familiarNeighbor(a, a.animals[0], a.animals[1]), familiarNeighbor(b, b.animals[1], b.animals[0]));
});

test('unattended mixed flock increases field coverage, rests, and immediately responds to Pip', () => {
  const l = meadow(),
    start = spread(l);
  run(l, 60);
  assert.ok(spread(l) > start * 1.8, 'proposed spread metric: RMS radius grows at least 80% in 60s');
  assert.ok(l.animals.every((a) => !a.saved && canOccupy(l, a.x, a.z, animalRadius(a))));
  const a = l.animals[0];
  Object.assign(l.dog, { x: a.x - 2, z: a.z });
  stepSimulation(l, l.dog, {}, 0.05);
  assert.equal(l.unattendedBrowse.has(a.id), false);
  assert.equal(a.relaxation, 0);
  assert.ok(a.vx > 0, 'pressure cancels browsing without a wait');
  const saved = structuredClone(l);
  stepSimulation(l, l.dog, {}, 0);
  assert.deepEqual(l, saved);
});

test('unattended browsing cannot cross a closed barrier or invent autonomous deliveries', () => {
  const l = meadow();
  l.fenceSegments = [{ a: { x: 5.5, z: -60 }, b: { x: 5.5, z: 60 }, kind: 'interior' }];
  l.target = { x: 11, z: 0, radius: 5, type: 'field', heading: 0 };
  run(l, 80);
  assert.ok(l.animals.every((a) => a.x < 5.5 - animalRadius(a) && !a.saved && canOccupy(l, a.x, a.z, animalRadius(a))));
  assert.equal(l.delivery, undefined);
});

test('grazing alternates staggered meals and slow nearby steps reproducibly', () => {
  function observe() {
    const l = meadow();
    l.animals = l.animals.slice(0, 3);
    l.animals.forEach((a, i) => Object.assign(a, { x: i * 16 - 16, z: 0, heading: 0 }));
    const poses = l.animals.map(() => ({ rotation: { y: 0 }, userData: {} }));
    const phases = l.animals.map(() => ({
      meals: 0,
      walks: 0,
      firstWalk: null,
      firstPrepare: null,
      ate: false,
      moved: false,
    }));
    for (let i = 0; i < 90 * 60; i++) {
      stepSimulation(l, l.dog, {}, 1 / 60);
      l.animals.forEach((a, j) => {
        updateAnimalTurn(poses[j], a, 1 / 60);
        updateGrazing(poses[j], a, l, 1 / 60);
        const p = phases[j],
          speed = Math.hypot(a.vx, a.vz);
        if (a.ordinaryAnticipation) p.firstPrepare ??= i;
        if (poses[j].userData.graze > 0.95 && speed < 0.1) {
          if (!p.ate) p.meals++;
          p.ate = true;
          p.moved = false;
        }
        if (p.ate && speed > 0.25) {
          if (!p.moved) p.walks++;
          p.firstWalk ??= i;
          p.moved = true;
          p.ate = false;
        }
        if (speed > 0.25) {
          assert.ok(speed < 0.7, 'browsing stays slow');
          assert.ok(poses[j].userData.graze < 0.05, 'head stays raised while walking');
        }
      });
    }
    phases.forEach((p, j) => {
      assert.ok(p.meals >= 2 && p.walks >= 2, `animal ${j} repeats eat/walk: ${JSON.stringify(p)}`);
    });
    assert.equal(new Set(phases.map((p) => p.firstPrepare)).size, 3, 'individual preparations are staggered');
    return { phases, animals: l.animals };
  }
  assert.deepEqual(observe(), observe());
});

test('relaxation progresses with varied quiet delays and renewed pressure interrupts immediately', () => {
  const l = meadow();
  l.animals = l.animals.slice(0, 2);
  Object.assign(l.dog, { x: -4, z: 0 });
  run(l, 0.2);
  assert.ok(l.animals.every((a) => a.relaxation === 0));
  Object.assign(l.dog, { x: -50, z: -50 });
  run(l, 3);
  assert.ok(l.animals.some((a) => a.relaxation < 1));
  run(l, 5);
  assert.ok(l.animals.every((a) => a.relaxation === 1));
  Object.assign(l.dog, { x: l.animals[0].x - 2, z: l.animals[0].z });
  stepSimulation(l, l.dog, { bark: true }, 0.05);
  assert.equal(l.animals[0].relaxation, 0);
  assert.ok(l.animals[0].vx > 0);
});

test('delivered mixed herd and all cow sizes occupy available space without overlap, exit or reward changes', () => {
  const l = meadow();
  l.target = { x: 0, z: 0, radius: 9, heading: 0.7, type: 'field' };
  l.completed = true;
  l.result = { saved: 12, total: 12, score: 300 };
  l.delivery = { remaining: 18 };
  l.animals.forEach((a, id) =>
    Object.assign(a, targetWorldPoint(l.target, -5 + (id % 3) * 3, (Math.floor(id / 3) - 1.5) * 3), {
      saved: true,
    }),
  );
  const first = targetLocalPoint(l.target, l.animals[0]).forward;
  let quiet = 0;
  for (let i = 0; i < 800; i++) {
    stepSavedRoaming(l, 0.05);
    for (const a of l.animals) {
      assert.ok(containsTarget(l.target, a, animalRadius(a)) && canOccupy(l, a.x, a.z, animalRadius(a)));
      if (Math.hypot(a.vx, a.vz) < 0.1) quiet++;
      for (const b of l.animals)
        if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= animalRadius(a) + animalRadius(b) - 1e-7);
    }
  }
  assert.ok(targetLocalPoint(l.target, l.animals[0]).forward > first + 0.2, 'arrival moves inward beyond doorway');
  assert.ok(quiet > l.animals.length * 100, 'animals have substantial quiet spells');
  assert.deepEqual(l.result, { saved: 12, total: 12, score: 300 });
  assert.equal(l.delivery.remaining, 18);
  assert.ok(l.animals.every((a) => a.saved));
});

test('packed saved arrivals physically untangle and clear the entrance instead of freezing in overlap', () => {
  for (const index of [7, 8])
    for (const seed of [200, 201, 202, 203]) {
      const l = createLevel(index, seed),
        shape = targetFootprint(l.target);
      l.completed = true;
      l.result = { saved: 9, total: 9, score: 200 };
      l.delivery = { remaining: 20 };
      l.animals = l.animals.slice(0, 9);
      l.animals.forEach((a, i) => {
        a.type = i % 2 ? 'cow' : 'sheep';
        a.saved = true;
        Object.assign(a, targetWorldPoint(l.target, -shape.halfLength + animalRadius(a) + 0.005, (i - 4) * 0.35), {
          vx: 0,
          vz: 0,
        });
      });
      for (let n = 0; n < 1200; n++) {
        stepSavedRoaming(l, 0.05);
        assert.ok(
          l.animals.every(
            (a) => canOccupy(l, a.x, a.z, animalRadius(a)) && containsTarget(l.target, a, animalRadius(a)),
          ),
          'every untangling step stays physically confined',
        );
      }
      for (const a of l.animals)
        for (const b of l.animals)
          if (a !== b)
            assert.ok(
              Math.hypot(a.x - b.x, a.z - b.z) >= animalRadius(a) + animalRadius(b) - 1e-7,
              `packed ${index}/${seed} pair ${a.id}/${b.id} separates`,
            );
      assert.ok(
        l.animals.every((a) => targetLocalPoint(l.target, a).forward > -shape.halfLength + animalRadius(a) + 0.1),
        'arrivals advance inward',
      );
      assert.deepEqual(l.result, { saved: 9, total: 9, score: 200 });
      assert.equal(l.delivery.remaining, 20);
    }
});

test('ordinary browsing looks, lifts and shifts before departure while pressure interrupts preparation immediately', () => {
  for (const type of ['sheep', 'cow']) {
    const l = meadow(),
      a = { id: 1, type, x: 0, z: 0, vx: 0, vz: 0, heading: 0, saved: false, nextWanderCheck: 1e9 };
    l.animals = [a];
    const pose = { rotation: { y: 0 }, userData: { graze: 1, grazeWait: 10 } };
    let prepared = false,
      lifted = false,
      shifted = false,
      looked = false,
      departed = false,
      preparationFrames = 0;
    for (let i = 0; i < 30 * 20; i++) {
      stepSimulation(l, l.dog, {}, 0.05);
      updateAnimalTurn(pose, a, 0.05);
      updateGrazing(pose, a, l, 0.05);
      if (a.ordinaryAnticipation) {
        prepared = true;
        preparationFrames++;
        assert.ok(Math.hypot(a.vx, a.vz) < 0.2, 'preparation precedes browsing speed');
        lifted ||= pose.userData.herdPose.headLift > 0;
        shifted ||= pose.userData.herdPose.weightShift > 0.005;
        looked ||= Math.abs(pose.userData.herdPose.headYaw) > 0.005;
      }
      if (Math.hypot(a.vx, a.vz) > 0.4) {
        assert.ok(prepared && lifted && shifted && looked, 'real simulation departure follows visible anticipation');
        departed = true;
        break;
      }
    }
    assert.ok(departed && preparationFrames >= 5 && preparationFrames <= 8);
    const waiting = meadow(),
      b = { ...a, id: 1, x: 0, z: 0, vx: 0, vz: 0 };
    waiting.animals = [b];
    delete b.ordinaryAnticipation;
    delete b.ordinaryAttentionHeading;
    for (let i = 0; i < 30 * 20 && !b.ordinaryAnticipation; i++) stepSimulation(waiting, waiting.dog, {}, 0.05);
    assert.ok(b.ordinaryAnticipation);
    Object.assign(waiting.dog, { x: b.x - 2, z: b.z });
    stepSimulation(waiting, waiting.dog, { bark: true }, 0.05);
    assert.equal(b.ordinaryAnticipation, undefined);
    assert.ok(b.vx > 0, 'bark applies physical response in this very frame');
    assert.equal(b.relaxation, 0);
  }
});

test('scheduled non-bolting wander prepares visually before moving without shortening its movement window', () => {
  const l = meadow();
  l.index = 10;
  l.seed = 4;
  l.animals = Array.from({ length: 30 }, (_, id) => ({
    id,
    type: 'sheep',
    x: (id % 6) * 2,
    z: Math.floor(id / 6) * 2,
    vx: 0,
    vz: 0,
    heading: 0,
    saved: false,
  }));
  const a = l.animals[9],
    pose = { rotation: { y: 0 }, userData: {} };
  let began = false,
    prepared = false,
    lifted = false,
    shifted = false,
    looked = false,
    departed = false,
    nextCheck = null;
  for (let i = 0; i < 160; i++) {
    stepSimulation(l, l.dog, {}, 0.05);
    updateAnimalTurn(pose, a, 0.05);
    updateGrazing(pose, a, l, 0.05);
    if (a.wander && !began) {
      began = true;
      assert.equal(a.wander.bolting, false);
      assert.ok(a.ordinaryAnticipation);
      assert.ok(
        Math.abs(a.wander.until - a.wander.departAt - 2.5) < 1e-8,
        'retains the full2.5-second ordinary-wander window after preparation',
      );
      nextCheck = a.nextWanderCheck;
      assert.ok(
        nextCheck - l.time >= 5 && nextCheck - l.time <= 8,
        'next independent opportunity keeps original cadence',
      );
    }
    if (a.ordinaryAnticipation && a.wander) {
      prepared = true;
      lifted ||= pose.userData.herdPose.headLift > 0;
      shifted ||= pose.userData.herdPose.weightShift > 0.005;
      looked ||= Math.abs(pose.userData.herdPose.headYaw) > 0.005;
      assert.ok(Math.hypot(a.vx, a.vz) < 0.3, 'nonbolt preparation does not immediately add excursion propulsion');
    }
    if (a.wander && l.time >= a.wander.departAt && Math.hypot(a.vx, a.vz) > 0.4) {
      departed = true;
      break;
    }
  }
  assert.ok(began && prepared && lifted && shifted && looked && departed);
  assert.equal(a.nextWanderCheck, nextCheck);
  // Immediate player pressure supersedes a pending ordinary-wander pose.
  a.wander.departAt = l.time + 0.3;
  a.wander.until = l.time + 2.8;
  Object.assign(l.dog, { x: a.x - 2, z: a.z });
  stepSimulation(l, l.dog, { bark: true }, 0.05);
  assert.equal(a.wander, undefined);
  assert.equal(a.ordinaryAnticipation, undefined);
  assert.ok(a.vx > 0);
});

test('FLOCK-224 headings change only over a bounded travel radius, including blocked pressure', () => {
  const l = meadow();
  l.animals = [{ ...l.animals[1], x: 0, z: 0, heading: 0 }];
  Object.assign(l.dog, { x: 0, z: -2 });
  const a = l.animals[0];
  const pose = { rotation: { y: a.heading }, userData: {} };
  for (let frame = 0; frame < 180; frame++) {
    if (frame === 60) {
      const wallZ = a.z + animalRadius(a) + 0.01;
      l.fenceSegments = [{ a: { x: -60, z: wallZ }, b: { x: 60, z: wallZ }, kind: 'interior' }];
    }
    const { x, z, heading } = a;
    stepSimulation(l, l.dog, {}, 1 / 60);
    updateAnimalTurn(pose, a, 1 / 60);
    updateGrazing(pose, a, l, 1 / 60);
    const travel = Math.hypot(a.x - x, a.z - z);
    const turn = Math.abs(Math.atan2(Math.sin(a.heading - heading), Math.cos(a.heading - heading)));
    assert.ok(turn <= travel / animalRadius(a) + 1e-8, `turn ${turn} over travel ${travel}`);
    // Threatened animal pushed from behind does not pivot to face the dog behind it.
    assert.ok(Math.cos(a.heading) > 0.5, `body stays facing away from dog behind it: ${a.heading}`);
    assert.ok(
      Math.cos((a.attentionHeading ?? a.heading) - a.heading) > 0.9,
      'threatened attention does not snap toward Pip behind it',
    );
  }
  assert.ok(Math.abs(pose.userData.herdPose.headYaw) < 0.1, 'blocked head does not pivot toward Pip behind it');
});

test('FLOCK-224 seeded starts stand with varied headings and body-scaled gaps', () => {
  for (const index of [0, 23, 99]) {
    const l = createLevel(index, 1001),
      again = createLevel(index, 1001),
      otherSeed = createLevel(index, 2002);
    assert.ok(
      l.animals.every((a) => Number.isFinite(a.heading) && a.vx === 0 && a.vz === 0),
      'spawn headings must be present and animals start standing still',
    );
    assert.ok(new Set(l.animals.map((a) => a.heading)).size > 1);
    assert.notDeepEqual(
      l.animals.map((a) => a.heading),
      otherSeed.animals.map((a) => a.heading),
      'headings vary with level seed',
    );
    for (const a of l.animals)
      for (const b of l.animals)
        if (a.id < b.id)
          assert.ok(
            Math.hypot(a.x - b.x, a.z - b.z) >= (animalRadius(a) + animalRadius(b)) / 0.9 + 0.6,
            'visible spawn gap',
          );
    assert.deepEqual(l.animals, again.animals);
    Object.assign(l.dog, { x: l.bounds.minX + 2, z: l.bounds.minZ + 2 });
    const positions = l.animals.map((a) => [a.x, a.z]);
    for (let i = 0; i < 60; i++) stepSimulation(l, l.dog, {}, 1 / 60);
    assert.deepEqual(
      l.animals.map((a) => [a.x, a.z]),
      positions,
      'unattended initial stand',
    );
  }
});

test('FLOCK-224 crowded animals recover comfortable body-scaled space in open ground and after openings', () => {
  const distances = {};
  for (const [label, type, scale] of [
    ['sheep', 'sheep', 1],
    ['cow', 'cow', 1.25],
  ]) {
    const l = meadow();
    l.animals = [
      { ...l.animals[1], type, scale, x: -1.4, z: 0, heading: -Math.PI / 2 },
      { ...l.animals[2], type, scale, x: 1.4, z: 0, heading: Math.PI / 2 },
    ];
    for (let i = 0; i < 6 * 60; i++) stepSimulation(l, l.dog, {}, 1 / 60);
    const [a, b] = l.animals,
      centerDist = Math.hypot(a.x - b.x, a.z - b.z),
      gap = centerDist - (animalRadius(a) + animalRadius(b)) / 0.9;
    assert.ok(gap > 0.65, `${label} comfortable surface gap was ${gap}`);
    distances[label] = centerDist;
  }
  assert.ok(distances.cow > distances.sheep + 1, 'comfortable spacing scales with larger body size');
  // Tight squeeze is permitted while passing a narrow gate, then animals spread out again in open ground.
  const gateLevel = meadow();
  gateLevel.fenceSegments = [
    { a: { x: 0, z: -60 }, b: { x: 0, z: -2.5 }, kind: 'interior' },
    { a: { x: 0, z: 2.5 }, b: { x: 0, z: 60 }, kind: 'interior' },
  ];
  gateLevel.gates = [{ x: 0, z: 0, width: 5, heading: Math.PI / 2, operable: false, open: true }];
  gateLevel.animals = [
    { ...gateLevel.animals[1], id: 0, type: 'sheep', x: -3, z: -0.9, heading: Math.PI / 2 },
    { ...gateLevel.animals[2], id: 1, type: 'sheep', x: -3, z: 0.9, heading: Math.PI / 2 },
  ];
  let squeezedAtGate = false;
  for (let i = 0; i < 600; i++) {
    const rear = gateLevel.animals[0].x < gateLevel.animals[1].x ? gateLevel.animals[0] : gateLevel.animals[1];
    Object.assign(gateLevel.dog, { x: rear.x - 3, z: rear.z });
    stepSimulation(gateLevel, gateLevel.dog, {}, 1 / 60);
    const [a, b] = gateLevel.animals;
    if (a.x > -2 && a.x < 4 && b.x > -2 && b.x < 4 && Math.hypot(a.x - b.x, a.z - b.z) < 2.65) squeezedAtGate = true;
  }
  assert.ok(squeezedAtGate, 'animals squeeze while passing through the narrow gate');
  assert.ok(
    gateLevel.animals.every((a) => a.x > 18),
    'both animals clear the gate into open ground',
  );
  Object.assign(gateLevel.dog, { x: -50, z: -50 });
  for (let i = 0; i < 18 * 60; i++) stepSimulation(gateLevel, gateLevel.dog, {}, 1 / 60);
  const [ga, gb] = gateLevel.animals;
  const openGap = Math.hypot(ga.x - gb.x, ga.z - gb.z) - (animalRadius(ga) + animalRadius(gb)) / 0.9;
  assert.ok(openGap > 0.65, `spreads out again beyond gate: surface gap ${openGap}`);
});

function carryProbe(upgrades = {}, observeSeconds = 10) {
  const l = meadow();
  l.bounds = { minX: -200, maxX: 200, minZ: -200, maxZ: 200 };
  l.animals = [{ ...l.animals[1], x: 0, z: 0, heading: Math.PI / 2 }];
  Object.assign(l.dog, { x: -2, z: 0 });
  for (let i = 0; i < 60; i++) stepSimulation(l, l.dog, {}, 1 / 60, upgrades);
  Object.assign(l.dog, { x: -150, z: -150 });
  const a = l.animals[0],
    pose = { rotation: { y: a.heading }, userData: {} },
    start = a.x;
  let speedAt1 = 0,
    speedAt10 = 0;
  for (let i = 0; i < observeSeconds * 60; i++) {
    stepSimulation(l, l.dog, {}, 1 / 60, upgrades);
    updateAnimalTurn(pose, a, 1 / 60);
    updateGrazing(pose, a, l, 1 / 60);
    if (i === 59) speedAt1 = a.vx;
    if (i === 10 * 60 - 1) speedAt10 = a.vx;
  }
  return { l, a, pose, distance: a.x - start, speedAt1, speedAt10 };
}
test('FLOCK-224 travel persists at least ten seconds after pressure, influence extends it, then settles into grazing', () => {
  const base = carryProbe({}, 10),
    upgraded = carryProbe({ flock: 3 }, 13),
    // Observe the first meal before the new scheduled browse step.
    settled = carryProbe({}, 28);
  assert.ok(base.a.vx > 0.45, `ten-second forward speed was ${base.a.vx}`);
  assert.ok(base.distance > 8, `forward carry was ${base.distance}`);
  assert.ok(base.speedAt10 < base.speedAt1, 'carry slows naturally over time');
  assert.ok(upgraded.speedAt10 > base.speedAt10, 'influence keeps speed higher at 10s');
  assert.ok(upgraded.a.vx > 0.45, `influence extends travel past base expiry: ${upgraded.a.vx}`);
  assert.equal(settled.pose.userData.graze, 1, 'settles into grazing after travel expires');
});

test('FLOCK-224 herd speed scales with larger bodies under sustained pressure', () => {
  for (const [type, minimum] of [
    ['sheep', 4.4],
    ['cow', 3.6],
  ]) {
    const l = meadow();
    l.animals = [{ ...l.animals[1], type, scale: 1, x: 0, z: 0, heading: Math.PI / 2 }];
    const a = l.animals[0];
    for (let i = 0; i < 120; i++) {
      Object.assign(l.dog, { x: a.x - 2, z: a.z });
      stepSimulation(l, l.dog, {}, 1 / 60);
    }
    assert.ok(a.vx > minimum, `${type} herded speed was ${a.vx}`);
  }
});

test('FLOCK-224 retained travel obeys fences, water and trees, freezes on pause and expires', () => {
  for (const barrier of ['fence', 'water', 'tree']) {
    const { l, a } = carryProbe({}, 0);
    const start = a.x;
    if (barrier === 'fence')
      l.fenceSegments = [{ a: { x: start + 3, z: -60 }, b: { x: start + 3, z: 60 }, kind: 'interior' }];
    if (barrier === 'water')
      l.rivers = [
        {
          points: [
            { x: start + 4, z: -60 },
            { x: start + 4, z: 60 },
          ],
          width: 3,
          bridges: [],
        },
      ];
    if (barrier === 'tree') l.obstacles = [{ x: start + 3, z: a.z, radius: 1.5 }];
    const frozen = structuredClone(l);
    stepSimulation(l, l.dog, {}, 0);
    assert.deepEqual(l, frozen);
    let maxX = start;
    for (let i = 0; i < 15 * 60; i++) {
      stepSimulation(l, l.dog, {}, 1 / 60);
      maxX = Math.max(maxX, a.x);
      assert.ok(canOccupy(l, a.x, a.z, animalRadius(a)), `${barrier} clearance`);
    }
    const expectedGap =
      barrier === 'fence'
        ? 3 - 0.18 - animalRadius(a)
        : barrier === 'water'
          ? 4 - 1.5 - animalRadius(a)
          : 3 - 1.5 - animalRadius(a);
    assert.ok(
      maxX > start + expectedGap - 0.15,
      `${barrier} animal advances into barrier during carry: ${maxX - start}`,
    );
    assert.ok(maxX < start + expectedGap + 0.19, `${barrier} stopped before barrier`);
    assert.ok(l.time >= a.herdCarry.until, 'travel memory expires');
    assert.equal(a.saved, false, 'unattended travel cannot deliver');
  }
});

test('FLOCK-224 a companion-held crowded flock recovers body-scaled room on open ground', () => {
  const l = meadow();
  l.animals = [0, 1, 2].map((id) => ({ ...l.animals[1], id, x: (id - 1) * 2.2, z: 0, heading: Math.PI / 2 }));
  for (let i = 0; i < 10 * 60; i++) stepSimulation(l, l.dog, {}, 1 / 60, { drone: 3 });
  for (const a of l.animals)
    for (const b of l.animals)
      if (a.id < b.id) {
        const gap = Math.hypot(a.x - b.x, a.z - b.z) - (animalRadius(a) + animalRadius(b)) / 0.9;
        assert.ok(gap > 0.65, `held flock surface gap ${gap}`);
        assert.ok(canOccupy(l, a.x, a.z, animalRadius(a)));
      }
});

test('FLOCK-224 release keeps established flock travel rather than a momentary flank signal', () => {
  const l = meadow();
  l.animals = [{ ...l.animals[1], x: 0, z: 0, vx: 3, vz: 0, heading: Math.PI / 2 }];
  Object.assign(l.dog, { x: 0, z: -2 });
  stepSimulation(l, l.dog, {}, 1 / 60);
  Object.assign(l.dog, { x: -50, z: -50 });
  for (let i = 0; i < 10 * 60; i++) stepSimulation(l, l.dog, {}, 1 / 60);
  const a = l.animals[0];
  assert.ok(a.x > 8 && Math.abs(a.z) < 2, `travel after brief flank signal: ${a.x}, ${a.z}`);
});

test('FLOCK-224 carrying excludes wander and bolt opportunities', () => {
  // Find deterministic ordinary and bolting opportunities on level 25.
  for (const wantBolt of [false, true]) {
    const l = createLevel(24);
    l.bounds = { minX: -300, maxX: 300, minZ: -300, maxZ: 300 };
    l.rivers = [];
    l.fenceSegments = [];
    l.gates = [];
    l.obstacles = [];
    const cohort = [...prepareWanderCohort(l)];
    let targetAnimal, targetOpportunity;
    search: for (const id of cohort) {
      const candidate = l.animals.find((a) => a.id === id);
      for (let opp = 0; opp < 200; opp++) {
        const probe = evaluateWanderOpportunity(l, candidate, opp, { x: candidate.x - 10, z: candidate.z }, false);
        if (probe && Boolean(probe.bolting) === wantBolt) {
          targetAnimal = candidate;
          targetOpportunity = opp;
          break search;
        }
      }
    }
    assert.ok(targetAnimal, `found ${wantBolt ? 'bolt' : 'ordinary'} opportunity on level 25`);
    const a = targetAnimal;
    // Keep the full level cohort intact so prepareWanderCohort retains targetAnimal.
    for (const animal of l.animals) {
      delete animal.initialStanding;
      animal.nextWanderCheck = 1e9;
      Object.assign(animal, { x: -100 - animal.id * 3, z: -100, vx: 0, vz: 0 });
    }
    Object.assign(a, { x: 0, z: 0, vx: 1.4, vz: 0, heading: Math.PI / 2 });
    l.dog = { x: -250, z: -250 };
    l.time = 10;
    a.herdCarry = { x: 1, z: 0, speed: 1.4, duration: 12, until: 22 };
    a.nextWanderCheck = 10;
    a.wanderOpportunity = targetOpportunity;
    stepSimulation(l, l.dog, {}, 1 / 60);
    assert.equal(a.wander, undefined, 'carrying must not create wander state');
    assert.equal(a.ordinaryAnticipation, undefined, 'carrying must not set ordinaryAnticipation');
    assert.equal(a.ordinaryAttentionHeading, undefined, 'carrying must not set ordinaryAttentionHeading');
    assert.ok(Math.hypot(a.vx, a.vz) < 2, `carrying must not apply wander/bolt burst: ${a.vx}, ${a.vz}`);
  }
});

test('FLOCK-224 sharp velocity reversal still stores a unit-length carry direction', () => {
  const l = meadow();
  const base = { ...l.animals[1], id: 0, type: 'sheep', x: 0, z: 0, heading: Math.PI / 2, vx: 0, vz: 0 };
  // Measure single-step eastward velocity from rest under direct Pip pressure,
  // then set old.vx so old.vx + new.vx cancels to zero on reversal.
  const probe = structuredClone(l);
  probe.animals = [{ ...base }];
  probe.dog = { x: -2, z: 0 };
  stepSimulation(probe, probe.dog, {}, 0.05);
  const s = 1 - Math.exp(-0.05 * 5.5);
  const desiredX = probe.animals[0].vx / s;
  const cancelingVx = (-desiredX * s) / (2 - s);
  l.animals = [{ ...base, vx: cancelingVx, vz: 0 }];
  l.dog = { x: -2, z: 0 };
  stepSimulation(l, l.dog, {}, 0.05);
  const a = l.animals[0];
  assert.ok(a.herdCarry, 'carry stored after sharp reversal');
  const len = Math.hypot(a.herdCarry.x, a.herdCarry.z);
  assert.ok(len > 0.99, `carry direction must be unit length, got ${len}`);
  assert.ok(a.herdCarry.x > 0.9, `carry direction must align with new velocity, got ${a.herdCarry.x}`);
});

test('FLOCK-224 squeeze does not compress animals behind closed destination walls or beside wide bridges', () => {
  // Behind a closed pen back wall, well within 9 m of the destination footprint.
  const backWall = meadow();
  backWall.target = { x: 0, z: 0, radius: 6, type: 'pen', heading: Math.PI / 2 };
  const shape = targetFootprint(backWall.target);
  backWall.fenceSegments = [
    {
      a: targetWorldPoint(backWall.target, shape.halfLength, -shape.halfWidth),
      b: targetWorldPoint(backWall.target, shape.halfLength, shape.halfWidth),
      kind: 'target',
    },
  ];
  const backX = shape.halfLength + 3;
  backWall.animals = [
    { ...backWall.animals[1], id: 0, type: 'sheep', x: backX, z: -1.4, heading: 0 },
    { ...backWall.animals[2], id: 1, type: 'sheep', x: backX, z: 1.4, heading: Math.PI },
  ];
  for (let i = 0; i < 6 * 60; i++) stepSimulation(backWall, backWall.dog, {}, 1 / 60);
  const [ba, bb] = backWall.animals;
  const backGap = Math.hypot(ba.x - bb.x, ba.z - bb.z) - (animalRadius(ba) + animalRadius(bb)) / 0.9;
  assert.ok(backGap > 0.65, `behind closed destination back wall must keep comfortable gap, got ${backGap}`);

  // Beside a wide bridge (width >= 9 m QUEUE_WIDTH) outside the deck.
  const wideBridge = meadow();
  wideBridge.rivers = [
    {
      points: [
        { x: 0, z: -60 },
        { x: 0, z: 60 },
      ],
      width: 5,
      bridges: [{ x: 0, z: 0, width: 10, length: 7, heading: Math.PI / 2 }],
    },
  ];
  wideBridge.animals = [
    { ...wideBridge.animals[1], id: 0, type: 'sheep', x: -7, z: -1.4, heading: 0 },
    { ...wideBridge.animals[2], id: 1, type: 'sheep', x: -7, z: 1.4, heading: Math.PI },
  ];
  for (let i = 0; i < 6 * 60; i++) stepSimulation(wideBridge, wideBridge.dog, {}, 1 / 60);
  const [wa, wb] = wideBridge.animals;
  const wideGap = Math.hypot(wa.x - wb.x, wa.z - wb.z) - (animalRadius(wa) + animalRadius(wb)) / 0.9;
  assert.ok(wideGap > 0.65, `beside wide bridge must keep comfortable gap, got ${wideGap}`);
});

test('unherded animals retain open-ground spacing beside bridges, gaps and open gates', () => {
  for (const kind of ['bridge', 'gap', 'gate']) {
    const l = meadow();
    l.animals = [
      { ...l.animals[1], id: 0, type: 'sheep', x: -7, z: -1.4, heading: 0 },
      { ...l.animals[2], id: 1, type: 'sheep', x: -7, z: 1.4, heading: Math.PI },
    ];
    if (kind === 'bridge')
      l.rivers = [
        {
          points: [
            { x: 0, z: -60 },
            { x: 0, z: 60 },
          ],
          width: 5,
          bridges: [{ x: 0, z: 0, width: 6, length: 7, heading: Math.PI / 2 }],
        },
      ];
    else l.gates = [{ x: 0, z: 0, width: 6, heading: Math.PI / 2, operable: kind === 'gate', open: true }];
    for (let i = 0; i < 6 * 60; i++) stepSimulation(l, l.dog, {}, 1 / 60);
    const [a, b] = l.animals;
    const gap = Math.hypot(a.x - b.x, a.z - b.z) - (animalRadius(a) + animalRadius(b)) / 0.9;
    assert.ok(gap > 0.65, `${kind} keeps comfortable spacing: ${gap}`);
    assert.ok(l.animals.every((v) => !v.bridgeCrossing && !v.chokeYield && !v.saved));
  }
});

test('FLOCK-224 an attended connected flock does not send its out-of-range flank wandering', () => {
  for (const wantBolt of [false, true]) {
    const l = createLevel(24);
    l.bounds = { minX: -300, maxX: 300, minZ: -300, maxZ: 300 };
    l.rivers = [];
    l.fenceSegments = [];
    l.gates = [];
    l.obstacles = [];
    const id = [...prepareWanderCohort(l)][0];
    const a = l.animals.find((v) => v.id === id);
    for (const animal of l.animals) {
      delete animal.initialStanding;
      animal.nextWanderCheck = 1e9;
      Object.assign(animal, { x: -100 - animal.id * 3, z: -100, vx: 0, vz: 0 });
    }
    const tail = l.animals.filter((v) => v !== a).slice(0, 2);
    tail.forEach((v, i) => Object.assign(v, { x: 0, z: i * 5, vx: 1.4, vz: 0 }));
    Object.assign(a, { x: 0, z: 10, vx: 1.4, vz: 0, heading: Math.PI / 2 });
    l.dog = { x: -3, z: 0 };
    l.time = 10;
    const center = l.animals.reduce((p, v) => ({ x: p.x + v.x / l.animals.length, z: p.z + v.z / l.animals.length }), {
      x: 0,
      z: 0,
    });
    let opportunity;
    for (let n = 0; n < 500; n++) {
      const candidate = evaluateWanderOpportunity(l, a, n, center, false);
      if (candidate && Boolean(candidate.bolting) === wantBolt) {
        opportunity = n;
        break;
      }
    }
    assert.notEqual(opportunity, undefined, 'real seeded excursion available');
    a.nextWanderCheck = 10;
    a.wanderOpportunity = opportunity;
    // Also seed an old quiet-browse clock: being attended must cancel it.
    l.unattendedBrowse = new Map([[a.id, { since: 0, cycle: 0 }]]);
    stepSimulation(l, l.dog, {}, 1 / 60);
    assert.ok(tail[0].pushed, 'Pip really pressures the connected tail');
    assert.equal(a.pushed, false, 'flank is outside direct Pip pressure');
    assert.equal(a.wander, undefined, 'connected attended flank must not wander or bolt');
    assert.equal(a.ordinaryAnticipation, undefined, 'no browse/wander preparation during herd control');
    assert.equal(l.unattendedBrowse.has(a.id), false, 'active flock control cancels stale quiet browsing');
  }
});

for (const [index, count, dt, upgrades] of [
  [4, 17],
  [9, 32],
  [24, 65],
  [24, 65, { cohesion: 3, flock: 3, speed: 3, drone: 0, helper: 0 }],
].flatMap(([index, count, upgrades = {}]) => [1 / 60, 0.05].map((dt) => [index, count, dt, upgrades]))) {
  test(`FLOCK-224 open moving herd of ${count} at ${dt}${upgrades.flock ? ' with upgrades' : ''} keeps visible gaps during herding and carry`, () => {
    const l = createLevel(index);
    assert.equal(l.animals.length, count);
    Object.assign(l, {
      bounds: { minX: -1000, maxX: 1000, minZ: -1000, maxZ: 1000 },
      boundary: undefined,
      rivers: [],
      fenceSegments: [],
      gates: [],
      obstacles: [],
      routes: [],
      roads: [],
      target: { x: 800, z: 800, radius: 7, type: 'field', heading: 0 },
    });
    const columns = Math.ceil(Math.sqrt(count));
    l.animals.forEach((a, i) =>
      Object.assign(a, {
        x: (i % columns) * 4.5,
        z: Math.floor(i / columns) * 4.5,
        vx: 0,
        vz: 0,
        initialStanding: false,
        nextWanderCheck: 1e9,
      }),
    );
    const stats = { herding: [], carry: [] };
    const record = (phase) => {
      for (const a of l.animals) {
        let gap = Infinity;
        for (const b of l.animals)
          if (a !== b) {
            const d = Math.hypot(a.x - b.x, a.z - b.z),
              radii = animalRadius(a) + animalRadius(b);
            gap = Math.min(gap, d - radii / 0.9);
          }
        stats[phase].push(gap);
      }
    };
    for (let i = 0; i < 20 / dt; i++) {
      const rear = l.animals.reduce((a, b) => (a.x < b.x ? a : b));
      Object.assign(l.dog, { x: rear.x - 3, z: rear.z });
      stepSimulation(l, l.dog, {}, dt, upgrades);
      if (i >= 10 / dt) record('herding');
    }
    const start = l.animals.map((a) => ({ x: a.x, z: a.z }));
    Object.assign(l.dog, { x: -800, z: -800 });
    for (let i = 0; i < 8 / dt; i++) {
      stepSimulation(l, l.dog, {}, dt, upgrades);
      if (i >= 3 / dt) record('carry');
    }
    assert.ok(
      l.animals.every((a) => a.herdCarry?.until > l.time),
      'measured during actual retained travel',
    );
    const travel = l.animals.reduce((sum, a, i) => sum + Math.hypot(a.x - start[i].x, a.z - start[i].z) / count, 0);
    assert.ok(travel > 1, `actual mid-carry travel ${travel}`);
    for (const [phase, samples] of Object.entries(stats)) {
      const min = Math.min(...samples);
      const mean = samples.reduce((s, v) => s + v / samples.length, 0);
      assert.ok(min >= 0.09 && mean >= 0.11, `${count} ${phase}: visible non-overlapping gap ${min}, mean ${mean}`);
    }
  });
}
