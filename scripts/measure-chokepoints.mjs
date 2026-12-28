#!/usr/bin/env node
// Measure herd behaviour at bridges, gates and the destination entrance.
// Usage: node scripts/measure-chokepoints.mjs [levels] [seeds] [srcDir] [tracePath] [playerPolicy] [maximumSeconds]
// Prints one JSON line per run. A scripted player herds the rearmost animal
// (the herding-journey policy, but an animal far off the trail ahead of the
// flock does not count as rearmost, and Pip keeps its target unless another is
// clearly further back) with route gates pre-opened. Counts are
// directional evidence for tuning, not human playtesting or device results.
import { appendFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [
  levelArg = '6,10,13,16,21,31,46,61,81',
  seedArg = 'default',
  srcArg = 'src',
  tracePath,
  playerPolicy = 'rearmost-v1',
  maximumSeconds = '600',
] = process.argv.slice(2);
if (!['rearmost-v1', 'rearmost-bark-v2'].includes(playerPolicy)) throw Error('Unknown player policy');
if (!(Number(maximumSeconds) > 0 && Number.isFinite(Number(maximumSeconds))))
  throw Error('maximumSeconds must be positive and finite');
if (tracePath) writeFileSync(tracePath, '');
const src = pathToFileURL(resolve(srcArg)).href;
const W = await import(`${src}/world/world.js`);
const { stepSimulation } = await import(`${src}/simulation/simulation.js`);
const { upgradeEffects } = await import(`${src}/progression/progression.js`);
const { animalRadius } = await import(`${src}/simulation/animal-size.js`);
const {
  createLevel,
  routeProgress,
  nextNavigationPoint,
  navigationTarget,
  destinationApproach,
  canOccupy,
  hasClearPlayerSignal,
  hasClearGroundPath,
  distance,
  targetFootprint,
} = W;
const unit = (x, z) => {
  const l = Math.hypot(x, z) || 1;
  return { x: x / l, z: z / l };
};
const yaw = (h) => ({ x: Math.sin(h), z: Math.cos(h) });
const DT = 0.05,
  SECONDS = Number(maximumSeconds),
  routeId = 'route-0',
  upgrades = { speed: 3, flock: 3, drone: 3 };

// The game's navigationTarget only rounds the nearest corners. On its own it leaves
// Pip pacing on the wrong bank of a stray, or pushing an animal into the same
// rocks forever. A player walks around, so plan the walk on a coarse grid of
// cells the moving body can stand in.
const CELL = 0.8,
  PIP_RADIUS = 0.62;
const walks = new WeakMap();
// World occupancy ignores moving actors. Reuse lattice-point checks between
// plans on the same geometry; this does not change the search order or policy.
const gridClearance = new WeakMap();
function walkingTarget(level, body, desired, radius) {
  if (hasClearGroundPath(level, body, desired, radius)) return desired;
  let walk = walks.get(body);
  if (!walk || walk.revision !== level.geometryRevision || distance(walk.goal, desired) > 2)
    walk = { revision: level.geometryRevision, goal: desired, path: planWalk(level, body, desired, radius) };
  walks.set(body, walk);
  for (let i = walk.path.length - 1; i >= 0; i--)
    if (distance(body, walk.path[i]) > 0.1 && hasClearGroundPath(level, body, walk.path[i], radius))
      return walk.path[i];
  walks.delete(body);
  return navigationTarget(level, body, desired, radius);
}
function planWalk(level, body, desired, radius) {
  const point = (i, j) => ({ x: i * CELL, z: j * CELL }),
    previous = new Map(),
    queue = [];
  const reach = (from, next, before) => {
    const k = `${next}`;
    let cache = gridClearance.get(level);
    if (!cache || cache.revision !== level.geometryRevision) {
      cache = { revision: level.geometryRevision, points: new Map(), edges: new Map() };
      gridClearance.set(level, cache);
    }
    const occupancyKey = `${radius}:${k}`;
    if (!cache.points.has(occupancyKey)) {
      if (cache.points.size >= 250000) cache.points.clear();
      const p = point(...next);
      cache.points.set(occupancyKey, canOccupy(level, p.x, p.z, radius));
    }
    if (!cache.points.get(occupancyKey)) return;
    if (previous.has(k)) return;
    const edgeKey = `${occupancyKey}:${from.x},${from.z}`;
    if (!cache.edges.has(edgeKey)) {
      if (cache.edges.size >= 500000) cache.edges.clear();
      cache.edges.set(edgeKey, hasClearGroundPath(level, from, point(...next), radius));
    }
    if (!cache.edges.get(edgeKey)) return;
    previous.set(k, before);
    queue.push(next);
  };
  const around = (i, j, from, before) => {
    for (const di of [0, -1, 1]) for (const dj of [0, -1, 1]) reach(from, [i + di, j + dj], before);
  };
  around(Math.round(body.x / CELL), Math.round(body.z / CELL), body, null);
  // Breadth first from the body; the queue grows while it is walked. A spot too
  // tight for the grid still gets a walk to the nearest cell the body can reach.
  let end = null,
    gap = Infinity;
  for (const at of queue) {
    const left = distance(point(...at), desired);
    if (left < gap) [end, gap] = [at, left];
    if (gap < CELL) break;
    around(...at, point(...at), at);
  }
  const path = [];
  for (let node = end; node; node = previous.get(`${node}`)) path.push(point(...node));
  return path.reverse();
}

// Pip circles the destination rather than pushing through its walls.
function aroundDestination(level, desired) {
  const t = level.target,
    extent = t.radius + 1.4,
    f = yaw(t.heading),
    outside = extent + 2;
  const point = (u, v) => ({ x: t.x + u * f.x + v * f.z, z: t.z + u * f.z - v * f.x });
  const nodes = [
    level.dog,
    desired,
    ...[
      [-outside, -outside],
      [-outside, outside],
      [outside, -outside],
      [outside, outside],
      [-outside, 0],
      [-extent + 2, 0],
      [0, 0],
    ].map(([u, v]) => point(u, v)),
  ];
  const costs = nodes.map(() => Infinity),
    previous = [],
    visited = new Set();
  costs[0] = 0;
  for (let step = 0; step < nodes.length; step++) {
    let near = -1;
    for (let i = 0; i < nodes.length; i++) if (!visited.has(i) && (near < 0 || costs[i] < costs[near])) near = i;
    if (near < 0 || !Number.isFinite(costs[near]) || near === 1) break;
    visited.add(near);
    for (let i = 0; i < nodes.length; i++) {
      if (visited.has(i) || !hasClearGroundPath(level, nodes[near], nodes[i], 0.62)) continue;
      const cost = costs[near] + distance(nodes[near], nodes[i]);
      if (cost < costs[i]) {
        costs[i] = cost;
        previous[i] = near;
      }
    }
  }
  if (!Number.isFinite(costs[1])) return walkingTarget(level, level.dog, desired, PIP_RADIUS);
  let first = 1;
  while (previous[first] !== 0 && previous[first] !== undefined) first = previous[first];
  return nodes[first];
}

function measure(index, seed) {
  const level = createLevel(index, seed),
    route = level.routes.find((r) => r.id === routeId);
  const speed = 7.8 + upgradeEffects(upgrades, index + 1).speedBoost;
  const onRoute = (o) => route.points.some((p) => Math.hypot(p.x - o.x, p.z - o.z) < o.width);
  for (const g of level.gates)
    if (g.operable && !g.open && onRoute(g)) {
      g.open = true;
      level.geometryRevision = (level.geometryRevision || 0) + 1;
    }
  const shape = targetFootprint(level.target);
  const chokes = [
    ...level.rivers
      .flatMap((r) => r.bridges)
      .map((b) => ({ kind: 'bridge', x: b.x, z: b.z, f: yaw(b.heading), width: b.width, half: b.length / 2 })),
    ...level.gates.map((g) => ({ kind: 'gate', x: g.x, z: g.z, f: yaw(g.heading), width: g.width, half: 0.2 })),
    {
      kind: 'entrance',
      x: shape.entrance.x,
      z: shape.entrance.z,
      f: yaw(level.target.heading),
      width: shape.openingWidth,
      half: 0.2,
    },
  ]
    .filter(onRoute)
    .map((c) => ({ ...c, stall: 0, flips: 0, side: new Map(), dir: new Map() }));
  let desired,
    targetId = null,
    selection;
  for (let frame = 0; frame < SECONDS / DT && !level.completed; frame++) {
    if (frame % 6 === 0) {
      const rank = (x) => x.info.progress - Math.min(x.info.distance, 6);
      const ranked = level.animals
        .filter((a) => !a.saved)
        .map((animal) => ({ animal, info: routeProgress(level, animal, routeId) }))
        .sort((a, b) => rank(a) - rank(b));
      // Keep chasing the current target unless another is clearly further back,
      // so Pip does not dither between two similar stragglers.
      const current = ranked.find((x) => x.animal.id === targetId);
      const { animal, info } = current && rank(current) - rank(ranked[0]) < 3 ? current : ranked[0];
      targetId = animal.id;
      const nearDestination = info.progress > info.length - 20,
        radius = animalRadius(animal);
      const next = nearDestination ? destinationApproach(level, animal) : nextNavigationPoint(level, animal, routeId);
      const aim = walkingTarget(level, animal, next, radius);
      selection = { id: animal.id, animal: { x: animal.x, z: animal.z }, info, next, aim, nearDestination, radius };
      const forward = unit(aim.x - animal.x, aim.z - animal.z);
      desired = { x: animal.x - forward.x * 3.3, z: animal.z - forward.z * 3.3 };
      if (!canOccupy(level, desired.x, desired.z, 0.62) || !hasClearPlayerSignal(level, animal, desired)) {
        search: for (const angle of [
          0,
          Math.PI / 6,
          -Math.PI / 6,
          Math.PI / 3,
          -Math.PI / 3,
          Math.PI / 2,
          -Math.PI / 2,
        ]) {
          const d = {
            x: forward.x * Math.cos(angle) - forward.z * Math.sin(angle),
            z: forward.x * Math.sin(angle) + forward.z * Math.cos(angle),
          };
          for (const o of [2, 1, 0.5, 0.15]) {
            const c = { x: animal.x - d.x * o, z: animal.z - d.z * o };
            if (canOccupy(level, c.x, c.z, 0.62) && hasClearPlayerSignal(level, animal, c)) {
              desired = c;
              break search;
            }
          }
        }
      }
      if (distance(animal, level.target) < level.target.radius - radius * 0.5)
        desired = { x: level.target.x, z: level.target.z };
      desired = nearDestination
        ? aroundDestination(level, desired)
        : walkingTarget(level, level.dog, desired, PIP_RADIUS);
    }
    if (tracePath && frame % 600 === 0)
      appendFileSync(
        tracePath,
        JSON.stringify({
          publicLevel: index + 1,
          seed: level.seed,
          time: level.time || 0,
          saved: level.animals.filter((a) => a.saved).length,
          dog: level.dog,
          desired,
          selection,
          gates: level.gates,
        }) + '\n',
      );
    const x = desired.x - level.dog.x,
      z = desired.z - level.dog.z,
      div = Math.max(speed * 0.1 > 1 ? 1.3 : 1, Math.hypot(x, z));
    // The fixed rear-most policy can circulate stragglers along a bank without
    // enough forward drive. The opt-in policy uses cooldown-spaced bark input; neither
    // geometry nor animal state is edited to help the controller.
    stepSimulation(
      level,
      level.dog,
      { x: x / div, z: z / div, bark: playerPolicy === 'rearmost-bark-v2' && frame % 120 < 13 },
      DT,
      upgrades,
    );
    for (const c of chokes)
      for (const a of level.animals) {
        if (a.saved) continue;
        const s = (a.x - c.x) * c.f.x + (a.z - c.z) * c.f.z,
          l = (a.x - c.x) * c.f.z - (a.z - c.z) * c.f.x;
        if (Math.abs(s) >= c.half + 7 || Math.abs(l) >= c.width / 2 + 4) continue;
        const v = a.vx * c.f.x + a.vz * c.f.z;
        if (a.alert > 0.03 && Math.hypot(a.vx, a.vz) < 0.3) c.stall += DT;
        if (Math.abs(v) > 0.35) {
          const d = Math.sign(v),
            p = c.dir.get(a.id);
          if (p && p !== d) c.flips++;
          c.dir.set(a.id, d);
        }
      }
  }
  if (tracePath) writeFileSync(tracePath + '.state.json', JSON.stringify(level));
  const n = level.animals.length;
  return {
    playerPolicy,
    publicLevel: index + 1,
    seed: level.seed,
    animals: n,
    cows: level.animals.filter((a) => a.type === 'cow').length,
    completed: !!level.completed,
    time: +level.time.toFixed(1),
    saved: level.animals.filter((a) => a.saved).length,
    chokes: chokes.map((c) => ({
      kind: c.kind,
      width: +c.width.toFixed(2),
      reversalsPerAnimal: +(c.flips / n).toFixed(2),
      stallSecondsPerAnimal: +(c.stall / n).toFixed(2),
    })),
  };
}

for (const publicLevel of levelArg.split(',').map(Number))
  for (const seed of seedArg.split(',')) {
    console.log(JSON.stringify(measure(publicLevel - 1, seed === 'default' ? undefined : Number(seed))));
  }
