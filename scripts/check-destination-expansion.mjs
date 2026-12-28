// Compare destination anchoring and play-area geometry with an authorized local source tree.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [baseSrc, seeds = 'default,1,200,999'] = process.argv.slice(2);
if (!baseSrc || seeds.split(',').some((s) => s !== 'default' && !/^-?\d+$/.test(s)))
  throw Error('Usage: node scripts/check-destination-expansion.mjs <base-src> [seeds]');
const W = await import('../src/world/world.js');
const B = await import(`${pathToFileURL(resolve(baseSrc)).href}/world/world.js`);
const rows = [],
  failures = [];
for (const seed of seeds.split(','))
  for (let index = 0; index < 100; index++) {
    const value = seed === 'default' ? undefined : Number(seed);
    const before = B.createLevel(index, value),
      after = W.createLevel(index, value);
    const oldShape = B.targetFootprint(before.target),
      shape = W.targetFootprint(after.target);
    if (W.distance(oldShape.entrance, shape.entrance) > 1e-6) failures.push({ level: index + 1, seed, kind: 'front' });
    for (const field of ['routes', 'roads', 'rivers', 'gates', 'spawn', 'dog'])
      if (JSON.stringify(before[field]) !== JSON.stringify(after[field]))
        failures.push({ level: index + 1, seed, kind: field });
    const keys = new Set(after.obstacles.map((o) => JSON.stringify(o)));
    const oldKeys = new Set(before.obstacles.map((o) => JSON.stringify(o)));
    const removed = before.obstacles.filter((o) => !keys.has(JSON.stringify(o)));
    const added = after.obstacles.filter((o) => !oldKeys.has(JSON.stringify(o)));
    if (added.length) failures.push({ level: index + 1, seed, kind: 'added-obstacles', count: added.length });
    for (const o of removed) {
      const p = W.targetLocalPoint(after.target, o),
        margin = shape.halfLength + 4 + o.radius;
      if (Math.abs(p.forward) >= margin || Math.abs(p.lateral) >= margin)
        failures.push({ level: index + 1, seed, kind: 'unrelated-obstacle' });
    }
    for (const u of [-1, 0, 1])
      for (const v of [-1, 0, 1]) {
        const p = W.targetWorldPoint(after.target, u * (shape.halfLength + 4), v * (shape.halfWidth + 4));
        if (!W.canOccupy(after, p.x, p.z, 0.01)) failures.push({ level: index + 1, seed, kind: 'apron', u, v });
      }
    const dimensions = (b) => ({ width: b.maxX - b.minX, depth: b.maxZ - b.minZ });
    const old = dimensions(before.bounds),
      current = dimensions(after.bounds);
    rows.push({
      level: index + 1,
      seed,
      old,
      current,
      widthChange: current.width - old.width,
      depthChange: current.depth - old.depth,
      removed,
    });
  }
console.log(JSON.stringify({ levels: rows.length, failures, rows }, null, 2));
if (failures.length) process.exitCode = 1;
