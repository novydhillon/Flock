import { pastureRockGeometry } from '../src/rendering/pasture-view.js';
import test, { after } from 'node:test';
import * as THREE from 'three';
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
  cliffWobble,
  earthBand,
  southSightCeiling,
  OUTER,
  TREE_CROWN_RADIUS,
} from '../src/world/outer-landscape.js';
import { createTree } from '../src/rendering/models.js';
import { meadowGeometry } from '../src/rendering/terrain-view.js';
import { buildOuterCliffs, outerRockPose } from '../src/rendering/environment/outer-cliffs.js';

// FLOCK-224 fixture: body-scaled comfortable spawn positions, headings and initial stand; all non-animal fields match FLOCK-217.
test('campaign data stays pinned after the comfortable spawn update', () => {
  const hash = createHash('sha256');
  for (let i = 0; i < 100; i++) hash.update(JSON.stringify(createLevel(i)));
  assert.equal(hash.digest('hex'), '299549a7b957d7d10e859d1c2844faf68941d9e7f85caa3f097b4d6321e4ae10');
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
      assert.ok(outerCliffSurface(green, x, z).bare < 0, 'all-green level has no bare ground anywhere outside');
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
      if (outerCliffSurface(bareLevel, x, z).face > 0.5) bareFaceSamples++;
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
        assert.ok(outerCliffSurface(l, x, z).bare < 0, 'south side never has bare dirt or rock faces');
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
          outerCliffSurface(l, site.x, site.z).face <= 0.15,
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
    assert.ok(counts.tree >= 20 && counts.tree <= OUTER.treeBudget, 'clustered outer trees stay lush and bounded');
    assert.ok(counts.grass >= 120 && counts.grass <= OUTER.grassBudget, 'outer grass tufts stay lush and bounded');
    assert.ok(
      counts.rock <= OUTER.rockBudget && counts.bush <= OUTER.bushBudget && counts.flower <= OUTER.flowerBudget,
    );
  }
  assert.ok(southMoundSeen > 100, 'south side actually has gentle rolling mounds');
});

test('empty route lists and absent presentation level have safe support', () => {
  assert.equal(visibleGroundHeight(undefined, 0, 0), 0);
  assert.deepEqual(outerCliffSurface(undefined, 0, 0), { bare: -1, face: 0, rock: -1 });
  const level = { seed: 123, bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 }, roads: [], rivers: [] };
  assert.equal(outerCorridorDistance(level, 0, -30), Infinity);
  assert.ok(Number.isFinite(visibleGroundHeight(level, 0, -30)));
});

// Tree materials paint their textures on a canvas; only the browser's canvas is substituted.
const paint = new Proxy(
  {},
  {
    get: (target, key) =>
      key === 'createImageData'
        ? (width, height) => ({ data: new Uint8ClampedArray(width * height * 4) })
        : (target[key] ?? (() => paint)),
  },
);
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) };

test('no tree crown reaches over the fence, whatever its size', () => {
  let crown = 0;
  for (let variant = 0; variant < 3; variant++)
    for (let maturity = 0; maturity < 3; maturity++) {
      const box = new THREE.Box3().setFromObject(createTree(variant, maturity));
      crown = Math.max(crown, -box.min.x, box.max.x, -box.min.z, box.max.z);
    }
  assert.ok(crown <= TREE_CROWN_RADIUS, `the widest crown reaches ${crown} m at scale 1`);
  for (let i = 0; i < 100; i++) {
    const level = createLevel(i),
      b = level.bounds;
    for (const { kind, x, z, scale } of outerScenerySites(level)) {
      if (kind !== 'tree') continue;
      const fence = Math.max(b.minX - x, x - b.maxX, b.minZ - z, z - b.maxZ);
      assert.ok(
        fence >= crown * scale,
        `level ${i + 1}: a crown of ${crown * scale} m stands ${fence} m from the fence`,
      );
    }
  }
});

