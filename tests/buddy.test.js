import test from 'node:test';
import assert from 'node:assert/strict';
import { stepSimulation, canOccupy } from '../src/simulation/simulation.js';
import { prepareWanderCohort } from '../src/simulation/wandering.js';
import { createLevel, targetFootprint, targetWorldPoint } from '../src/world/world.js';
import { moveBuddy } from '../src/simulation/navigation/buddy-navigation.js';
import { updateBuddy } from '../src/simulation/companions/buddy.js';

const animal = (id, x, z, vx = 0, vz = 0) => ({ id, x, z, vx, vz, type: 'sheep', saved: false, nextWanderCheck: 1e9 });
const center = (group) =>
  group.reduce((p, a) => ({ x: p.x + a.x / group.length, z: p.z + a.z / group.length }), { x: 0, z: 0 });
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function meadow(animals, changes = {}) {
  return {
    index: 27,
    time: 0,
    seed: 42,
    reward: 300,
    animals,
    bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 },
    dog: { x: -12, z: 0 },
    target: { x: 80, z: 80, radius: 5, heading: Math.PI / 2, type: 'field' },
    helpers: [{ type: 'helper', x: -4, z: 0 }],
    rivers: [],
    fenceSegments: [],
    gates: [],
    obstacles: [],
    routes: [],
    ...changes,
  };
}
function run(level, seconds, upgrades = { helper: 3 }, inspect = () => {}) {
  const events = [];
  for (let i = 0; i < Math.round(seconds * 20); i++) {
    events.push(...stepSimulation(level, level.dog, {}, 0.05, upgrades).events);
    inspect(level);
  }
  return events;
}
const buddy = (level) => level.helpers.find((h) => h.type === 'helper');

test('Buddy herds from the rear of measured flock travel in every compass direction', () => {
  for (const [vx, vz] of [
    [2, 0],
    [-2, 0],
    [0, 2],
    [0, -2],
  ]) {
    const level = meadow([animal(0, 0, -1, vx, vz), animal(1, 0, 1, vx, vz)]);
    const c = center(level.animals);
    Object.assign(buddy(level), { x: c.x - vx * 2, z: c.z - vz * 2 });
    const baseline = structuredClone(level);
    stepSimulation(level, level.dog, {}, 0.1, { helper: 1 });
    stepSimulation(baseline, baseline.dog, {}, 0.1, {});
    const h = buddy(level);
    assert.equal(h.mode, 'herd');
    assert.ok((h.x - c.x) * vx + (h.z - c.z) * vz < 0, 'behind the actual flock travel');
    assert.ok((h.desired.x - c.x) * vx + (h.desired.z - c.z) * vz < -3);
    const gain = level.animals.reduce(
      (sum, a, i) => sum + (a.vx - baseline.animals[i].vx) * vx + (a.vz - baseline.animals[i].vz) * vz,
      0,
    );
    assert.ok(gain > 0.1, 'rear dog contributes forward herding');
  }
});

test('Buddy standby clears motion and resumes with bounded acceleration from rest', () => {
  const level = meadow([], { helpers: [{ type: 'helper', x: 0, z: 0, heading: 0 }] });
  const h = buddy(level),
    effects = { helper: 1, helperTier: 1 };
  for (let i = 0; i < 20; i++) moveBuddy(level, h, { x: 0, z: 30 }, 0.05, 7);
  assert.ok(h.moveSpeed > 6, 'establish motion before entering standby');
  // A nearby no-task Buddy parks; a remote one now returns near Pip.
  level.dog = { x: h.x + 4, z: h.z };
  const stopped = { x: h.x, z: h.z };
  for (let i = 0; i < 40; i++) {
    level.time += 0.05;
    updateBuddy(level, [], effects, 0.05, []);
    assert.equal(h.mode, 'standby');
    assert.deepEqual([h.moveSpeed, h.vx, h.vz], [0, 0, 0]);
    assert.deepEqual({ x: h.x, z: h.z }, stopped);
  }
  const active = [animal(0, 0, 30, 0, 2), animal(1, 0, 32, 0, 2)];
  level.dog = { x: -12, z: 30 };
  level.time += 0.05;
  updateBuddy(level, active, effects, 0.05, []);
  assert.equal(h.mode, 'herd');
  assert.ok(h.moveSpeed > 0 && h.moveSpeed <= 0.5);
  assert.ok(distance(h, stopped) > 0 && distance(h, stopped) <= 0.025 + 1e-9);
});

