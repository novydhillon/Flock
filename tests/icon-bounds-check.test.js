import test from 'node:test';
import assert from 'node:assert/strict';
import { overflows } from '../scripts/icon-bounds-check.mjs';

// The tool measures real icons in Chrome; here the rule that judges those measurements is checked on its own.
const box = (x, y, width, height) => ({ x, y, width, height });

test('artwork whose stroke fits the 24-unit grid passes, even when it touches the edge', () => {
  assert.deepEqual(overflows(box(2, 2, 20, 20)), []);
  assert.deepEqual(overflows(box(1, 1, 22, 22)), [], 'geometry at 1 plus a 1-unit half stroke reaches exactly 0');
});

test('every side that the stroke pushes out of the grid is reported with how far', () => {
  assert.deepEqual(overflows(box(3, 3, 21, 14)), [{ side: 'right', amount: 1 }]);
  assert.deepEqual(overflows(box(0.5, 0, 24, 25)), [
    { side: 'left', amount: 0.5 },
    { side: 'top', amount: 1 },
    { side: 'right', amount: 1.5 },
    { side: 'bottom', amount: 2 },
  ]);
});

test('a rounding error is not a failure, a real overshoot is', () => {
  assert.deepEqual(overflows(box(1, 1, 22.005, 22)), []);
  assert.equal(overflows(box(1, 1, 22.05, 22)).length, 1);
});
