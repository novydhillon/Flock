#!/usr/bin/env node
// Points this clone at the checked-in hooks in .githooks/ (run by `npm run prepare`, so `npm ci` installs them).
// Always exits 0: outside a git checkout, in CI or next to a hook setup you already have, it skips quietly.
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HOOKS_PATH = '.githooks';

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

function configuredHooksPath(run) {
  try {
    return run(['config', '--local', '--get', 'core.hooksPath']);
  } catch (error) {
    if (error.status === 1) return ''; // `git config --get` exits 1 when the key is unset.
    throw error;
  }
}

/** Returns what happened: "installed", "already installed" or "skipped: <reason>". */
export function installHooks(env = process.env, run = git) {
  if (env.CI) return 'skipped: CI environment';
  try {
    // Only the repository root owns the hooks; a project nested in another repository must not change that one.
    if (run(['rev-parse', '--show-prefix']) !== '') return 'skipped: not the repository root';
    const current = configuredHooksPath(run);
    if (current === HOOKS_PATH) return 'already installed';
    if (current) return `skipped: core.hooksPath is already ${current}`;
    run(['config', '--local', 'core.hooksPath', HOOKS_PATH]);
    return 'installed';
  } catch {
    return 'skipped: not a git checkout';
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`git hooks: ${installHooks()}`);
}