test('a stationary flock gets no invented travel direction and remote Buddy cannot herd', () => {
  const level = meadow([animal(0, 0, 0), animal(1, 0, 2)]),
    baseline = structuredClone(level);
  run(level, 5, { helper: 1 });
  run(baseline, 5, {});
  assert.equal(buddy(level).mode, 'hold');
  assert.deepEqual(level.animals, baseline.animals);
  const moving = meadow([animal(0, 0, 0, 2), animal(1, 0, 2, 2)], { helpers: [{ type: 'helper', x: -70, z: 0 }] });
  const alone = structuredClone(moving);
  stepSimulation(moving, moving.dog, {}, 0.1, { helper: 1 });
  stepSimulation(alone, alone.dog, {}, 0.1, {});
  assert.deepEqual(moving.animals, alone.animals, 'no remote force before Buddy reaches the flock');
});

test('tier two selects the smaller flock, retains ties, and tier one keeps the largest', () => {
  for (const [tier, ids] of [
    [1, [0, 1, 2, 3]],
    [2, [4, 5]],
    [3, [4, 5]],
  ]) {
    const level = meadow([
      animal(0, 0, 0, 2),
      animal(1, 2, 0, 2),
      animal(2, 0, 2, 2),
      animal(3, 2, 2, 2),
      animal(4, 25, 0),
      animal(5, 27, 0),
    ]);
    stepSimulation(level, level.dog, {}, 0.05, { helper: tier });
    assert.deepEqual(buddy(level).clusterIds, ids);
    if (tier >= 2) {
      level.animals[2].saved = level.animals[3].saved = true;
      stepSimulation(level, level.dog, {}, 0.05, { helper: tier });
      assert.deepEqual(buddy(level).clusterIds, [4, 5]);
      level.animals[4].x = 3;
      level.animals[5].x = 4;
      run(level, 0.4, { helper: tier });
      assert.deepEqual([...buddy(level).clusterIds].sort(), [0, 1, 4, 5], 'merging restores one flock');
    }
  }
});

test('tier three retrieves active wanderers, bolters and settled strays to the closest flock', () => {
  for (const kind of ['wander', 'bolt', 'settled']) {
    const stray = animal(6, 34, 0);
    if (kind === 'settled') stray.wanderHome = { x: 34, z: 0 };
    else stray.wander = { x: 75, z: 0, until: 10, bolting: kind === 'bolt' };
    const level = meadow(
      [animal(0, 0, 0), animal(1, 0, 2), animal(2, 2, 0), animal(3, 2, 2), animal(4, 22, 0), animal(5, 22, 2), stray],
      { helpers: [{ type: 'helper', x: 30, z: 8 }] },
    );
    stepSimulation(level, level.dog, {}, 0.05, { helper: 3 });
    assert.equal(buddy(level).mode, 'retrieve');
    assert.equal(buddy(level).targetId, 6);
    assert.deepEqual(buddy(level).clusterIds, [4, 5], 'closest group beats the largest group');
    const events = run(level, 30, { helper: 3 }, (l) =>
      assert.ok(l.animals.every((a) => canOccupy(l, a.x, a.z, 0.55))),
    );
    assert.ok(
      level.animals.slice(4, 6).some((a) => distance(a, stray) < 6.5),
      `${kind} returns to the nearby group`,
    );
    assert.equal(stray.wander, undefined);
    assert.equal(stray.wanderHome, undefined);
    assert.ok(
      events.some((e) => e.type === 'buddyBark'),
      'retrieval barks autonomously',
    );
    assert.equal(
      level.animals.some((a) => a.saved),
      false,
      'retrieval never scores remotely',
    );
  }
});

test('lower tiers cannot retrieve; owned tiers respect public 20/24/28 activation gates', () => {
  for (const [index, mode, ids] of [
    [19, 'hold', [0, 1, 2]],
    [23, 'contain', [3, 4]],
    [27, 'retrieve', [3, 4]],
  ]) {
    const stray = animal(5, 40, 0);
    stray.wanderHome = { x: 40, z: 0 };
    const level = meadow(
      [animal(0, 0, 0), animal(1, 0, 2), animal(2, 2, 0), animal(3, 25, 0), animal(4, 25, 2), stray],
      { index },
    );
    const result = stepSimulation(level, level.dog, {}, 0.05, { helper: 3 });
    assert.equal(buddy(level).mode, mode);
    assert.deepEqual(buddy(level).clusterIds, ids);
    if (index < 27) {
      assert.ok(stray.wanderHome);
      assert.ok(!result.events.some((e) => e.type === 'buddyBark'));
    }
  }
});

