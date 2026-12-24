import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createTree, createBush, createMaterials } from '../src/rendering/models.js';
import { generateBushClusters, hasRootHedge, footprintGround } from '../src/rendering/environment/vegetation.js';
import { createLevel, canOccupy } from '../src/world/world.js';

function installCanvasStub() {
  const context = {
    createImageData: (width, height) => ({ data: new Uint8ClampedArray(width * height * 4) }),
    putImageData() {},
    fillRect() {},
    beginPath() {},
    ellipse() {},
    fill() {},
  };
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => context }) };
}

function lineDistance(point, points) {
  let result = Infinity;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      dx = b.x - a.x,
      dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    result = Math.min(result, Math.hypot(point.x - a.x - dx * t, point.z - a.z - dz * t));
  }
  return result;
}

test('trees use seamless wood while bushes retain bark and both keep fuller handmade forms', () => {
  installCanvasStub();
  const materials = createMaterials();
  assert.ok(materials.bark.map && materials.bark.bumpMap, 'bark has color and relief detail');
  assert.ok(materials.leaves.map && materials.leavesLight.map && materials.leavesDark.map);
  assert.equal(
    materials.leaves.map,
    materials.leavesLight.map,
    'foliage texture is shared across cached palette materials',
  );
  const tree = createTree(2),
    bush = createBush(1);
  tree.updateMatrixWorld(true);
  bush.updateMatrixWorld(true);
  const treeBounds = new THREE.Box3().setFromObject(tree),
    bushBounds = new THREE.Box3().setFromObject(bush);
  assert.ok(treeBounds.max.y > 3.5, `tree has a visibly taller canopy (${treeBounds.max.y})`);
  assert.ok(treeBounds.max.x - treeBounds.min.x > 2.5, 'the expanded crown remains rounded and broad');
  assert.ok(bushBounds.max.y > 0.8 && bushBounds.max.x - bushBounds.min.x > 1.4);
  const wood = tree.children.filter((child) => child.name === 'tree-wood');
  assert.equal(wood.length, 1, 'trunk and branches form one wood mesh');
  assert.ok(wood[0].geometry.index && wood[0].geometry.attributes.treeCenter);
  assert.notEqual(wood[0].material, materials.bark, 'tree shader does not modify ordinary bush bark');
  assert.equal(wood[0].material.map, null, 'tree wood has no cylindrical texture seam');
  assert.equal(wood[0].material.bumpMap, null);
  assert.ok(wood[0].material.vertexColors && wood[0].geometry.attributes.color);
  assert.ok(tree.getObjectByName('tree-foliage'), 'foliage remains one bounded baked mesh per palette/maturity');
  assert.ok(
    bush.children.filter((child) => child.isMesh).length <= 2,
    'bush detail remains bounded after material baking',
  );
});

test('bush clusters are deterministic, bounded decorations that preserve safe routes and staging', () => {
  const cases = [
    [0, 11],
    [25, 73],
    [99, 203],
  ];
  for (const [index, seed] of cases) {
    const level = createLevel(index, seed),
      placements = generateBushClusters(level);
    assert.deepEqual(placements, generateBushClusters(level), `same level seed gives same bush plan at index ${index}`);
    assert.ok(placements.length <= 24 * 5);
    const clusterIds = new Set(placements.map((plant) => plant.cluster));
    assert.ok(clusterIds.size <= 24);
    for (const plant of placements) {
      assert.ok(plant.variant >= 0 && plant.variant < 3);
      assert.ok(plant.scale >= 0.66 && plant.scale <= 1.14);
      assert.ok(
        canOccupy(level, plant.x, plant.z, 0.55),
        'decorative shrubs do not occupy water, obstacles or blocked ground',
      );
      assert.ok(Math.hypot(plant.x - level.spawn.x, plant.z - level.spawn.z) >= 14);
      assert.ok(Math.hypot(plant.x - level.target.x, plant.z - level.target.z) >= level.target.radius + 11);
      for (const road of level.roads) assert.ok(lineDistance(plant, road.points) >= road.width / 2 + 2.8);
      for (const river of level.rivers) assert.ok(lineDistance(plant, river.points) >= river.width / 2 + 1.4);
    }
    assert.ok(placements.length > 0, `at least some safe habitat exists at index ${index}`);
  }
  assert.equal(generateBushClusters(createLevel(99, 203), { maxClusters: 0 }).length, 0);
});

// FLOCK-119: base bushes on only some trees, and props that sit on the lowest ground.
test('root bushes go to about one tree in three, decided without the decoration random stream', () => {
  let trees = 0,
    hedged = 0;
  for (const index of [0, 9, 24, 49, 74, 99]) {
    const level = createLevel(index);
    for (const obstacle of level.obstacles) {
      if (obstacle.kind === 'rock') continue;
      trees++;
      const first = hasRootHedge(level, obstacle);
      assert.equal(hasRootHedge(level, { ...obstacle }), first, 'same tree, same answer');
      if (first) hedged++;
    }
  }
  assert.ok(trees > 60, 'enough trees to measure');
  assert.ok(hedged / trees > 0.2 && hedged / trees < 0.47, `hedged share ${hedged}/${trees}`);
});

test('footprintGround returns the lowest ground under the footprint and the exact height on flat ground', () => {
  assert.equal(
    footprintGround(() => 2, 5, 5, 1),
    2,
  );
  const slope = (x) => x * 0.5;
  assert.ok(Math.abs(footprintGround(slope, 10, 0, 2) - 4) < 1e-9, 'sits on the downhill edge');
  const dip = (x, z) => (Math.hypot(x - 10, z) < 0.5 ? 0 : 3);
  assert.equal(footprintGround(dip, 10, 0, 2), 0, 'a dip under the centre lowers the base');
});
