import { OUTER, visibleGroundHeight } from '../src/world/outer-landscape.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { createLevel, groundHeight, terrainHeight, terrainNormal, GROUND_SURFACE_OFFSET } from '../src/world/world.js';
import {
  installTerrainRelief,
  conformSurface,
  meadowGeometry,
  meadowSurfaceHeight,
  roughPastureEnabled,
  alignAnimalToTerrain,
  drapeGroundGuide,
  alignGroundProp,
} from '../src/rendering/terrain-view.js';
import { roadNetwork, ribbon } from '../src/rendering/surfaces.js';
import { createFlowerPatch, createBridge } from '../src/rendering/models.js';
import { createGateView, createStoneWallView } from '../src/rendering/gate-view.js';
import { WGSLNodeBuilder, GLSLNodeBuilder } from 'three/webgpu';
import { addMaterialPatch, getShared, materialPatches } from '../src/rendering/tsl/patch-registry.js';
import { buildNodeGraph } from './helpers/node-builder.js';

function rollingLevel() {
  for (let seed = 200; seed < 220; seed++) {
    const level = createLevel(19, seed);
    if (level.terrain.enabled) return level;
  }
  throw new Error('No seeded rolling fixture');
}

for (const extent of [20, 60])
  test(`cropped earth-cliff ground covers its full ${extent} m extent`, () => {
    const geometry = meadowGeometry(createLevel(0), extent, extent, 0, 0);
    try {
      const p = geometry.attributes.position,
        indices = geometry.index.array;
      assert.ok(p.array.every(Number.isFinite), 'all cropped vertices are finite');
      let area = 0;
      for (let t = 0; t < indices.length; t += 3) {
        const [a, b, c] = [indices[t], indices[t + 1], indices[t + 2]];
        area +=
          ((p.getZ(b) - p.getZ(a)) * (p.getX(c) - p.getX(a)) - (p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a))) / 2;
      }
      assert.ok(Math.abs(area - extent * extent) < 0.001, `covered ${area} m2 instead of ${extent * extent}`);
    } finally {
      geometry.dispose();
    }
  });

test('rolling ground samples one smooth height field and smooth normals across all grid seams', () => {
  const level = rollingLevel();
  const geometry = meadowGeometry(level, 90, 70, 3, -8);
  const p = geometry.attributes.position,
    n = geometry.attributes.normal;
  assert.ok(p.count < 5000, 'ground mesh budget scales with bounded grid spacing');
  const normal = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      inside = x >= level.bounds.minX && x <= level.bounds.maxX && z >= level.bounds.minZ && z <= level.bounds.maxZ,
      expected = terrainNormal(level, x, z);
    assert.equal(
      p.getY(i),
      Math.fround((inside ? groundHeight(level, x, z) : visibleGroundHeight(level, x, z)) + GROUND_SURFACE_OFFSET),
      'position stores the exact Float32 representation of shared support',
    );
    normal.fromBufferAttribute(n, i);
    if (inside) {
      assert.ok(
        normal.distanceTo(new THREE.Vector3(expected.x, expected.y, expected.z)) < 2e-6,
        'normals follow the smooth gradient rather than individual triangle faces',
      );
    }
  }
  geometry.dispose();
});

test('surface grid preserves road fade and shared edge positions while bounding skinny-triangle growth', () => {
  const source = new THREE.BufferGeometry();
  source.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [0, 0.007, 0, 100, 0.007, 0, 100, 0.007, 0.01, 0, 0.007, 0, 100, 0.007, 0.01, 0, 0.007, 0.01],
      3,
    ),
  );
  source.setAttribute('roadOpacity', new THREE.Float32BufferAttribute([0, 1, 1, 0, 1, 0], 1));
  const height = (x, z) => 0.3 * Math.sin(x / 18) + z * 0.03;
  const geometry = conformSurface(source, height, { spacing: 1.5 });
  assert.ok(geometry.index, 'shared vertices are indexed');
  assert.ok(geometry.attributes.position.count < 1200, 'long thin slivers do not grow quadratically');
  const p = geometry.attributes.position,
    opacity = geometry.attributes.roadOpacity;
  const samples = new Map();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    assert.ok(Math.abs(p.getY(i) - height(x, z) - 0.007) < 2e-7);
    assert.ok(Math.abs(opacity.getX(i) - x / 100) < 1e-6);
    const key = x.toFixed(5) + ',' + z.toFixed(5);
    if (samples.has(key)) assert.ok(Math.abs(samples.get(key) - p.getY(i)) < 1e-7);
    samples.set(key, p.getY(i));
  }
  geometry.dispose();
});

