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
    const positions = level.animals.map((a) => [a.x, a.z]);
    queries = 0;
    for (let i = 0; i < 120; i++) {
      stepSavedRoaming(level, 1 / 60);
      confined(level);
    }
    assert.deepEqual(
      level.animals.map((a) => [a.x, a.z]),
      positions,
      'settled animals stop fruitless searches',
    );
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
