import test from 'node:test';
import settings from '../src/config/presentation.json' with { type: 'json' };
import { TERRAIN } from '../src/world/terrain.js';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createLevel, groundHeight, terrainHeight } from '../src/world/world.js';
import {
  outerLift,
  visibleGroundHeight,
  outerScenerySites,
  outerCorridorDistance,
  outerHillSections,
  outerCliffSurface,
  southSightCeiling,
  OUTER,
} from '../src/world/outer-landscape.js';

// Captured against the parent before changing any level generation.
test('all campaign data except the retired decorative field remains identical', () => {
  const hash = createHash('sha256');
  for (let i = 0; i < 100; i++) hash.update(JSON.stringify(createLevel(i)));
  assert.equal(hash.digest('hex'), 'af46bb5867c58a1a62cd108a9c3730d9f064ea73f7bbe90508a6ada8e0cd1b23');
});

test('box and polygon fences retain exact physical heights and a smooth exterior join', () => {
  for (let i = 0; i < 100; i++) {
    const l = createLevel(i),
      b = l.bounds;
    for (const p of [...l.boundary, l.spawn, l.target]) {
      assert.equal(outerLift(l, p.x, p.z), 0);
      assert.equal(visibleGroundHeight(l, p.x, p.z), groundHeight(l, p.x, p.z));
    }
    for (let j = 0; j < 11; j++) {
      const x = b.minX + ((b.maxX - b.minX) * j) / 10,
        z = b.minZ + ((b.maxZ - b.minZ) * j) / 10;
      assert.equal(outerLift(l, x, z), 0);
      assert.equal(visibleGroundHeight(l, x, z), groundHeight(l, x, z));
      assert.ok(Math.abs(outerLift(l, x, b.minZ - 0.001)) / 0.001 < 0.001, 'north join has zero outward derivative');
      assert.ok(Math.abs(outerLift(l, b.minX - 0.001, z)) / 0.001 < 0.001, 'west join has zero outward derivative');
      assert.ok(Math.abs(outerLift(l, x, b.maxZ + 0.001)) / 0.001 < 0.001, 'south join has zero outward derivative');
      assert.equal(terrainHeight(l, l.spawn.x, l.spawn.z), groundHeight(l, l.spawn.x, l.spawn.z));
    }
    for (const route of [...l.roads, ...l.rivers])
      for (const p of route.points) {
        assert.equal(outerLift(l, p.x, p.z), 0, 'routes retain valleys along their entire length');
      }
  }
});

test('15% bare-level roll and 33% per-section roll produce both dirt and rock deterministically', () => {
  const sampleCount = 600;
  let bareLevels = 0,
    totalSectionsOnBare = 0,
    bareSections = 0,
    dirtCount = 0,
    rockCount = 0;
  for (let seed = 1000; seed < 1000 + sampleCount; seed++) {
    const level = {
      seed,
      bounds: { minX: -60, maxX: 60, minZ: -60, maxZ: 60 },
      roads: [],
      rivers: [],
    };
    const hs = outerHillSections(level);
    assert.deepEqual(hs, outerHillSections({ ...level }), 'hill sections are deterministic per seed');
    if (hs.enabled) {
      bareLevels++;
      totalSectionsOnBare += hs.sections.length;
      for (const s of hs.sections) {
        if (s.bare) {
          bareSections++;
          if (s.material === 'dirt') dirtCount++;
          else if (s.material === 'rock') rockCount++;
          else assert.fail(`unexpected bare material: ${s.material}`);
        } else {
          assert.equal(s.material, 'grass');
        }
      }
    } else {
      assert.equal(hs.bareSections.length, 0, 'non-bare levels have zero bare cliff sections');
      for (const s of hs.sections) assert.equal(s.bare, false);
    }
  }
  const levelShare = bareLevels / sampleCount;
  const sectionShare = bareSections / totalSectionsOnBare;
  assert.ok(
    levelShare > 0.1 && levelShare < 0.21,
    `bare-sections level share (${(levelShare * 100).toFixed(1)}%) is close to 15%`,
  );
  assert.ok(
    sectionShare > 0.25 && sectionShare < 0.42,
    `per-section bare share (${(sectionShare * 100).toFixed(1)}%) is close to 33%`,
  );
  assert.ok(dirtCount > 40 && rockCount > 40, 'both dirt and rock cliff materials occur in balanced numbers');
});