test('large rolling surfaces share a bounded indexed geometry budget', (t) => {
  for (const [index, seed, vertexBudget, triangleBudget] of [
    [19, 201, 50000, 100000],
    [99, undefined, 80000, 150000],
  ]) {
    const level = createLevel(index, seed);
    const geometry = conformSurface(roadNetwork(level.roads), (x, z) => groundHeight(level, x, z));
    const b = level.bounds;
    const ground = meadowGeometry(
      level,
      b.maxX - b.minX + OUTER.apronSize,
      b.maxZ - b.minZ + OUTER.apronSize,
      (b.minX + b.maxX) / 2,
      (b.minZ + b.maxZ) / 2,
    );
    const bytes = (g) =>
      Object.values(g.attributes).reduce((sum, a) => sum + a.array.byteLength, 0) + g.index.array.byteLength;
    const vertices = ground.attributes.position.count + geometry.attributes.position.count;
    const triangles = (ground.index.count + geometry.index.count) / 3;
    // Spend the saved decorative-apron allocation on accurate compact-bank
    // roads, retaining the existing combined ground+road ceilings and bytes.
    assert.ok(vertices < 150000 + vertexBudget, `public level ${index + 1} combined vertex budget: ${vertices}`);
    assert.ok(triangles < 300000 + triangleBudget, `public level ${index + 1} combined triangle budget: ${triangles}`);
    const byteBudget = 150000 * 44 + 300000 * 12 + vertexBudget * 36 + triangleBudget * 12;
    assert.ok(
      bytes(ground) + bytes(geometry) < byteBudget,
      'combined position/normal/UV/color/opacity/index buffers stay within prior allocated ceilings',
    );
    assert.ok(geometry.attributes.position.count < 160000, 'individual road growth stays bounded');
    t.diagnostic(
      `public${index + 1}: ${vertices} vertices, ${triangles} triangles, ${bytes(ground) + bytes(geometry)} buffer bytes`,
    );
    ground.dispose();
    const positions = geometry.attributes.position,
      indices = geometry.index;
    // Interiors reveal interpolation errors which exact vertex samples hide.
    // Roads retain centimetre-scale support accuracy and always clear the
    // actual receiving ground, including where its grid uses another diagonal.
    for (let i = 0; i < indices.count; i += 3)
      for (const weights of [
        [1 / 3, 1 / 3, 1 / 3],
        [0.6, 0.2, 0.2],
      ]) {
        const point = new THREE.Vector3();
        for (let j = 0; j < 3; j++)
          point.addScaledVector(new THREE.Vector3().fromBufferAttribute(positions, indices.getX(i + j)), weights[j]);
        assert.ok(
          Math.abs(point.y - groundHeight(level, point.x, point.z) - 0.007) < 0.025,
          'road triangle follows smooth support within 25mm',
        );
        assert.ok(
          point.y - meadowSurfaceHeight(level, point.x, point.z) > 0.01,
          'road triangle remains above receiving ground',
        );
      }
    geometry.dispose();
  }
});

test('rough pasture is independent, repeatable, mixed and absent from the first five meadows', () => {
  for (let index = 0; index < 5; index++) assert.equal(roughPastureEnabled(createLevel(index)), false);
  const selection = Array.from({ length: 40 }, (_, index) => roughPastureEnabled(createLevel(index + 5)));
  assert.ok(selection.includes(true) && selection.includes(false));
  assert.deepEqual(
    selection,
    Array.from({ length: 40 }, (_, index) => roughPastureEnabled(createLevel(index + 5))),
  );
});