test('Buddy signals cannot cross walls or rivers and its body cannot cross solid ground', () => {
  for (const barrier of [
    { fenceSegments: [{ a: { x: 4, z: -100 }, b: { x: 4, z: 100 }, kind: 'interior' }] },
    {
      rivers: [
        {
          points: [
            { x: 4, z: -100 },
            { x: 4, z: 100 },
          ],
          width: 2,
          bridges: [],
        },
      ],
    },
  ]) {
    const level = meadow([animal(0, 7, 0, 2), animal(1, 7, 2, 2)], {
      ...barrier,
      helpers: [{ type: 'helper', x: 1, z: 0 }],
    });
    const baseline = structuredClone(level);
    const events = run(level, 3, { helper: 3 });
    run(baseline, 3, {});
    assert.deepEqual(level.animals, baseline.animals);
    assert.ok(buddy(level).x < 3.45);
    assert.ok(canOccupy(level, buddy(level).x, buddy(level).z, 0.6));
    assert.equal(events.length, 0);
  }
});

test('Buddy bark uses simulation time, independent cooldown, pause and reset', () => {
  const level = meadow([animal(0, 0, 0, 2), animal(1, 0, 2, 2)]);
  const first = stepSimulation(level, level.dog, { bark: true }, 0.05, { helper: 3 });
  assert.equal(first.events.filter((e) => e.type === 'buddyBark').length, 1);
  assert.equal(buddy(level).barking, true);
  const paused = structuredClone(level);
  stepSimulation(level, level.dog, { bark: true }, 0, { helper: 3 });
  assert.deepEqual(level, paused);
  const events = run(level, 10, { helper: 3 }, (l) => {
    const c = center(l.animals);
    l.dog = { x: c.x - 12, z: c.z };
  });
  assert.ok(events.filter((e) => e.type === 'buddyBark').length >= 2);
  assert.ok(events.filter((e) => e.type === 'buddyBark').length <= 3, 'no frame-based bark spam');
  assert.equal(meadow([]).buddyHerd, undefined);
});

test('saved or missing retrieval targets are released and no flock leaves Buddy in standby', () => {
  const stray = animal(2, 20, 0);
  stray.wanderHome = { x: 20, z: 0 };
  const level = meadow([animal(0, 0, 0), animal(1, 0, 2), stray]);
  stepSimulation(level, level.dog, {}, 0.05, { helper: 3 });
  assert.equal(buddy(level).targetId, 2);
  stray.saved = true;
  stepSimulation(level, level.dog, {}, 0.05, { helper: 3 });
  assert.equal(buddy(level).targetId, null);
  level.animals[0].saved = true;
  stepSimulation(level, level.dog, {}, 0.05, { helper: 3 });
  assert.equal(buddy(level).mode, 'standby');
  assert.deepEqual(buddy(level).clusterIds, []);
});

test('Buddy follows a reversal in group travel instead of staying at the new front', () => {
  const level = meadow([animal(0, 0, 0, 2), animal(1, 0, 2, 2)]);
  stepSimulation(level, level.dog, {}, 0.05, { helper: 1 });
  for (let i = 0; i < 50; i++) {
    level.animals.forEach((a) => {
      a.vx = -2;
      a.vz = 0;
    });
    stepSimulation(level, level.dog, {}, 0.05, { helper: 1 });
  }
  assert.ok(buddy(level).forward.x < -0.99);
  assert.ok(buddy(level).desired.x > center(level.animals).x + 3);
});

