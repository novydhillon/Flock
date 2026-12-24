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

const CLIFF_LEVEL_NUMBERS = [1, 7, 21, 26, 28, 33, 44, 48, 54, 63, 77, 98, 99];

test('exterior ground height is continuous with no vertical tears across all 13 cliff levels', () => {
  const step = 0.05;
  // Steepest valid cliff is ~85 degrees (grade <= 11.5); a 0.05 m step cannot legitimately jump > 0.75 m.
  const maxStepJump = 0.75;
  const bisectJump = (level, ax, az, bx, bz) => {
    let x0 = ax,
      z0 = az,
      x1 = bx,
      z1 = bz;
    let h0 = visibleGroundHeight(level, x0, z0),
      h1 = visibleGroundHeight(level, x1, z1);
    while (Math.hypot(x1 - x0, z1 - z0) > step) {
      const mx = (x0 + x1) / 2,
        mz = (z0 + z1) / 2;
      const hm = visibleGroundHeight(level, mx, mz);
      if (Math.abs(hm - h0) >= Math.abs(h1 - hm)) {
        x1 = mx;
        z1 = mz;
        h1 = hm;
      } else {
        x0 = mx;
        z0 = mz;
        h0 = hm;
      }
    }
    return { jump: Math.abs(h1 - h0), x: (x0 + x1) / 2, z: (z0 + z1) / 2 };
  };

  for (const number of CLIFF_LEVEL_NUMBERS) {
    const level = createLevel(number - 1),
      b = level.bounds;
    const halfApron = OUTER.apronSize / 2;
    const minX = b.minX - halfApron,
      maxX = b.maxX + halfApron,
      minZ = b.minZ - halfApron,
      maxZ = b.maxZ + halfApron;
    const cliffs = outerHillSections(level).bareSections;
    let worst = { jump: 0, x: 0, z: 0 };
    for (const c of cliffs) {
      const xStart = Math.max(minX, Math.floor(c.minX)),
        xEnd = Math.min(maxX, Math.ceil(c.maxX));
      // Cliffs exist only north of maxZ; stay clear of the pre-existing z = maxZ south-corner join.
      const zStart = Math.max(minZ, Math.floor(c.minZ)),
        zEnd = Math.min(maxZ, b.maxZ - 0.1, Math.ceil(c.maxZ));
      for (let z = zStart; z <= zEnd; z += 1.5) {
        let prevH = visibleGroundHeight(level, xStart, z);
        for (let x = xStart + 1.5; x <= xEnd; x += 1.5) {
          const h = visibleGroundHeight(level, x, z);
          if (Math.abs(h - prevH) > maxStepJump) {
            const probe = bisectJump(level, x - 1.5, z, x, z);
            if (probe.jump > worst.jump) worst = probe;
          }
          prevH = h;
        }
      }
      for (let x = xStart; x <= xEnd; x += 1.5) {
        let prevH = visibleGroundHeight(level, x, zStart);
        for (let z = zStart + 1.5; z <= zEnd; z += 1.5) {
          const h = visibleGroundHeight(level, x, z);
          if (Math.abs(h - prevH) > maxStepJump) {
            const probe = bisectJump(level, x, z - 1.5, x, z);
            if (probe.jump > worst.jump) worst = probe;
          }
          prevH = h;
        }
      }
    }
    assert.ok(
      worst.jump <= maxStepJump,
      `level ${number}: vertical tear of ${worst.jump.toFixed(2)} m over ${step} m at (${worst.x.toFixed(2)}, ${worst.z.toFixed(2)})`,
    );
  }
});

test('rock cliff flanks do not leave a tall sharp grass-green step past the stone taper', () => {
  for (const number of CLIFF_LEVEL_NUMBERS) {
    const level = createLevel(number - 1);
    const allCliffs = outerHillSections(level).bareSections;
    for (const c of allCliffs.filter((s) => s.material === 'rock')) {
      for (const sign of [-1, 1]) {
        for (const frac of [1.0, 1.1]) {
          const along = sign * frac * c.halfLength;
          const w = cliffWobble(c, along);
          const px = c.cx + c.tx * along - c.nx * w,
            pz = c.cz + c.tz * along - c.nz * w;
          const at = (up) => {
            const d = -up * c.run - w;
            return visibleGroundHeight(level, c.cx + c.tx * along + c.nx * d, c.cz + c.tz * along + c.nz * d);
          };
          const footH = at(0),
            lipH = at(1);
          const stepDrop = lipH - footH;
          const grade = stepDrop / c.run;
          // At the stone tip (1.0x) and beyond (1.1x), the surface is grass, not stone, so it must never
          // retain a sharp angular lip.
          const slopeBelow = (at(1) - at(0.95)) / (0.05 * c.run);
          const slopeAbove = (at(1.05) - at(1)) / (0.05 * c.run);
          const lipCrease = Math.abs(slopeBelow - slopeAbove);
          assert.ok(
            lipCrease < 0.8,
            `level ${number} ${c.id} at ${sign * frac}x: sharp grass lip crease ${lipCrease.toFixed(2)} (drop ${stepDrop.toFixed(2)} m)`,
          );
          if (number === 7 && c.id === 'W-2') {
            assert.ok(
              stepDrop < 1.2,
              `level 7 W-2 at ${sign * frac}x: grass flank drop ${stepDrop.toFixed(2)} m past stone end`,
            );
          }
        }
      }
    }
  }
});
