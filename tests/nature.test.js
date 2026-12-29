import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createHash } from 'node:crypto';
import { createLevel } from '../src/world/world.js';
import {
  MeadowNature,
  weatherForLevel,
  safeWildlifePosition,
  stepWildlife,
} from '../src/rendering/environment/nature.js';
import { wildlifePopulation, wildlifeGroundPositionSafe } from '../src/rendering/environment/wildlife.js';
import { wildlifeBodyGeometry } from '../src/rendering/environment/wildlife-models.js';

function meadow(index = 0) {
  return {
    index,
    seed: 42 + index,
    bounds: { minX: -40, maxX: 60, minZ: -60, maxZ: 60 },
    dog: { x: -20, z: 0 },
    spawn: { x: -20, z: 0 },
    animals: [{ x: -15, z: 0 }],
    roads: [
      {
        points: [
          { x: -25, z: 0 },
          { x: 40, z: 0 },
        ],
        width: 4,
      },
    ],
    rivers: [],
    obstacles: [],
    fenceSegments: [],
  };
}

test('weather presets are bounded, deterministic, and never expose snow', () => {
  const kinds = new Set();
  for (let index = 0; index < 100; index++) {
    const config = weatherForLevel(meadow(index));
    kinds.add(config.kind);
    assert.deepEqual(config, weatherForLevel(meadow(index)));
    assert.ok(config.particles <= 128);
    assert.ok(config.birds + config.squirrels + config.butterflies <= 16);
    assert.notEqual(config.kind, 'snow');
    assert.equal(config.snowIntensity, 0);
  }
  assert.deepEqual([...kinds].sort(), ['heavy-rain', 'rain', 'storm', 'sun', 'wind']);
  assert.equal(weatherForLevel({ index: 7, weather: 'snow' }).kind, 'sun');
  assert.equal(weatherForLevel({ index: 8, weather: { kind: 'snow' } }).kind, 'rain');
});

test('wildlife spawns off routes on traversable ground and clear of the flock', () => {
  const level = meadow(),
    threats = [level.dog, ...level.animals];
  assert.equal(safeWildlifePosition(level, { x: 0, z: 0 }, threats), false);
  assert.equal(safeWildlifePosition(level, { x: -20, z: 7 }, threats), false);
  assert.equal(safeWildlifePosition(level, { x: 0, z: 20 }, threats), true);
  const nature = new MeadowNature(new THREE.Scene());
  nature.setLevel(level);
  assert.ok(nature.wildlife.every((a) => a.visible && safeWildlifePosition(level, a, threats)));
  nature.dispose();
});

test('wildlife flees actual nearby animals and ground critters obey occupancy', () => {
  const level = meadow(),
    bird = { kind: 'bird', x: 0, z: 10, homeX: 0, homeZ: 10, phase: 0 };
  stepWildlife(level, bird, 0.1, [{ x: 0, z: 9 }]);
  assert.ok(bird.z > 10);
  assert.equal(bird.fleeing, true);
  const squirrel = { kind: 'squirrel', x: 0, z: 10, homeX: 0, homeZ: 10, phase: 0 };
  const before = { ...squirrel };
  let calls = 0;
  stepWildlife(level, squirrel, 0.1, [{ x: 0, z: 9 }], 0, () => {
    calls++;
    return false;
  });
  assert.equal(squirrel.x, before.x);
  assert.equal(squirrel.z, before.z);
  assert.ok(calls >= 1);
});

test('wildlife continues to avoid delivered robots inside their destination', () => {
  const nature = new MeadowNature(new THREE.Scene()),
    level = meadow();
  nature.setLevel(level);
  const bird = nature.wildlife.find((a) => a.kind === 'bird');
  Object.assign(bird, { x: 0, z: 20, homeX: 0, homeZ: 20, visible: true });
  nature.update(0.1, { dog: level.dog, animals: [{ x: 0, z: 19, saved: true }] });
  assert.equal(bird.fleeing, true);
  assert.ok(bird.z > 20);
  nature.dispose();
});

