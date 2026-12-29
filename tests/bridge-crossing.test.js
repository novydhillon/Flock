import test from 'node:test';
import assert from 'node:assert/strict';
import { stepSimulation, canOccupy, createLevel } from '../src/simulation/simulation.js';
import { animalRadius } from '../src/simulation/animal-size.js';
import { containsTarget, targetWorldPoint } from '../src/world/world.js';

function crossingLevel({ type = 'sheep', sign = 1, heading = Math.PI / 2, count = 1 } = {}) {
  const f = { x: Math.sin(heading), z: Math.cos(heading) },
    side = { x: f.z, z: -f.x };
  const bridge = { x: 0, z: 0, width: 7, length: 7, heading };
  const point = (u, v) => ({ x: f.x * u + side.x * v, z: f.z * u + side.z * v });
  const animals = Array.from({ length: count }, (_, id) => ({
    id,
    type,
    ...point(sign * (-2.7 + id * 0.8), id * 0.9),
    vx: f.x * sign,
    vz: f.z * sign,
    saved: false,
    nextWanderCheck: 1e9,
    herdCarry: { x: f.x * sign, z: f.z * sign, speed: 1, duration: 12, until: 12 },
  }));
  const level = {
    index: 27,
    time: 0,
    seed: 42,
    reward: 300,
    animals,
    bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 },
    dog: { x: -75, z: -75 },
    target: { x: 80, z: 80, radius: 5, type: 'field', heading },
    rivers: [{ points: [point(0, -100), point(0, 100)], width: 5, bridges: [bridge] }],
    fenceSegments: [],
    gates: [],
    obstacles: [],
    routes: [],
  };
  return { level, f, sign };
}

test('walking onto a bridge commits sheep and cows to the far bank in either direction and rotation', () => {
  for (const type of ['sheep', 'cow'])
    for (const sign of [-1, 1])
      for (const heading of [0, 0.65, Math.PI / 2]) {
        const { level, f } = crossingLevel({ type, sign, heading });
        const a = level.animals[0];
        let started = false;
        for (let i = 0; i < 240; i++) {
          const before = (a.x * f.x + a.z * f.z) * sign;
          stepSimulation(level, level.dog, {}, 0.05);
          if (a.bridgeCrossing) {
            started = true;
            assert.ok((a.x * f.x + a.z * f.z) * sign >= before - 0.01, 'no retreat along the deck');
          }
          assert.ok(canOccupy(level, a.x, a.z, type === 'cow' ? 0.78 : 0.55));
        }
        assert.equal(started, true);
        assert.ok((a.x * f.x + a.z * f.z) * sign > 4.7, 'whole body reaches dry far-bank ground');
        assert.equal(a.bridgeCrossing, undefined);
        assert.equal(a.saved, false);
      }
});

test('unherded walkers cross decks at their own wandering pace without acquiring intent', () => {
  for (const type of ['sheep', 'cow']) {
    const { level } = crossingLevel({ type });
    const a = level.animals[0];
    delete a.herdCarry;
    Object.assign(a, { x: -2, z: 0, vx: 0.5, vz: 0, heading: Math.PI / 2 });
    level.unattendedBrowse = new Map([
      [a.id, { since: -100, cycle: 1, next: 100, departAt: 0, walkUntil: 100, target: { x: 7, z: 0 } }],
    ]);
    for (let i = 0; i < 20 * 60; i++) {
      stepSimulation(level, level.dog, {}, 1 / 60);
      assert.equal(a.bridgeCrossing, undefined, 'wandering must not commit on the deck');
      assert.equal(a.chokeYield, undefined);
      assert.ok(Math.hypot(a.vx, a.vz) < 0.7, 'no crossing-speed acceleration');
      assert.ok(canOccupy(level, a.x, a.z, type === 'cow' ? 1.053 : 0.866));
    }
    assert.ok(a.x > 5, 'can cross through ordinary slow wandering');
  }
});

test('a committed animal finishes safely when carry and pressure disappear mid-bridge', () => {
  const { level } = crossingLevel();
  const a = level.animals[0];
  stepSimulation(level, level.dog, {}, 1 / 60);
  assert.ok(a.bridgeCrossing);
  delete a.herdCarry;
  a.vx = a.vz = 0;
  for (let i = 0; i < 600; i++) {
    stepSimulation(level, level.dog, {}, 1 / 60);
    assert.ok(canOccupy(level, a.x, a.z, 0.866));
  }
  assert.ok(a.x > 4.7, 'finish on safe far-bank ground');
  assert.equal(a.bridgeCrossing, undefined);
});

test('a holding drone does not drag animals back onto the bridge after they finish crossing', () => {
  const { level, f } = crossingLevel({ count: 2 });
  for (let i = 0; i < 600; i++) stepSimulation(level, level.dog, {}, 0.05, { drone: 3 });
  assert.ok(level.animals.every((a) => a.x * f.x + a.z * f.z > 4.7));
  assert.ok(level.animals.every((a) => !a.saved));
  assert.notEqual(level.completed, true);
});

test('one animal finishing a bridge crossing does not drag held near-bank animals across the river', () => {
  const { level, f } = crossingLevel({ count: 1 });
  // Put animal 0 on the bridge heading across, connected (<= 6.5 m) to three settled near-bank animals.
  Object.assign(level.animals[0], { x: 2.0, z: 0, vx: 1.5, vz: 0 });
  const nearStarts = [
    { id: 1, x: -4.2, z: 0 },
    { id: 2, x: -8.5, z: -2.2 },
    { id: 3, x: -8.5, z: 2.2 },
  ];
  for (const s of nearStarts)
    level.animals.push({ id: s.id, type: 'sheep', x: s.x, z: s.z, vx: 0, vz: 0, saved: false, nextWanderCheck: 1e9 });
  for (let i = 0; i < 200; i++) stepSimulation(level, level.dog, {}, 0.05, { drone: 3 });
  assert.ok(level.animals[0].x * f.x + level.animals[0].z * f.z > 4.7, 'crossing animal finishes on far bank');
  for (const s of nearStarts) {
    const a = level.animals.find((x) => x.id === s.id);
    assert.ok(a.x < -3.5, `near-bank animal ${s.id} was dragged toward the bridge: x=${a.x}`);
    assert.ok(Math.hypot(a.x - s.x, a.z - s.z) < 2, `near-bank animal ${s.id} drifted too far: (${a.x}, ${a.z})`);
  }
});

