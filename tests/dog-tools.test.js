import test from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readOptions } from '../scripts/dog-turnaround.mjs';
import { SHEET_VIEWS } from '../scripts/lib/dog-views.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(tmpdir(), 'dog-pictures');

test('the dog photographs default to both collies, both versions and the six sheet views', () => {
  const options = readOptions(['--out', out]);
  assert.deepEqual(options.dogs, ['pip', 'buddy']);
  assert.deepEqual(options.variants, ['preview', 'gameplay']);
  assert.deepEqual(options.views, SHEET_VIEWS);
  assert.deepEqual(options.poses, ['stand']);
  assert.equal(options.forceWebGL, false);
});

test('the dog photographs take explicit choices and help needs no folder', () => {
  const options = readOptions(['--out', out, '--dogs', 'dog-3', '--poses', 'sit,roll', '--size', '64', '--webgl']);
  assert.deepEqual([options.dogs, options.poses, options.size], [['dog-3'], ['sit', 'roll'], 64]);
  assert.equal(options.forceWebGL, true);
  assert.deepEqual(readOptions(['--help']), { help: true });
});

test('the dog photographs reject a missing or repository folder and unknown choices', () => {
  assert.throws(() => readOptions([]), /--out is required/);
  for (const inside of [root, join(root, 'art')]) {
    assert.throws(() => readOptions(['--out', inside]), /outside the repository/);
  }
  assert.throws(() => readOptions(['--out', out, '--poses', 'sit,fly']), /Unknown pose "fly"/);
  assert.throws(() => readOptions(['--out', out, '--views', '']), /Unknown view/);
  for (const size of ['63', '2049', 'big', '99.5']) {
    assert.throws(() => readOptions(['--out', out, '--size', size]), /--size/);
  }
});
