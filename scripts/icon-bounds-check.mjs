#!/usr/bin/env node
// Renders every icon from src/ui/icons.js in Chrome and checks that its artwork, plus half the 2-unit stroke,
// stays inside the 24-unit viewBox, so no stroke or round cap is clipped. See scripts/README.md ("Icon bounds check").
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { closeChrome, findChrome, launchChrome } from './lib/chrome-session.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const GRID = 24;
// Half the stroke width: the outline reaches this far past the geometry.
export const STROKE_MARGIN = 1;
export const TOLERANCE = 0.01;

/** The sides on which `box` (an SVG getBBox result) plus the stroke leaves the grid, with how far. */
export function overflows(box, { grid = GRID, margin = STROKE_MARGIN, tolerance = TOLERANCE } = {}) {
  const sides = {
    left: -(box.x - margin),
    top: -(box.y - margin),
    right: box.x + box.width + margin - grid,
    bottom: box.y + box.height + margin - grid,
  };
  return Object.entries(sides)
    .filter(([, amount]) => amount > tolerance)
    .map(([side, amount]) => ({ side, amount: Math.round(amount * 100) / 100 }));
}

export async function measureAll(markups, chrome) {
  const profile = await mkdtemp(join(tmpdir(), 'flock-icon-bounds-'));
  let session;
  try {
    session = await launchChrome({ chrome: findChrome(chrome), profile });
    const { client } = session;
    await client.send('Browser.setDownloadBehavior', { behavior: 'deny' });
    await client.send('Runtime.enable');
    return await client.evaluate(`(() => {
      const host = document.body.appendChild(document.createElement('div'));
      host.style.fontSize = '240px';
      return Object.entries(${JSON.stringify(markups)}).map(([name, markup]) => {
        host.innerHTML = markup;
        const { x, y, width, height } = host.querySelector('svg').getBBox();
        return { name, box: { x, y, width, height } };
      });
    })()`);
  } finally {
    await closeChrome(session ?? {});
    await rm(profile, { recursive: true, force: true, maxRetries: 3 }).catch(() => {});
  }
}

async function main(argv) {
  const index = argv.indexOf('--chrome');
  if (argv.includes('--help') || (index >= 0 && !argv[index + 1])) {
    console.log('Usage: node scripts/icon-bounds-check.mjs [--chrome PATH]');
    return argv.includes('--help') ? 0 : 2;
  }
  const { ICON_NAMES, iconMarkup } = await import(pathToFileURL(join(root, 'src/ui/icons.js')).href);
  const markups = Object.fromEntries(ICON_NAMES.map((name) => [name, iconMarkup(name)]));
  const measured = await measureAll(markups, index >= 0 ? argv[index + 1] : undefined);
  const failures = measured
    .map(({ name, box }) => ({ name, box, over: overflows(box) }))
    .filter(({ over }) => over.length);
  for (const { name, over } of failures)
    console.log(`${name}: ${over.map(({ side, amount }) => `${amount} past the ${side} edge`).join(', ')}`);
  console.log(`${measured.length} icons measured; ${failures.length} outside the ${GRID}-unit grid once stroked.`);
  return failures.length ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (error) => {
      console.error(error.message);
      process.exit(2);
    },
  );
}
