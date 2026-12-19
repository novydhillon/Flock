#!/usr/bin/env node
// Builds a blind review packet and picks the review tier (T0-T3) from the rules in docs/agents/coordinator.md.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const TIERS = ['T0', 'T1', 'T2', 'T3'];

// Reviewer model and effort per tier, mirroring the table in docs/agents/coordinator.md.
export const REVIEWERS = {
  T0: 'Sonnet, low',
  T1: 'Sonnet, medium',
  T2: 'Sonnet, high',
  T3: 'agy-reviewer, gemini-4-neon-high',
};

// Generated or lockfile content that neither counts toward line totals nor appears in the packet.
export const EXCLUDED_PATHS = ['docs/html', 'package-lock.json'];

export const LIMITS = { t0Lines: 150, t1Lines: 800, t2Lines: 2000, t3CodeFiles: 20 };

const T3_PATHS = [
  'src/world/world.js',
  'src/simulation/simulation.js',
  'src/simulation/navigation/**',
  'src/progression/**',
  'docs/ARCHITECTURE.md',
  'docs/adr/**',
];
const T2_PATHS = [
  '.github/workflows/**',
  'scripts/deploy*',
  'scripts/check-*',
  'scripts/build-checked*',
  'vite.config.js',
  'package.json',
  'AGENTS.md',
  '**/AGENTS.md',
  '.claude/**',
  '.agents/**',
  'docs/agents/**',
];
const T1_PATHS = ['src/**', 'tests/**', 'tracker/**', 'docs/REQUIREMENTS.md'];

// Markdown and non-executable config are the only files a T0 change may touch.
const DOC_OR_CONFIG = /\.(md|json|ya?ml|toml|txt)$/i;