test('wildlife also avoids nearby robotic companions', () => {
  const nature = new MeadowNature(new THREE.Scene()),
    level = meadow();
  nature.setLevel(level);
  const bird = nature.wildlife.find((a) => a.kind === 'bird');
  for (const type of ['helper', 'drone']) {
    Object.assign(bird, { x: 0, z: 20, homeX: 0, homeZ: 20, visible: true });
    level.helpers = [{ type, x: 0, z: 19 }];
    nature.update(0.1, { dog: level.dog, animals: [] });
    assert.equal(bird.fleeing, true);
    assert.ok(bird.z > 20);
  }
  nature.dispose();
});

test('weather advances once with nature time and pause freezes fauna and weather', () => {
  const nature = new MeadowNature(new THREE.Scene()),
    level = meadow(10);
  nature.setLevel(level);
  const before = nature.weather.elapsed;
  nature.update(0.1, { dog: level.dog, animals: level.animals });
  assert.equal(nature.weather.elapsed, before + 0.1);
  const state = JSON.stringify({ time: nature.time, weather: nature.weather, animals: nature.wildlife });
  nature.update(0.1, { paused: true });
  assert.equal(JSON.stringify({ time: nature.time, weather: nature.weather, animals: nature.wildlife }), state);
  assert.equal(nature.clouds, undefined);
  nature.dispose();
});

test('nature has bounded draws and disposes every level resource once on replacement', () => {
  const scene = new THREE.Scene(),
    nature = new MeadowNature(scene);
  nature.setLevel({ ...meadow(9), weather: 'rain' });
  const resources = [...nature.resources],
    counts = new Map(resources.map((r) => [r, 0]));
  for (const resource of resources)
    resource.addEventListener('dispose', () => counts.set(resource, counts.get(resource) + 1));
  let draws = 0;
  nature.root.traverse((o) => {
    if (o.isMesh || o.isPoints) draws++;
  });
  assert.ok(draws <= 40);
  for (const batch of Object.values(nature.batches)) assert.ok([...batch.instanceMatrix.array].every(Number.isFinite));
  nature.setLevel(meadow(20));
  assert.ok([...counts.values()].every((count) => count === 1));
  const root = nature.root;
  nature.dispose();
  assert.equal(root.parent, null);
  assert.equal(nature.resources.size, 0);
  nature.dispose();
});

test('squirrels and rabbits cross fences and may leave and re-enter within a bounded margin', () => {
  const level = meadow();
  level.fenceSegments = [{ a: { x: 1, z: 6 }, b: { x: 1, z: 14 }, kind: 'boundary' }];
  const squirrel = {
    kind: 'squirrel',
    x: 0,
    z: 10,
    homeX: 10,
    homeZ: 10,
    waypointX: 10,
    waypointZ: 10,
    phase: 0,
    heading: 0,
  };
  for (let i = 0; i < 18; i++) stepWildlife(level, squirrel, 0.1, [], i * 0.1);
  assert.ok(squirrel.x > 1, 'fence is permeable to ambient wildlife');
  const rabbit = {
    kind: 'rabbit',
    x: 59.7,
    z: 20,
    homeX: 59,
    homeZ: 20,
    waypointX: 80,
    waypointZ: 20,
    phase: 0,
    heading: Math.PI / 2,
  };
  for (let i = 0; i < 6; i++) stepWildlife(level, rabbit, 0.1, [], i * 0.1);
  assert.ok(rabbit.x > level.bounds.maxX, 'fauna can briefly roam outside the field');
  assert.ok(rabbit.x <= level.bounds.maxX + 0.45);
  for (let i = 0; i < 600; i++) stepWildlife(level, rabbit, 0.1, [], i * 0.1);
  assert.ok(rabbit.x < level.bounds.maxX + 0.1, 'fauna returns to the playfield');
});

