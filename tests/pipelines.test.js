import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { suiteFiles } from '../scripts/test-suite.mjs';
import { checkedGameBuild } from '../scripts/build-checked.mjs';

const { deploymentTarget } = createRequire(import.meta.url)('../scripts/deployment-targets.cjs');

test('the test suite covers every test file and takes no scope argument', () => {
  const files = suiteFiles();
  assert.ok(files.length > 0);
  assert.ok(files.every((file) => file.endsWith('.test.js')));
  assert.deepEqual(files, [...files].sort());
  for (const scope of ['game', 'all', 'tracker']) {
    const result = spawnSync(process.execPath, ['scripts/test-suite.mjs', scope], { encoding: 'utf8' });
    assert.notEqual(result.status, 0, scope);
    assert.match(result.stderr, /Usage: node scripts[\/]test-suite.mjs/);
  }
});

test('the format script takes only a write or check mode', () => {
  for (const args of [['game'], ['--check', 'all'], ['--check', 'game']]) {
    const result = spawnSync(process.execPath, ['scripts/format.mjs', ...args], { encoding: 'utf8' });
    assert.notEqual(result.status, 0, args.join(' '));
    assert.match(result.stderr, /Usage: node scripts[\/]format.mjs/);
  }
});

test('every deployment target carries a build mode and none carries an application', () => {
  for (const environment of ['dev', 'dev_performance', 'production']) {
    const target = deploymentTarget(environment);
    assert.ok(['release', 'development'].includes(target.mode), environment);
    assert.equal('application' in target, false);
  }
});

test('a deployment target without a valid build mode is rejected so the QA check cannot be skipped', () => {
  const table = (target) => ({ dev: target });
  const good = { prefix: 'dev/', directory: 'dist', mode: 'development' };
  assert.equal(deploymentTarget('dev', undefined, table(good)), good);
  for (const mode of [undefined, '', null, 'qa', 'Release']) {
    assert.throws(() => deploymentTarget('dev', undefined, table({ ...good, mode })), /build mode/, String(mode));
  }
  const { mode, ...withoutMode } = good;
  assert.throws(() => deploymentTarget('dev', 'feature', table(withoutMode)), /build mode/);
  assert.throws(() => deploymentTarget('missing', undefined, table(good)), /Unknown deployment environment/);
});

test('the build-mode check refuses a missing or unknown mode', () => {
  for (const args of [[], ['qa'], ['']]) {
    const result = spawnSync(process.execPath, ['scripts/check-build-mode.mjs', ...args], { encoding: 'utf8' });
    assert.notEqual(result.status, 0, args.join(' '));
    assert.match(result.stderr, /Usage: node scripts[\/]check-build-mode.mjs/);
  }
});

test('publication always runs the build-mode check for its target', () => {
  const source = readFileSync('scripts/publish-pages.cjs', 'utf8');
  assert.match(source, /check-build-mode.mjs', target.mode, target.directory/);
  assert.doesNotMatch(source, /if (target.mode)/);
});

test('checked game builds run game tests and validate release plus QA for both development destinations', () => {
  for (const environment of ['dev', 'dev_performance', 'production']) {
    const calls = [];
    checkedGameBuild(environment, (command, args) => calls.push(args), undefined);
    const format = calls.find((args) => args.includes('format:check'));
    assert.deepEqual(format.slice(-2), ['run', 'format:check']);
    assert.ok(calls.some((args) => args.at(-1) === 'test' && !args.includes('run')));
    assert.equal(
      calls.some((args) => args.includes('test:game')),
      false,
    );
    assert.deepEqual(
      calls.filter((args) => args[0] === 'scripts/check-build-mode.mjs').map((args) => args[1]),
      environment === 'production' ? ['release'] : ['release', 'development'],
    );
    assert.equal(
      calls.some((args) => args.includes('build:dev')),
      environment !== 'production',
    );
  }
  const calls = [];
  assert.throws(() => checkedGameBuild('tracker', (...args) => calls.push(args)));
  assert.throws(() => checkedGameBuild('typo', (...args) => calls.push(args)));
  assert.equal(calls.length, 0);
});
