import test from 'node:test';
import assert from 'node:assert/strict';
import { MECHANICS, firstMeadowWith, mechanicsToTeach } from '../src/progression/mechanics.js';
import { createLevel } from '../src/world/world.js';

// The generator is the authority: scan it directly, without the module under test, for where each mechanic starts.
const scan = (uses) => {
  for (let index = 0; index < 100; index++) if (uses(createLevel(index))) return index;
  return null;
};

test('each mechanic is introduced on the first meadow the generator gives it, and on no earlier one', () => {
  assert.equal(firstMeadowWith('basics'), 0);
  assert.equal(
    firstMeadowWith('split-trail'),
    scan((level) => level.routes.length > 1),
  );
  assert.equal(
    firstMeadowWith('gate'),
    scan((level) => level.gates.some((gate) => gate.operable)),
  );
  // The numbers are read from the generator, so pin the ones the tips rely on to catch a generator change early.
  assert.deepEqual([firstMeadowWith('basics'), firstMeadowWith('split-trail'), firstMeadowWith('gate')], [0, 5, 19]);
  for (let index = 0; index < firstMeadowWith('gate'); index++)
    assert.ok(
      createLevel(index).gates.every((gate) => !gate.operable),
      `meadow ${index + 1} has no operable gate`,
    );
});

test('an unknown mechanic is an error, not a quiet null', () => {
  assert.throws(() => firstMeadowWith('teleport'), /Unknown mechanic: teleport/);
  assert.deepEqual(Object.keys(MECHANICS), ['basics', 'split-trail', 'gate']);
});

test('a meadow teaches only the mechanics introduced on it', () => {
  const taught = (index, profile = { completedLevels: [] }) => mechanicsToTeach(createLevel(index), profile);
  assert.deepEqual(taught(0), ['basics']);
  assert.deepEqual(taught(5), ['split-trail']);
  assert.deepEqual(taught(19), ['gate']);
  for (const index of [1, 4, 6, 7, 18, 20, 21, 50, 99]) assert.deepEqual(taught(index), [], `meadow ${index + 1}`);
});

test('a completed meadow teaches nothing, and a missing profile or list counts as not completed', () => {
  assert.deepEqual(mechanicsToTeach(createLevel(5), { completedLevels: [5] }), []);
  assert.deepEqual(mechanicsToTeach(createLevel(5), { completedLevels: [4, 6] }), ['split-trail']);
  assert.deepEqual(mechanicsToTeach(createLevel(0), {}), ['basics']);
  assert.deepEqual(mechanicsToTeach(createLevel(0), undefined), ['basics']);
});
