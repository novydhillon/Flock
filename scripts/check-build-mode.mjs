#!/usr/bin/env node
// Inspect real compiled artifacts; development tooling must not ship in release.
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { BUILD_MODES } from './deployment-targets.cjs';
const [mode, directory = 'dist'] = process.argv.slice(2);
if (!BUILD_MODES.includes(mode))
  throw Error('Usage: node scripts/check-build-mode.mjs release|development [build-directory]');
const root = resolve(directory),
  files = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else files.push(path);
  }
}
walk(root);
const text = files
  .filter((p) => /\.(js|html|css)$/.test(p))
  .map((p) => readFileSync(p, 'utf8'))
  .join('\n');
const qaFiles = files.filter((p) => /[\\/]qa-[^\\/]+\.(?:js|css)$/.test(p));
const signatures = [
  'qa-toggle',
  'qa-panel',
  'flock-qa-scenario-v1',
  'Development QA',
  'qa-wander-debug',
  'qa-wander-countdown',
  'qa-unlock-kennel',
  'flockFrameProfile',
  'qa-frame-timing',
  // The WebGPU renderer is development-only until FLOCK-105 makes it the default; remove these then.
  'renderer-switch',
  'WebGPURenderer',
];
if (
  mode === 'release' &&
  (qaFiles.length ||
    files.some((p) => /frame-profile|renderer-switch/.test(p)) ||
    text.includes('frame-profile') ||
    signatures.some((s) => text.includes(s)))
)
  throw Error('Release artifact contains development QA code or assets.');
if (
  mode === 'development' &&
  (!qaFiles.some((p) => p.endsWith('.js')) ||
    !qaFiles.some((p) => p.endsWith('.css')) ||
    !signatures.every((s) => text.includes(s)))
)
  throw Error('Development artifact is missing QA code or assets.');
console.log(`Verified ${mode} artifact: ${files.length} files; ${qaFiles.length} QA assets.`);