test('retrieval uses a real bridge with body clearance and works alongside a holding drone', () => {
  const stray = animal(4, 16, 8);
  stray.wanderHome = { x: 16, z: 8 };
  const points = [
    { x: -15, z: 8 },
    { x: -3, z: 0 },
    { x: 5, z: 0 },
    { x: 13, z: 0 },
    { x: 20, z: 8 },
  ];
  const level = meadow([animal(0, -8, 7), animal(1, -8, 9), animal(2, -10, 7), animal(3, -10, 9), stray], {
    helpers: [{ type: 'helper', x: 20, z: 8 }],
    rivers: [
      {
        points: [
          { x: 5, z: -100 },
          { x: 5, z: 100 },
        ],
        width: 2,
        bridges: [{ x: 5, z: 0, width: 7, length: 5, heading: Math.PI / 2 }],
      },
    ],
    routes: [{ id: 'main', points }],
  });
  let crossed = false;
  run(level, 55, { helper: 3, drone: 3 }, (l) => {
    assert.ok(canOccupy(l, buddy(l).x, buddy(l).z, 0.6), 'Buddy stays dry and outside rails');
    assert.ok(canOccupy(l, stray.x, stray.z, 0.55), 'retrieved sheep stays on usable ground');
    if (stray.x < 3) crossed = true;
  });
  assert.ok(crossed, 'stray crosses the bridge toward the closest flock');
  assert.ok(
    level.animals.slice(0, 4).some((a) => distance(a, stray) < 6.5),
    'stray rejoins the flock',
  );
});

test('Buddy catches a cohort-eligible bolter before expiry and prioritizes it over a nearer settled stray', () => {
  const level = meadow(
    Array.from({ length: 10 }, (_, id) => animal(id, (id % 3) * 2, Math.floor(id / 3) * 2)),
    { helpers: [{ type: 'helper', x: 15, z: 8 }] },
  );
  const id = [...prepareWanderCohort(level)][0],
    stray = level.animals.find((a) => a.id === id);
  Object.assign(stray, { x: 24, z: 0, wander: { x: 90, z: 0, until: 10, bolting: true } });
  const other = level.animals.find((a) => a !== stray);
  Object.assign(other, { x: 16, z: 0, wanderHome: { x: 16, z: 0 } });
  stepSimulation(level, level.dog, {}, 0.05, { helper: 3 });
  assert.equal(buddy(level).targetId, id);
  let caughtAt = null,
    rejoined = false;
  for (let i = 0; i < 800; i++) {
    stepSimulation(level, level.dog, {}, 0.05, { helper: 3 });
    if (caughtAt === null && !stray.wander && !stray.wanderHome) caughtAt = level.time;
    if (level.animals.some((a) => a !== stray && a !== other && !a.wanderHome && distance(a, stray) < 4.5)) {
      rejoined = true;
      break;
    }
  }
  assert.ok(caughtAt !== null && caughtAt < 10, 'Buddy catches the active bolt, rather than waiting for expiry');
  assert.equal(rejoined, true, 'caught bolter returns to the flock');
});

test('retrieved cows use their larger collision footprint and return without Pip', () => {
  const stray = { ...animal(2, 20, 0), type: 'cow', wanderHome: { x: 20, z: 0 } };
  const level = meadow([animal(0, 0, -1), animal(1, 0, 1), stray], { helpers: [{ type: 'helper', x: 24, z: 0 }] });
  run(level, 25, { helper: 3 }, (l) => assert.ok(canOccupy(l, stray.x, stray.z, 0.78)));
  assert.ok(level.animals.slice(0, 2).some((a) => distance(a, stray) < 6.5));
  assert.equal(stray.wanderHome, undefined);
});

test('Buddy detours around trees on and off a route instead of pushing against the trunk', () => {
  for (const onRoute of [false, true])
    for (const z of [-3.2, -2.6]) {
      const level = meadow([animal(0, 10, 0), animal(1, 10, 2)], {
        dog: { x: 10, z: -12 },
        helpers: [{ type: 'helper', x: -10, z: -3.2, heading: Math.PI / 2 }],
        obstacles: [
          { x: 0, z, radius: 1.6 },
          { x: 3, z: z - 1, radius: 1.1 },
        ],
        routes: onRoute
          ? [
              {
                id: 'tree-road',
                points: [
                  { x: -20, z: -3.2 },
                  { x: 0, z: -3.2 },
                  { x: 20, z: -3.2 },
                ],
              },
            ]
          : [],
      });
      run(level, 15, { helper: 1 }, (l) => assert.ok(canOccupy(l, buddy(l).x, buddy(l).z, 0.6)));
      assert.ok(buddy(level).x > 8, 'Buddy gets past the trunks');
      assert.ok(distance(buddy(level), buddy(level).desired) < 1, 'Buddy reaches the rear position');
    }
});