test('no outer rock on any campaign level shows a gap under its base', () => {
  const rim = new THREE.Vector3();
  let rocks = 0;
  for (let i = 0; i < 100; i++) {
    const level = createLevel(i);
    const groundAt = (x, z) => visibleGroundHeight(level, x, z);
    for (const [j, site] of outerScenerySites(level)
      .filter((s) => s.kind === 'rock')
      .entries()) {
      const pose = outerRockPose(groundAt, site.x, site.z, site.scale, site.heading, j);
      rocks++;
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8;
        rim
          .set(Math.cos(a) * pose.scale.x * 0.85, 0, Math.sin(a) * pose.scale.z * 0.85)
          .applyQuaternion(pose.quaternion)
          .add(pose.position);
        assert.ok(rim.y <= groundAt(rim.x, rim.z) + 1e-4, `level ${i + 1}: rock ${j} stands clear of the ground`);
      }
    }
  }
  assert.ok(rocks > 5000, `${rocks} rocks checked`);
});

test('no outside tree stands on or right beside a steep hill', () => {
  const limit = Math.tan((OUTER.treeMaxSlopeDegrees * Math.PI) / 180) + 1e-9;
  const grade = (level, x, z) =>
    Math.hypot(
      visibleGroundHeight(level, x + 0.12, z) - visibleGroundHeight(level, x - 0.12, z),
      visibleGroundHeight(level, x, z + 0.12) - visibleGroundHeight(level, x, z - 0.12),
    ) / 0.24;
  for (let i = 0; i < 100; i++) {
    const level = createLevel(i);
    for (const { kind, x, z, scale } of outerScenerySites(level)) {
      if (kind !== 'tree') continue;
      const roots = 1.2 * scale;
      for (const [dx, dz] of [
        [0, 0],
        [roots, 0],
        [-roots, 0],
        [0, roots],
        [0, -roots],
      ])
        assert.ok(grade(level, x + dx, z + dz) <= limit, `level ${i + 1}: a tree stands on a steep hill`);
    }
  }
});

/** The rendered ground of a level, with the size the renderer gives it. */
function groundMesh(level) {
  const b = level.bounds;
  return meadowGeometry(
    level,
    b.maxX - b.minX + OUTER.apronSize,
    b.maxZ - b.minZ + OUTER.apronSize,
    (b.minX + b.maxX) / 2,
    (b.minZ + b.maxZ) / 2,
  );
}

/** The ground of every campaign level with earth cliffs, and those cliffs. */
const earthCliffLevels = Array.from({ length: 100 }, (_, index) => createLevel(index)).flatMap((level, index) => {
  const cliffs = outerHillSections(level).bareSections.filter((c) => c.material === 'dirt');
  return cliffs.length ? [{ index, cliffs, geometry: groundMesh(level) }] : [];
});

after(() => {
  for (const { geometry } of earthCliffLevels) geometry.dispose();
});

for (const [index, seed] of [
  [18, 10074],
  [4, 20004],
])
  test(`earth cliffs crossing spacing cuts do not fold (index ${index}, seed ${seed})`, () => {
    const level = createLevel(index, seed);
    assert.ok(outerHillSections(level).bareSections.some((c) => c.material === 'dirt'));
    const geometry = groundMesh(level);
    try {
      const { position } = geometry.attributes;
      const triangles = geometry.index.array;
      for (let t = 0; t < triangles.length; t += 3) {
        const [i, j, k] = [triangles[t], triangles[t + 1], triangles[t + 2]];
        const facing =
          (position.getZ(j) - position.getZ(i)) * (position.getX(k) - position.getX(i)) -
          (position.getX(j) - position.getX(i)) * (position.getZ(k) - position.getZ(i));
        assert.ok(facing > -0.0011, `triangle ${t / 3} folds over: signed area ${facing}`);
      }
    } finally {
      geometry.dispose();
    }
  });

