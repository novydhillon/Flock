import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { buildPacket, classify, parseArgs, run } from '../scripts/review-packet.mjs';

const change = (path, added = 1, deleted = 0) => ({ path, added, deleted });
const tierOf = (files, options) => classify(files, options).tier;

test('T0 holds Markdown and plain config up to 150 changed lines', () => {
  assert.equal(tierOf([change('docs/DEVELOPMENT.md', 150)]), 'T0');
  assert.equal(tierOf([change('docs/DEVELOPMENT.md', 100, 50), change('.prettierrc.json', 0, 0)]), 'T0');
  assert.equal(tierOf([]), 'T0');
});

test('T0 becomes T1 at 151 changed lines, for a script, or for a binary file', () => {
  assert.equal(tierOf([change('docs/DEVELOPMENT.md', 151)]), 'T1');
  assert.equal(tierOf([change('scripts/measure-terrain.mjs')]), 'T1');
  assert.equal(tierOf([change('docs/diagram.png', null, null)]), 'T1');
});

test('T1 covers src, tests, tracker and REQUIREMENTS.md up to 800 changed lines', () => {
  for (const path of ['src/rendering/hud.js', 'tests/gates.test.js', 'tracker/app.js', 'docs/REQUIREMENTS.md'])
    assert.equal(tierOf([change(path)]), 'T1', path);
  assert.equal(tierOf([change('src/rendering/hud.js', 800)]), 'T1');
});

test('T1 becomes T2 at 801 changed lines and T2 holds through 2000', () => {
  assert.equal(tierOf([change('src/rendering/hud.js', 801)]), 'T2');
  assert.equal(tierOf([change('src/rendering/hud.js', 1000, 1000)]), 'T2');
});

test('changed lines count additions and deletions across files', () => {
  assert.equal(tierOf([change('src/a.js', 400, 0), change('src/b.js', 0, 401)]), 'T2');
  assert.equal(tierOf([change('src/a.js', 400, 0), change('src/b.js', 0, 400)]), 'T1');
});

test('binary files add no lines', () => {
  const result = classify([change('src/a.js', 800), change('art/dog.glb', null, null)]);
  assert.equal(result.tier, 'T1');
  assert.equal(result.lines, 800);
});

test('T2 covers each delivery and agent path', () => {
  const paths = [
    '.github/workflows/deploy-pages.yml',
    'scripts/deploy-pages.mjs',
    'scripts/check-build-mode.mjs',
    'scripts/build-checked.mjs',
    'vite.config.js',
    'package.json',
    'AGENTS.md',
    'tests/AGENTS.md',
    '.claude/agents/worker.md',
    '.agents/skills/x.md',
    'docs/agents/coordinator.md',
  ];
  for (const path of paths) assert.equal(tierOf([change(path)]), 'T2', path);
});

test('T2 path globs stay anchored and do not leak to similar names', () => {
  assert.equal(tierOf([change('src/AGENTS.md')]), 'T2');
  assert.equal(tierOf([change('docs/notAGENTS.md')]), 'T0');
  assert.equal(tierOf([change('docs/agents-overview.md')]), 'T0');
  assert.equal(tierOf([change('scripts/measure-terrain.mjs')]), 'T1');
  assert.equal(tierOf([change('src/rendering/vite.config.js')]), 'T1');
});

test('T3 covers the simulation contract, shared geometry, the profile and architecture docs', () => {
  const paths = [
    'src/world/world.js',
    'src/simulation/simulation.js',
    'src/simulation/navigation/buddy-navigation.js',
    'src/progression/profile.js',
    'docs/ARCHITECTURE.md',
    'docs/adr/0002-new.md',
  ];
  for (const path of paths) assert.equal(tierOf([change(path)]), 'T3', path);
  assert.equal(tierOf([change('src/world/terrain.js')]), 'T1');
});

test('T3 begins above 2000 changed lines and above 20 code files', () => {
  assert.equal(tierOf([change('src/a.js', 2000)]), 'T2');
  assert.equal(tierOf([change('src/a.js', 2001)]), 'T3');
  const files = (count) => Array.from({ length: count }, (_, i) => change(`src/rendering/part-${i}.js`));
  assert.equal(tierOf(files(20)), 'T1');
  assert.equal(tierOf(files(21)), 'T3');
});

test('Markdown and config do not count as code files', () => {
  const docs = Array.from({ length: 30 }, (_, i) => change(`docs/page-${i}.md`, 1));
  assert.equal(classify(docs).codeFiles, 0);
  assert.equal(classify(docs).tier, 'T0');
});

test('the highest matching rule wins and reasons name only what decided it', () => {
  const result = classify([change('src/a.js'), change('package.json'), change('docs/note.md')]);
  assert.equal(result.tier, 'T2');
  assert.deepEqual(result.reasons, ['package.json is a T2 path']);
});

