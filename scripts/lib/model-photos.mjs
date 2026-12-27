// Shared by the turnaround tools: checks their common options and photographs models in one Chrome
// page through a stage module, which draws with the game's own renderer.
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeChrome, closeProcess, findChrome, launchChrome, startVite } from './chrome-session.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

export function choose(list, allowed, name) {
  const chosen = list.split(',').filter(Boolean);
  const unknown = chosen.filter((item) => !allowed.includes(item));
  if (!chosen.length || unknown.length) throw Error(`Unknown ${name} "${unknown}"; choose from ${allowed.join(', ')}`);
  return chosen;
}

export function pictureOptions(values) {
  if (!values.out) throw Error('--out is required');
  const out = resolve(values.out);
  if (out === root || out.startsWith(root + sep)) throw Error('--out must be outside the repository');
  const size = Number(values.size);
  if (!Number.isInteger(size) || size < 64 || size > 2048) throw Error('--size must be 64 to 2048');
  return { out, size, forceWebGL: values.webgl, url: values.url, chrome: values.chrome };
}

/** Writes one PNG per shot. `stage` is a module in this folder with `openStage` and the function named by `draw`. */
export async function takePhotos({ out, forceWebGL, url, chrome, stage, draw, shots }) {
  const profile = await mkdtemp(join(tmpdir(), 'flock-photos-'));
  let server;
  let session;
  try {
    const browser = findChrome(chrome);
    server = url ? { url } : await startVite(root);
    session = await launchChrome({ chrome: browser, profile });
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
    await client.send('Page.navigate', { url: `${server.url}/scripts/lib/model-stage.html` });
    await loaded;
    const backend = await client.evaluate(
      `window.stage = import('/scripts/lib/${stage}'), stage.then((m) => m.openStage({ forceWebGL: ${forceWebGL} }))`,
    );
    console.log(`Backend: ${backend}`);
    await mkdir(out, { recursive: true });
    for (const { name, request } of shots) {
      const picture = await client.evaluate(`stage.then((m) => m.${draw}(${JSON.stringify(request)}))`);
      const file = join(out, `${name}.png`);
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