test('an earth cliff is the ground mesh itself, bare on its steep face and grass above and below', () => {
  assert.ok(earthCliffLevels.length >= 10);
  for (const { index, cliffs, geometry } of earthCliffLevels) {
    const { position, normal, outerSoil } = geometry.attributes;
    for (const c of cliffs) {
      let bare = 0,
        face = 0,
        steep = 0,
        lip = 0,
        foot = 0;
      for (let v = 0; v < position.count; v++) {
        const x = position.getX(v) - c.cx,
          z = position.getZ(v) - c.cz,
          along = x * c.tx + z * c.tz;
        if (Math.abs(along) > c.halfLength * 0.4) continue;
        const across = x * c.nx + z * c.nz + cliffWobble(c, along);
        if (Math.abs(across) > 6) continue;
        const earth = outerSoil.getY(v) > 0;
        if (earth) {
          bare++;
          // The face rounds off into the grass at its foot and lip; between them it is a cliff.
          if (outerSoil.getY(v) < 0.1) continue;
          face++;
          if (normal.getY(v) < Math.cos((60 * Math.PI) / 180)) steep++;
        } else if (across > 0.3) foot++;
        else if (across < -c.run - 0.3) lip++;
      }
      assert.ok(bare >= 10, `level ${index + 1} ${c.id}: ${bare} vertices on the face`);
      assert.ok(steep > face * 0.95, `level ${index + 1} ${c.id}: ${steep} of ${face} vertices are on a cliff`);
      assert.ok(lip > 0 && foot > 0, `level ${index + 1} ${c.id}: grass above and below`);
    }
  }
  const green = groundMesh(createLevel(5));
  assert.ok(green.attributes.outerSoil.array.every((value, i) => i % 2 === 0 || value < 0));
  green.dispose();
});

test('both edges of an earth cliff run along mesh lines parallel to it, and no triangle folds over', () => {
  for (const { index, cliffs, geometry } of earthCliffLevels) {
    const { position, outerSoil } = geometry.attributes,
      triangles = geometry.index.array;
    for (let t = 0; t < triangles.length; t += 3) {
      const [i, j, k] = [triangles[t], triangles[t + 1], triangles[t + 2]];
      const facing =
        (position.getZ(j) - position.getZ(i)) * (position.getX(k) - position.getX(i)) -
        (position.getX(j) - position.getX(i)) * (position.getZ(k) - position.getZ(i));
      // Three points of one curved line turn over by a hair; twice 5 cm2 is the most that is let through.
      assert.ok(facing > -0.0011, `level ${index + 1}: a ground triangle folds over`);
    }
    for (const c of cliffs) {
      // The straight middle of the face, where its foot and lip keep their distance from the cliff's line.
      const local = (v) => {
        const x = position.getX(v) - c.cx,
          z = position.getZ(v) - c.cz,
          along = x * c.tx + z * c.tz;
        return { along, up: -(x * c.nx + z * c.nz + cliffWobble(c, along)) / c.run };
      };
      const middle = ({ along }) => Math.abs(along) < c.halfLength * 0.38;
      let edges = 0,
        onLine = 0;
      for (let t = 0; t < triangles.length; t += 3) {
        const corners = [triangles[t], triangles[t + 1], triangles[t + 2]];
        const at = corners.map(local);
        if (!at.every((p) => middle(p) && p.up > -1 && p.up < 2)) continue;
        // A triangle holding both grass and earth lies outside the face, with its earth corners exactly on an edge line.
        const earth = corners.map((v) => outerSoil.getY(v) > 0);
        if (earth.every(Boolean) || !earth.some(Boolean)) continue;
        edges++;
        const straight = at.every(
          (p, n) => !earth[n] || Math.min(Math.abs(p.up - 0.08), Math.abs(p.up - 0.92)) * c.run < 0.01,
        );
        if (straight) onLine++;
      }
      assert.ok(edges > 10, `level ${index + 1} ${c.id}: ${edges} edge triangles`);
      assert.equal(onLine, edges, `level ${index + 1} ${c.id}: edge triangles off their line`);
    }
  }
});

test('outer rocks align with the footprint slope normal and bury their downhill base rim', () => {
  const level = createLevel(5);
  const groundAt = (x, z) => visibleGroundHeight(level, x, z);
  const sites = outerScenerySites(level).filter((s) => s.kind === 'rock' && s.grade > 0.3);
  assert.ok(sites.length >= 6, 'level 6 has sloped outer rock sites to verify');
  const up = new THREE.Vector3(0, 1, 0);
  const rockUp = new THREE.Vector3();
  const rim = new THREE.Vector3();
  for (const [i, site] of sites.entries()) {
    const pose = outerRockPose(groundAt, site.x, site.z, site.scale, site.heading, i);
    rockUp.copy(up).applyQuaternion(pose.quaternion);
    const angleDeg = (Math.acos(Math.min(1, Math.max(-1, rockUp.dot(pose.normal)))) * 180) / Math.PI;
    assert.ok(angleDeg < 1, `rock up axis aligns with footprint surface normal (got ${angleDeg.toFixed(2)} deg)`);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      rim
        .set(Math.cos(a) * pose.scale.x * 0.85, 0, Math.sin(a) * pose.scale.z * 0.85)
        .applyQuaternion(pose.quaternion)
        .add(pose.position);
      assert.ok(
        rim.y <= groundAt(rim.x, rim.z) + 1e-4,
        'every point around the sloped rock base rim sits below the ground with no gap',
      );
    }
  }
  const flatPose = outerRockPose(() => 0, 0, 0, 1.2, 0.5, 0);
  rockUp.copy(up).applyQuaternion(flatPose.quaternion);
  assert.ok(rockUp.y > 0.9999, 'flat-ground rocks remain upright');
});