test('--min-tier raises the tier and never lowers it', () => {
  const docs = [change('docs/note.md')];
  const raised = classify(docs, { minTier: 'T2' });
  assert.equal(raised.tier, 'T2');
  assert.match(raised.reasons.at(-1), /raised from T0 by --min-tier T2/);
  assert.equal(tierOf([change('src/world/world.js')], { minTier: 'T0' }), 'T3');
  assert.equal(tierOf([change('src/world/world.js')], { minTier: 'T1' }), 'T3');
  assert.equal(tierOf(docs, { minTier: 'T0' }), 'T0');
});

test('an unknown --min-tier is rejected', () => {
  assert.throws(() => classify([], { minTier: 'T4' }), /Unknown tier/);
});

test('argument parsing requires the four mandatory options and rejects unknown ones', () => {
  const ok = ['--base', 'a', '--head', 'b', '--ac-file', 'ac.md', '--out', 'p.md'];
  assert.equal(parseArgs(ok).base, 'a');
  assert.throws(() => parseArgs(ok.slice(0, 6)), /Missing --out/);
  assert.throws(() => parseArgs([...ok, '--nope', 'x']), /Bad argument/);
  assert.throws(() => parseArgs([...ok, '--min-tier']), /Bad argument/);
});

// The packet tests run real git against a throwaway repository.
function makeRepo() {
  const repo = mkdtempSync(join(tmpdir(), 'review-packet-'));
  const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.invalid');
  git('config', 'commit.gpgsign', 'false');
  const commit = (files, message) => {
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(repo, path)), { recursive: true });
      writeFileSync(join(repo, path), content);
    }
    git('add', '-A');
    git('commit', '-q', '-m', message);
    return git('rev-parse', 'HEAD');
  };
  return { repo, git, commit };
}

