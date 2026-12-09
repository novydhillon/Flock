import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { isProtectedBranch, pushedBranches, refusal } from '../scripts/protected-branch.mjs';
import { HOOKS_PATH, installHooks } from '../scripts/install-git-hooks.mjs';

const repoRoot = resolve(import.meta.dirname, '..');

test('main, dev, gh-pages and epic branches are protected; issue and other branches are not', () => {
  for (const branch of ['main', 'dev', 'gh-pages', 'FLOCK-1-foundations', 'FLOCK-8-agent-process', 'FLOCK-8']) {
    assert.equal(isProtectedBranch(branch), true, branch);
  }
  for (const branch of [
    'FLOCK-42-protected-branch-hook',
    'FLOCK-9-x',
    'FLOCK-18',
    'feature/dev',
    'main-old',
    'dev_performance',
    '',
  ]) {
    assert.equal(isProtectedBranch(branch), false, branch);
  }
});

test('the bypass variable permits only the branch it names', () => {
  assert.match(refusal('FLOCK-3-meadow', 'push', {}), /refusing to push to protected branch "FLOCK-3-meadow"/);
  assert.equal(refusal('FLOCK-3-meadow', 'push', { ALLOW_PROTECTED_BRANCH: 'FLOCK-3-meadow' }), null);
  assert.notEqual(refusal('FLOCK-3-meadow', 'push', { ALLOW_PROTECTED_BRANCH: 'dev' }), null);
  assert.notEqual(refusal('dev', 'commit', { ALLOW_PROTECTED_BRANCH: '1' }), null);
  assert.equal(refusal('FLOCK-42-x', 'commit', {}), null);
});

test('pre-push input yields only the remote branches being updated', () => {
  const sha = 'a'.repeat(40);
  const zero = '0'.repeat(40);
  const input = [
    `refs/heads/FLOCK-42-x ${sha} refs/heads/dev ${zero}`,
    `refs/heads/FLOCK-42-x ${sha} refs/heads/FLOCK-42-x ${zero}`,
    `refs/tags/v1 ${sha} refs/tags/v1 ${zero}`,
    `(delete) ${zero} refs/heads/gh-pages ${sha}`,
    '',
  ].join('\n');
  assert.deepEqual(pushedBranches(input), ['dev', 'FLOCK-42-x', 'gh-pages']);
  assert.deepEqual(pushedBranches(''), []);
});

test('the installer skips outside a git checkout, in CI, nested projects and foreign hook setups', () => {
  const calls = [];
  const fakeGit = (answers) => (args) => {
    calls.push(args.join(' '));
    const answer = answers[args[0]];
    if (answer instanceof Error) throw answer;
    return answer ?? '';
  };
  assert.equal(installHooks({ CI: 'true' }, fakeGit({})), 'skipped: CI environment');
  assert.equal(
    installHooks({}, fakeGit({ 'rev-parse': new Error('not a repository') })),
    'skipped: not a git checkout',
  );
  assert.equal(installHooks({}, fakeGit({ 'rev-parse': 'sub/' })), 'skipped: not the repository root');
  assert.equal(installHooks({}, fakeGit({ config: '.husky' })), 'skipped: core.hooksPath is already .husky');
  assert.equal(installHooks({}, fakeGit({ config: HOOKS_PATH })), 'already installed');
  assert.equal(
    calls.some((call) => call.startsWith('config --local core.hooksPath')),
    false,
  );
});

// End to end: real git, real hooks, a throwaway repository.
function makeRepo(t) {
  const dir = mkdtempSync(join(tmpdir(), 'flock-hooks-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'scripts'));
  cpSync(join(repoRoot, '.githooks'), join(dir, '.githooks'), { recursive: true });
  cpSync(join(repoRoot, 'scripts', 'protected-branch.mjs'), join(dir, 'scripts', 'protected-branch.mjs'));
  cpSync(join(repoRoot, 'scripts', 'install-git-hooks.mjs'), join(dir, 'scripts', 'install-git-hooks.mjs'));
  const git = (args, env = {}) =>
    spawnSync('git', args, {
      cwd: dir,
      encoding: 'utf8',
      env: { ...process.env, ALLOW_PROTECTED_BRANCH: '', CI: '', ...env },
    });
  const ok = (args, env) => {
    const result = git(args, env);
    assert.equal(result.status, 0, `git ${args.join(' ')}\n${result.stderr}`);
    return result;
  };
  ok(['init', '-q', '-b', 'main']);
  ok(['config', 'user.email', 'hooks@example.test']);
  ok(['config', 'user.name', 'Hooks Test']);
  ok(['config', 'commit.gpgsign', 'false']);
  ok(['config', 'core.fileMode', 'false']);
  ok(['add', '.']);
  // Setup commits happen before the hooks are installed, as in a fresh clone.
  ok(['commit', '-q', '-m', 'setup']);
  return { dir, git, ok };
}

test('installer sets core.hooksPath in a git checkout and is idempotent', (t) => {
  const { dir, git } = makeRepo(t);
  const install = () =>
    execFileSync(process.execPath, ['scripts/install-git-hooks.mjs'], {
      cwd: dir,
      encoding: 'utf8',
      env: { ...process.env, CI: '' },
    });
  assert.match(install(), /installed/);
  assert.equal(git(['config', '--local', 'core.hooksPath']).stdout.trim(), HOOKS_PATH);
  assert.match(install(), /already installed/);
});

test('installer exits cleanly outside a git repository', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'flock-nogit-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'scripts'));
  cpSync(join(repoRoot, 'scripts', 'install-git-hooks.mjs'), join(dir, 'scripts', 'install-git-hooks.mjs'));
  const result = spawnSync(process.execPath, ['scripts/install-git-hooks.mjs'], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, CI: '', GIT_CEILING_DIRECTORIES: tmpdir() },
  });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /skipped/);
});

