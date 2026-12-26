#!/usr/bin/env node
// Photographs dog models in Chrome through the game's own renderer, shaders and pose code,
// to compare with a turnaround sheet and to look for skinning tears. See scripts/README.md.
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { closeChrome, closeProcess, findChrome, launchChrome, startVite } from './lib/chrome-session.mjs';
import { POSES, SHEET_VIEWS, VIEWS } from './lib/dog-views.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const USAGE = `Usage: node scripts/dog-turnaround.mjs --out DIR [options]
  --out DIR          folder outside the repository for the PNG files
  --dogs LIST        kennel ids (default pip,buddy)
  --variants LIST    preview,gameplay (default both)
  --views LIST       ${Object.keys(VIEWS).join(',')} (default the six sheet views)
  --poses LIST       ${Object.keys(POSES).join(',')} (default stand)
  --coat ID          an alternate coat from src/assets/actors/dog-rig.json
  --size PX          picture height (default 700)
  --webgl            use the WebGL 2 backend
  --url URL          a running development server (default: start local Vite)
  --chrome PATH      Chrome to use`;

function choose(list, allowed, name) {
  const chosen = list.split(',').filter(Boolean);
  const unknown = chosen.filter((item) => !allowed.includes(item));
  if (!chosen.length || unknown.length) throw Error(`Unknown ${name} "${unknown}"; choose from ${allowed.join(', ')}`);
  return chosen;
}

export function readOptions(argv) {
  const { values } = parseArgs({
    args: argv,
    options: {
      out: { type: 'string' },
      dogs: { type: 'string', default: 'pip,buddy' },
      variants: { type: 'string', default: 'preview,gameplay' },
      views: { type: 'string', default: SHEET_VIEWS.join(',') },
      poses: { type: 'string', default: 'stand' },
      coat: { type: 'string' },
      size: { type: 'string', default: '700' },
      webgl: { type: 'boolean', default: false },
      url: { type: 'string' },
      chrome: { type: 'string' },
      help: { type: 'boolean', default: false },
    },
  });
  if (values.help) return { help: true };
  if (!values.out) throw Error('--out is required');
  const out = resolve(values.out);
  if (out === root || out.startsWith(root + sep)) throw Error('--out must be outside the repository');
  const size = Number(values.size);
  if (!Number.isInteger(size) || size < 64 || size > 2048) throw Error('--size must be 64 to 2048');
  return {
    out,
    size,
    dogs: values.dogs.split(',').filter(Boolean),
    variants: choose(values.variants, ['preview', 'gameplay'], 'variant'),
    views: choose(values.views, Object.keys(VIEWS), 'view'),
    poses: choose(values.poses, Object.keys(POSES), 'pose'),
    coat: values.coat,
    forceWebGL: values.webgl,
    url: values.url,
    chrome: values.chrome,
  };
}

async function photograph(options) {
  const profile = await mkdtemp(join(tmpdir(), 'flock-dogs-'));
  let server;
  let session;
  try {
    const chrome = findChrome(options.chrome);
    server = options.url ? { url: options.url } : await startVite(root);
    session = await launchChrome({ chrome, profile });
    const { client } = session;
    await client.send('Browser.setDownloadBehavior', { behavior: 'deny' });
    await client.send('Runtime.enable');
    await client.send('Page.enable');
    const loaded = new Promise((done) =>
      client.ws.addEventListener('message', ({ data }) => {
        if (JSON.parse(data).method === 'Page.loadEventFired') done();
      }),
    );
    // Any small page on the development server gives module imports the right origin.
    await client.send('Page.navigate', { url: `${server.url}/scripts/lib/dog-stage.html` });
    await loaded;
    const backend = await client.evaluate(
      `window.stage = import('/scripts/lib/dog-stage.js'), stage.then((m) => m.openStage({ forceWebGL: ${options.forceWebGL} }))`,
    );
    console.log(`Backend: ${backend}`);
    await mkdir(options.out, { recursive: true });
    for (const dog of options.dogs)
      for (const variant of options.variants)
        for (const pose of options.poses)
          for (const view of options.views) {
            const request = JSON.stringify({ dog, variant, view, pose, coat: options.coat, size: options.size });
            const picture = await client.evaluate(`stage.then((m) => m.drawDog(${request}))`);
            const file = join(options.out, [dog, variant, pose, view, options.coat].filter(Boolean).join('-') + '.png');
            await writeFile(file, Buffer.from(picture.split(',')[1], 'base64'));
            console.log(file);
          }
    if (client.pageErrors.length) throw Error(`The page reported errors:\n${client.pageErrors.join('\n')}`);
  } finally {
    await closeChrome(session ?? {});
    await closeProcess(server?.process);
    await rm(profile, { recursive: true, force: true, maxRetries: 3 }).catch(() => {});
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const options = readOptions(process.argv.slice(2));
    if (options.help) console.log(USAGE);
    else await photograph(options);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