test('all-green levels have zero bare ground outside, while bare-sections cliffs reach >= 70 degrees', () => {
  // Public level 2 (index 1) is an all-green flat meadow.
  const green = createLevel(1),
    gb = green.bounds;
  assert.equal(outerHillSections(green).enabled, false);
  let maximum = 0,
    nearMaximum = 0,
    gaps = 0;
  for (let z = gb.minZ - 55; z < gb.minZ; z += 1.5)
    for (let x = gb.minX - 55; x < gb.maxX + 55; x += 1.5) {
      const h = visibleGroundHeight(green, x, z);
      assert.ok(h >= 0 && h <= OUTER.heightMultiplier * TERRAIN.maximumRelief);
      assert.equal(outerCliffSurface(green, x, z).bare, 0, 'all-green level has no bare ground anywhere outside');
      maximum = Math.max(maximum, h);
      if (z >= gb.minZ - 14 && x >= gb.minX && x <= gb.maxX) nearMaximum = Math.max(nearMaximum, h);
      if (h < 0.5) gaps++;
    }
  assert.ok(maximum > 24, 'receding peaks approach the 3x maximumRelief cap');
  assert.ok(nearMaximum > 5, 'hills climb visibly within the first 14 m outside the fence');
  assert.ok(gaps > 20, 'separate hills and spurs leave low green bays and saddles');
  assert.deepEqual(outerScenerySites(green), outerScenerySites(createLevel(1)));
  assert.notDeepEqual(outerScenerySites(green), outerScenerySites(createLevel(1, 123)));

  // Public level 7 (index 6) is a bare-sections level with both dirt and rock cliffs.
  const bareLevel = createLevel(6);
  const hs = outerHillSections(bareLevel);
  assert.equal(hs.enabled, true);
  assert.ok(hs.bareSections.length > 0);
  let maxCliffGrade = 0,
    bareFaceSamples = 0;
  for (const c of hs.bareSections) {
    // Probe along the cliff face at its center line across the drop.
    for (let u = -c.run - 1; u <= 1; u += 0.25) {
      const x = c.cx + c.nx * u,
        z = c.cz + c.nz * u;
      const h = visibleGroundHeight(bareLevel, x, z);
      assert.ok(h <= OUTER.heightMultiplier * TERRAIN.maximumRelief + 1e-6, 'cliff respects 27 m cap');
      const g =
        Math.hypot(
          visibleGroundHeight(bareLevel, x + 0.08, z) - visibleGroundHeight(bareLevel, x - 0.08, z),
          visibleGroundHeight(bareLevel, x, z + 0.08) - visibleGroundHeight(bareLevel, x, z - 0.08),
        ) / 0.16;
      maxCliffGrade = Math.max(maxCliffGrade, g);
      if (outerCliffSurface(bareLevel, x, z).bare > 0.5) bareFaceSamples++;
    }
  }
  assert.ok(
    maxCliffGrade >= Math.tan((70 * Math.PI) / 180),
    `bare cliff sections reach at least 70 degrees (got ${((Math.atan(maxCliffGrade) * 180) / Math.PI).toFixed(1)} deg)`,
  );
  assert.ok(bareFaceSamples > 0, 'bare cliff faces are marked for bare cliff rendering');
});

