#!/usr/bin/env node
import { readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function suiteFiles(directory = 'tests') {
  return readdirSync(directory)
    .filter((name) => name.endsWith('.test.js'))
    .sort()
    .map((name) => `${directory}/${name}`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length > 2) throw Error('Usage: node scripts/test-suite.mjs');
  const files = suiteFiles();
  if (!files.length) throw Error('No tests found');
  execFileSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
}