test('all livestock sizes follow support grade while keeping yaw and uniform size', () => {
  const level = rollingLevel();
  for (const type of ['sheep', 'cow'])
    for (const scale of [1, 13 / 12, 7 / 6, 1.25]) {
      const animal = { ...level.animals[0], type, x: level.spawn.x, z: level.spawn.z };
      const pose = new THREE.Object3D();
      pose.scale.setScalar(scale);
      pose.rotation.y = 0.7;
      alignAnimalToTerrain(pose, animal, level);
      assert.equal(pose.rotation.y, 0.7);
      assert.deepEqual(pose.scale.toArray(), [scale, scale, scale]);
      assert.ok(Math.abs(pose.position.y - terrainHeight(level, animal.x, animal.z)) < 0.02);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(pose.quaternion);
      const normal = terrainNormal(level, animal.x, animal.z);
      assert.ok(up.dot(new THREE.Vector3(normal.x, normal.y, normal.z)) > 0.9995);
    }
});

test('gate controls and masonry follow a graded support surface through open and closed states', () => {
  const height = (x, z) => 0.4 + 0.06 * x + 0.025 * z;
  const gate = { x: 2, z: -3, width: 4, heading: 0.7, operable: true, open: false };
  const view = createGateView([gate], height);
  const housings = [];
  view.traverse((object) => {
    if (object.name === 'gate-switch-panel') housings.push(object);
  });
  assert.equal(housings.length, 2);
  for (const housing of housings) assert.ok(housing.position.y > height(housing.position.x, housing.position.z));
  const panel = view.getObjectByName('gate-panel');
  const closed = panel.position.y;
  gate.open = true;
  view.update();
  assert.notEqual(panel.position.y, closed, 'sliding gate follows its new support elevation');
  const walls = createStoneWallView([{ a: { x: -5, z: 1 }, b: { x: 7, z: 4 }, material: 'stone' }], height);
  const matrix = new THREE.Matrix4(),
    center = new THREE.Vector3();
  let stones = 0;
  walls.traverse((mesh) => {
    if (!mesh.isInstancedMesh) return;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      center.setFromMatrixPosition(matrix);
      assert.ok(center.y > height(center.x, center.z));
      stones++;
    }
  });
  assert.ok(stones > 30);
  view.dispose();
  walls.dispose();
});

test('moving ground guidance drapes over receiving grade without accumulated deformation', () => {
  const level = rollingLevel(),
    root = new THREE.Group();
  root.position.set(level.spawn.x, terrainHeight(level, level.spawn.x, level.spawn.z), level.spawn.z);
  root.rotation.y = 0.7;
  root.scale.setScalar(1.0125);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 0.95, 32), new THREE.MeshBasicMaterial());
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  root.add(ring);
  drapeGroundGuide(ring, level, root.position.y);
  const position = ring.geometry.attributes.position,
    point = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    ring.localToWorld(point);
    assert.ok(Math.abs(point.y - terrainHeight(level, point.x, point.z) - 0.0405) < 1e-6);
  }
  const frozen = position.array.slice();
  drapeGroundGuide(ring, level, root.position.y);
  assert.deepEqual(position.array, frozen);
  ring.geometry.dispose();
  ring.material.dispose();
});

test('small flower roots follow the ground tangent while retaining shared cached meshes', () => {
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({
        createImageData: (width, height) => ({ data: new Uint8ClampedArray(width * height * 4) }),
        putImageData() {},
      }),
    }),
  };
  const first = createFlowerPatch(2, 3),
    second = createFlowerPatch(2, 3);
  const height = (x, z) => 0.4 + x * 0.12 - z * 0.07;
  first.position.set(5, height(5, -4), -4);
  first.scale.setScalar(1.2);
  alignGroundProp(first, height, 5, -4);
  first.updateMatrixWorld(true);
  assert.deepEqual(
    first.children.map((mesh) => mesh.geometry),
    second.children.map((mesh) => mesh.geometry),
    'terrain alignment must not bake or clone each flower mesh',
  );
  for (let i = 0; i < 3; i++) {
    const angle = i * 2.39996 + 2,
      radius = Math.sqrt(i / 3) * 0.65;
    const root = new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    first.localToWorld(root);
    assert.ok(Math.abs(root.y - height(root.x, root.z)) < 1e-8, 'every stem root lies on its support plane');
  }
  assert.deepEqual(
    second.quaternion.toArray(),
    [0, 0, 0, 1],
    'cached prototype remains upright for the next placement',
  );
});

