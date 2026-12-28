#!/usr/bin/env node
// Geometric evidence only: this does not drive a player or prove completion.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFileSync, readdirSync } from 'node:fs';
import { basename, dirname } from 'node:path';

if (process.argv[2] === '--compare-journeys') {
  if (process.argv.length !== 5) throw Error('Usage: --compare-journeys <base-prefix> <candidate-prefix>');
  const read = (prefix) => {
    const rows = new Map();
    for (const file of readdirSync(dirname(prefix))) {
      if (!file.startsWith(`${basename(prefix)}-`) || !file.endsWith('.jsonl')) continue;
      for (const line of readFileSync(resolve(dirname(prefix), file), 'utf8')
        .split('\n')
        .filter((line) => line.trim())) {
        const row = JSON.parse(line);
        if (rows.has(row.publicLevel)) throw Error(`Duplicate public level ${row.publicLevel}`);
        rows.set(row.publicLevel, row);
      }
    }
    return rows;
  };
  const base = read(process.argv[3]),
    candidate = read(process.argv[4]);
  const summary = (rows) => ({
    measured: rows.size,
    completed: [...rows.values()].filter((row) => row.completed).length,
    fullDelivery: [...rows.values()].filter((row) => row.saved === row.animals).length,
  });
  const comparison = [...base.keys()]
    .filter((level) => candidate.has(level))
    .sort((a, b) => a - b)
    .map((level) => {
      const b = base.get(level),
        c = candidate.get(level);
      if ((b.playerPolicy ?? 'rearmost-v1') !== (c.playerPolicy ?? 'rearmost-v1'))
        throw Error(`Mismatched player policies at level ${level}`);
      if (b.seed !== c.seed || b.animals !== c.animals) throw Error(`Mismatched scenario at level ${level}`);
      return {
        level,
        total: b.animals,
        baseSaved: b.saved,
        candidateSaved: c.saved,
        baseCompleted: b.completed,
        candidateCompleted: c.completed,
        baseTime: b.time,
        candidateTime: c.time,
      };
    });
  console.log(JSON.stringify({ base: summary(base), candidate: summary(candidate), comparison }, null, 2));
  process.exit(0);
}

const [src = 'src', seeds = 'default'] = process.argv.slice(2);
if (process.argv.length > 4 || seeds.split(',').some((seed) => seed !== 'default' && !/^-?\d+$/.test(seed)))
  throw Error('Usage: check-livestock-clearance.mjs [srcDir] [comma-separated integer seeds or default]');
const root = pathToFileURL(resolve(src)).href;
const W = await import(`${root}/world/world.js`);
const { animalRadius } = await import(`${root}/simulation/animal-size.js`);
const report = {
  levels: 0,
  routeFailures: [],
  spawnFailures: [],
  areaFailures: [],
  packingFailures: [],
  maxAreaRatio: 0,
};

// A successful shelf arrangement is constructive capacity evidence. Failure is
// inconclusive: another arrangement may pack circles more efficiently.
function pack(level) {
  const shape = W.targetFootprint(level.target),
    placed = [];
  const radii = level.animals.map(animalRadius).sort((a, b) => b - a);
  let row = -shape.halfLength + 0.31,
    side = -shape.halfWidth + 0.31,
    height = 0;
  for (const radius of radii) {
    if (side + 2 * radius > shape.halfWidth - 0.31) {
      side = -shape.halfWidth + 0.31;
      row += height + 0.01;
      height = 0;
    }
    const point = W.targetWorldPoint(level.target, row + radius, side + radius);
    if (!W.containsTarget(level.target, point, radius) || !W.canOccupy(level, point.x, point.z, radius))
      return placed.length;
    if (placed.some((p) => W.distance(point, p) < radius + p.radius - 1e-8)) throw Error('invalid packing');
    placed.push({ ...point, radius });
    side += 2 * radius + 0.01;
    height = Math.max(height, 2 * radius);
  }
  return placed.length;
}

for (const seed of seeds.split(','))
  for (let index = 0; index < 100; index++) {
    const level = W.createLevel(index, seed === 'default' ? undefined : Number(seed));
    report.levels++;
    for (const gate of level.gates) gate.open = true;
    const radius = Math.max(...level.animals.map(animalRadius));
    for (const route of level.routes) {
      const body = { ...level.spawn };
      for (const point of route.points) {
        const clear = W.hasClearGroundPath(level, body, point, radius);
        W.moveBody(level, body, point.x - body.x, point.z - body.z, radius);
        if (!clear || W.distance(body, point) > 1e-6) {
          report.routeFailures.push({ level: index + 1, seed, route: route.id, radius, point });
          break;
        }
      }
    }
    for (const animal of level.animals) {
      if (
        !W.canOccupy(level, animal.x, animal.z, animalRadius(animal)) ||
        level.animals.some(
          (other) =>
            other.id > animal.id && W.distance(animal, other) + 1e-8 < animalRadius(animal) + animalRadius(other),
        )
      )
        report.spawnFailures.push({ level: index + 1, seed, id: animal.id });
    }
    const shape = W.targetFootprint(level.target),
      floor = 4 * shape.halfLength * shape.halfWidth;
    const area = level.animals.reduce((sum, animal) => sum + Math.PI * animalRadius(animal) ** 2, 0);
    report.maxAreaRatio = Math.max(report.maxAreaRatio, area / floor);
    if (area > floor) report.areaFailures.push({ level: index + 1, seed, area, floor });
    const packed = pack(level);
    if (packed < level.animals.length)
      report.packingFailures.push({ level: index + 1, seed, packed, total: level.animals.length });
  }
console.log(JSON.stringify(report, null, 2));
