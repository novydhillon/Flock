#!/usr/bin/env node
// Blocks local commits and pushes to the branches that change only through merged PRs (AGENTS.md, Git workflow).
// Run by the hooks in .githooks/. Works offline: epic branches are told apart from issue branches by EPIC_KEYS.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PROTECTED_BRANCHES = ['main', 'dev', 'gh-pages'];
// Jira keys of the FLOCK epics (FLOCK-1 ... FLOCK-8). Add a key here when a new epic is created.
export const EPIC_KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 67, 87, 88, 89];
export const BYPASS_VARIABLE = 'ALLOW_PROTECTED_BRANCH';

export function isEpicBranch(branch) {
  const match = /^FLOCK-(\d+)(?:-.*)?$/.exec(branch);
  return Boolean(match) && EPIC_KEYS.includes(Number(match[1]));
}

export function isProtectedBranch(branch) {
  return PROTECTED_BRANCHES.includes(branch) || isEpicBranch(branch);
}

/** Returns an error message when `action` ("commit" or "push") to `branch` must be refused, otherwise null. */
export function refusal(branch, action, env = process.env) {
  if (!branch || !isProtectedBranch(branch)) return null;
  if (env[BYPASS_VARIABLE] === branch) return null;
  return [
    `FLOCK: refusing to ${action} to protected branch "${branch}".`,
    '  main, dev, gh-pages and epic branches change only through merged pull requests.',
    '  Create an issue branch (FLOCK-<n>-<slug>) and open a PR instead.',
    `  The one direct push allowed is a clean merge of origin/dev into an epic branch:`,
    `  rerun it with ${BYPASS_VARIABLE}=${branch} set for that single command.`,
  ].join('\n');
}

/** Branch names a push would update, read from the pre-push stdin lines "<local ref> <local sha> <remote ref> <remote sha>". */
export function pushedBranches(stdin) {
  return stdin
    .split(/\r?\n/)
    .map((line) => line.trim().split(/\s+/)[2])
    .filter((ref) => ref?.startsWith('refs/heads/'))
    .map((ref) => ref.slice('refs/heads/'.length));
}

function currentBranch() {
  try {
    return execFileSync('git', ['symbolic-ref', '--short', '-q', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    return ''; // Detached HEAD: not on any branch.
  }
}

function main([action]) {
  const branches = action === 'push' ? pushedBranches(readFileSync(0, 'utf8')) : [currentBranch()];
  const messages = branches.map((branch) => refusal(branch, action)).filter(Boolean);
  if (messages.length) {
    console.error([...new Set(messages)].join('\n'));
    process.exit(1);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