test('weather sheltering is gradual, leaves light weather fauna active, and releases hysteretically', () => {
  const level = meadow(),
    squirrel = { kind: 'squirrel', x: 0, z: 20, homeX: 5, homeZ: 20, waypointX: 5, waypointZ: 20, phase: 0 },
    rabbit = { kind: 'rabbit', x: 0, z: 25, homeX: 5, homeZ: 25, waypointX: 5, waypointZ: 25, phase: 0 },
    bird = { kind: 'bird', x: 0, z: 30, homeX: 5, homeZ: 30, waypointX: 5, waypointZ: 30, phase: 0 };
  stepWildlife(level, squirrel, 0.1, [], 0, { severity: 0.35 });
  assert.equal(squirrel.shelter || 0, 0, 'light rain/wind do not make fauna disappear');
  stepWildlife(level, squirrel, 0.1, [], 0, { severity: 0.7 });
  stepWildlife(level, rabbit, 0.1, [], 0, { severity: 0.7 });
  stepWildlife(level, bird, 0.1, [], 0, { severity: 0.7 });
  assert.ok(squirrel.shelter > 0 && squirrel.shelter < 1);
  assert.equal(squirrel.hidden, false);
  assert.equal(rabbit.shelter || 0, 0, 'larger rabbits shelter later');
  assert.ok(bird.shelter > 0);
  for (let i = 0; i < 50; i++) stepWildlife(level, squirrel, 0.1, [], i * 0.1, { severity: 0 });
  assert.equal(squirrel.hidden, false);
  assert.equal(squirrel.shelter, 0);
});

test('hidden wildlife still responds to nearby robots', () => {
  const level = meadow(),
    squirrel = { kind: 'squirrel', x: 0, z: 20, homeX: 8, homeZ: 20, waypointX: 8, waypointZ: 20, phase: 0 };
  for (let i = 0; i < 50; i++) stepWildlife(level, squirrel, 0.1, [], i * 0.1, { severity: 0.9 });
  assert.equal(squirrel.hidden, true);
  const oldX = squirrel.x;
  stepWildlife(level, squirrel, 0.1, [{ x: squirrel.x - 1, z: squirrel.z }], 0, { severity: 0.9 });
  assert.equal(squirrel.hidden, false);
  assert.ok(squirrel.x > oldX);
});

test('wildlife population is seeded, area-scaled, and capped', () => {
  const small = meadow();
  small.bounds = { minX: -20, maxX: 20, minZ: -20, maxZ: 20 };
  const wide = meadow();
  wide.bounds = { minX: -200, maxX: 200, minZ: -200, maxZ: 200 };
  assert.deepEqual(wildlifePopulation(wide), wildlifePopulation(wide));
  const a = wildlifePopulation(small),
    b = wildlifePopulation(wide);
  assert.ok(b.squirrel >= a.squirrel && b.rabbit >= a.rabbit && b.bird >= a.bird && b.butterfly >= a.butterfly);
  assert.ok(b.squirrel <= 7 && b.rabbit <= 8 && b.bird <= 6 && b.butterfly <= 8);
});

test('ground wildlife still avoids trees and rivers while ignoring fence lines', () => {
  const level = meadow();
  level.obstacles = [{ x: 1.1, z: 20, radius: 0.8 }];
  const squirrel = {
    kind: 'squirrel',
    x: 0,
    z: 20,
    homeX: 10,
    homeZ: 20,
    waypointX: 10,
    waypointZ: 20,
    phase: 0,
    heading: Math.PI / 2,
  };
  for (let i = 0; i < 20; i++) stepWildlife(level, squirrel, 0.1, [], i * 0.1);
  assert.ok(squirrel.x < 0.2, 'tree footprint remains solid');
  level.obstacles = [];
  level.rivers = [
    {
      points: [
        { x: -10, z: 40 },
        { x: 10, z: 40 },
      ],
      width: 2,
      bridges: [],
    },
  ];
  const rabbit = {
    kind: 'rabbit',
    x: 0,
    z: 38.4,
    homeX: 0,
    homeZ: 40,
    waypointX: 0,
    waypointZ: 40,
    phase: 0,
    heading: 0,
  };
  for (let i = 0; i < 20; i++) stepWildlife(level, rabbit, 0.1, [], i * 0.1);
  assert.ok(rabbit.z < 39.6, 'water remains solid');
});

