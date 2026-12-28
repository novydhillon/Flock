// Resize approved raster sources only. Run from the repository root.
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { closeChrome, findChrome, launchChrome } from './lib/chrome-session.mjs';

const sizes = [16, 32, 48, 96, 120, 152, 167, 180, 192, 512];
const sources = await Promise.all(
  ['pip-icon.png', 'pip-icon-maskable.png'].map(async (name) => ({
    name,
    data: (await readFile(`art/icon/${name}`)).toString('base64'),
  })),
);
// Keep the disposable browser profile in this worktree.
const profile = await mkdtemp(resolve('.pip-icon-chrome-'));
let session;
try {
  session = await launchChrome({ chrome: findChrome(), profile });
  await session.client.send('Browser.setDownloadBehavior', { behavior: 'deny' });
  const outputs = await session.client.evaluate(`(async () => {
    const outputs = [];
    for (const [index, source] of ${JSON.stringify(sources)}.entries()) {
      const image = new Image();
      image.src = 'data:image/png;base64,' + source.data;
      await image.decode();
      if (image.naturalWidth !== image.naturalHeight || image.naturalWidth < 512)
        throw new Error(source.name + ': expected square artwork at least 512px wide');
      for (const size of (index === 0 ? ${JSON.stringify(sizes)} : [512])) {
        let previous = image;
        let width = image.naturalWidth;
        // Halve progressively to preserve detail at favicon sizes; never crop or repaint.
        while (width > size) {
          width = Math.max(size, Math.floor(width / 2));
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = width;
          const context = canvas.getContext('2d');
          context.imageSmoothingEnabled = true;
          context.imageSmoothingQuality = 'high';
          context.drawImage(previous, 0, 0, width, width);
          previous = canvas;
        }
        if (previous === image) {
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = size;
          canvas.getContext('2d').drawImage(image, 0, 0);
          previous = canvas;
        }
        outputs.push({ name: index === 0 ? 'pip-' + size + '.png' : 'pip-maskable-512.png',
          data: previous.toDataURL('image/png').split(',')[1] });
      }
    }
    return outputs;
  })()`);
  await mkdir('public/icons', { recursive: true });
  for (const output of outputs) await writeFile(join('public/icons', output.name), Buffer.from(output.data, 'base64'));
  console.log(`Resized approved artwork into ${outputs.length} PNG icons.`);
} finally {
  await closeChrome(session || {});
  await rm(profile, { recursive: true, force: true });
}