test('separated flocks and single animals do not attract or align across the gap', () => {
  for (const herd of [
    [animal(0, -5, 0), animal(1, -3, 0), animal(2, 5, 0), animal(3, 7, 0)],
    [animal(0, -5, 0), animal(1, 5, 0)],
  ]) {
    const level = meadow(herd),
      left = meadow(structuredClone(herd.filter((a) => a.x < 0))),
      right = meadow(structuredClone(herd.filter((a) => a.x > 0)));
    for (const l of [level, left, right]) l.dog = { x: -70, z: -70 };
    run(level, 60, {});
    run(left, 60, {});
    run(right, 60, {});
    assert.deepEqual(level.animals, [...left.animals, ...right.animals], 'distant animals add no regrouping force');
    assert.ok(center(right.animals).x - center(left.animals).x > 8, 'the split stays open');
  }
});

test('Buddy movement and facing turn gradually even with contradictory flock directions inside the herd', () => {
  const level = meadow([animal(0, -1, -1, 2), animal(1, 1, -1, 2), animal(2, 0, 1, 2)], {
    helpers: [{ type: 'helper', x: 0, z: 0, heading: 0 }],
  });
  let previous = 0,
    drive = null;
  for (let i = 0; i < 150; i++) {
    level.animals.forEach((a) => {
      a.vx = i % 2 ? 2 : -2;
      a.vz = 0;
    });
    stepSimulation(level, level.dog, {}, 0.05, { helper: 2 });
    const h = buddy(level),
      change = Math.atan2(Math.sin(h.heading - previous), Math.cos(h.heading - previous));
    assert.ok(Math.abs(change) <= 2.8 * 0.05 + 1e-8, 'rendered heading cannot reverse in a frame');
    const angle = Math.atan2(h.forward.x, h.forward.z);
    if (drive !== null)
      assert.ok(Math.abs(Math.atan2(Math.sin(angle - drive), Math.cos(angle - drive))) <= 1.8 * 0.05 + 1e-8);
    previous = h.heading;
    drive = angle;
  }
  const paused = structuredClone(level);
  stepSimulation(level, level.dog, {}, 0, { helper: 2 });
  assert.deepEqual(level, paused);
});

test('Buddy smoothly follows a slowly moving rear waypoint without stop-start stutter', () => {
  const level = {
    time: 0,
    bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
    fenceSegments: [],
    gates: [],
    rivers: [],
    obstacles: [],
  };
  const h = { x: 0, z: 0, heading: 0 },
    speeds = [];
  for (let i = 0; i < 120; i++) {
    level.time += 0.05;
    // A rear position following a slowly walking flock (0.25 m/s).
    moveBuddy(level, h, { x: 0, z: 0.25 * level.time }, 0.05, 7);
    if (level.time >= 2) speeds.push(Math.hypot(h.vx, h.vz));
  }
  assert.ok(Math.min(...speeds) > 0.18, 'does not repeatedly pause while its target keeps walking');
  assert.ok(Math.max(...speeds) < 0.35, 'settles near the target speed instead of lunging ahead');
  assert.ok(Math.abs(0.25 * level.time - h.z - 0.05) < 0.025, 'keeps a small, steady following gap');
});

test('Buddy smoothly stops beside an obstacle and resumes slow pursuit without bursts', () => {
  const level = meadow([], {
    helpers: [{ type: 'helper', x: 0, z: 0, heading: 0 }],
    obstacles: [{ x: 1.35, z: 1, radius: 0.6 }],
  });
  const h = buddy(level),
    dt = 0.05;
  let target = 0,
    previousSpeed = 0;
  const advance = (moving, frames) => {
    for (let i = 0; i < frames; i++) {
      if (moving) target += 0.25 * dt;
      level.time += dt;
      moveBuddy(level, h, { x: 0, z: target }, dt, 7);
      const speed = Math.hypot(h.vx, h.vz);
      assert.ok(canOccupy(level, h.x, h.z, 0.6), 'physical clearance beside trunk is retained');
      assert.ok(speed <= 0.251, 'creeping target never triggers a fixed-speed catch-up burst');
      assert.ok(Math.abs(speed - previousSpeed) <= 10 * dt + 1e-8, 'acceleration and braking remain bounded');
      if (moving && i > 15) assert.ok(speed > 0.2, 'sustained pursuit does not repeatedly stop');
      previousSpeed = speed;
    }
  };
  advance(true, 80);
  advance(false, 80);
  assert.ok(Math.abs(h.z - target) < 0.001 && previousSpeed < 0.001, 'settles at a stopped work point');
  const stopped = h.z;
  advance(true, 80);
  assert.ok(h.z > stopped + 0.9, 'resumes low-speed following immediately without a dead-zone wait');
});

