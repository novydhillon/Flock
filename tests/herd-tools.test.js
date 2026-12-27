import test from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { readOptions } from '../scripts/herd-turnaround.mjs';

const out = join(tmpdir(), 'flock-herd-photos');

test('the herd photographs default to every sheep variant and the six sheet views', () => {
  const options = readOptions(['--out', out]);
  assert.deepEqual(options.variants, [0, 1, 2, 3, 4]);
  assert.deepEqual(options.views, ['front', 'back', 'left', 'right', 'top', 'isometric']);
  assert.deepEqual([options.type, options.poses, options.size], ['sheep', ['stand'], 700]);
  assert.equal(options.forceWebGL, false);
});

test('the herd photographs reject a repository folder and unknown choices', () => {
  assert.throws(() => readOptions([]), /--out is required/);
  assert.throws(() => readOptions(['--out', resolve('art/shots')]), /outside the repository/);
  for (const [flag, value] of [
    ['--type', 'goat'],
    ['--variants', '5'],
    ['--views', 'behind'],
    ['--poses', 'dance'],
  ])
    assert.throws(() => readOptions(['--out', out, flag, value]), /Unknown/);
  assert.deepEqual(readOptions(['--help']), { help: true });
});
