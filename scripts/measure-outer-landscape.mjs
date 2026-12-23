import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { createLevel, groundHeight, terrainHeight } from '../src/world/world.js';
import { meadowGeometry } from '../src/rendering/terrain-view.js';
import { OUTER, outerScenerySites } from '../src/world/outer-landscape.js';

const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = option('--base', 'HEAD');
const levels = option('--levels', '1,20,50,100').split(',').map(Number);
if (levels.some((n) => !Number.isInteger(n) || n < 1 || n > 100)) throw Error('Levels must be integers 1–100');
async function previous(path) {
  let source = execFileSync('git', ['show', `${base}:${path}`], { encoding: 'utf8' });
  source = source.replaceAll('terrainAsset.exteriorSpacing', '2.4').replaceAll('terrainAsset.apronSize', '90');
  source = source.replace(
    /from (['"])([^'"]+)\1/g,
    (_, quote, spec) =>
      `from ${quote}${spec.startsWith('.') ? new URL(spec, pathToFileURL(resolve(path))).href : import.meta.resolve(spec)}${quote}`,
  );
  return import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
}
const oldWorld = await previous('src/world/world.js');
for (let index = 0; index < 100; index++) {
  const old = oldWorld.createLevel(index),
    current = createLevel(index);
  delete old.sceneryHills;
  assert.deepEqual(current, old);
  for (let j = 0; j < 121; j++) {
    const b = current.bounds,
      x = b.minX + ((b.maxX - b.minX) * (j % 11)) / 10,
      z = b.minZ + ((b.maxZ - b.minZ) * Math.floor(j / 11)) / 10;
    assert.equal(groundHeight(current, x, z), oldWorld.groundHeight(old, x, z));
    assert.equal(terrainHeight(current, x, z), oldWorld.terrainHeight(old, x, z));
  }
}
const oldView = await previous('src/rendering/terrain-view.js');
console.log(JSON.stringify({ base, identicalLevels: 100, identicalSupportPairs: 12100 }));
for (const publicLevel of levels) {
  const times = [[], []],
    triangles = [];
  for (let pass = 0; pass < 4; pass++)
    for (let variant = 0; variant < 2; variant++) {
      const level = createLevel(publicLevel - 1),
        b = level.bounds,
        apron = variant ? OUTER.apronSize : 90;
      const start = performance.now();
      const g = (variant ? meadowGeometry : oldView.meadowGeometry)(
        level,
        b.maxX - b.minX + apron,
        b.maxZ - b.minZ + apron,
        (b.minX + b.maxX) / 2,
        (b.minZ + b.maxZ) / 2,
      );
      times[variant].push(performance.now() - start);
      triangles[variant] = (g.index?.count ?? g.attributes.position.count) / 3;
      g.dispose();
    }
  const ms = times.map((a) => a.slice(1).sort((a, b) => a - b)[1]);
  const level = createLevel(publicLevel - 1);
  let sites,
    start = performance.now();
  for (let i = 0; i < 10; i++) sites = outerScenerySites(level);
  console.log(
    JSON.stringify({
      publicLevel,
      oldMs: ms[0],
      newMs: ms[1],
      ratio: ms[1] / ms[0],
      triangles,
      outerPlacementMs: (performance.now() - start) / 10,
      sites: sites.length,
    }),
  );
}