test('only rock cliffs add a mesh: one per level, owned by it', () => {
  const build = (level) => buildOuterCliffs(level, (x, z) => visibleGroundHeight(level, x, z));
  assert.deepEqual(build(createLevel(5)), [], 'an all-green level');
  let earthOnly = 0;
  for (let i = 0; i < 300; i++) {
    const level = createLevel(i % 100, i < 100 ? undefined : i * 7717);
    const { bareSections } = outerHillSections(level);
    if (!bareSections.length || bareSections.some((c) => c.material === 'rock')) continue;
    assert.deepEqual(build(level), [], 'earth cliffs are the ground mesh, so nothing lies on top of it');
    earthOnly++;
  }
  assert.ok(earthOnly > 0);
  const meshes = build(createLevel(6));
  assert.equal(meshes.length, 1);
  const [stone] = meshes;
  assert.ok(stone.castShadow && stone.receiveShadow && stone.userData.ownedGeometry && stone.userData.ownedMaterial);
  stone.geometry.dispose();
  stone.material.dispose();
});

test('no stone stands in or on an earth cliff', () => {
  for (let i = 0; i < 100; i++) {
    const level = createLevel(i);
    const groundAt = (x, z) => visibleGroundHeight(level, x, z);
    const earth = (x, z) =>
      outerHillSections(level).bareSections.some((c) => {
        if (c.material !== 'dirt') return false;
        const rx = x - c.cx,
          rz = z - c.cz,
          along = rx * c.tx + rz * c.tz,
          across = rx * c.nx + rz * c.nz + cliffWobble(c, along);
        return Math.abs(along) < c.halfLength * 0.6 && across < 0.4 && across > -c.run - 0.4;
      });
    for (const site of outerScenerySites(level))
      if (site.kind === 'rock') assert.ok(!earth(site.x, site.z), `level ${i + 1}: a boulder on an earth cliff`);
    for (const mesh of buildOuterCliffs(level, groundAt)) {
      const at = mesh.instanceMatrix.array;
      for (let j = 0; j < at.length; j += 16)
        assert.ok(!earth(at[j + 12], at[j + 14]), `level ${i + 1}: a cliff block on an earth cliff`);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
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

test('every campaign cliff stands clear of the fence', () => {
  let cliffs = 0;
  for (let i = 0; i < 100; i++) {
    const level = createLevel(i),
      b = level.bounds;
    const outside = (x, z) => Math.max(b.minX - x, x - b.maxX, b.minZ - z, z - b.maxZ);
    for (const c of outerHillSections(level).bareSections) {
      cliffs++;
      for (let along = -c.halfLength; along <= c.halfLength; along += 0.5) {
        const foot = -cliffWobble(c, along);
        const x = c.cx + c.tx * along + c.nx * foot,
          z = c.cz + c.tz * along + c.nz * foot;
        assert.ok(outside(x, z) > 1, `level ${i + 1} ${c.id}: the foot is at the fence`);
      }
    }
    for (const mesh of buildOuterCliffs(level, (x, z) => visibleGroundHeight(level, x, z))) {
      const at = mesh.instanceMatrix.array;
      for (let j = 0; j < at.length; j += 16)
        assert.ok(outside(at[j + 12], at[j + 14]) > 1, `level ${i + 1}: a loose block at the fence`);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
  assert.ok(cliffs > 50, `${cliffs} cliffs checked`);
});

for (const index of [6, 0]) {
  test(`dirt cliff height encoding increases from foot to lip (index ${index})`, () => {
    const level = createLevel(index);
    const cliffs = outerHillSections(level).bareSections.filter((c) => c.material === 'dirt');
    assert.ok(cliffs.length > 0, 'fixture has dirt cliffs');
    const geometry = groundMesh(level);
    try {
      const { position, outerSoil } = geometry.attributes;
      for (const c of cliffs) {
        const columns = new Map();
        const values = [];
        for (let i = 0; i < position.count; i++) {
          const x = position.getX(i) - c.cx;
          const z = position.getZ(i) - c.cz;
          const along = x * c.tx + z * c.tz;
          const up = -(x * c.nx + z * c.nz + cliffWobble(c, along)) / c.run;
          if (Math.abs(along) > c.halfLength * 0.35 || up < 0.08 || up > 0.92 || outerSoil.getY(i) <= 0) continue;
          const value = outerSoil.getX(i);
          assert.ok(value >= 1 && value <= 2, `face value ${value} is in [1, 2]`);
          values.push(value);
          const key = along.toFixed(1);
          if (!columns.has(key)) columns.set(key, []);
          columns.get(key).push({ height: position.getY(i), value });
        }
        assert.ok(values.length > 10, `${c.id}: sampled the face`);
        assert.ok(Math.min(...values) < 1.1, `${c.id}: foot is about 1`);
        assert.ok(Math.max(...values) > 1.9, `${c.id}: lip is about 2`);
        let compared = 0;
        for (const column of columns.values()) {
          column.sort((a, b) => a.height - b.height);
          for (let j = 1; j < column.length; j++) {
            const a = column[0],
              b = column[j];
            if (b.height - a.height < 0.5) continue;
            assert.ok(b.value > a.value, `${c.id}: encoding increases with face height`);
            compared++;
          }
        }
        assert.ok(compared > 10, `${c.id}: compared vertical face samples`);
      }
    } finally {
      geometry.dispose();
    }
  });

  test(`cliff encoding preserves interior and distant exterior masks (index ${index})`, () => {
    const level = createLevel(index);
    const cliffs = outerHillSections(level).bareSections.filter((c) => c.material === 'dirt');
    const geometry = groundMesh(level);
    try {
      const { position, outerSoil } = geometry.attributes;
      let inside = 0,
        outside = 0,
        near = 0,
        paddedGrass = 0;
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          z = position.getZ(i);
        const b = level.bounds;
        const distance = Math.hypot(Math.max(b.minX - x, x - b.maxX, 0), Math.max(b.minZ - z, z - b.maxZ, 0));
        if (distance <= 0) {
          assert.equal(outerSoil.getX(i), 0, `inside fence at ${x}, ${z}`);
          inside++;
        } else {
          const inBand = cliffs.some((c) => {
            if (x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) return false;
            const rx = x - c.cx,
              rz = z - c.cz;
            const along = rx * c.tx + rz * c.tz;
            if (Math.abs(along) >= c.halfLength) return false;
            const { foot, lip } = earthBand(c, along);
            if (lip - foot < 0.05) return false;
            const up = -(rx * c.nx + rz * c.nz + cliffWobble(c, along)) / c.run;
            // The shader also shades grass within 1.6 metres of the foot and lip.
            return up >= foot - 1.6 / c.run && up <= lip + 1.6 / c.run;
          });
          if (inBand) {
            assert.ok(outerSoil.getX(i) >= 1 && outerSoil.getX(i) <= 2, `padded cliff band at ${x}, ${z}`);
            near++;
            if (outerCliffSurface(level, x, z).bare <= 0 && outerSoil.getX(i) > 1) paddedGrass++;
          } else {
            assert.equal(outerSoil.getX(i), 1, `exterior away from dirt cliff bands at ${x}, ${z}`);
            outside++;
          }
        }
      }
      assert.ok(inside > 0 && outside > 0 && near > 0, 'checked interior, distant exterior and padded cliff band');
      assert.ok(paddedGrass > 0, 'grass beside the cliff retains height encoding for brow and foot shading');
    } finally {
      geometry.dispose();
    }
  });
}

test('all-green level keeps binary outer soil masks and no bare faces', () => {
  const level = createLevel(5);
  assert.equal(outerHillSections(level).bareSections.length, 0);
  const geometry = groundMesh(level);
  try {
    const { position, outerSoil } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const b = level.bounds,
        x = position.getX(i),
        z = position.getZ(i);
      const outside = x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ;
      assert.equal(outerSoil.getX(i), outside ? 1 : 0);
      assert.ok(outerSoil.getY(i) < 0);
    }
  } finally {
    geometry.dispose();
  }
});

for (const index of [0, 6]) {
  test(`dirt shading excludes rock cliffs and fades before dirt ends (index ${index})`, () => {
    const level = createLevel(index);
    const geometry = groundMesh(level);
    try {
      const { position, outerSoil, dirtCliff } = geometry.attributes;
      assert.ok(dirtCliff, 'dirt shading has a separate mask from the exterior flag and height');
      const sections = outerHillSections(level).bareSections;
      let rock = 0,
        tail = 0,
        fading = 0,
        full = 0;
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          z = position.getZ(i);
        const mask = dirtCliff.getX(i);
        assert.ok(mask >= 0 && mask <= 1);
        for (const c of sections) {
          const rx = x - c.cx,
            rz = z - c.cz;
          const along = rx * c.tx + rz * c.tz;
          const up = -(rx * c.nx + rz * c.nz + cliffWobble(c, along)) / c.run;
          if (Math.abs(along) >= c.halfLength) continue;
          if (c.material === 'rock') {
            if (up < -0.5 || up > 1.5) continue;
            assert.equal(mask, 0, 'rock backing and grass rim use the original shading');
            assert.equal(outerSoil.getX(i), 1);
            rock++;
          } else {
            if (up < 0 || up > 1) continue;
            const { foot, lip } = earthBand(c, along);
            const width = lip - foot;
            if (width <= 0.05) {
              assert.equal(mask, 0, 'no dirt foot shading beyond the tapered face');
              assert.equal(outerSoil.getX(i), 1, 'no dirt height encoding beyond the tapered face');
              tail++;
            } else if (width < 0.44) {
              assert.ok(mask < 1, 'narrow tips fade toward the original hillside shading');
              if (mask > 0) fading++;
            } else if (Math.abs(along) < c.halfLength * 0.35 && outerSoil.getY(i) > 0) {
              assert.equal(mask, 1, 'central dirt face look is preserved');
              full++;
            }
          }
        }
      }
      assert.ok(
        rock > 0 && tail > 0 && fading > 0 && full > 0,
        'sampled rocks, ended tips, fading tips and full dirt faces',
      );
    } finally {
      geometry.dispose();
    }
  });
}

test('cliff layer coordinate follows actual elevation across all slopes and turns', () => {
  for (const { index, geometry } of earthCliffLevels) {
    const { position, cliffLayer, dirtCliff } = geometry.attributes;
    assert.ok(cliffLayer, `level ${index + 1}: elevation layer attribute exists`);
    let samples = 0;
    for (let i = 0; i < position.count; i++) {
      if (dirtCliff.getX(i) <= 0) continue;
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i);
      assert.ok(
        Math.abs(cliffLayer.getX(i) - y) <= 0.026,
        'layer elevation wavers at most 2.5cm, independent of face slope',
      );
      const expected = y + 0.025 * Math.sin(x * 0.1 + z * 0.13);
      assert.ok(
        Math.abs(cliffLayer.getX(i) - expected) < 0.00001,
        'layer uses rendered elevation rather than foot/lip share or UV',
      );
      samples++;
    }
    assert.ok(samples > 10);
  }
});

test('rock face pattern has its own mask and never colours dirt or the field', () => {
  for (const index of [6, 53]) {
    const level = createLevel(index),
      geometry = groundMesh(level);
    try {
      const { position, cliffRock } = geometry.attributes;
      assert.ok(cliffRock, 'rock face has a pattern mask');
      let stone = 0;
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          z = position.getZ(i),
          b = level.bounds;
        if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) assert.equal(cliffRock.getY(i), -1);
        if (cliffRock.getY(i) > 0) {
          stone++;
          assert.ok(
            outerHillSections(level).bareSections.some((c) => {
              const along = (x - c.cx) * c.tx + (z - c.cz) * c.tz;
              const up = -((x - c.cx) * c.nx + (z - c.cz) * c.nz + cliffWobble(c, along)) / c.run;
              return c.material === 'rock' && Math.abs(along) < c.halfLength && up > -0.5 && up < 1.5;
            }),
            'stone only on rock cliff faces',
          );
        }
      }
      assert.ok(stone > 10);
    } finally {
      geometry.dispose();
    }
  }
});