test('Buddy low-speed pursuit is stable across fixed, fine and variable timesteps', () => {
  const follow = (dts) => {
    const level = {
      time: 0,
      bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
      fenceSegments: [],
      gates: [],
      rivers: [],
      obstacles: [],
    };
    const h = { x: 0, z: 0, heading: 0 };
    let frame = 0;
    while (level.time < 6 - 1e-9) {
      const dt = Math.min(dts[frame++ % dts.length], 6 - level.time);
      level.time += dt;
      moveBuddy(level, h, { x: 0, z: 0.25 * level.time }, dt, 7);
    }
    return { gap: 0.25 * level.time - h.z, speed: h.moveSpeed };
  };
  const fixed = follow([0.05]),
    fine = follow([1 / 60]),
    variable = follow([0.033, 0.067, 0.1]);
  for (const result of [fixed, fine, variable]) {
    assert.ok(Math.abs(result.gap - 0.05) < 0.035);
    assert.ok(Math.abs(result.speed - 0.25) < 0.08);
  }
});

test('Buddy movement pause and a fresh level do not preserve stale velocity or turn state', () => {
  const level = {
    time: 0,
    bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
    fenceSegments: [],
    gates: [],
    rivers: [],
    obstacles: [],
  };
  const h = { x: 0, z: 0, heading: 0.2, moveSpeed: 1.2, vx: 0.3, vz: 0.4 };
  moveBuddy(level, h, { x: 2, z: 3 }, 0, 7);
  assert.deepEqual(
    h,
    { x: 0, z: 0, heading: 0.2, moveSpeed: 1.2, vx: 0.3, vz: 0.4 },
    'zero-dt pause is a strict no-op',
  );
  const reset = createLevel(23, 4242);
  const fresh = { type: 'helper', x: reset.dog.x, z: reset.dog.z };
  assert.equal(fresh.moveSpeed, undefined);
  assert.equal(fresh.heading, undefined);
  moveBuddy(reset, fresh, { x: fresh.x, z: fresh.z + 2 }, 0.05, 7);
  assert.ok(Number.isFinite(fresh.vx) && Number.isFinite(fresh.vz));
  assert.ok(fresh.moveSpeed <= 0.5, 'new level starts from rest rather than inheriting prior momentum');
});

test('tier two actively guides its flock onto and across an off-axis bridge', () => {
  const bridge = { x: 0, z: 0, width: 7, length: 5, heading: Math.PI / 2 };
  const level = meadow([animal(0, -9, 6, 1), animal(1, -7, 8, 1), animal(2, -7, 6, 1)], {
    index: 23,
    dog: { x: -18, z: 7 },
    helpers: [{ type: 'helper', x: -12, z: 7 }],
    rivers: [
      {
        points: [
          { x: 0, z: -100 },
          { x: 0, z: 100 },
        ],
        width: 3,
        bridges: [bridge],
      },
    ],
    routes: [
      {
        id: 'main',
        points: [
          { x: -20, z: 8 },
          { x: -4, z: 0 },
          { x: 4, z: 0 },
          { x: 20, z: 8 },
        ],
      },
    ],
  });
  let assisting = false;
  run(level, 45, { helper: 2 }, (l) => {
    assisting ||= buddy(l).mode === 'bridge';
    const c = center(l.animals);
    l.dog = { x: c.x - 12, z: c.z };
    assert.ok(canOccupy(l, buddy(l).x, buddy(l).z, 0.6));
    assert.ok(l.animals.every((a) => canOccupy(l, a.x, a.z, 0.55)));
  });
  assert.equal(assisting, true);
  assert.ok(
    level.animals.every((a) => a.x > bridge.length / 2 + 1),
    'all sheep reach the far bank',
  );
});

