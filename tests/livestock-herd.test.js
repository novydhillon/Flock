import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Color, Object3D, Vector3 } from 'three';
import { GLSLNodeBuilder, WGSLNodeBuilder } from 'three/webgpu';
import motion from '../src/assets/actors/livestock-motion.json' with { type: 'json' };
import reference from '../art/reference-dimensions.json' with { type: 'json' };
import { cowPatternSeeds, livestockVariant, updateGait } from '../src/rendering/animation/livestock-gait.js';
import { createLivestockHerd } from '../src/rendering/livestock-herd.js';
import { getModelAsset, loadModelAssets } from '../src/rendering/model-assets.js';
import { loadBakedModels } from './helpers/baked-models.js';
import { buildNodeGraph } from './helpers/node-builder.js';
import { materialPatches } from '../src/rendering/tsl/patch-registry.js';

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
    if (type === 'cow') {
      for (const varying of ['cowPatternKey', 'cowPalette']) {
        const declaration =
          name === 'WGSL'
            ? new RegExp(`@interpolate\\(\\s*flat[^)]*\\)[^\\n]*${varying}`)
            : new RegExp(`flat\\s+(?:in|out) float ${varying}`);
        assert.match(fragmentShader, declaration, 'per-cow integers must not interpolate between pixels');
      }
      assert.match(fragmentShader, /cowPatternKey \/ 65536/, 'all three seed bytes reach the fragment program');
      assert.match(fragmentShader, /smoothstep\( 0\.8, 0\.98,/, 'face blend weights retain their painted colour');
      for (const hex of ['#efe4cd', '#4f5a61', '#474a4e', '#a5673c', '#4a555c'])
        assert.ok(fragmentShader.includes(new Color(hex).r.toString()), `${hex} reaches the shader in linear light`);
    } else assert.doesNotMatch(fragmentShader, /cowPatternKey|cowPalette/);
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

test('the cow hide mask excludes the face on the real export', () => {
  type = 'cow';
  const { herd } = flock(),
    { hideBones } = materialPatches(herd.mesh.material).find(({ name }) => name === 'cowSpots'),
    { skinIndex, skinWeight } = herd.mesh.geometry.attributes,
    face = models.cow.skeleton.bones.flatMap(({ name }, i) =>
      ['Head', 'Jaw', 'EarL', 'EarR', 'LidL', 'LidR'].includes(name) ? [i] : [],
    );
  let checked = 0,
    body = 0;
  for (let i = 0; i < skinIndex.count; i++) {
    let hide = 0,
      head = 0;
    for (let k = 0; k < 4; k++) {
      const bone = skinIndex.getComponent(i, k),
        weight = skinWeight.getComponent(i, k);
      if (hideBones.includes(bone)) hide += weight;
      if (face.includes(bone)) head += weight;
    }
    if (head > 0.5) {
      assert.ok(hide <= 0.8, 'the painted face must have zero procedural mask');
      checked++;
    }
    if (hide >= 0.98) body++;
  }
  assert.ok(checked > 100 && body > 300, 'both protected face and patterned body are present');
  herd.mesh.dispose();
});

test('cow patterns are individual and survive restart and visible-row compaction', () => {
  type = 'cow';
  const first = flock(17),
    second = flock(17);
  const seeds = ({ herd, indices, poses }) => {
    herd.write(indices, poses);
    const { data } = herd.mesh.userData.herdTexture.image;
    return indices.map((_, slot) => data[(slot * WIDTH + BONES * 3) * 4 + 3]);
  };
  const original = seeds(first);
  assert.equal(new Set(original).size, 17, 'each cow needs its own pattern seed');
  assert.deepEqual(seeds(second), original, 'restart preserves patterns');
  first.indices = [16, 0, 7];
  assert.deepEqual(seeds(first), [original[16], original[0], original[7]]);
  first.herd.mesh.dispose();
  second.herd.mesh.dispose();
});

test('cow pattern keys depend on level seed and identity without consuming random numbers', (t) => {
  t.mock.method(Math, 'random', () => assert.fail('presentation must not consume random numbers'));
  const ids = [0, 1, 'cow-2', 'cow-3', 2147483647],
    seeds = cowPatternSeeds(0, ids);
  assert.equal(new Set(seeds).size, ids.length);
  assert.deepEqual(cowPatternSeeds(0, ids), seeds);
  assert.deepEqual(cowPatternSeeds(0, [...ids].reverse()), [...seeds].reverse());
  assert.notDeepEqual(cowPatternSeeds(1, ids), seeds);
  assert.notEqual(cowPatternSeeds(0, ['another-cow'])[0], seeds[0]);
  assert.deepEqual([...new Float32Array(seeds)], seeds, 'the herd texel preserves every key exactly');
  assert.ok(seeds.every((seed) => Number.isInteger(seed) && seed >= 0 && seed < 2 ** 24));
});

test('empty cow pattern lists are valid and duplicate identities are rejected', () => {
  assert.deepEqual(cowPatternSeeds(0, []), []);
  assert.equal(cowPatternSeeds(0, ['only-cow']).length, 1);
  for (const ids of [
    [0, 0],
    ['cow', 'cow'],
    [1, '1'],
  ])
    assert.throws(() => cowPatternSeeds(0, ids), /IDs must be unique/);
});

test('colliding cow pattern keys are resolved uniquely in identity order', () => {
  // This real pair collides after the hash is reduced to an exactly representable Float32 integer.
  const ids = [1899, 2544],
    first = cowPatternSeeds(5, [ids[0]])[0],
    second = cowPatternSeeds(5, [ids[1]])[0];
  assert.equal(first, second, 'the fixture must exercise a collision');
  const together = cowPatternSeeds(5, ids);
  assert.equal(new Set(together).size, ids.length);
  assert.equal(together[0], first);
  assert.deepEqual(cowPatternSeeds(5, [...ids].reverse()), [...together].reverse());
});

test('the herd texture carries identity-based cow patterns and leaves the sheep channel zero', () => {
  for (const species of SPECIES) {
    type = species;
    const { level, poses, herd: initial } = flock(3);
    initial.mesh.dispose();
    level.animals.forEach((animal, i) => {
      animal.id = ['cow-z', 1899, 2544][i];
    });
    const herd = createLivestockHerd(type, level, [2, 0, 1]),
      expected = cowPatternSeeds(
        level.seed,
        level.animals.map(({ id }) => id),
      );
    herd.write([1, 2, 0], poses);
    const { data } = herd.mesh.userData.herdTexture.image;
    for (const [slot, index] of [1, 2, 0].entries())
      assert.equal(data[(slot * WIDTH + BONES * 3) * 4 + 3], species === 'cow' ? expected[index] : 0);
    const before = data.slice();
    herd.write([], poses);
    assert.deepEqual(data, before, 'an empty visible list does not rewrite pattern keys');
    assert.equal(herd.mesh.geometry, models[species].geometry);
    assert.equal(herd.mesh.material, models[species].material);
    herd.mesh.dispose();
    const empty = createLivestockHerd(type, { ...level, animals: [] }, []);
    empty.write([], []);
    assert.equal(empty.mesh.userData.herdTexture.image.data.length, 0);
    empty.mesh.dispose();
  }
});

test('without the skinned model there is no herd, so the recipe model draws', async () => {
  const level = { seed: 1, animals: [{ id: 0, type: 'sheep' }] };
  await loadModelAssets({}, {});
  for (const name of SPECIES) assert.equal(createLivestockHerd(name, level, [0]), undefined);
});