test('the packet carries SHAs, tier, acceptance criteria verbatim, files and the diff without generated files', (t) => {
  const { repo, git, commit } = makeRepo();
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const base = commit({ 'src/a.js': 'one\n', 'package-lock.json': '{}\n' }, 'base');
  git('checkout', '-q', '-b', 'feature');
  const head = commit(
    { 'src/a.js': 'one\ntwo\n', 'package-lock.json': '{"huge":true}\n', 'docs/html/index.html': '<p>x</p>\n' },
    'change',
  );
  git('checkout', '-q', 'main');
  commit({ 'other.md': 'main moved\n' }, 'main moves on');
  const mergeBase = base;
  const criteria = '- Given X, it does Y.\n- `code` and *emphasis* stay as written.\n';

  const result = buildPacket({ repo, base: 'main', head: 'feature', acceptanceCriteria: criteria });

  assert.equal(result.tier, 'T1');
  assert.deepEqual(result.shas, { base: git('rev-parse', 'main'), head, mergeBase });
  for (const sha of [result.shas.base, head, mergeBase]) assert.ok(result.packet.includes(sha));
  assert.ok(result.packet.includes(criteria.trimEnd()));
  assert.match(result.packet, /- src\/a\.js \(\+1 -0\)/);
  assert.match(result.packet, /^\+two$/m);
  assert.doesNotMatch(result.packet, /package-lock\.json \(|huge|docs\/html\/index|<p>x<\/p>/);
  assert.doesNotMatch(result.packet, /main moved/);
  assert.doesNotMatch(result.packet, /Open findings/);
});

test('the diff is the merge-base diff, so a delta base shows only the new round', (t) => {
  const { repo, commit } = makeRepo();
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  commit({ 'src/a.js': 'one\n' }, 'base');
  const round1 = commit({ 'src/a.js': 'one\ntwo\n' }, 'round 1');
  commit({ 'src/a.js': 'one\ntwo\nthree\n' }, 'round 2');
  const { packet, shas } = buildPacket({ repo, base: round1, head: 'HEAD', acceptanceCriteria: 'ac' });
  assert.equal(shas.base, round1);
  assert.match(packet, /^\+three$/m);
  assert.doesNotMatch(packet, /^\+two$/m);
});

test('--findings-file content appears as open findings and --min-tier lifts the tier in the packet', (t) => {
  const { repo, commit } = makeRepo();
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const base = commit({ 'README.md': 'a\n' }, 'base');
  commit({ 'README.md': 'a\nb\n' }, 'docs');
  const result = buildPacket({
    repo,
    base,
    head: 'HEAD',
    acceptanceCriteria: 'ac',
    findings: '1. should-fix: handle empty input\n',
    minTier: 'T2',
  });
  assert.equal(result.tier, 'T2');
  assert.match(result.packet, /## Tier: T2/);
  assert.match(result.packet, /raised from T0 by --min-tier T2/);
  assert.match(result.packet, /## Open findings\n\n1\. should-fix: handle empty input/);
});

test('an empty diff and a binary file still produce a packet', (t) => {
  const { repo, commit } = makeRepo();
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const base = commit({ 'README.md': 'a\n' }, 'base');
  const empty = buildPacket({ repo, base, head: base, acceptanceCriteria: 'ac' });
  assert.equal(empty.tier, 'T0');
  assert.match(empty.packet, /\(no changed files\)/);
  const head = commit({ 'art/dog.bin': Buffer.from([0, 1, 2, 3]).toString('latin1') }, 'binary');
  const binary = buildPacket({ repo, base, head, acceptanceCriteria: 'ac' });
  assert.match(binary.packet, /art\/dog\.bin \(binary\)/);
  assert.equal(binary.lines, 0);
});

test('an unknown ref fails instead of writing a packet', (t) => {
  const { repo, commit } = makeRepo();
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  commit({ 'README.md': 'a\n' }, 'base');
  assert.throws(
    () => buildPacket({ repo, base: 'no-such-ref', head: 'HEAD', acceptanceCriteria: 'ac' }),
    /no-such-ref|Command failed/,
  );
});

test('the command writes the packet file and prints the tier with its reasons', (t) => {
  const { repo, commit } = makeRepo();
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const base = commit({ 'README.md': 'a\n' }, 'base');
  commit({ 'package.json': '{}\n' }, 'package');
  writeFileSync(join(repo, 'ac.md'), '- criterion\n');
  const logged = [];
  run(
    [
      '--repo',
      repo,
      '--base',
      base,
      '--head',
      'HEAD',
      '--ac-file',
      join(repo, 'ac.md'),
      '--out',
      join(repo, 'packet.md'),
    ],
    (line) => logged.push(line),
  );
  assert.match(readFileSync(join(repo, 'packet.md'), 'utf8'), /## Tier: T2/);
  assert.ok(logged.some((line) => line.startsWith('Tier: T2 (reviewer Sonnet, high)')));
  assert.ok(logged.includes('- package.json is a T2 path'));
});

test('the tool gives the same packet from a subdirectory as from the top level', (t) => {
  const { repo, commit } = makeRepo();
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const base = commit({ 'src/rendering/a.js': 'one\n', 'README.md': 'a\n' }, 'base');
  commit({ 'src/rendering/a.js': 'one\ntwo\n', 'README.md': 'a\nb\n' }, 'change');
  const fromTop = buildPacket({ repo, base, head: 'HEAD', acceptanceCriteria: 'ac' });
  const fromSub = buildPacket({ repo: join(repo, 'src', 'rendering'), base, head: 'HEAD', acceptanceCriteria: 'ac' });
  assert.equal(fromSub.tier, 'T1');
  assert.equal(fromSub.lines, 2);
  assert.equal(fromSub.packet, fromTop.packet);
  assert.match(fromSub.packet, /- README\.md \(\+1 -0\)/);
});

test('--tier-base tiers a delta packet on the full change while the diff stays the delta', (t) => {
  const { repo, commit } = makeRepo();
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const base = commit({ 'README.md': 'a\n' }, 'base');
  commit({ 'package.json': '{}\n' }, 'round 1');
  const round1 = commit({ 'README.md': 'a\nb\n' }, 'round 1b');
  commit({ 'README.md': 'a\nb\nc\n' }, 'round 2');

  const delta = buildPacket({ repo, base: round1, head: 'HEAD', acceptanceCriteria: 'ac' });
  assert.equal(delta.tier, 'T0');
  assert.match(delta.packet, /Tier computed from the diff in this packet/);

  const full = buildPacket({ repo, base: round1, tierBase: base, head: 'HEAD', acceptanceCriteria: 'ac' });
  assert.equal(full.tier, 'T2');
  assert.match(full.packet, /Tier computed from the full change .*delta since/);
  assert.match(full.packet, /^\+c$/m);
  assert.doesNotMatch(full.packet, /^\+b$/m);
});

test('the diff ignores colour, external diff and prefix settings in git config', (t) => {
  const { repo, git, commit } = makeRepo();
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const base = commit({ 'src/a.js': 'one\n' }, 'base');
  commit({ 'src/a.js': 'one\ntwo\n' }, 'change');
  git('config', 'color.ui', 'always');
  git('config', 'diff.noprefix', 'true');
  git('config', 'diff.external', 'false');
  const { packet } = buildPacket({ repo, base, head: 'HEAD', acceptanceCriteria: 'ac' });
  assert.match(packet, /^diff --git a\/src\/a\.js b\/src\/a\.js$/m);
  assert.doesNotMatch(packet, /\u001b\[/);
});