test('tier two guides sheep and a final singleton into a real rotated goal entrance', () => {
  for (const index of [23, 24, 25])
    for (const count of [1, 3]) {
      const level = createLevel(index, 42),
        t = level.target,
        shape = targetFootprint(t);
      level.animals = Array.from({ length: count }, (_, id) => ({
        ...animal(id, 0, 0),
        ...targetWorldPoint(t, -shape.halfLength - 4 - id * 1.5, id === 0 ? 3.5 : -1),
      }));
      level.dog = { ...targetWorldPoint(t, -shape.halfLength - 10, 0) };
      level.helpers = [{ type: 'helper', ...targetWorldPoint(t, -shape.halfLength - 8, 4) }];
      let assisted = false;
      run(level, 40, { helper: 2 }, (l) => {
        assisted ||= buddy(l).mode === 'goal';
        assert.ok(canOccupy(l, buddy(l).x, buddy(l).z, 0.6));
        assert.ok(l.animals.every((a) => canOccupy(l, a.x, a.z, 0.55)));
      });
      assert.equal(assisted, true);
      assert.ok(
        level.animals.every((a) => a.saved),
        'all remaining sheep enter and are admitted with Pip attending',
      );
    }
});

test('committed tier-two goal help still requires Pip for admission', () => {
  const level = meadow([animal(0, -10, -1), animal(1, -11, 1)], {
    index: 23,
    target: { x: 0, z: 0, radius: 5, heading: Math.PI / 2, type: 'field' },
    dog: { x: -18, z: 0 },
    helpers: [{ type: 'helper', x: -14, z: 0 }],
  });
  stepSimulation(level, level.dog, {}, 0.05, { helper: 2 });
  assert.equal(buddy(level).mode, 'goal');
  level.dog = { x: -80, z: -80 };
  let entered = false;
  run(level, 15, { helper: 2 }, (l) => {
    entered ||= l.animals.some((a) => Math.abs(a.x) < 6 && Math.abs(a.z) < 6);
  });
  assert.equal(entered, false, 'Buddy contains locally when Pip leaves instead of completing the goal approach');
  assert.equal(buddy(level).mode, 'contain');
  assert.ok(level.animals.every((a) => !a.saved));
  assert.notEqual(level.completed, true);
});

test('tree detours also guide a retrieved cow around the trunk using its full body radius', () => {
  const stray = { ...animal(2, 20, 0), type: 'cow', wanderHome: { x: 20, z: 0 } };
  const level = meadow([animal(0, -5, -1), animal(1, -5, 1), stray], {
    helpers: [{ type: 'helper', x: 24, z: 0 }],
    obstacles: [{ x: 8, z: 0, radius: 2 }],
  });
  run(level, 40, { helper: 3 }, (l) => {
    assert.ok(canOccupy(l, stray.x, stray.z, 0.78));
    assert.ok(canOccupy(l, buddy(l).x, buddy(l).z, 0.6));
  });
  assert.ok(
    level.animals.slice(0, 2).some((a) => distance(a, stray) < 6.5),
    'cow returns around the tree',
  );
});

test('an ideal rear position inside a tree is replaced by nearby usable standing ground', () => {
  const level = meadow([animal(0, 10, 0), animal(1, 10, 2)], {
    dog: { x: 10, z: -12 },
    helpers: [{ type: 'helper', x: -10, z: -3.2 }],
    obstacles: [{ x: 10, z: -3.2, radius: 1.4 }],
  });
  run(level, 15, { helper: 1 }, (l) => assert.ok(canOccupy(l, buddy(l).x, buddy(l).z, 0.6)));
  assert.ok(buddy(level).x > 6, 'Buddy reaches the flock instead of walking into the impossible rear point');
  assert.ok(distance(buddy(level), buddy(level).desired) < 3, 'Buddy settles on nearby clear ground');
});

test('autonomous barking begins at Buddy tier two, with tier gates and no tier-two stray retrieval', () => {
  for (const [index, owned, shouldBark] of [
    [19, 1, false],
    [19, 3, false],
    [23, 2, true],
    [27, 3, true],
  ]) {
    const level = meadow([animal(0, 0, 0, 2), animal(1, 0, 2, 2)], { index });
    const result = stepSimulation(level, level.dog, {}, 0.05, { helper: owned });
    assert.equal(
      result.events.some((e) => e.type === 'buddyBark'),
      shouldBark,
    );
    if (shouldBark) {
      const cooldown = buddy(level).nextBarkAt;
      stepSimulation(level, level.dog, {}, 0.05, { helper: owned });
      assert.equal(buddy(level).nextBarkAt, cooldown);
    }
  }
  const stray = animal(2, 25, 0);
  stray.wanderHome = { x: 25, z: 0 };
  const level = meadow([animal(0, 0, 0), animal(1, 0, 2), stray], { index: 23 });
  run(level, 0.2, { helper: 2 });
  assert.equal(buddy(level).targetId, null);
  assert.ok(stray.wanderHome);
});

