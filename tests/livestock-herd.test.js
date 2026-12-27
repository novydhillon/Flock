import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Object3D, Vector3 } from 'three';
import { GLSLNodeBuilder, WGSLNodeBuilder } from 'three/webgpu';
import motion from '../src/assets/actors/livestock-motion.json' with { type: 'json' };
import reference from '../art/reference-dimensions.json' with { type: 'json' };
import { livestockVariant, updateGait } from '../src/rendering/animation/livestock-gait.js';
import { createLivestockHerd } from '../src/rendering/livestock-herd.js';
import { getModelAsset, loadModelAssets } from '../src/rendering/model-assets.js';
import { loadBakedModels } from './helpers/baked-models.js';
import { buildNodeGraph } from './helpers/node-builder.js';

const BONES = 20,
  WIDTH = BONES * 3 + 1;
const SPECIES = ['sheep', 'cow'];
const models = {};
let type, mesh, variants;

before(async () => {
  await loadBakedModels((id) => SPECIES.includes(id));
  for (const name of SPECIES)
    getModelAsset(name).scene.traverse((object) => {
      if (object.isSkinnedMesh) models[name] = object;
    });
});

/** One test per species, on its own export. */
function each(title, body) {
  for (const name of SPECIES)
    test(`${name}: ${title}`, () => {
      type = name;
      mesh = models[name];
      ({ variants } = motion.livestock.skinned[name]);
      body();
    });
}

function flock(count = 6) {
  const level = { seed: 5, animals: Array.from({ length: count }, (_, id) => ({ id, type, vx: 0, vz: 0 })) },
    indices = level.animals.map((_, i) => i),
    poses = level.animals.map((animal, i) => {
      const pose = new Object3D();
      pose.position.set(i * 2, 0, 0);
      pose.updateMatrix();
      updateGait(pose.userData, animal, 0, 1 / 60, i);
      return pose;
    });
  return { level, indices, poses, herd: createLivestockHerd(type, level, indices) };
}

/** The model's bounds with one horn set, or without horns. */
function bounds(set = 0) {
  const { position, uv1 } = mesh.geometry.attributes,
    box = new Box3(),
    point = new Vector3();
  for (let i = 0; i < position.count; i++)
    if ([0, set].includes(Math.round(uv1.getY(i)))) box.expandByPoint(point.fromBufferAttribute(position, i));
  return box;
}

each('the model keeps the size of the one it replaces', () => {
  // The recipe sheep has no horns; the recipe cow's height includes its own.
  const box = bounds(type === 'cow' ? 1 : 0),
    size = box.getSize(new Vector3()),
    { height, length, tolerance } = reference[type];
  assert.ok(Math.abs(size.y / height - 1) < tolerance, `${size.y} m high`);
  assert.ok(Math.abs(size.z / length - 1) < tolerance, `${size.z} m long`);
  assert.ok(Math.abs(box.min.y) < 0.01, 'the hooves stand on the ground');
});

each('every horn set a variant names is in the model, and only the sheep grows wool', () => {
  const { position, uv1 } = mesh.geometry.attributes,
    horns = {};
  let wool = 0;
  for (let i = 0; i < position.count; i++) {
    const set = uv1.getY(i);
    assert.ok(Math.abs(set - Math.round(set)) < 0.01, `horn set ${set} is a whole number`);
    if (set < 0.5) wool += uv1.getX(i) > 0.4;
    else {
      assert.ok(uv1.getX(i) < 0.01, 'horns do not swell');
      horns[Math.round(set)] = (horns[Math.round(set)] ?? 0) + 1;
    }
  }
  const named = [...new Set(variants.map(({ accessory }) => accessory))].filter(Boolean).sort();
  assert.deepEqual(Object.keys(horns).map(Number), named);
  assert.ok(Object.values(horns).every((count) => count > 60));
  assert.equal(wool > 300, type === 'sheep');
});

test('the cow has short, long and stubby horns', () => {
  const { position, uv1 } = models.cow.geometry.attributes;
  // How far the tips stand from the middle of the head, and how high they reach.
  const reach = [1, 2, 3].map((set) => {
    const box = new Box3(),
      point = new Vector3();
    for (let i = 0; i < position.count; i++)
      if (Math.round(uv1.getY(i)) === set) box.expandByPoint(point.fromBufferAttribute(position, i));
    return box.max;
  });
  const [short, long, stubs] = reach;
  assert.ok(long.x > short.x * 1.2, `the long pair spreads ${long.x} m against ${short.x} m`);
  assert.ok(stubs.y < short.y - 0.05, `the stubs reach ${stubs.y} m against ${short.y} m`);
});

