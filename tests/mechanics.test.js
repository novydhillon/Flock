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

// Each import with its own query string is a fresh module with an empty scan, like a new session.
const fresh = (name) => import(`../src/progression/mechanics.js?${name}`);
const remaining = (mechanics) => {
  let calls = 0;
  while (mechanics.scanNextMeadow()) calls++;
  return calls + 1;
};

test('starting a meadow scans no further than that meadow, so meadow 1 generates one level and meadow 6 six', async () => {
  const first = await fresh('meadow-1');
  assert.deepEqual(first.mechanicsToTeach(createLevel(0), { completedLevels: [] }), ['basics']);
  assert.equal(remaining(first), 19, 'only meadow 1 was generated; meadows 2 to 20 are left');

  const sixth = await fresh('meadow-6');
  assert.deepEqual(sixth.mechanicsToTeach(createLevel(5), { completedLevels: [] }), ['split-trail']);
  assert.equal(remaining(sixth), 14, 'meadows 1 to 6 were generated, not the later ones');
});

test('a meadow that uses no new mechanic, or is completed, generates nothing extra', async () => {
  const quiet = await fresh('quiet');
  assert.deepEqual(quiet.mechanicsToTeach(createLevel(0), { completedLevels: [0] }), []);
  assert.equal(remaining(quiet), 20, 'a completed meadow does not even scan');
  const later = await fresh('later');
  later.mechanicsToTeach(createLevel(0), {});
  later.mechanicsToTeach(createLevel(5), {});
  assert.deepEqual(later.mechanicsToTeach(createLevel(7), {}), [], 'meadow 8 has trails, but meadow 6 had them first');
  assert.equal(remaining(later), 14, 'and it needed nothing the earlier meadows had not already found');
});

test('the idle scan finishes the same answer in small steps and then stops', async () => {
  const idle = await fresh('idle');
  assert.equal(remaining(idle), 20, 'the scan ends once every mechanic is placed, at meadow 20');
  assert.equal(idle.scanNextMeadow(), false);
  assert.deepEqual(
    [idle.firstMeadowWith('basics'), idle.firstMeadowWith('split-trail'), idle.firstMeadowWith('gate')],
    [0, 5, 19],
  );
});