test('fauna crosses dry routes but respects barn walls and stone walls', () => {
  const level = meadow(),
    squirrel = { kind: 'squirrel', x: 0, z: -2, homeX: 0, homeZ: 3, waypointX: 0, waypointZ: 3, phase: 0 };
  for (let i = 0; i < 50; i++) stepWildlife(level, squirrel, 0.1, [], i * 0.1);
  assert.ok(squirrel.z > 1, 'dry route is not a collision surface');
  const wall = { a: { x: 0, z: 5 }, b: { x: 0, z: 15 }, kind: 'target' };
  level.fenceSegments = [wall];
  level.target = { type: 'barn' };
  assert.equal(wildlifeGroundPositionSafe(level, { x: 0.1, z: 10 }), false);
  level.target = { type: 'pen' };
  assert.equal(wildlifeGroundPositionSafe(level, { x: 0.1, z: 10 }), true, 'ordinary target fencing remains crossable');
  level.fenceSegments = [{ ...wall, kind: 'boundary', material: 'stone' }];
  assert.equal(wildlifeGroundPositionSafe(level, { x: 0.1, z: 10 }), false);
});

test('coincident threats trigger deterministic flight and blocked headings stay stable', () => {
  const level = meadow(),
    animal = { kind: 'squirrel', x: 0, z: 20, homeX: 0, homeZ: 20, heading: 0, waypointX: 30, waypointZ: 20 };
  stepWildlife(level, animal, 0.1, [{ x: 0, z: 20 }], 0);
  assert.ok(animal.z > 20, 'zero-distance threat still creates a flight direction');
  const blocked = { kind: 'squirrel', x: 0, z: 20, homeX: 0, homeZ: 20, heading: 1, waypointX: 30, waypointZ: 20 };
  for (let i = 0; i < 2; i++) stepWildlife(level, blocked, 0.1, [], i, undefined, () => false);
  assert.equal(blocked.heading, 1, 'a blocked animal does not spin toward an impossible waypoint');
});

test('composed squirrel and rabbit meshes contain valid colored triangles', () => {
  for (const kind of ['squirrel', 'rabbit']) {
    const geometry = wildlifeBodyGeometry(kind),
      positions = geometry.getAttribute('position'),
      colors = geometry.getAttribute('color');
    assert.equal(geometry.index, null);
    assert.equal(positions.count % 3, 0);
    assert.equal(colors.count, positions.count);
    for (let i = 0; i < positions.count; i += 3) {
      const a = new THREE.Vector3().fromBufferAttribute(positions, i),
        b = new THREE.Vector3().fromBufferAttribute(positions, i + 1),
        c = new THREE.Vector3().fromBufferAttribute(positions, i + 2);
      assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-12, `${kind} triangle ${i / 3} has area`);
    }
    geometry.dispose();
  }
});

test('shelter hysteresis prevents return flicker around the species threshold', () => {
  const level = meadow(),
    animal = { kind: 'squirrel', x: 0, z: 20, homeX: 0, homeZ: 20, phase: 0, heading: 0 };
  stepWildlife(level, animal, 0.1, [], 0, { severity: 0.65 });
  assert.equal(animal.sheltering, true);
  const before = animal.shelter;
  stepWildlife(level, animal, 0.1, [], 0.1, { severity: 0.53 });
  assert.equal(animal.sheltering, true);
  assert.ok(animal.shelter > before);
  stepWildlife(level, animal, 0.1, [], 0.2, { severity: 0.4 });
  assert.equal(animal.sheltering, false);
});

test('fixed storm levels start without any wild animals and remain empty through the level', () => {
  const level = { ...meadow(23), weather: 'storm' };
  assert.deepEqual(wildlifePopulation(level), { squirrel: 0, rabbit: 0, bird: 0, butterfly: 0 });
  const nature = new MeadowNature(new THREE.Scene());
  nature.setLevel(level);
  assert.equal(nature.weather.kind, 'storm');
  assert.equal(nature.weather.birds + nature.weather.squirrels + nature.weather.butterflies, 0);
  assert.equal(nature.wildlife.length, 0);
  for (let i = 0; i < 120; i++) nature.update(1, { dog: level.dog, animals: level.animals });
  assert.equal(nature.wildlife.length, 0);
  nature.setLevel(meadow(0));
  assert.ok(nature.wildlife.length > 0, 'ordinary levels still spawn fauna after storm exit');
  nature.dispose();
});

