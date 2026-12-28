import test from 'node:test';
import assert from 'node:assert/strict';
import { deliverPen, settlePen, overlap, confined } from './helpers/delivered-pen.js';
import { stepSavedRoaming } from '../src/simulation/saved-roaming.js';
import { targetFootprint, targetLocalPoint } from '../src/world/world.js';

for (const index of [20, 99])
  test(`full 65-animal pen settles with bounded penetration, level ${index + 1}`, (t) => {
    const level = deliverPen(index);
    assert.equal(level.animals.length, 65);
    let queries = 0;
    const obstacles = level.obstacles;
    Object.defineProperty(level, 'obstacles', {
      get() {
        queries++;
        return obstacles;
      },
    });
    for (let i = 0; i < 60; i++) stepSavedRoaming(level, 1 / 60);
    const busyQueries = queries;
    settlePen(level);
    const residual = overlap(level);
    assert.ok(residual.maximum <= 0.05, JSON.stringify(residual));
    t.diagnostic(`residual ${JSON.stringify(residual)}`);
    queries = 0;
    for (let i = 0; i < 120; i++) {
      stepSavedRoaming(level, 1 / 60);
      confined(level);
    }
    t.diagnostic(`clearance reads per step: ${busyQueries / 60} -> ${queries / 120}`);
    assert.ok(
      queries / 120 < busyQueries / 60 / 10,
      `clearance reads per step: ${busyQueries / 60} -> ${queries / 120}`,
    );
  });

test('small herd leaves the doorway front quarter free when deeper floor is available', () => {
  const level = deliverPen(7, 200, 20);
  assert.equal(level.animals.length, 20);
  settlePen(level);
  const front = -targetFootprint(level.target).halfLength / 2;
  const resting = level.animals.filter((a) => targetLocalPoint(level.target, a).forward < front);
  assert.equal(resting.length, 0, `animals resting in front strip: ${resting.map((a) => a.id)}`);
});

test('a new delivered neighbor wakes a quiet herd; pause and an empty pen stay stable', () => {
  const level = deliverPen(0);
  settlePen(level);
  const resting = level.animals[0],
    before = { x: resting.x, z: resting.z };
  const newcomer = { ...resting, id: 100, x: resting.x + 0.1, savedRest: undefined, arrivalRest: undefined };
  level.animals.push(newcomer);
  stepSavedRoaming(level, 0);
  assert.deepEqual({ x: resting.x, z: resting.z }, before);
  stepSavedRoaming(level, 1 / 60);
  assert.ok(Math.hypot(resting.x - before.x, resting.z - before.z) > 0, 'new crowd invalidates quiet rest');
  confined(level);
  level.animals = [];
  stepSavedRoaming(level, 1 / 60);
  assert.deepEqual(level.animals, []);
});

for (const index of [0, 4, 5, 7, 20, 99])
  test(`settled delivered animals continue gentle clear roaming across epochs, level ${index + 1}`, (t) => {
    const level = deliverPen(index);
    settlePen(level);
    let queries = 0;
    const obstacles = level.obstacles;
    Object.defineProperty(level, 'obstacles', {
      get() {
        queries++;
        return obstacles;
      },
    });
    const result = JSON.stringify(level.result),
      dog = JSON.stringify(level.dog);
    const reads = [];
    for (let epoch = 0; epoch < 3; epoch++) {
      const start = level.animals.map((a) => ({ x: a.x, z: a.z }));
      let moved = 0;
      for (let frame = 0; frame < 32 * 60; frame++) {
        const before = level.animals.map((a) => ({ x: a.x, z: a.z }));
        queries = 0;
        stepSavedRoaming(level, 1 / 60);
        reads.push(queries);
        confined(level);
        assert.ok(overlap(level).maximum < 1e-8, 'roaming never creates body overlap');
        for (const [i, a] of level.animals.entries()) {
          assert.ok(Math.hypot(a.x - before[i].x, a.z - before[i].z) <= 0.65 / 60 + 1e-9, 'roaming stays gentle');
          moved = Math.max(moved, Math.hypot(a.x - start[i].x, a.z - start[i].z));
        }
      }
      assert.ok(moved > 0.05, `level ${index + 1}, epoch ${epoch}: maximum motion ${moved} m`);
    }
    reads.sort((a, b) => a - b);
    const median = reads[Math.floor(reads.length / 2)],
      mean = reads.reduce((a, b) => a + b, 0) / reads.length;
    t.diagnostic(`clearance reads per step: median ${median}, mean ${mean}`);
    assert.ok(median <= 2 && mean < 50, 'quiet intervals avoid clearance searches');
    assert.equal(JSON.stringify(level.result), result);
    assert.equal(JSON.stringify(level.dog), dog);
  });

for (const index of [20, 99])
  test(`full pen uses its depth and most animals browse, level ${index + 1}`, (t) => {
    const level = deliverPen(index);
    settlePen(level);
    const e = targetFootprint(level.target).halfLength,
      quarters = [0, 0, 0, 0];
    for (const a of level.animals)
      quarters[Math.min(3, Math.floor(((targetLocalPoint(level.target, a).forward + e) / (2 * e)) * 4))]++;
    t.diagnostic(`front-to-back quarters ${quarters}`);
    assert.ok(quarters[0] <= 5 && quarters[3] >= 12, `unused depth: ${quarters}`);
    const moved = new Set();
    let queries = 0,
      maximumOverlap = 0;
    const obstacles = level.obstacles;
    Object.defineProperty(level, 'obstacles', {
      get() {
        queries++;
        return obstacles;
      },
    });
    const reads = [];
    for (let frame = 0; frame < 320 * 60; frame++) {
      const before = level.animals.map((a) => ({ x: a.x, z: a.z, heading: a.heading }));
      queries = 0;
      stepSavedRoaming(level, 1 / 60);
      reads.push(queries);
      confined(level);
      maximumOverlap = Math.max(maximumOverlap, overlap(level).maximum);
      assert.ok(maximumOverlap < 1e-8, 'no overlap while browsing');
      for (const [i, a] of level.animals.entries()) {
        const travel = Math.hypot(a.x - before[i].x, a.z - before[i].z);
        assert.ok(travel <= 0.65 / 60 + 1e-9, 'gentle speed');
        if (a.savedBrowse && Math.hypot(a.x - a.savedBrowse.start.x, a.z - a.savedBrowse.start.z) > 0.05)
          moved.add(a.id);
        if (a.savedBrowse?.returning && before[i].heading !== undefined)
          assert.ok(
            Math.abs(Math.atan2(Math.sin(a.heading - before[i].heading), Math.cos(a.heading - before[i].heading))) <
              0.1,
            'return preserves heading',
          );
      }
    }
    t.diagnostic(`browsed ${moved.size}/65`);
    t.diagnostic(`maximum overlap ${maximumOverlap} m`);
    assert.ok(moved.size >= 52, 'at least 80% browse');
    reads.sort((a, b) => a - b);
    const median = reads[Math.floor(reads.length / 2)],
      mean = reads.reduce((a, b) => a + b, 0) / reads.length;
    t.diagnostic(`reads median ${median}, mean ${mean}`);
    assert.ok(median <= 2 && mean < 10, 'bounded clearance work');
  });