test('pool support matches actual ground triangles at their vertices and interiors', () => {
  for (const index of [5, 19, 49, 94, 99]) {
    const level = createLevel(index),
      b = level.bounds;
    if (!level.terrain.enabled) continue;
    const geometry = meadowGeometry(
      level,
      b.maxX - b.minX + OUTER.apronSize,
      b.maxZ - b.minZ + OUTER.apronSize,
      (b.minX + b.maxX) / 2,
      (b.minZ + b.maxZ) / 2,
    );
    const positions = geometry.attributes.position,
      indices = geometry.index;
    for (let i = 0; i < indices.count; i += Math.max(3, Math.floor(indices.count / 500 / 3) * 3)) {
      const a = new THREE.Vector3().fromBufferAttribute(positions, indices.getX(i));
      const c = new THREE.Vector3().fromBufferAttribute(positions, indices.getX(i + 1));
      const d = new THREE.Vector3().fromBufferAttribute(positions, indices.getX(i + 2));
      for (const weights of [
        [1, 0, 0],
        [0.2, 0.3, 0.5],
        [0.6, 0.2, 0.2],
      ]) {
        const point = a
          .clone()
          .multiplyScalar(weights[0])
          .addScaledVector(c, weights[1])
          .addScaledVector(d, weights[2]);
        assert.ok(
          Math.abs(meadowSurfaceHeight(level, point.x, point.z) - point.y) < 2e-7,
          'pool clipping samples the exact receiving ground triangle',
        );
      }
    }
    geometry.dispose();
  }
});

test('dense ground triangle interiors retain support clearance across hills and riverbanks', () => {
  for (const index of [5, 19, 49, 94, 96, 99]) {
    const level = createLevel(index),
      b = level.bounds;
    if (!level.terrain.enabled) continue;
    const geometry = meadowGeometry(
      level,
      b.maxX - b.minX + OUTER.apronSize,
      b.maxZ - b.minZ + OUTER.apronSize,
      (b.minX + b.maxX) / 2,
      (b.minZ + b.maxZ) / 2,
    );
    const positions = geometry.attributes.position,
      indices = geometry.index;
    assert.ok(positions.count < 150000, 'largest supported meadow retains a bounded dense indexed grid');
    for (let i = 0; i < indices.count; i += 3)
      for (const weights of [
        [1 / 3, 1 / 3, 1 / 3],
        [0.6, 0.2, 0.2],
        [0.2, 0.6, 0.2],
        [0.2, 0.2, 0.6],
        [0.5, 0.5, 0],
        [0.5, 0, 0.5],
        [0, 0.5, 0.5],
      ]) {
        const point = new THREE.Vector3();
        for (let j = 0; j < 3; j++)
          point.addScaledVector(new THREE.Vector3().fromBufferAttribute(positions, indices.getX(i + j)), weights[j]);
        if (point.x < b.minX || point.x > b.maxX || point.z < b.minZ || point.z > b.maxZ) continue;
        const error = point.y - groundHeight(level, point.x, point.z) - GROUND_SURFACE_OFFSET;
        assert.ok(
          Math.abs(error) < 0.035,
          `ground triangle follows actual support within its 35mm clearance: ${index + 1}/${error}`,
        );
        assert.ok(
          point.y < groundHeight(level, point.x, point.z),
          'ground never projects above the actor support plane',
        );
      }
    geometry.dispose();
  }
});