test('wildlife population follows effective weather unlocks rather than a raw storm request', () => {
  assert.ok(Object.values(wildlifePopulation({ ...meadow(8), weather: 'storm' })).some((count) => count > 0));
  for (let index = 23; index < 100; index++) {
    const level = meadow(index);
    if (weatherForLevel(level).kind === 'storm')
      assert.ok(Object.values(wildlifePopulation(level)).every((count) => count === 0));
  }
});

test('butterfly wings reverse in phase about body-local hinges and freeze on pause', () => {
  const nature = new MeadowNature(new THREE.Scene());
  const level = { ...meadow(), weather: 'sun' };
  nature.setLevel(level);
  const a = nature.wildlife.find((animal) => animal.kind === 'butterfly');
  const { butterflyBody: body, butterflyWing: wing } = nature.batches;
  a.phase = 0;
  const matrix = new THREE.Matrix4();
  const sample = (heading, time) => {
    a.heading = heading;
    nature.time = time;
    nature.update(0);
    body.getMatrixAt(a.slot, matrix);
    const expectedSize = new THREE.Vector3(0.075, 0.06, 0.12).multiplyScalar(0.75);
    assert.ok(new THREE.Vector3().setFromMatrixScale(matrix).distanceTo(expectedSize) < 1e-6);
    const center = new THREE.Vector3().setFromMatrixPosition(matrix);
    return [-1, 1].map((sign, side) => {
      wing.getMatrixAt(a.slot * 2 + side, matrix);
      const expectedWingSize = new THREE.Vector3(0.22, 0.025, 0.16).multiplyScalar(0.75);
      assert.ok(new THREE.Vector3().setFromMatrixScale(matrix).distanceTo(expectedWingSize) < 1e-6);
      const root = new THREE.Vector3(-sign, 0, 0).applyMatrix4(matrix);
      const expected = center
        .clone()
        .add(
          new THREE.Vector3(sign * 0.054 * Math.cos(heading), 0.025, -sign * 0.054 * Math.sin(heading)).multiplyScalar(
            0.75,
          ),
        );
      assert.ok(root.distanceTo(expected) < 1e-5, 'wing stays attached through the stroke and heading changes');
      return new THREE.Vector3(sign, 0, 0).applyMatrix4(matrix).y - root.y;
    });
  };
  for (const heading of [0, Math.PI / 2, -2.1]) {
    const up = sample(heading, Math.PI / 36);
    const down = sample(heading, (3 * Math.PI) / 36);
    assert.ok(up.every((height) => height > 0.225));
    assert.ok(down.every((height) => height < -0.135));
  }
  const frozen = wing.instanceMatrix.array.slice();
  nature.update(0.065, { paused: true });
  assert.deepEqual(wing.instanceMatrix.array, frozen);
  nature.update(0.065);
  assert.notDeepEqual(wing.instanceMatrix.array, frozen);
  nature.dispose();
});

test('butterfly wings share the requested palette in one batch with reproducible pairs', () => {
  const nature = new MeadowNature(new THREE.Scene());
  const colors = (seed) => {
    nature.setLevel({ ...meadow(), seed, weather: 'sun' });
    const wings = nature.batches.butterflyWing;
    const tint = new THREE.Color();
    return Array.from({ length: wings.count / 2 }, (_, i) => {
      wings.getColorAt(i * 2, tint);
      const left = tint.getHexString();
      wings.getColorAt(i * 2 + 1, tint);
      assert.equal(left, tint.getHexString());
      return left;
    });
  };
  const original = colors(42);
  assert.deepEqual([...new Set(original)].sort(), ['4d9eee', '9962d9', 'ed79af', 'f28a35', 'f6da4f']);
  assert.notDeepEqual(colors(37), original);
  assert.deepEqual(colors(42), original);
  nature.dispose();
});