test('every cliff level keeps unfolded ground including rock-only levels', () => {
  for (const number of [1, 7, 21, 26, 28, 33, 44, 48, 54, 63, 77, 98, 99]) {
    const cached = earthCliffLevels.find(({ index }) => index === number - 1);
    const geometry = cached?.geometry ?? groundMesh(createLevel(number - 1));
    try {
      const p = geometry.attributes.position,
        ids = geometry.index.array;
      for (let t = 0; t < ids.length; t += 3) {
        const [a, b, c] = [ids[t], ids[t + 1], ids[t + 2]];
        const area =
          (p.getZ(b) - p.getZ(a)) * (p.getX(c) - p.getX(a)) - (p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a));
        assert.ok(area > -0.0011, `level ${number}: ground triangle folded`);
      }
    } finally {
      if (!cached) geometry.dispose();
    }
  }
});

test('outer boulders, cliff rubble and trees clear every outer trunk base', () => {
  const stone = pastureRockGeometry().attributes.position;
  for (let i = 0; i < 100; i++) {
    const level = createLevel(i);
    const sites = outerScenerySites(level);
    const trees = sites.filter((s) => s.kind === 'tree');
    const clear = (x, z, radius) => {
      for (const tree of trees)
        assert.ok(
          Math.hypot(x - tree.x, z - tree.z) >= radius + 0.75 * tree.scale - 1e-5,
          `level ${i + 1}: rock at ${x},${z} overlaps trunk at ${tree.x},${tree.z}`,
        );
    };
    for (const rock of sites.filter((s) => s.kind === 'rock')) clear(rock.x, rock.z, 1.03 * rock.scale);
    trees.forEach((a, j) => {
      for (const b of trees.slice(j + 1))
        assert.ok(
          Math.hypot(a.x - b.x, a.z - b.z) >= 0.75 * (a.scale + b.scale) - 1e-5,
          `level ${i + 1}: trunks overlap at ${a.x},${a.z}`,
        );
    });
    // The drawn boulder shifts sideways on a slope, so also check its posed mesh against the trunks.
    const vertex = new THREE.Vector3();
    for (const [j, rock] of sites.filter((s) => s.kind === 'rock').entries()) {
      const ground = (x, z) => visibleGroundHeight(level, x, z);
      const pose = outerRockPose(ground, rock.x, rock.z, rock.scale, rock.heading, j);
      const near = trees.filter((t) => Math.hypot(t.x - rock.x, t.z - rock.z) < 6);
      if (!near.length) continue;
      for (let k = 0; k < stone.count; k++) {
        vertex.fromBufferAttribute(stone, k).multiply(pose.scale).applyQuaternion(pose.quaternion).add(pose.position);
        for (const tree of near)
          assert.ok(
            Math.hypot(vertex.x - tree.x, vertex.z - tree.z) >= 0.75 * tree.scale,
            `level ${i + 1}: boulder ${j} enters a trunk`,
          );
      }
    }
    for (const mesh of buildOuterCliffs(level, (x, z) => visibleGroundHeight(level, x, z))) {
      try {
        const matrix = new THREE.Matrix4();
        const position = new THREE.Vector3(),
          scale = new THREE.Vector3(),
          rotation = new THREE.Quaternion();
        for (let j = 0; j < mesh.count; j++) {
          mesh.getMatrixAt(j, matrix);
          matrix.decompose(position, rotation, scale);
          clear(position.x, position.z, 1.03 * scale.x);
        }
      } finally {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    }
  }
});

test('interior boulders clear every interior trunk base across the campaign', () => {
  for (let i = 0; i < 100; i++) {
    const { obstacles } = createLevel(i);
    for (const rock of obstacles.filter((o) => o.kind === 'rock'))
      for (const tree of obstacles.filter((o) => o.kind !== 'rock'))
        assert.ok(
          Math.hypot(rock.x - tree.x, rock.z - tree.z) >= rock.radius + 0.75 * tree.radius * 1.45,
          `level ${i + 1}: interior rock overlaps trunk`,
        );
  }
});
