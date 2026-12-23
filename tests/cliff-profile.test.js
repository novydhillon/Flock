import test from 'node:test';
import assert from 'node:assert/strict';
import { createLevel } from '../src/world/world.js';
import {
  OUTER,
  outerHillSections,
  visibleGroundHeight,
  cliffWobble,
  cliffRise,
  outerCliffSurface,
} from '../src/world/outer-landscape.js';
import { meadowGeometry } from '../src/rendering/terrain-view.js';
import { buildOuterCliffs } from '../src/rendering/environment/outer-cliffs.js';

test('level 7 dirt hills have a broad, nearly flat body behind their rounded lip', () => {
  const level = createLevel(6);
  for (const c of outerHillSections(level).bareSections.filter((c) => c.material === 'dirt')) {
    const heights = [];
    for (let depth = 1; depth <= 10; depth++) {
      const across = -c.run - depth - cliffWobble(c, 0);
      heights.push(visibleGroundHeight(level, c.cx + c.nx * across, c.cz + c.nz * across));
    }
    assert.ok(
      Math.max(...heights) - Math.min(...heights) < 0.65,
      `${c.id}: top varies by ${Math.max(...heights) - Math.min(...heights)} m over 9 m`,
    );
  }
});

test('rock cliffs expose their patterned ground face instead of covering it with tall slabs', () => {
  const level = createLevel(53);
  const meshes = buildOuterCliffs(level, (x, z) => visibleGroundHeight(level, x, z));
  for (const mesh of meshes) {
    for (let i = 0; i < mesh.count; i++) {
      const a = mesh.instanceMatrix.array,
        k = i * 16;
      const height = Math.hypot(a[k + 4], a[k + 5], a[k + 6]);
      assert.ok(height < 1.4, `loose foot rock is ${height} m high`);
    }
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
});

test('dirt rolls smoothly to its top while rock keeps an angular lip', () => {
  for (const material of ['dirt', 'rock']) {
    assert.equal(cliffRise(material, -1), 0);
    assert.equal(cliffRise(material, 2), 1);
    const slopeBelow = (cliffRise(material, 1) - cliffRise(material, 0.99)) / 0.01;
    const slopeAbove = (cliffRise(material, 1.01) - cliffRise(material, 1)) / 0.01;
    assert.equal(slopeAbove, 0);
    if (material === 'dirt') assert.ok(slopeBelow < 0.03, `soft dirt tangent: ${slopeBelow}`);
    else assert.ok(slopeBelow > 0.99, `angular stone tangent: ${slopeBelow}`);
  }
});

test('rock occupancy covers the upper face up to its sharp lip, but excludes dirt', () => {
  const level = createLevel(6);
  for (const c of outerHillSections(level).bareSections) {
    const across = -0.9 * c.run - cliffWobble(c, 0);
    const surface = outerCliffSurface(level, c.cx + c.nx * across, c.cz + c.nz * across);
    if (c.material === 'rock') assert.ok(surface.rock > 0, 'upper face is stone');
    else assert.ok(surface.rock < 0, 'dirt is not stone');
  }
});

test('rendered rock rim has vertices on the angular top line', () => {
  const level = createLevel(53),
    b = level.bounds;
  const geometry = meadowGeometry(
    level,
    b.maxX - b.minX + OUTER.apronSize,
    b.maxZ - b.minZ + OUTER.apronSize,
    (b.minX + b.maxX) / 2,
    (b.minZ + b.maxZ) / 2,
  );
  try {
    const p = geometry.attributes.position;
    for (const c of outerHillSections(level).bareSections.filter((c) => c.material === 'rock')) {
      let rim = 0;
      for (let i = 0; i < p.count; i++) {
        const rx = p.getX(i) - c.cx,
          rz = p.getZ(i) - c.cz;
        const along = rx * c.tx + rz * c.tz;
        if (Math.abs(along) > c.halfLength * 0.8) continue;
        const up = -(rx * c.nx + rz * c.nz + cliffWobble(c, along)) / c.run;
        if (Math.abs(up - 1) < 1e-4) rim++;
      }
      assert.ok(rim >= 4, `${c.id}: ${rim} vertices on the rock lip`);
    }
  } finally {
    geometry.dispose();
  }
});

test('visible level 7 dirt lips and feet stay at nearly constant elevation across the face', () => {
  const level = createLevel(6);
  for (const c of outerHillSections(level).bareSections.filter((c) => c.material === 'dirt')) {
    for (const up of [0.12, 0.85]) {
      const ys = [];
      for (let f = -0.7; f <= 0.7; f += 0.1) {
        const along = f * c.halfLength,
          out = -up * c.run - cliffWobble(c, along);
        ys.push(visibleGroundHeight(level, c.cx + c.tx * along + c.nx * out, c.cz + c.tz * along + c.nz * out));
      }
      const span = Math.max(...ys) - Math.min(...ys);
      assert.ok(span < 0.25, `${c.id} up ${up}: elevation span ${span}m`);
    }
  }
});

test('level 7 dirt headland stays broad beside as well as behind its face', () => {
  const level = createLevel(6);
  for (const c of outerHillSections(level).bareSections.filter((c) => c.material === 'dirt')) {
    for (const depth of [3, 6, 10]) {
      const heights = [];
      for (const f of [-1.15, -0.6, 0, 0.6, 1.15]) {
        const along = f * c.halfLength,
          out = -c.run - depth - cliffWobble(c, along);
        heights.push(visibleGroundHeight(level, c.cx + c.tx * along + c.nx * out, c.cz + c.tz * along + c.nz * out));
      }
      assert.ok(Math.max(...heights) - Math.min(...heights) < 0.6, `${c.id} depth ${depth}: narrow lateral crest`);
    }
  }
});

test('rock colour boundary meets the exact geometric foot and lip', () => {
  const l = createLevel(6);
  for (const c of outerHillSections(l).bareSections.filter((c) => c.material === 'rock')) {
    for (const up of [0, 1]) {
      const d = -up * c.run - cliffWobble(c, 0);
      const v = outerCliffSurface(l, c.cx + c.nx * d, c.cz + c.nz * d).rock;
      assert.ok(Math.abs(v) < 1e-8, `rock ${c.id} boundary ${up} offset ${v}`);
    }
  }
});
