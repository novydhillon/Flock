import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createLevel,
  distance,
  segmentDistance,
  hasClearGroundPath,
  canOccupy,
  targetFootprint,
  targetLocalPoint,
  targetWorldPoint,
  containsTarget,
} from '../src/world/world.js';

const directions = [200, 201, 202, 203];

function stripInsideDeck(river, bridge) {
  const f = { x: Math.sin(bridge.heading), z: Math.cos(bridge.heading) };
  const local = (p) => ({
    u: (p.x - bridge.x) * f.x + (p.z - bridge.z) * f.z,
    v: (p.x - bridge.x) * f.z - (p.z - bridge.z) * f.x,
  });
  const clip = (polygon, sign) => {
    const limit = (bridge.width / 2) * sign,
      result = [];
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i],
        b = polygon[(i + 1) % polygon.length],
        insideA = sign * a.v <= bridge.width / 2,
        insideB = sign * b.v <= bridge.width / 2;
      if (insideA) result.push(a);
      if (insideA !== insideB) {
        const t = (limit - a.v) / (b.v - a.v);
        result.push({ u: a.u + (b.u - a.u) * t, v: limit });
      }
    }
    return result;
  };
  let maximumAlong = 0,
    previousEnd;
  for (let i = 1; i < river.points.length; i++) {
    const a = river.points[i - 1],
      b = river.points[i],
      dx = b.x - a.x,
      dz = b.z - a.z,
      length = Math.hypot(dx, dz),
      nx = ((dz / length) * river.width) / 2,
      nz = ((-dx / length) * river.width) / 2;
    const start = [
        { x: a.x + nx, z: a.z + nz },
        { x: a.x - nx, z: a.z - nz },
      ],
      end = [
        { x: b.x + nx, z: b.z + nz },
        { x: b.x - nx, z: b.z - nz },
      ];
    // Match the renderer's segment quads and the two center fans at bevel joins.
    const pieces = [[start[0], end[0], end[1], start[1]]];
    if (previousEnd) pieces.push([a, previousEnd[0], start[0]], [a, previousEnd[1], start[1]]);
    previousEnd = end;
    for (const piece of pieces) {
      const polygon = clip(clip(piece.map(local), 1), -1);
      if (polygon.length) maximumAlong = Math.max(maximumAlong, ...polygon.map((p) => Math.abs(p.u)));
    }
  }
  return maximumAlong;
}

test('every crossing is perpendicular to its sampled river and its straight road approaches share the deck axis', () => {
  for (let index = 1; index < 100; index++)
    for (const seed of directions) {
      const level = createLevel(index, seed);
      for (const river of level.rivers)
        for (const [routeIndex, bridge] of river.bridges.entries()) {
          const forward = { x: Math.sin(bridge.heading), z: Math.cos(bridge.heading) };
          const label = `level ${index + 1}, seed ${seed}, ${routeIndex}`;
          const riverSegments = river.points
            .slice(1)
            .map((b, i) => [river.points[i], b])
            .filter(([a, b]) => segmentDistance(bridge, a, b) < 0.000002);
          assert.ok(riverSegments.length, `deck centered on sampled stream: ${label}`);
          assert.ok(
            riverSegments.some(
              ([a, b]) => Math.abs(((b.x - a.x) * forward.x + (b.z - a.z) * forward.z) / distance(a, b)) < 0.000002,
            ),
            `perpendicular: ${label}`,
          );
          const road = level.roads[routeIndex];
          assert.equal(bridge.width, road.width * 1.25, `usable deck/path ratio: ${label}`);
          if (bridge.elevated) assert.ok(bridge.length <= river.width + 14, `bounded higher-bank span: ${label}`);
          else assert.ok(bridge.length < river.width + 5, `short dry landing overlap: ${label}`);
          assert.ok(
            stripInsideDeck(river, bridge) <= bridge.length / 2 + 0.001,
            `full sampled river strip remains under the deck: ${label}`,
          );
          const crossing = road.points.findIndex((p) => p.kind === 'bridge' && distance(p, bridge) < 0.000002);
          assert.ok(crossing > 1 && crossing < road.points.length - 2, label);
          for (const offset of [-2, -1, 1, 2]) {
            const p = road.points[crossing + offset],
              dx = p.x - bridge.x,
              dz = p.z - bridge.z;
            assert.ok(Math.abs(dx * forward.z - dz * forward.x) < 0.000002, `aligned approach/departure: ${label}`);
          }
          assert.ok(
            hasClearGroundPath(level, road.points[crossing - 2], road.points[crossing + 2], 0.8),
            `solid cow crossing: ${label}`,
          );
          // A cow center can stand at either end of the deck and retain the
          // bridge's .8-unit body-radius allowance over the water edge.
          for (const end of [-1, 1]) {
            const landing = {
              x: bridge.x + forward.x * end * (bridge.length / 2 - 0.8),
              z: bridge.z + forward.z * end * (bridge.length / 2 - 0.8),
            };
            assert.ok(canOccupy(level, landing.x, landing.z, 0.8), `cow-sized bank landing: ${label}`);
          }
        }
    }
});

test('rotated custom-seed routes keep cow clearance through every crossing, branch turn and enclosure gate', () => {
  for (let index = 0; index < 100; index++)
    for (const seed of directions) {
      const level = createLevel(index, seed);
      for (const gate of level.gates) gate.open = true; // Validate potential routes after interaction.
      for (const route of level.routes)
        for (let i = 1; i < route.points.length; i++) {
          assert.ok(
            hasClearGroundPath(level, route.points[i - 1], route.points[i], 0.8),
            `cow route ${index}/${seed}/${route.id}/${i}`,
          );
        }
    }
});