// FLOCK-118: the CPU optimisations must not change what the wildlife does. The
// fingerprint covers every creature's state every half second and the final
// instance matrices, with a dog crossing the meadow so some creatures flee and
// birds take off and land. FLOCK-224 fixtures include the comfortable spawn positions;
// changed threat positions legitimately change wildlife avoidance, without changing its rules.
function wildlifeFingerprint(index, frames = 2400) {
  const level = createLevel(index);
  const nature = new MeadowNature(new THREE.Scene());
  nature.setLevel(level);
  const hash = createHash('sha1');
  const b = level.bounds;
  for (let f = 0; f < frames; f++) {
    const u = (f % 1200) / 1200;
    level.dog.x = b.minX + (b.maxX - b.minX) * (f < 1200 ? u : 1 - u);
    level.dog.z = (b.minZ + b.maxZ) / 2 + Math.sin(f / 90) * (b.maxZ - b.minZ) * 0.3;
    nature.update(1 / 60, { dog: level.dog, animals: level.animals });
    if (f % 30 === 0)
      for (const a of nature.wildlife)
        hash.update(
          [a.x, a.z, a.heading, a.altitude, a.shelter, +!!a.moving, +!!a.fleeing, a.birdState]
            .map((v) => (typeof v === 'number' ? v.toFixed(6) : String(v)))
            .join(',') + ';',
        );
  }
  for (const m of Object.values(nature.batches)) hash.update(Buffer.from(m.instanceMatrix.array.buffer));
  return hash.digest('hex');
}

test('wildlife behaviour and poses are pinned for seeded levels', () => {
  const expected = {
    0: 'f9453fdf544561dd404f3dff09f778d4b3a3f2f9',
    24: '9cfacdd7026665c2a5808bc638a59b8bbf3a20fe',
    99: 'd172cc2192dc9e01361bb90f65e6c695375b604f',
  };
  assert.deepEqual(
    Object.fromEntries(Object.keys(expected).map((index) => [index, wildlifeFingerprint(Number(index))])),
    expected,
  );
});

test('a foraging bird stays put while its spot is safe and takes off when an obstacle covers it', () => {
  const level = createLevel(0);
  const nature = new MeadowNature(new THREE.Scene());
  nature.setLevel(level);
  const bird = nature.wildlife.find((a) => a.kind === 'bird');
  for (let i = 0; i < 600 && bird.birdState !== 'forage'; i++)
    stepWildlife(level, bird, 1 / 60, [], i / 60, level.weather);
  assert.equal(bird.birdState, 'forage');
  bird.forageRemaining = 1e9;
  bird.hopElapsed = bird.peckElapsed = undefined;
  bird.gestureWait = 1e9;
  for (let i = 0; i < 120; i++) stepWildlife(level, bird, 1 / 60, [], 20 + i / 60, level.weather);
  assert.equal(bird.birdState, 'forage', 'a safe, unchanged spot keeps the bird foraging');
  level.obstacles.push({ x: bird.x, z: bird.z, radius: 2 });
  stepWildlife(level, bird, 1 / 60, [], 30, level.weather);
  assert.equal(bird.birdState, 'takeoff', 'a newly blocked spot is not served from the cached check');
});

test('threat collection skips missing entries, includes helpers and reuses one buffer', () => {
  const nature = new MeadowNature(new THREE.Scene());
  nature.level = { helpers: [{ x: 3, z: 3 }, null] };
  const dog = { x: 1, z: 1 },
    sheep = { x: 2, z: 2 };
  const first = nature.collectThreats(dog, [sheep, undefined]);
  assert.deepEqual(first, [dog, sheep, { x: 3, z: 3 }]);
  const second = nature.collectThreats(undefined, []);
  assert.equal(second, first, 'the same array is refilled every frame');
  assert.deepEqual(second, [{ x: 3, z: 3 }]);
});