test('graded bridge planks keep their complete physical width, support and normals after baking', () => {
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({
        createImageData: (width, height) => ({ data: new Uint8ClampedArray(width * height * 4) }),
        putImageData() {},
      }),
    }),
  };
  for (const length of [8, 20])
    for (const support of [
      (x, z) => 1 + 0.3 * x + 0.2 * z,
      (x, z) => 1 + 0.28 * x + 0.15 * z + 0.05 * Math.sin(x / 2) * Math.cos(z / 5),
    ]) {
      const width = 6,
        bridge = createBridge(width, length, support),
        boards = Math.ceil(length / 0.3);
      bridge.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(),
        up = new THREE.Vector3(),
        expected = new THREE.Vector3();
      let vertices = 0,
        triangles = 0;
      bridge.traverse((mesh) => {
        if (mesh.isMesh) {
          vertices += mesh.geometry.attributes.position.count;
          triangles += mesh.geometry.index.count / 3;
        }
      });
      assert.ok(
        vertices < boards * 230 + 2000 && triangles < boards * 230 + 2000,
        'longer supported spans retain linear bounded geometry growth',
      );
      for (let board = 0; board < boards; board++)
        for (const offset of [0, -0.4, 0.4])
          for (const x of [-width / 2 + 0.005, -width * 0.3, 0, width * 0.3, width / 2 - 0.005]) {
            const z = -length / 2 + ((board + 0.5 + offset) * length) / boards,
              y = support(x, z);
            ray.set(new THREE.Vector3(x, y + 0.06, z), new THREE.Vector3(0, -1, 0));
            ray.far = 0.12;
            const hit = ray.intersectObject(bridge, true)[0];
            assert.ok(hit, 'a real merged plank covers the full shared physical width, including both dry ends');
            assert.ok(
              Math.abs(hit.point.y - y) < 0.003,
              'deck top retains millimetre-scale support clearance across its full width',
            );
            const step = 0.025,
              dx = (support(x + step, z) - support(x - step, z)) / (2 * step),
              dz = (support(x, z + step) - support(x, z - step)) / (2 * step);
            expected.set(-dx, 1, -dz).normalize();
            up.copy(hit.normal).transformDirection(hit.object.matrixWorld);
            assert.ok(up.dot(expected) > 0.99999, 'top normals follow shared support without compound-rotation error');
          }
      bridge.traverse((mesh) => {
        if (mesh.isMesh) mesh.geometry.dispose();
      });
    }
});

test('grass and road relief shading composes material patches and shares a resettable rolling-level switch', () => {
  const enabled = { value: 0 };
  const material = new THREE.MeshStandardMaterial();
  addMaterialPatch(material, { name: 'roadFade' });
  installTerrainRelief(material, enabled);
  const patches = materialPatches(material);
  assert.deepEqual(
    patches.map((p) => p.name),
    ['roadFade', 'terrainRelief'],
  );
  const relief = patches[1];
  assert.equal(getShared(relief.enabled), enabled, 'every relief material reads the one rolling-level switch');
  assert.ok(
    relief.low < 1 && relief.high > 1 && relief.high / relief.low < 1.5,
    'bounded contrast darkens valleys and brightens crests',
  );
  assert.ok(relief.range > 0);
  assert.match(material.customProgramCacheKey(), /:terrain-relief-v1$/);
  const version = material.version;
  enabled.value = 1;
  enabled.value = 0;
  assert.equal(material.version, version, 'flat level disables contrast without recompiling');
  assert.doesNotThrow(() => JSON.stringify(relief));
  material.dispose();
});

test('slope soil blends granular albedo and bump and composes with relief in both shader backends', async () => {
  const { installSlopeSoil } = await import('../src/rendering/terrain-view.js');
  const material = new THREE.MeshStandardMaterial({ map: new THREE.Texture(), bumpMap: new THREE.Texture() });
  const soil = new THREE.Texture(),
    bump = new THREE.Texture();
  installSlopeSoil(material, soil, bump);
  const enabled = { value: 1 };
  installTerrainRelief(material, enabled);
  const [slope, relief] = materialPatches(material);
  assert.equal(slope.name, 'slopeSoil');
  assert.equal(relief.name, 'terrainRelief', 'soil composes with the accepted hill shading');
  assert.equal(getShared(slope.soil), soil);
  assert.equal(getShared(slope.soilBump), bump);
  // Grass holds to ~18 degrees and steep banks are all soil from ~32.
  assert.ok(slope.cosStart > slope.cosFull && slope.cosFull > 0);
  assert.match(material.customProgramCacheKey(), /slope-soil-v1:terrain-relief-v1$/);
  for (const Builder of [WGSLNodeBuilder, GLSLNodeBuilder]) {
    const { fragmentShader } = buildNodeGraph(Builder, new THREE.Mesh(new THREE.PlaneGeometry(), material));
    assert.match(fragmentShader, /dFdx|dpdx/, `${Builder.name} derives the blended bump from screen-space gradients`);
  }
  material.dispose();
  soil.dispose();
  bump.dispose();
});

