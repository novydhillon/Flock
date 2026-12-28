// Saved-pen CPU/query measurement; fixture matches tests/helpers/delivered-pen.js.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const root = pathToFileURL(resolve(process.argv[2] || 'src')).href;
const W = await import(`${root}/world/world.js`),
  S = await import(`${root}/simulation/simulation.js`),
  R = await import(`${root}/simulation/saved-roaming.js`),
  A = await import(`${root}/simulation/animal-size.js`);
for (const index of [20, 99]) {
  const l = W.createLevel(index, 200),
    shape = W.targetFootprint(l.target);
  Object.assign(l.dog, W.targetWorldPoint(l.target, -shape.halfLength + 2, 0));
  let phase = 0;
  for (const a of l.animals) {
    Object.assign(a, W.targetWorldPoint(l.target, -shape.halfLength + A.animalRadius(a) + 0.02, 0), { vx: 0, vz: 0 });
    S.stepSimulation(l, l.dog, {}, 1 / 60);
    if (!a.saved) throw Error('Admission failed');
    for (let f = 0; f < 19; f++) R.roamSavedAnimals(l, 1 / 60, (phase += 1 / 60));
  }
  for (let f = 0; f < 75 * 60; f++) R.stepSavedRoaming(l, 1 / 60);
  const quarters = [0, 0, 0, 0];
  for (const a of l.animals)
    quarters[
      Math.min(
        3,
        Math.floor(((W.targetLocalPoint(l.target, a).forward + shape.halfLength) / (2 * shape.halfLength)) * 4),
      )
    ]++;
  let queries = 0;
  const obstacles = l.obstacles;
  Object.defineProperty(l, 'obstacles', {
    get() {
      queries++;
      return obstacles;
    },
  });
  const times = [],
    reads = [];
  let maximumOverlap = 0;
  for (let f = 0; f < 32 * 60; f++) {
    queries = 0;
    const t = performance.now();
    R.stepSavedRoaming(l, 1 / 60);
    times.push(performance.now() - t);
    reads.push(queries);
    for (const [i, a] of l.animals.entries()) {
      if (!W.containsTarget(l.target, a, A.animalRadius(a))) throw Error('Escape');
      for (const b of l.animals.slice(i + 1))
        maximumOverlap = Math.max(maximumOverlap, A.animalRadius(a) + A.animalRadius(b) - W.distance(a, b));
    }
  }
  times.sort((a, b) => a - b);
  const sorted = [...reads].sort((a, b) => a - b);
  console.log(
    JSON.stringify({
      level: index + 1,
      seed: 200,
      quarters,
      maximumOverlap,
      medianMs: times[times.length / 2],
      p95Ms: times[Math.floor(times.length * 0.95)],
      medianQueries: sorted[sorted.length / 2],
      meanQueries: reads.reduce((a, b) => a + b, 0) / reads.length,
    }),
  );
}
