import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import * as THREE from 'three';
import { GLSLNodeBuilder, WGSLNodeBuilder } from 'three/webgpu';
import rig from '../src/assets/actors/dog-rig.json' with { type: 'json' };
import { applyDogPose } from '../src/rendering/animation/pip-motion.js';
import { applyClaySurface, createDogModel } from '../src/rendering/border-collie.js';
import { loadModelAssets } from '../src/rendering/model-assets.js';
import { materialPatches } from '../src/rendering/tsl/patch-registry.js';
import { POSES } from '../scripts/lib/dog-views.mjs';
import { loadBakedDogs } from './helpers/dog-models.js';
import { buildNodeGraph } from './helpers/node-builder.js';

before(loadBakedDogs);
after(() => loadModelAssets({}, { loadAsync() {} }));

const COLLIES = ['pip', 'buddy'].flatMap((catalogId) =>
  ['gameplay', 'preview'].map((variant) => ({ catalogId, variant, name: `${catalogId} ${variant}` })),
);

function posed({ catalogId, variant, coat }, pose = 'stand') {
  const dog = createDogModel({ catalogId, coat }, { variant });
  const { weights = [], ...motion } = POSES[pose];
  Object.assign(dog.userData.motion, motion);
  dog.userData.motion.poseWeights.forEach((_, i, all) => (all[i] = weights[i] ?? 0));
  applyDogPose(dog);
  dog.updateMatrixWorld(true);
  return dog;
}

function skinnedVertices(dog) {
  const { skin } = dog.userData;
  const { count } = skin.geometry.attributes.position;
  return Array.from({ length: count }, (_, i) =>
    skin.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(skin.matrixWorld),
  );
}