each('no two triangles share a texel, so no part wears the paint of another', () => {
  const { index } = mesh.geometry,
    { uv } = mesh.geometry.attributes,
    size = 512,
    owner = new Int32Array(size * size).fill(-1);
  let shared = 0,
    used = 0;
  for (let face = 0; face < index.count / 3; face++) {
    const [a, b, c] = [0, 1, 2].map((k) => {
        const i = index.getX(face * 3 + k);
        return [uv.getX(i) * size, uv.getY(i) * size];
      }),
      side = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]),
      area = side(a, b, ...c);
    for (const point of [a, b, c]) assert.ok(point.every((value) => value >= 0 && value <= size));
    for (let y = Math.floor(Math.min(a[1], b[1], c[1])); y < Math.max(a[1], b[1], c[1]); y++)
      for (let x = Math.floor(Math.min(a[0], b[0], c[0])); x < Math.max(a[0], b[0], c[0]); x++) {
        const at = [x + 0.5, y + 0.5];
        if ([side(a, b, ...at), side(b, c, ...at), side(c, a, ...at)].some((value) => value * area <= 0)) continue;
        used++;
        if (owner[y * size + x] >= 0) shared++;
        owner[y * size + x] = face;
      }
  }
  assert.ok(used > size * size * 0.5, `the skin fills ${used} texels`);
  assert.ok(shared < used * 0.001, `${shared} texels are shared`);
});

each('every joint sits inside the body it moves', () => {
  const box = new Box3().setFromBufferAttribute(mesh.geometry.attributes.position);
  for (const [i, inverse] of mesh.skeleton.boneInverses.entries()) {
    const joint = new Vector3().setFromMatrixPosition(inverse).negate();
    assert.ok(box.distanceToPoint(joint) < 0.002, mesh.skeleton.bones[i].name);
  }
});

each('a herd draws only its visible animals, compacted, each with its own bones and look', () => {
  const { level, poses, herd } = flock(),
    { data } = herd.mesh.userData.herdTexture.image;
  poses[4].userData.graze = 1;
  herd.write([4, 1], poses);
  const look = (slot) => [...data.slice((slot * WIDTH + BONES * 3) * 4, (slot * WIDTH + WIDTH) * 4 - 1)];
  for (const [slot, index] of [4, 1].entries()) {
    const { coat, swell, accessory } = variants[livestockVariant(type, level.seed, index)];
    assert.deepEqual(look(slot), [coat, Math.fround(swell), accessory]);
  }
  const bones = (slot) => data.slice(slot * WIDTH * 4, (slot * WIDTH + BONES * 3) * 4);
  assert.ok(
    bones(0).some((value, i) => Math.abs(value - bones(1)[i]) > 0.1),
    'one grazes while the other stands',
  );
  assert.ok(
    bones(2).every((value) => value === 0),
    'hidden animals cost nothing',
  );
  assert.equal(herd.mesh.instanceMatrix.array[12], 8, 'the first row belongs to animal 4');
});

each('the culling radius covers every variant in a full run', () => {
  const { herd } = flock();
  const { position } = mesh.geometry.attributes,
    point = new Vector3();
  let farthest = 0;
  for (let i = 0; i < position.count; i++)
    farthest = Math.max(farthest, point.fromBufferAttribute(position, i).length());
  for (const { scale, swell } of variants) assert.ok(herd.radius >= (farthest + swell) * scale);
});

each('the herd texture goes with the herd while the model stays cached', () => {
  const { herd } = flock();
  let gone = 0;
  herd.mesh.userData.herdTexture.addEventListener('dispose', () => gone++);
  mesh.geometry.addEventListener('dispose', () => assert.fail('shared geometry'));
  herd.mesh.dispose();
  assert.equal(gone, 1);
});

for (const [name, Builder] of [
  ['WGSL', WGSLNodeBuilder],
  ['GLSL', GLSLNodeBuilder],
])
  each(`the ${name} program skins from the herd texture and picks a coat cell`, () => {
    const { herd } = flock(),
      { vertexShader, fragmentShader } = buildNodeGraph(Builder, herd.mesh);
    const reads = vertexShader.match(name === 'WGSL' ? /textureLoad\(/g : /texelFetch\(/g) ?? [];
    assert.ok(reads.length >= 13, `${reads.length} reads: three rows of four bones and the look`);
    for (const attribute of ['skinIndex', 'skinWeight', 'uv1']) assert.match(vertexShader, new RegExp(attribute));
    assert.match(vertexShader, /abs\(/, 'a horn shows only when its set is the one of its animal');
    assert.match(fragmentShader, name === 'WGSL' ? /textureSample/ : /texture\(/);
  });

each('a program built for one level reads the herd texture of the next', () => {
  const first = flock().herd.mesh,
    second = flock(3).herd.mesh;
  for (const Builder of [WGSLNodeBuilder, GLSLNodeBuilder]) {
    const builder = buildNodeGraph(Builder, first),
      bound = () =>
        builder
          .getBindings()
          .flatMap(({ bindings }) => bindings)
          .filter(({ isSampledTexture, texture }) => isSampledTexture && texture.isDataTexture);
    assert.ok(bound().length > 0);
    // three keeps the built program for later objects with the same material and updates its nodes for each draw.
    for (const { userData } of [first, second, first]) {
      for (const node of builder.updateNodes)
        if (node.isTextureNode && node.updateType === 'object') node.update({ object: { userData } });
      for (const binding of bound()) {
        binding.update();
        assert.equal(binding.texture, userData.herdTexture);
      }
    }
  }
});

test('without the skinned model there is no herd, so the recipe model draws', async () => {
  const level = { seed: 1, animals: [{ id: 0, type: 'sheep' }] };
  await loadModelAssets({}, {});
  for (const name of SPECIES) assert.equal(createLivestockHerd(name, level, [0]), undefined);
});
