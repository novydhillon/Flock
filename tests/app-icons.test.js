import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const root = new URL('../', import.meta.url);
const publicRoot = fileURLToPath(new URL('public/', root));
const manifest = JSON.parse(await readFile(new URL('public/site.webmanifest', root), 'utf8'));

async function checkIcon(directory, src, sizes) {
  const path = resolve(directory, src.split('?')[0]);
  let png;
  try {
    png = await readFile(path);
  } catch (error) {
    throw new Error(`Missing icon: ${src}`, { cause: error });
  }
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${src}: expected PNG`);
  assert.equal(png.toString('ascii', 12, 16), 'IHDR', `${src}: missing PNG dimensions`);
  const actual = `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
  assert.ok(sizes.split(/\s+/).includes(actual), `${src}: declared ${sizes}, actual ${actual}`);
}

test('every HTML and manifest icon exists with its declared PNG dimensions', async () => {
  const dom = new JSDOM(await readFile(new URL('index.html', root), 'utf8'));
  try {
    const links = [...dom.window.document.querySelectorAll('link')].filter((link) =>
      ['icon', 'apple-touch-icon'].some((rel) => link.relList.contains(rel)),
    );
    assert.ok(links.length > 0);
    assert.ok(manifest.icons.length > 0);
    for (const link of links) await checkIcon(publicRoot, link.getAttribute('href'), link.getAttribute('sizes') || '');
    for (const icon of manifest.icons) await checkIcon(publicRoot, icon.src, icon.sizes);
  } finally {
    dom.window.close();
  }
});

test('manifest includes a maskable icon', () => {
  assert.ok(
    manifest.icons.some((icon) => icon.purpose?.split(/\s+/).includes('maskable')),
    'Missing maskable icon',
  );
});

test('missing and wrong-sized icons are reported, including query strings', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'flock-icon-test-'));
  try {
    await assert.rejects(checkIcon(directory, 'missing.png?v=4', '32x32'), /Missing icon: missing.png/);
    await copyFile(join(publicRoot, 'icons/pip-16.png'), join(directory, 'icon.png'));
    await checkIcon(directory, 'icon.png?v=4', '16x16');
    await assert.rejects(checkIcon(directory, 'icon.png?v=4', '32x32'), /declared 32x32, actual 16x16/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