/** Vertices that share a place are one point of the sculpt; UV seams split them in the export. */
function pieces({ geometry }) {
  const { position } = geometry.attributes;
  const places = new Map();
  const place = Array.from({ length: position.count }, (_, i) => {
    const key = [position.getX(i), position.getY(i), position.getZ(i)].map((v) => Math.round(v * 1e5)).join();
    if (!places.has(key)) places.set(key, places.size);
    return places.get(key);
  });
  const parent = Array.from({ length: places.size }, (_, i) => i);
  const find = (i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  const index = geometry.index.array;
  for (let i = 0; i < index.length; i += 3) {
    parent[find(place[index[i]])] = find(place[index[i + 1]]);
    parent[find(place[index[i]])] = find(place[index[i + 2]]);
  }
  return new Set(parent.map((_, i) => find(i))).size;
}

for (const collie of COLLIES) {
  test(`${collie.name}: the standing sculpt keeps its size and puts four paws on the ground`, () => {
    const dog = posed(collie);
    const box = new THREE.Box3().setFromPoints(skinnedVertices(dog));
    const [height, length] = collie.catalogId === 'pip' ? [1.62, 2.28] : [1.5, 2.12];
    const size = box.getSize(new THREE.Vector3());
    assert.ok(Math.abs(size.y - height) < 0.05, `height ${size.y}`);
    assert.ok(Math.abs(size.z - length) < 0.06, `length ${size.z}`);
    assert.ok(Math.abs(box.min.y) < 0.03, `sole height ${box.min.y}`);
    const vertices = skinnedVertices(dog);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const low = Math.min(...vertices.filter((v) => v.x * x > 0.05 && v.z * z > 0.1).map((v) => v.y));
        assert.ok(low < 0.03, `paw ${x},${z} hangs at ${low}`);
      }
  });

  test(`${collie.name}: one closed sculpt, so no joint can open a gap`, () => {
    assert.equal(pieces(posed(collie).userData.skin), 1);
  });

  test(`${collie.name}: a rollover rests on its lowest skinned point`, () => {
    for (const weight of [0.2, 0.5, 1]) {
      const dog = posed(collie);
      dog.userData.motion.poseWeights[4] = dog.userData.motion.idleWeight = weight;
      applyDogPose(dog);
      dog.updateMatrixWorld(true);
      const lowest = Math.min(...skinnedVertices(dog).map(({ y }) => y));
      assert.ok(Math.abs(lowest) < 1e-4, `at ${weight} the lowest point is ${lowest}`);
    }
  });

  test(`${collie.name}: the jaw and the head share no skin ahead of the mouth corners`, () => {
    const { geometry, skeleton } = posed(collie).userData.skin;
    const { skinIndex, skinWeight } = geometry.attributes;
    const heldBy = (vertex, name) =>
      [0, 1, 2, 3].some(
        (slot) =>
          skeleton.bones[skinIndex.getComponent(vertex, slot)].name === name &&
          skinWeight.getComponent(vertex, slot) > 0.9,
      );
    const index = geometry.index.array;
    const bridges = index.filter(
      (from, i) => heldBy(from, 'Jaw') && heldBy(index[i % 3 === 2 ? i - 2 : i + 1], 'Head'),
    ).length;
    // Only the coarse gameplay mesh may join them, in the few edges at the two corners.
    assert.ok(bridges <= (collie.variant === 'gameplay' ? 10 : 0), `${bridges} edges would tear in a bark`);
  });

  test(`${collie.name}: no pose stretches the skin into spikes`, () => {
    const standing = posed(collie);
    const { skeleton, geometry } = standing.userData.skin;
    const { skinIndex, skinWeight } = geometry.attributes;
    const jaw = skeleton.bones.findIndex(({ name }) => name === 'Jaw');
    // The lips are meant to part, so edges held by the jaw are left out.
    const onJaw = (vertex) =>
      [0, 1, 2, 3].some(
        (slot) => skinIndex.getComponent(vertex, slot) === jaw && skinWeight.getComponent(vertex, slot) > 0.02,
      );
    const index = geometry.index.array;
    const edges = Array.from(index, (from, i) => [from, index[i % 3 === 2 ? i - 2 : i + 1]]);
    const checked = edges.filter((edge) => !edge.some(onJaw));
    const lengths = (dog) => {
      const points = skinnedVertices(dog);
      return checked.map(([from, to]) => points[from].distanceTo(points[to]));
    };
    const rest = lengths(standing);
    for (const pose of Object.keys(POSES)) {
      // Shoulders and neck do stretch; a vertex on the wrong bone pulls its short edges out many times over.
      const torn = lengths(posed(collie, pose)).filter((length, i) => !(length < 3 * rest[i] + 0.08));
      assert.deepEqual(torn, [], pose);
    }
  });

  test(`${collie.name}: alternate coats recolour fur and leave eyes, nose and ears alone`, () => {
    const { geometry, userData } = posed(collie).userData.skin;
    assert.equal(userData.flockCoatMask, true);
    const [first, second] = [geometry.attributes.uv1, geometry.attributes.uv2];
    let fur = 0;
    let bare = 0;
    for (let i = 0; i < first.count; i++) {
      const weights = [first.getX(i), first.getY(i), second.getX(i)];
      const total = weights[0] + weights[1] + weights[2];
      assert.ok(weights.every((weight) => weight >= 0) && total < 1.01, `vertex ${i}: ${weights}`);
      if (total > 0.9) fur++;
      if (total < 0.1) bare++;
    }
    assert.ok(fur > 0.7 * first.count && bare > 0.01 * first.count, `${fur} fur and ${bare} bare of ${first.count}`);
  });
}

test('Pip and Buddy draw only the outside of their closed sculpts', () => {
  for (const collie of COLLIES) assert.equal(posed(collie).userData.skin.material.side, THREE.FrontSide, collie.name);
});

test('the clay surface belongs to the Pip and Buddy previews only', () => {
  const patches = (catalogId, variant, coat) =>
    materialPatches(createDogModel({ catalogId, coat }, { variant }).userData.skin.material).map(({ name }) => name);
  for (const { catalogId, variant, name } of COLLIES) {
    assert.deepEqual(patches(catalogId, variant), variant === 'preview' ? ['clay'] : [], name);
  }
  assert.deepEqual(patches('dog-3', 'preview'), []);
  assert.deepEqual(patches('pip', 'preview', 'auburn-white'), ['dogCoat', 'clay']);
});