test('installed hooks refuse commits on protected branches and allow issue branches', (t) => {
  const { git, ok } = makeRepo(t);
  ok(['config', 'core.hooksPath', HOOKS_PATH]);

  const onMain = git(['commit', '-q', '--allow-empty', '-m', 'direct']);
  assert.notEqual(onMain.status, 0);
  assert.match(onMain.stderr, /refusing to commit to protected branch "main"/);

  ok(['checkout', '-q', '-b', 'FLOCK-5-epic-branch']);
  assert.notEqual(git(['commit', '-q', '--allow-empty', '-m', 'direct']).status, 0);
  assert.equal(
    git(['commit', '-q', '--allow-empty', '-m', 'bypassed'], { ALLOW_PROTECTED_BRANCH: 'FLOCK-5-epic-branch' }).status,
    0,
  );

  ok(['checkout', '-q', '-b', 'FLOCK-42-issue-branch']);
  ok(['commit', '-q', '--allow-empty', '-m', 'allowed']);
  ok(['checkout', '-q', '--detach']);
  ok(['commit', '-q', '--allow-empty', '-m', 'detached']);
});

test('installed hooks refuse a clean merge into an epic branch unless it is named', (t) => {
  const { git, ok } = makeRepo(t);
  ok(['config', 'core.hooksPath', HOOKS_PATH]);
  ok(['checkout', '-q', '-b', 'FLOCK-5-epic-branch']);
  ok(['checkout', '-q', '-b', 'FLOCK-42-issue-branch']);
  ok(['commit', '-q', '--allow-empty', '-m', 'issue work']);
  ok(['checkout', '-q', 'FLOCK-5-epic-branch']);
  ok(['checkout', '-q', 'main'], { ALLOW_PROTECTED_BRANCH: 'main' });
  ok(['commit', '-q', '--allow-empty', '-m', 'dev moved'], { ALLOW_PROTECTED_BRANCH: 'main' });
  ok(['checkout', '-q', 'FLOCK-5-epic-branch']);
  ok(['commit', '-q', '--allow-empty', '-m', 'epic moved'], { ALLOW_PROTECTED_BRANCH: 'FLOCK-5-epic-branch' });

  const refused = git(['merge', '--no-ff', '-m', 'sync', 'main']);
  assert.notEqual(refused.status, 0);
  assert.match(refused.stderr + refused.stdout, /refusing to commit to protected branch "FLOCK-5-epic-branch"/);
  git(['merge', '--abort']);
  ok(['merge', '--no-ff', '-q', '-m', 'sync', 'main'], { ALLOW_PROTECTED_BRANCH: 'FLOCK-5-epic-branch' });
});

test('installed pre-push hook refuses protected remote branches whatever the local name', (t) => {
  const { git, ok } = makeRepo(t);
  const remote = mkdtempSync(join(tmpdir(), 'flock-remote-'));
  t.after(() => rmSync(remote, { recursive: true, force: true }));
  execFileSync('git', ['init', '-q', '--bare', remote]);
  ok(['remote', 'add', 'origin', remote]);
  ok(['config', 'core.hooksPath', HOOKS_PATH]);
  ok(['checkout', '-q', '-b', 'FLOCK-42-issue-branch']);

  const toDev = git(['push', 'origin', 'HEAD:refs/heads/dev']);
  assert.notEqual(toDev.status, 0);
  assert.match(toDev.stderr, /refusing to push to protected branch "dev"/);
  assert.notEqual(git(['push', 'origin', 'HEAD:refs/heads/FLOCK-2-epic']).status, 0);
  assert.notEqual(git(['push', 'origin', 'FLOCK-42-issue-branch:main']).status, 0);

  assert.equal(
    git(['push', 'origin', 'HEAD:refs/heads/FLOCK-2-epic'], { ALLOW_PROTECTED_BRANCH: 'FLOCK-2-epic' }).status,
    0,
  );
  assert.equal(git(['push', 'origin', 'HEAD:refs/heads/dev'], { ALLOW_PROTECTED_BRANCH: 'FLOCK-2-epic' }).status, 1);
  ok(['push', 'origin', 'FLOCK-42-issue-branch']);
  ok(['push', 'origin', 'HEAD:refs/tags/v1']);
});