test('pausing freezes a crossing and direct pressure from the far side does not reverse it mid-deck', () => {
  const { level, f } = crossingLevel();
  const a = level.animals[0];
  stepSimulation(level, level.dog, {}, 0.05);
  assert.ok(a.bridgeCrossing);
  const paused = structuredClone(level);
  stepSimulation(level, level.dog, {}, 0);
  assert.deepEqual(level, paused);
  level.dog = { x: f.x * 3, z: f.z * 3 };
  for (let i = 0; i < 70; i++) stepSimulation(level, level.dog, {}, 0.05);
  assert.ok(a.x * f.x + a.z * f.z > 4.7, 'committed animal keeps crossing rather than fleeing back along the deck');
  assert.equal(crossingLevel().level.animals[0].bridgeCrossing, undefined, 'fresh levels start without stale intent');
});

test('a stationary animal or a walker beside the river is not automatically launched across', () => {
  const { level } = crossingLevel();
  Object.assign(level.animals[0], { vx: 0, vz: 0 });
  stepSimulation(level, level.dog, {}, 0.05);
  assert.equal(level.animals[0].bridgeCrossing, undefined);
  const bank = crossingLevel().level;
  Object.assign(bank.animals[0], { x: -6, z: 8, vx: 1, vz: 0 });
  stepSimulation(bank, bank.dog, {}, 0.05);
  assert.equal(bank.animals[0].bridgeCrossing, undefined);
});

test('side-by-side animals mid-deck on a long narrow bridge stay relaxed when not actively crossing', () => {
  const { level } = crossingLevel({ count: 2 });
  level.animals.forEach((a) => delete a.herdCarry);
  level.rivers[0].bridges[0] = { x: 0, z: 0, width: 6, length: 11, heading: Math.PI / 2 };
  Object.assign(level.animals[0], { x: 0, z: -0.8, vx: 0, vz: 0 });
  Object.assign(level.animals[1], { x: 0, z: 0.8, vx: 0, vz: 0 });
  stepSimulation(level, level.dog, {}, 0.05);
  assert.equal(level.animals[0].bridgeCrossing, undefined, 'stationary mid-deck animal has crossing === null');
  assert.equal(level.animals[1].bridgeCrossing, undefined, 'stationary mid-deck animal has crossing === null');
  const [a, b] = level.animals;
  const dist = Math.hypot(a.x - b.x, a.z - b.z);
  assert.ok(dist < 1.75, `mid-deck animals must not snap apart against rails in one step: ${dist}`);
});

test('unherded animals packed inside real destinations do not snap apart or leave containment', () => {
  for (const index of [2, 20, 99]) {
    const level = createLevel(index, 42);
    level.animals = level.animals.slice(0, 2);
    Object.assign(level.dog, { x: level.bounds.minX + 3, z: level.bounds.minZ + 3 });
    level.animals.forEach((a, i) => {
      Object.assign(a, targetWorldPoint(level.target, 0, i ? 0.8 : -0.8), {
        vx: 0,
        vz: 0,
        saved: false,
        nextWanderCheck: 1e9,
      });
      delete a.herdCarry;
      assert.ok(canOccupy(level, a.x, a.z, animalRadius(a)), 'valid packed destination position');
      assert.ok(containsTarget(level.target, a, animalRadius(a)));
    });
    const before = level.animals.map((a) => ({ x: a.x, z: a.z }));
    stepSimulation(level, level.dog, {}, 1 / 60);
    level.animals.forEach((a, i) => {
      const jump = Math.hypot(a.x - before[i].x, a.z - before[i].z);
      assert.ok(jump < 0.15, `level ${index + 1} packed animal jumps ${jump} m`);
      assert.ok(containsTarget(level.target, a, animalRadius(a)), 'stays inside destination');
      assert.equal(a.saved, false, 'unattended packing never scores');
      assert.equal(a.herdCarry, undefined);
    });
  }
});

test('an unherded bridge walker regains crossing behaviour under Pip pressure or bark', () => {
  for (const bark of [false, true]) {
    const { level } = crossingLevel();
    const a = level.animals[0];
    delete a.herdCarry;
    Object.assign(a, { x: -2, z: 0, vx: 0.5, vz: 0, heading: Math.PI / 2 });
    stepSimulation(level, level.dog, {}, 1 / 60);
    assert.equal(a.bridgeCrossing, undefined);
    Object.assign(level.dog, { x: a.x - (bark ? 9 : 2), z: a.z });
    if (bark) {
      stepSimulation(level, level.dog, {}, 1 / 60);
      assert.equal(a.bridgeCrossing, undefined, 'outside ordinary Pip pressure range');
    }
    stepSimulation(level, level.dog, { bark }, 1 / 60);
    assert.ok(a.bridgeCrossing, 'current player signal commits the walker');
    for (let i = 0; i < 60; i++) stepSimulation(level, level.dog, {}, 1 / 60);
    assert.ok(Math.hypot(a.vx, a.vz) > 1, 'recovers existing herded crossing pace');
    assert.ok(canOccupy(level, a.x, a.z, animalRadius(a)));
  }
});