function globToRegExp(glob) {
  const source = glob
    .split('**')
    .map((part) => part.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*'))
    .join('.*');
  return new RegExp(`^${source}$`);
}

function matchesAny(path, globs) {
  return globs.some((glob) => globToRegExp(glob).test(path));
}

/**
 * @param {{path: string, added: number|null, deleted: number|null}[]} files numstat rows; null counts mean binary.
 * @param {{minTier?: string}} [options]
 * @returns {{tier: string, reasons: string[], lines: number, codeFiles: number}}
 */
export function classify(files, { minTier } = {}) {
  if (minTier !== undefined && !TIERS.includes(minTier)) throw Error(`Unknown tier "${minTier}"; use T0, T1, T2 or T3`);
  const lines = files.reduce((sum, file) => sum + (file.added ?? 0) + (file.deleted ?? 0), 0);
  const isBinary = (file) => file.added === null;
  const codeFiles = files.filter((file) => !isBinary(file) && !DOC_OR_CONFIG.test(file.path)).length;

  const found = [];
  const add = (tier, reason) => found.push({ tier, reason });

  for (const file of files) {
    if (matchesAny(file.path, T3_PATHS)) add('T3', `${file.path} is a T3 path`);
    else if (matchesAny(file.path, T2_PATHS)) add('T2', `${file.path} is a T2 path`);
    else if (matchesAny(file.path, T1_PATHS)) add('T1', `${file.path} is a T1 path`);
    else if (isBinary(file) || !DOC_OR_CONFIG.test(file.path))
      add('T1', `${file.path} is not Markdown or plain config`);
  }
  if (lines > LIMITS.t2Lines) add('T3', `${lines} changed lines (more than ${LIMITS.t2Lines})`);
  else if (lines > LIMITS.t1Lines) add('T2', `${lines} changed lines (${LIMITS.t1Lines + 1}-${LIMITS.t2Lines})`);
  else if (lines > LIMITS.t0Lines) add('T1', `${lines} changed lines (more than ${LIMITS.t0Lines})`);
  if (codeFiles > LIMITS.t3CodeFiles) add('T3', `${codeFiles} code files (more than ${LIMITS.t3CodeFiles})`);

  let tier = 'T0';
  for (const entry of found) if (TIERS.indexOf(entry.tier) > TIERS.indexOf(tier)) tier = entry.tier;

  // Only the reasons that decided the tier are worth the reviewer's attention.
  const reasons = found.filter((entry) => entry.tier === tier).map((entry) => entry.reason);
  if (!reasons.length) reasons.push(`only Markdown or plain config, ${lines} changed lines (up to ${LIMITS.t0Lines})`);

  if (minTier !== undefined && TIERS.indexOf(minTier) > TIERS.indexOf(tier)) {
    reasons.push(`raised from ${tier} by --min-tier ${minTier}`);
    tier = minTier;
  }
  return { tier, reasons, lines, codeFiles };
}

function git(repo, args) {
  return execFileSync('git', args, {
    cwd: repo,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 1 << 29,
  });
}

const excludeSpecs = EXCLUDED_PATHS.map((path) => `:(exclude)${path}`);

export function parseNumstat(output) {
  return output
    .split('\0')
    .filter(Boolean)
    .map((record) => {
      const [added, deleted, ...rest] = record.split('\t');
      return {
        path: rest.join('\t'),
        added: added === '-' ? null : Number(added),
        deleted: deleted === '-' ? null : Number(deleted),
      };
    });
}

// Fixed options keep the diff independent of the user's git config (colour, external diff, prefixes).
const DIFF_OPTIONS = ['--no-color', '--no-ext-diff', '--no-renames', '--src-prefix=a/', '--dst-prefix=b/'];

export function buildPacket({ repo = '.', base, head, tierBase, acceptanceCriteria, findings, minTier }) {
  // Run from the top level so the pathspecs and reported paths do not depend on the current directory.
  const top = git(repo, ['rev-parse', '--show-toplevel']).trim();
  const pathspec = ['--', '.', ...excludeSpecs];
  const changedFiles = (from) =>
    parseNumstat(git(top, ['diff', '--numstat', '-z', ...DIFF_OPTIONS, `${from}...${head}`, ...pathspec]));
  const shas = {
    base: git(top, ['rev-parse', '--verify', `${base}^{commit}`]).trim(),
    head: git(top, ['rev-parse', '--verify', `${head}^{commit}`]).trim(),
  };
  shas.mergeBase = git(top, ['merge-base', base, head]).trim();
  const files = changedFiles(base);
  const diff = git(top, ['diff', ...DIFF_OPTIONS, `${base}...${head}`, ...pathspec]);
  // A delta packet is tiered on the full change so a small fix round cannot lower the reviewer's tier.
  const tierFiles = tierBase === undefined ? files : changedFiles(tierBase);
  const result = classify(tierFiles, { minTier });
  const tierSource =
    tierBase === undefined
      ? `computed from the diff in this packet (${base}...${head})`
      : `computed from the full change (${tierBase}...${head}); this packet's diff is the delta since ${base}`;

  const fileList = files.length
    ? files.map((file) =>
        file.added === null ? `- ${file.path} (binary)` : `- ${file.path} (+${file.added} -${file.deleted})`,
      )
    : ['- (no changed files)'];
  const sections = [
    '# Review packet',
    '',
    `- Base: ${shas.base}`,
    `- Head: ${shas.head}`,
    `- Merge base: ${shas.mergeBase}`,
    `- Excluded from the file list, line counts and diff: ${EXCLUDED_PATHS.join(', ')}`,
    '',
    `## Tier: ${result.tier}`,
    '',
    `Tier ${tierSource}.`,
    '',
    `Reviewer: ${REVIEWERS[result.tier]}. Changed lines: ${result.lines}. Code files: ${result.codeFiles}.`,
    '',
    ...result.reasons.map((reason) => `- ${reason}`),
    '',
    '## Acceptance criteria',
    '',
    acceptanceCriteria.trimEnd(),
    '',
  ];
  if (findings !== undefined) sections.push('## Open findings', '', findings.trimEnd(), '');
  sections.push('## Changed files', '', ...fileList, '', '## Diff', '', '```diff', diff.trimEnd(), '```', '');
  return { packet: sections.join('\n'), ...result, shas };
}

const USAGE =
  'Usage: node scripts/review-packet.mjs --base <ref> --head <ref> --ac-file <file> --out <file> ' +
  '[--min-tier T0|T1|T2|T3] [--tier-base <ref>] [--findings-file <file>] [--repo <dir>]';

export function parseArgs(argv) {
  const known = new Set(['base', 'head', 'ac-file', 'out', 'min-tier', 'tier-base', 'findings-file', 'repo']);
  const options = {};
  for (let i = 0; i < argv.length; i += 2) {
    const name = argv[i]?.startsWith('--') ? argv[i].slice(2) : undefined;
    if (!known.has(name) || argv[i + 1] === undefined) throw Error(`${USAGE}\nBad argument: ${argv[i]}`);
    options[name] = argv[i + 1];
  }
  for (const required of ['base', 'head', 'ac-file', 'out'])
    if (!options[required]) throw Error(`${USAGE}\nMissing --${required}`);
  return options;
}

export function run(argv, log = console.log) {
  const options = parseArgs(argv);
  const result = buildPacket({
    repo: options.repo ?? '.',
    base: options.base,
    head: options.head,
    acceptanceCriteria: readFileSync(options['ac-file'], 'utf8'),
    findings: options['findings-file'] && readFileSync(options['findings-file'], 'utf8'),
    tierBase: options['tier-base'],
    minTier: options['min-tier'],
  });
  writeFileSync(options.out, result.packet);
  log(`Packet: ${resolve(options.out)}`);
  log(`Tier: ${result.tier} (reviewer ${REVIEWERS[result.tier]})`);
  for (const reason of result.reasons) log(`- ${reason}`);
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    run(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