test('no two triangles of a dog share texels', () => {
  for (const catalogId of ['pip', 'buddy']) {
    for (const [variant, size] of [
      ['gameplay', 512],
      ['preview', 1024],
    ]) {
      const { geometry } = posed({ catalogId, variant }).userData.skin;
      const { uv } = geometry.attributes;
      const index = geometry.index.array;
      const taken = new Uint8Array(size * size);
      let shared = 0;
      for (let i = 0; i < index.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => [
          uv.getX(index[i + k]) * size - 0.5,
          uv.getY(index[i + k]) * size - 0.5,
        ]);
        const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        if (Math.abs(area) < 1e-6) continue;
        for (let y = Math.ceil(Math.min(a[1], b[1], c[1])); y <= Math.max(a[1], b[1], c[1]); y++) {
          for (let x = Math.ceil(Math.min(a[0], b[0], c[0])); x <= Math.max(a[0], b[0], c[0]); x++) {
            const v = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / area;
            const w = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area;
            // The margin skips texels on an edge that two neighbours share.
            if (v < 0.02 || w < 0.02 || v + w > 0.98) continue;
            shared += taken[y * size + x];
            taken[y * size + x] = 1;
          }
        }
      }
      assert.equal(shared, 0, `${catalogId} ${variant}: ${shared} texels are painted twice`);
    }
  }
});

test('Buddy has a younger build than Pip: a larger head for his height and body', () => {
  const share = (catalogId, variant) => {
    const dog = posed({ catalogId, variant });
    const { skeleton, geometry } = dog.userData.skin;
    const { skinIndex, skinWeight } = geometry.attributes;
    const head = new THREE.Box3();
    const whole = new THREE.Box3();
    skinnedVertices(dog).forEach((point, i) => {
      whole.expandByPoint(point);
      const strongest = [0, 1, 2, 3].reduce((best, slot) =>
        skinWeight.getComponent(i, slot) > skinWeight.getComponent(i, best) ? slot : best,
      );
      if (skeleton.bones[skinIndex.getComponent(i, strongest)].name === 'Head') head.expandByPoint(point);
    });
    return (head.max.y - head.min.y) / (whole.max.y - whole.min.y);
  };
  for (const variant of ['gameplay', 'preview']) {
    const [pip, buddy] = [share('pip', variant), share('buddy', variant)];
    assert.ok(buddy > pip * 1.1, `${variant}: head is ${buddy} of Buddy's height and ${pip} of Pip's`);
  }
});

test('alternate coats read colour edges from the texture on Pip and Buddy only', () => {
  const painted = (catalogId, variant) => {
    const { material } = createDogModel({ catalogId, coat: 'blonde-auburn' }, { variant }).userData.skin;
    return materialPatches(material).find(({ name }) => name === 'dogCoat').paintedBorders;
  };
  for (const { catalogId, variant, name } of COLLIES) assert.equal(painted(catalogId, variant), true, name);
  assert.equal(painted('dog-3', 'gameplay'), false);
});

test('clay and plain materials never share a compiled program, and two clay materials do', () => {
  const clay = () => {
    const material = new THREE.MeshStandardMaterial();
    applyClaySurface(material);
    return material;
  };
  const material = clay();
  assert.notEqual(material.customProgramCacheKey(), new THREE.MeshStandardMaterial().customProgramCacheKey());
  assert.equal(material.customProgramCacheKey(), clay().customProgramCacheKey());
  assert.deepEqual(materialPatches(material), [{ name: 'clay', ...rig.material.clay }]);
});

for (const Builder of [WGSLNodeBuilder, GLSLNodeBuilder]) {
  test(`${Builder.name}: the clay graph builds alone and over an alternate coat`, () => {
    for (const coat of [undefined, 'auburn-white', 'blonde-auburn']) {
      const { skin } = createDogModel({ catalogId: 'buddy', coat }, { variant: 'preview' }).userData;
      const { fragmentShader } = buildNodeGraph(Builder, skin, undefined, { lit: true });
      const { layers, rim } = rig.material.clay;
      for (const [frequency] of layers) assert.ok(fragmentShader.includes(`${frequency}.0`), `relief at ${frequency}`);
      assert.ok(fragmentShader.includes(String(rim[2])), 'edge light');
    }
  });
}