test('target admission includes rectangular corners and requires the complete body footprint inside each edge', () => {
  for (const heading of [0, Math.PI / 2, Math.PI, Math.PI * 1.5, 0.37]) {
    const target = { x: 12, z: -7, radius: 5, heading },
      shape = targetFootprint(target);
    assert.equal(shape.halfLength, 6.4);
    assert.equal(shape.halfWidth, 6.4);
    assert.equal(shape.openingWidth, 7);
    assert.ok(distance(shape.entrance, targetWorldPoint(target, -6.4, 0)) < 1e-10);
    for (const radius of [0.55, 0.78])
      for (const u of [-1, 1])
        for (const v of [-1, 1]) {
          const inside = targetWorldPoint(
            target,
            u * (shape.halfLength - radius - 0.01),
            v * (shape.halfWidth - radius - 0.01),
          );
          assert.ok(
            distance(inside, target) > target.radius,
            'rectangle corners extend beyond the former admission circle',
          );
          assert.ok(containsTarget(target, inside, radius));
          for (const [forward, lateral] of [
            [u * (shape.halfLength - radius + 0.01), 0],
            [0, v * (shape.halfWidth - radius + 0.01)],
          ]) {
            assert.equal(containsTarget(target, targetWorldPoint(target, forward, lateral), radius), false);
          }
          const local = targetLocalPoint(target, inside);
          assert.ok(Math.abs(local.forward - u * (shape.halfLength - radius - 0.01)) < 1e-10);
          assert.ok(Math.abs(local.lateral - v * (shape.halfWidth - radius - 0.01)) < 1e-10);
        }
  }
});

test('shared target corners and opening match every visible physical enclosure across target types and headings', () => {
  for (const index of [0, 1, 2, 5, 15, 99])
    for (const seed of directions) {
      const level = createLevel(index, seed),
        target = level.target,
        shape = targetFootprint(target);
      const walls = level.fenceSegments.filter((segment) => segment.kind === 'target');
      for (const corner of shape.corners) {
        assert.ok(walls.some((wall) => distance(corner, wall.a) < 0.000002 || distance(corner, wall.b) < 0.000002));
        assert.equal(
          containsTarget(target, corner, 0.55),
          false,
          'a body cannot be admitted with its center on a wall',
        );
      }
      for (const radius of [0.55, 0.78]) {
        assert.ok(
          hasClearGroundPath(level, targetWorldPoint(target, -shape.halfLength - 2, 0), target, radius),
          'front opening permits entry',
        );
        for (const u of [-1, 1])
          for (const v of [-1, 1]) {
            const point = targetWorldPoint(
              target,
              u * (shape.halfLength - radius - 0.2),
              v * (shape.halfWidth - radius - 0.2),
            );
            assert.ok(containsTarget(target, point, radius));
            assert.ok(canOccupy(level, point.x, point.z, radius), 'admitted corner has physical wall clearance');
          }
      }
    }
});

test('expanded destination corners and resting places stay valid across layout boundaries', async () => {
  const { animalRadius } = await import('../src/simulation/animal-size.js');
  for (const seed of [undefined, 1, 200, 999])
    for (const index of [0, 4, 7, 20, 39, 99]) {
      const level = createLevel(index, seed),
        shape = targetFootprint(level.target);
      const radius = Math.max(...level.animals.map(animalRadius));
      const places = level.target.restingPlaces.map((p) => ({
        ...targetWorldPoint(level.target, p.forward, p.lateral),
        radius: animalRadius(level.animals[p.id]),
      }));
      for (const [i, p] of places.entries()) {
        assert.ok(canOccupy(level, p.x, p.z, p.radius));
        assert.ok(containsTarget(level.target, p, p.radius));
        for (const q of places.slice(i + 1)) assert.ok(distance(p, q) >= p.radius + q.radius + 0.49);
      }

      for (const f of [-1, 0, 1])
        for (const l of [-1, 0, 1]) {
          const p = targetWorldPoint(
            level.target,
            f * (shape.halfLength - radius - 0.32),
            l * (shape.halfWidth - radius - 0.32),
          );
          assert.ok(canOccupy(level, p.x, p.z, radius), `level ${index + 1}, seed ${seed}, pen ${f}/${l}`);
          assert.ok(containsTarget(level.target, p, radius));
        }
    }
});

test('all campaign destinations preserve the original front and a four-metre surrounding apron', () => {
  for (let index = 0; index < 100; index++) {
    const level = createLevel(index),
      shape = targetFootprint(level.target);
    const oldExtent = 4.7 + Math.sqrt(level.animals.length) * 0.2 + 1.4;
    // Derive the original centre from the downstream radius expansion.
    const delta = shape.halfLength - oldExtent;
    const original = {
      x: level.target.x - Math.sin(level.target.heading) * delta,
      z: level.target.z - Math.cos(level.target.heading) * delta,
    };
    const oldFront = targetWorldPoint({ ...level.target, ...original }, -oldExtent, 0);
    assert.ok(distance(shape.entrance, oldFront) < 1e-6, `level ${index + 1}: destination front moved`);
    for (const u of [-1, 0, 1])
      for (const v of [-1, 0, 1]) {
        const p = targetWorldPoint(level.target, u * (shape.halfLength + 4), v * (shape.halfWidth + 4));
        assert.ok(canOccupy(level, p.x, p.z, 0.01), `level ${index + 1}: apron ${u}/${v} outside field`);
        assert.ok(
          p.x >= level.bounds.minX && p.x <= level.bounds.maxX && p.z >= level.bounds.minZ && p.z <= level.bounds.maxZ,
        );
      }
  }
});