test('all 100 levels keep south side grass-only below the sight line and keep props off bare faces', () => {
  let southMoundSeen = 0;
  for (let i = 0; i < 100; i++) {
    const l = createLevel(i),
      b = l.bounds;
    for (let x = b.minX; x <= b.maxX; x += (b.maxX - b.minX) / 8)
      for (let z = b.maxZ + 2; z <= b.maxZ + 50; z += 4) {
        const lift = outerLift(l, x, z);
        if (lift > 0.25) southMoundSeen++;
        assert.equal(outerCliffSurface(l, x, z).bare, 0, 'south side never has bare dirt or rock faces');
        assert.ok(lift >= 0 && lift <= OUTER.southMaxHeight + 1e-6, 'south mound respects height cap');
        assert.ok(
          lift <= OUTER.southSlopeLimit * (z - b.maxZ) + 1e-6,
          'south mound stays well below the 34.6-degree sight-line slope',
        );
        if (lift > 0) {
          assert.ok(
            visibleGroundHeight(l, x, z) <= southSightCeiling(l, x, z) + 1e-6,
            'south mound stays strictly below the camera sight line to the south field edge',
          );
        }
      }
    const sites = outerScenerySites(l);
    const counts = { tree: 0, bush: 0, rock: 0, flower: 0, grass: 0 };
    for (const site of sites) {
      counts[site.kind]++;
      const fenceDist = Math.max(b.minX - site.x, site.x - b.maxX, b.minZ - site.z, site.z - b.maxZ);
      assert.ok(fenceDist >= 1.5 && fenceDist <= OUTER.sceneryReach, 'scenery sits in the visible outer band');
      const minRoute = site.kind === 'grass' || site.kind === 'flower' ? 0.6 : 1.5;
      assert.ok(outerCorridorDistance(l, site.x, site.z) >= minRoute, 'scenery avoids river and road corridors');
      assert.ok(site.height <= OUTER.heightMultiplier * TERRAIN.maximumRelief + 1e-6);
      if (site.kind === 'tree' || site.kind === 'bush' || site.kind === 'flower') {
        assert.ok(
          outerCliffSurface(l, site.x, site.z).bare <= 0.15,
          'trees, bushes and flowers never stand on bare cliff faces',
        );
      }
      if (site.z > b.maxZ && site.x > b.minX - 3 && site.x < b.maxX + 3) {
        const top =
          (site.kind === 'tree' ? 7.5 : site.kind === 'bush' ? 2.2 : site.kind === 'rock' ? 1.6 : 0.6) * site.scale;
        const footprint = site.kind === 'tree' ? 2.5 * site.scale : 1;
        assert.ok(
          site.height + top <= southSightCeiling(l, site.x, site.z, footprint) + 1e-6,
          'south foreground props never cover the field, fence or actors',
        );
      }
    }
    assert.ok(counts.tree >= 40 && counts.tree <= OUTER.treeBudget, 'clustered outer trees stay lush and bounded');
    assert.ok(counts.grass >= 120 && counts.grass <= OUTER.grassBudget, 'outer grass tufts stay lush and bounded');
    assert.ok(
      counts.rock <= OUTER.rockBudget && counts.bush <= OUTER.bushBudget && counts.flower <= OUTER.flowerBudget,
    );
  }
  assert.ok(southMoundSeen > 100, 'south side actually has gentle rolling mounds');
});

test('empty route lists and absent presentation level have safe support', () => {
  assert.equal(visibleGroundHeight(undefined, 0, 0), 0);
  assert.deepEqual(outerCliffSurface(undefined, 0, 0), { bare: 0, rock: 0 });
  const level = { seed: 123, bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 }, roads: [], rivers: [] };
  assert.equal(outerCorridorDistance(level, 0, -30), Infinity);
  assert.ok(Number.isFinite(visibleGroundHeight(level, 0, -30)));
});

test('visible side hills and tall trees stay in front of the orthographic near plane', () => {
  const y = settings.camera.positionY.value;
  const depth = settings.camera.positionOffsetZ.value - settings.camera.lookOffsetZ.value;
  const near = settings.camera.near.value;
  assert.ok(near < 0, 'orthographic camera uses negative near plane so tall side hills never clip');
  const maxVisibleHeight = OUTER.heightMultiplier * TERRAIN.maximumRelief + 15;
  const worstViewDepth =
    ((y - maxVisibleHeight) * y + (settings.camera.positionOffsetZ.value - 50) * depth) / Math.hypot(y, depth);
  assert.ok(worstViewDepth > near, 'tall side hills and crowns stay strictly in front of the near plane');
});