test('adaptive surface cuts retain discontinuous per-face attributes at shared edges', () => {
  const source = new THREE.BufferGeometry();
  source.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, 0, 0, 4, 0, 0, 0, 0, 4, 4, 0, 0, 4, 0, 4, 0, 0, 4], 3),
  );
  source.setAttribute('roadOpacity', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 1], 1));
  const geometry = conformSurface(source, (x, z) => 0.5 * Math.sin(x) + 0.3 * Math.cos(z));
  const opacity = geometry.attributes.roadOpacity;
  for (let i = 0; i < geometry.index.count; i += 3) {
    const values = [0, 1, 2].map((j) => opacity.getX(geometry.index.getX(i + j)));
    assert.equal(values[0], values[1]);
    assert.equal(
      values[1],
      values[2],
      'refinement preserves each original face attribute instead of copying its neighbour',
    );
  }
  geometry.dispose();
});

test('meadowGeometry and conformSurface preserve exact bit-for-bit buffer digests across rolling levels', () => {
  const digest = (geometry) => {
    const hash = createHash('sha256');
    for (const [name, attr] of Object.entries(geometry.attributes)) {
      // Keep the pre-FLOCK-147 buffers bit-identical; the added cliff-only coordinates
      // are checked numerically in outer-landscape.test.js rather than changing these goldens.
      if (name === 'cliffLayer' || name === 'cliffRock') continue;
      hash.update(`${name}:${attr.itemSize}:${attr.count}:`);
      hash.update(new Uint8Array(attr.array.buffer, attr.array.byteOffset, attr.array.byteLength));
    }
    hash.update(`index:${geometry.index.array.constructor.name}:${geometry.index.count}:`);
    hash.update(
      new Uint8Array(geometry.index.array.buffer, geometry.index.array.byteOffset, geometry.index.array.byteLength),
    );
    return hash.digest('hex').slice(0, 16);
  };
  for (const [index, seed, expected] of [
    [9, 5005, { meadow: '736a69e1736eec04', roadCore: '99fe37283345944d', riverBank: '649d6ac0d8f9a93e' }],
    [5, undefined, { meadow: '73806da7ff71b3eb', roadCore: 'b02204d9c1c65ebf', riverBank: '52c3d6e88f448aef' }],
  ]) {
    const level = createLevel(index, seed);
    const b = level.bounds;
    const groundAt = (x, z) => groundHeight(level, x, z);
    const meadow = meadowGeometry(
      level,
      b.maxX - b.minX + OUTER.apronSize,
      b.maxZ - b.minZ + OUTER.apronSize,
      (b.minX + b.maxX) / 2,
      (b.minZ + b.maxZ) / 2,
    );
    const roadCore = conformSurface(roadNetwork(level.roads, { ragged: true, y: 0.007, seed: level.seed }), groundAt);
    const riverBank = conformSurface(
      ribbon(level.rivers[0].points, level.rivers[0].width + 2.4, { y: 0.002 }),
      groundAt,
    );
    assert.deepEqual(
      { meadow: digest(meadow), roadCore: digest(roadCore), riverBank: digest(riverBank) },
      expected,
      `public level ${index + 1} (seed ${level.seed}) geometry buffers match golden digests`,
    );
    const pos = meadow.attributes.position,
      outerSoil = meadow.attributes.outerSoil,
      dirtCliff = meadow.attributes.dirtCliff;
    assert.ok(outerSoil && outerSoil.itemSize === 2, 'meadow geometry carries the vec2 outerSoil attribute');
    assert.ok(dirtCliff && dirtCliff.itemSize === 1, 'meadow geometry carries the float dirtCliff attribute');
    assert.ok(
      dirtCliff.array.every((value) => value === 0),
      'non-dirt fixtures keep the dirtCliff shading mask neutral',
    );
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i);
      const inside = x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
      if (inside) {
        assert.equal(outerSoil.getX(i), 0, 'interior vertices preserve exact play-field soil thresholds');
        assert.ok(outerSoil.getY(i) < 0, 'interior vertices never take bare outer cliff shading');
      } else if (Math.hypot(Math.max(b.minX - x, x - b.maxX, 0), Math.max(b.minZ - z, z - b.maxZ, 0)) > 2) {
        assert.equal(outerSoil.getX(i), 1, 'outer vertices switch to the exterior hill shader path');
      }
    }
    meadow.dispose();
    roadCore.dispose();
    riverBank.dispose();
  }
});