test('Pip and Buddy take wider ground arcs at running speed and retain their straight-line limits', (t) => {
  for (const dt of [1 / 30, 1 / 60, 1 / 120]) {
    for (const helper of [false, true]) {
      const radii = [];
      for (const fraction of [0.2, 1]) {
        const level = meadow([]);
        const actor = helper ? buddy(level) : level.dog;
        const step = (angle) => {
          const x = Math.sin(angle),
            z = Math.cos(angle);
          if (helper) moveBuddy(level, actor, { x: actor.x + x * 30, z: actor.z + z * 30 }, dt, 9 * fraction);
          else stepSimulation(level, actor, { x: x * fraction, z: z * fraction }, dt);
        };
        for (let i = 0; i < Math.round(1 / dt); i++) step(0);
        const straightSpeed = Math.hypot(actor.vx, actor.vz);
        assert.ok(Math.abs(straightSpeed - (helper ? Math.min(8.272, 9 * fraction) : 8.8 * fraction)) < 1e-6);
        // Fit the circle through three successive physical positions after
        // steering settles. This catches sideways translation under a rotating model.
        for (let i = 0; i < Math.round(1 / dt); i++) step(actor.heading + 0.4);
        const a = { ...actor };
        step(actor.heading + 0.4);
        const b = { ...actor };
        step(actor.heading + 0.4);
        const cross = (b.x - a.x) * (actor.z - b.z) - (b.z - a.z) * (actor.x - b.x);
        assert.ok(cross < 0, 'right turn curves clockwise in the x/z plane');
        const radius = (distance(a, b) * distance(b, actor) * distance(a, actor)) / (2 * Math.abs(cross));
        assert.ok(Number.isFinite(radius) && radius > 0.05 && radius < 3);
        radii.push(radius);
      }
      assert.ok(radii[1] > radii[0] * 3);
      if (dt === 1 / 60)
        t.diagnostic(
          `${helper ? 'Buddy' : 'Pip'} walk/run measured radii: ${radii.map((v) => v.toFixed(3)).join(' / ')} m`,
        );
    }
  }
});

test('aligned horizontal input moves Pip in either direction without drifting on the released axis', () => {
  for (const direction of [-1, 1]) {
    const level = meadow([]);
    const dog = level.dog;
    dog.heading = direction * (Math.PI / 2);
    const startZ = dog.z;
    for (let frame = 0; frame < 60; frame++) {
      const previousX = dog.x;
      stepSimulation(level, dog, { x: direction * 0.5 }, 1 / 60);
      assert.ok(direction * (dog.x - previousX) > 0);
      assert.equal(dog.z, startZ);
    }
  }
});

test('Pip can pivot on slight reverse input, release cleanly, and reach each unlocked upgrade speed', () => {
  const level = meadow([]);
  const dog = level.dog;
  dog.heading = Math.PI - 0.01;
  const start = { ...dog };
  stepSimulation(level, dog, { z: 0.02 }, 1 / 60);
  assert.ok(dog.heading < start.heading && dog.heading > start.heading - 0.4);
  assert.equal(distance(dog, start), 0, 'faces the new direction before creeping forward');
  for (let i = 0; i < 60; i++) stepSimulation(level, dog, { z: 0.02 }, 1 / 60);
  assert.ok(dog.z > start.z && Math.abs(dog.heading) < 1e-8);
  for (const [tier, expected] of [8.8, 10.6, 11.5, 12.3].entries()) {
    stepSimulation(level, dog, { y: 1 }, 1 / 60, { speed: tier });
    assert.ok(Math.abs(dog.vz - expected) < 1e-6);
  }
  const before = { ...dog };
  stepSimulation(level, dog, { x: -1 }, 0);
  assert.deepEqual(dog, before);
  stepSimulation(level, dog, {}, 1 / 60);
  assert.equal(distance(dog, before), 0);
  assert.equal(Math.hypot(dog.vx, dog.vz), 0);

  dog.heading = Math.PI - 0.03;
  const target = -Math.PI + 0.03;
  stepSimulation(level, dog, { x: Math.sin(target), z: Math.cos(target) }, 1 / 60);
  assert.ok(Math.abs(dog.heading - (Math.PI + 0.03)) < 1e-8, 'takes the short turn across the heading seam');
  assert.ok(dog.vx < 0 && dog.vz < -7, 'displacement follows the wrapped heading');
});
