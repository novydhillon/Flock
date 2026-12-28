import test from 'node:test';
import assert from 'node:assert/strict';
import { createLevel, moveBody, hasClearGroundPath, distance, containsTarget } from '../src/world/world.js';
import { animalRadius } from '../src/simulation/animal-size.js';
import { stepSimulation } from '../src/simulation/simulation.js';

// Controlled reachability probe, not a herding policy: integrate actual bodies
// through the route, then exercise attended admission in the real simulation.
for (const index of [74, 89])
  test(`level ${index + 1}: every generated animal can physically reach and enter the destination`, () => {
    const level = createLevel(index),
      route = level.routes[0];
    for (const g of level.gates) if (g.operable && route.points.some((p) => distance(p, g) < g.width)) g.open = true;
    const walk = (body, points, radius) => {
      for (const p of points) {
        assert.ok(
          hasClearGroundPath(level, body, p, radius),
          `blocked route leg ${JSON.stringify({ body: { x: body.x, z: body.z }, p, radius })}`,
        );
        while (distance(body, p) > 1e-6) {
          const d = distance(body, p),
            travel = Math.min(d, 0.1);
          const before = { x: body.x, z: body.z };
          moveBody(level, body, ((p.x - body.x) / d) * travel, ((p.z - body.z) / d) * travel, radius);
          assert.ok(distance(body, before) > 1e-8, 'body actually advances');
        }
      }
    };
    walk(level.dog, [level.spawn, ...route.points], 0.62);
    for (const animal of level.animals) {
      walk(animal, [level.spawn, ...route.points], animalRadius(animal));
      assert.ok(containsTarget(level.target, animal, animalRadius(animal)));
      stepSimulation(level, level.dog, {}, 1 / 60);
      assert.ok(animal.saved, `admission failed for ${animal.id}`);
    }
    assert.equal(level.result.saved, 65);
    assert.equal(level.result.reason, 'all-arrived');
  });
