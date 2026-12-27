import { measureModelBudget, checkModelBudget, checkSetBudget } from './model-budgets.mjs';
import { measureExport, checkReference } from './measure-livestock.mjs';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import validator from 'gltf-validator';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const catalogFile = 'art/catalog.json';
const moduleId = 'virtual:flock-model-assets';
const identifier = /^[a-z][a-z0-9-]*$/;
const align = (n) => Math.ceil(n / 4) * 4;
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

function pack(model, binary) {
  const json = Buffer.from(JSON.stringify(model));
  const jsonLength = align(json.length);
  const binLength = align(binary.length);
  const out = Buffer.alloc(28 + jsonLength + binLength);
  out.write('glTF');
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(out.length, 8);
  out.writeUInt32LE(jsonLength, 12);
  out.write('JSON', 16);
  out.fill(0x20, 20, 20 + jsonLength);
  json.copy(out, 20);
  out.writeUInt32LE(binLength, 20 + jsonLength);
  out.write('BIN\0', 24 + jsonLength);
  binary.copy(out, 28 + jsonLength);
  return out;
}

function assert(condition, reason) {
  if (!condition) throw new Error(reason);
}

function fail(source, error) {
  return new Error(`${source}: ${error.message}`, { cause: error });
}

function bakeSeparate(path, folder, projectRoot, source, maxBytes) {
  assert(statSync(path).size <= maxBytes * 4, 'source JSON exceeds size budget');
  const model = JSON.parse(readFileSync(path, 'utf8'));
  assert(
    model.asset?.version === '2.0' && model.buffers?.length === 1,
    'expected glTF 2.0 Separate with one local .bin',
  );
  const dependencies = [source];
  const resource = (uri, extensions) => {
    assert(
      typeof uri === 'string' && /^[A-Za-z0-9_.-]+$/.test(uri) && extensions.test(uri),
      `expected an adjacent local dependency, got ${uri}`,
    );
    const file = join(folder, uri);
    const loc = relative(projectRoot, file).split(sep).join('/');
    try {
      assert(realpathSync(file) === file && statSync(file).isFile(), 'dependency must be a regular file');
      assert(statSync(file).size <= maxBytes, 'dependency exceeds asset byte budget');
      dependencies.push(loc);
      return readFileSync(file);
    } catch (error) {
      throw fail(loc, error);
    }
  };
  const bin = resource(model.buffers[0].uri, /\.bin$/i);
  assert(bin.length === model.buffers[0].byteLength, '.bin size differs from buffer.byteLength');
  let length = bin.length;
  const pieces = [bin];
  for (const image of model.images ?? []) {
    if (image.uri === undefined) continue;
    const imageBytes = resource(image.uri, /\.(png|jpe?g)$/i);
    const padding = align(length) - length;
    if (padding) pieces.push(Buffer.alloc(padding));
    length += padding;
    assert(length + imageBytes.length <= maxBytes, 'embedded dependencies exceed asset byte budget');
    image.bufferView = model.bufferViews.length;
    image.mimeType = /\.png$/i.test(image.uri) ? 'image/png' : 'image/jpeg';
    delete image.uri;
    model.bufferViews.push({ buffer: 0, byteOffset: length, byteLength: imageBytes.length });
    pieces.push(imageBytes);
    length += imageBytes.length;
  }
  delete model.buffers[0].uri;
  model.buffers[0].byteLength = length;
  return { model, payload: pack(model, Buffer.concat(pieces)), dependencies };
}

function readBinary(path, source, maxBytes) {
  assert(statSync(path).size <= maxBytes, 'GLB source exceeds asset byte budget');
  const payload = readFileSync(path);
  assert(
    payload.length >= 28 &&
      payload.toString('ascii', 0, 4) === 'glTF' &&
      payload.readUInt32LE(4) === 2 &&
      payload.readUInt32LE(8) === payload.length,
    'expected a GLB 2.0 file',
  );
  const jsonLength = payload.readUInt32LE(12);
  const binHeader = 20 + jsonLength;
  assert(
    jsonLength % 4 === 0 &&
      binHeader + 8 <= payload.length &&
      payload.toString('ascii', 16, 20) === 'JSON' &&
      payload.toString('ascii', binHeader + 4, binHeader + 8) === 'BIN\0' &&
      binHeader + 8 + payload.readUInt32LE(binHeader) === payload.length,
    'expected one JSON chunk and one embedded BIN chunk',
  );
  const model = JSON.parse(payload.toString('utf8', 20, binHeader));
  assert(
    model.asset?.version === '2.0' && model.buffers?.length === 1 && model.buffers[0].uri === undefined,
    'expected glTF 2.0 with one embedded binary buffer',
  );
  assert(
    (model.images ?? []).every((image) => image.uri === undefined && Number.isInteger(image.bufferView)),
    'GLB images must be embedded',
  );
  return { model, payload, dependencies: [source] };
}

const legRoots = ['ForeLeft', 'ForeRight', 'HindLeft', 'HindRight'];
const dogSkeleton = {
  Rig: ['Body', 'Tail', 'Head', ...legRoots.map((leg) => leg + 'Upper')],
  Head: ['EarLeft', 'EarRight', 'Jaw'],
  ...Object.fromEntries(
    legRoots.flatMap((leg) => [
      [leg + 'Upper', [leg + 'Lower']],
      [leg + 'Lower', [leg + 'Paw']],
    ]),
  ),
};

// Bones a dog may add. The runtime poses them only when the model has them.
const optionalDogBones = { Chest: 'Body', TailTip: 'Tail', EarLeftTip: 'EarLeft', EarRightTip: 'EarRight' };
const earTips = ['EarLeftTip', 'EarRightTip'];

const poseClose = (value, expected) => Math.abs(value - expected) < 1e-5;
const vectorClose = (value, expected) => expected.every((axis, index) => poseClose(value[index], axis));

function validatePoseBasis(named, joints) {
  for (const name of ['Dog', 'DogMesh', ...joints]) {
    const { matrix, rotation = [0, 0, 0, 1], scale = [1, 1, 1] } = named.get(name).node;
    assert(
      matrix === undefined &&
        vectorClose(rotation.slice(0, 3), [0, 0, 0]) &&
        poseClose(Math.abs(rotation[3]), 1) &&
        vectorClose(scale, [1, 1, 1]),
      `"${name}" must use neutral local axes and scale at bind pose`,
    );
  }
  for (const name of ['Dog', 'DogMesh']) {
    assert(
      vectorClose(named.get(name).node.translation ?? [0, 0, 0], [0, 0, 0]),
      `"${name}" must be at the ground origin`,
    );
  }
  for (const root of legRoots) {
    const lower = named.get(root + 'Lower').node.translation;
    const paw = named.get(root + 'Paw').node.translation;
    assert(
      lower?.[1] < 0 && paw && vectorClose(lower, [0, lower[1], 0]) && vectorClose(paw, [0, lower[1], 0]),
      `"${root}Lower" and "${root}Paw" must be equal-length links along local -Y`,
    );
  }
}

function validateDog(model, named, sceneNodes, variant) {
  const mesh = named.get('DogMesh')?.node;
  const skin = model.skins?.[mesh?.skin];
  assert(
    model.meshes?.length === 1 &&
      sceneNodes.filter((node) => node.mesh !== undefined).length === 1 &&
      model.skins?.length === 1 &&
      skin &&
      Number.isInteger(skin.inverseBindMatrices),
    'DogMesh must be the only mesh and use one skin with inverse bind matrices',
  );
  const nodeIndex = (name) => named.get(name)?.index;
  const extras = Object.keys(optionalDogBones).filter((name) => named.has(name));
  const joints = ['Rig', ...Object.values(dogSkeleton).flat(), ...extras];
  const unbound = joints.filter((joint) => !skin.joints.includes(nodeIndex(joint)));
  assert(unbound.length === 0, `dog skin must bind the animation joints: ${unbound.join(', ')}`);
  for (const [parent, children] of Object.entries({ Dog: ['DogMesh', 'Rig'], ...dogSkeleton })) {
    assert(
      children.every((child) => named.get(parent)?.node.children?.includes(nodeIndex(child))),
      `"${parent}" must directly contain ${children.join(', ')}`,
    );
  }
  for (const name of extras) {
    const parent = optionalDogBones[name];
    assert(named.get(parent).node.children?.includes(nodeIndex(name)), `"${parent}" must directly contain ${name}`);
  }
  // The two ears swing as a pair.
  for (const [tip, other] of [earTips, [...earTips].reverse()])
    assert(!named.has(tip) || named.has(other), `${tip} needs ${other}: give both ears a tip or neither`);
  validatePoseBasis(named, joints);
  assert((model.animations ?? []).length === 0, 'dog motion uses the runtime rig; export without animation clips');
  const primitive = model.meshes[mesh.mesh].primitives[0];
  if (mesh.extras?.flockCoatMask === true) {
    assert(
      ['TEXCOORD_1', 'TEXCOORD_2'].every((key) => Object.hasOwn(primitive.attributes, key)),
      'a recolorable DogMesh must provide its coat mask in UV1 and UV2',
    );
  }
  const material = model.materials?.[primitive.material];
  const albedo = material?.pbrMetallicRoughness?.baseColorTexture;
  const normal = material?.normalTexture;
  function hasEmbeddedAtlas(texture) {
    const image = model.images?.[model.textures?.[texture?.index]?.source];
    return image?.mimeType === 'image/png' && (texture.texCoord ?? 0) === 0;
  }
  assert(
    Number.isInteger(primitive.indices) && model.materials?.length === 1 && hasEmbeddedAtlas(albedo),
    'expected one indexed dog primitive and one material with an embedded PNG color atlas on UV0',
  );
  if (variant === 'preview') {
    assert(
      hasEmbeddedAtlas(normal) && model.textures[normal.index].source !== model.textures[albedo.index].source,
      'expected a separate embedded PNG normal atlas on UV0 for the preview dog',
    );
  }
}

async function bake(entry, projectRoot, catalog) {
  const {
    id,
    source,
    root,
    maxBytes,
    maxTriangles,
    sockets = [],
    clips = [],
    meshes = {},
    clipBindings = {},
    dogVariant,
  } = entry;
  const path = resolve(projectRoot, source);
  const folder = realpathSync(dirname(path));
  assert(
    realpathSync(path) === join(folder, basename(path)) &&
      folder.startsWith(realpathSync(join(projectRoot, 'art/models')) + sep) &&
      statSync(path).isFile(),
    'source must be a regular file within its asset folder',
  );
  const { model, payload, dependencies } = source.endsWith('.glb')
    ? readBinary(path, source, maxBytes)
    : bakeSeparate(path, folder, projectRoot, source, maxBytes);
  assert(model.scenes?.length === 1, 'export a single active asset scene');
  assert(!model.extensionsRequired?.length, 'required glTF extensions are unsupported');
  assert(payload.length <= maxBytes, `GLB is ${payload.length} bytes, limit is ${maxBytes}`);
  const validation = await validator.validateBytes(payload, { uri: source, maxIssues: 20 });
  if (validation.issues.numErrors) {
    throw new Error(
      validation.issues.messages
        .filter(({ severity }) => severity === 0)
        .map(({ pointer, message }) => `${pointer || '/'} ${message}`)
        .join(' | ') || 'glTF validation failed',
    );
  }

  if (entry.reference) {
    const references = JSON.parse(readFileSync(join(projectRoot, 'art/reference-dimensions.json'), 'utf8'));
    checkReference(id, measureExport(model, payload), entry.reference, references);
    dependencies.push('art/reference-dimensions.json');
  }
  const roots = model.scenes?.[model.scene ?? 0]?.nodes ?? [];
  assert(roots.length === 1 && model.nodes[roots[0]].name === root, `expected a single scene root named "${root}"`);
  const named = new Map();
  const sceneNodes = [];
  function visit(index) {
    const node = model.nodes[index];
    sceneNodes.push(node);
    if (node.name) {
      assert(!named.has(node.name), `duplicate node name "${node.name}"`);
      named.set(node.name, { node, index });
    }
    for (const child of node.children ?? []) visit(child);
  }
  visit(roots[0]);
  for (const name of sockets) assert(named.has(name), `missing socket "${name}"`);
  for (const [name, attributes] of Object.entries(meshes)) {
    const primitives = model.meshes?.[named.get(name)?.node.mesh]?.primitives;
    assert(
      primitives?.length === 1 && attributes.every((key) => Object.hasOwn(primitives[0].attributes, key)),
      `"${name}" must be a single primitive providing ${attributes.join(', ')}`,
    );
  }
  if (dogVariant) validateDog(model, named, sceneNodes, dogVariant);
  const animations = model.animations ?? [];
  for (const name of new Set([...clips, ...Object.keys(clipBindings)])) {
    const matches = animations.filter((animation) => animation.name === name);
    assert(matches.length === 1, `expected one clip named "${name}"`);
    for (const binding of clipBindings[name] ?? []) {
      const channel = matches[0].channels.find(
        ({ target }) => target.node === named.get(binding.node)?.index && target.path === binding.path,
      );
      assert(channel, `clip "${name}" must animate ${binding.node}.${binding.path}`);
      const times = model.accessors[matches[0].samplers[channel.sampler].input];
      assert(times.count > 1 && times.max?.[0] > times.min?.[0], `clip "${name}" must have a positive duration`);
    }
  }
  for (const node of sceneNodes)
    for (const primitive of model.meshes?.[node.mesh]?.primitives ?? [])
      assert((primitive.mode ?? 4) === 4, 'only triangle primitives are supported');
  const metrics = measureModelBudget(model, payload, sceneNodes);
  assert(
    metrics.triangles > 0 && metrics.triangles <= maxTriangles,
    `triangle count ${metrics.triangles} exceeds supported range 1-${maxTriangles}`,
  );
  checkModelBudget(entry, metrics, catalog.families);
  if (['sheep', 'cow'].includes(entry.family) && (entry.variant ?? 'gameplay') === 'gameplay') {
    assert(
      model.skins?.length === 1 &&
        sceneNodes.filter((node) => node.mesh !== undefined).every((node) => node.skin === 0) &&
        metrics.drawCalls === 1,
      `${id}: gameplay herd must be skinned and instancing-compatible with one draw per species`,
    );
  }

  const instanceCount = catalog.instanceCounts?.[entry.family];
  const sha256 = hash(payload);
  return {
    id,
    source,
    root,
    sockets,
    clips,
    license: entry.license,
    ...((entry.deferred || entry.variant === 'preview') && { deferred: true }),
    slot: entry.slot ?? id,
    dependencies,
    ...metrics,
    family: entry.family,
    variant: entry.variant ?? entry.dogVariant ?? 'gameplay',
    instanceCount,
    sha256,
    bytes: payload.length,
    output: `assets/${id}-${sha256.slice(0, 12)}.glb`,
    payload,
  };
}

function expandDogModels(dogs) {
  if (!dogs) return [];
  const { ids, gameplay, preview, overrides = {}, license } = dogs;
  assert(
    Array.isArray(ids) && ids.length > 0 && ids.every((id) => typeof id === 'string' && identifier.test(id)),
    `${catalogFile}: invalid dog model IDs`,
  );
  const unknown = Object.keys(overrides).filter((id) => !ids.includes(id));
  assert(unknown.length === 0, `${catalogFile}: dog budget overrides for unknown IDs: ${unknown.join(', ')}`);
  return ids.flatMap((id) =>
    Object.entries({ gameplay, preview, ...overrides[id] }).map(([dogVariant, limits]) => ({
      ...limits,
      id: `dog-${id}-${dogVariant}`,
      slot: `dog-${id}`,
      variant: dogVariant,
      source: `art/models/actors/dogs/${id}/${dogVariant}.glb`,
      root: 'Dog',
      meshes: { DogMesh: ['POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'] },
      dogVariant,
      family: 'dog',
      deferred: dogVariant === 'preview' || (id !== 'buddy' && id !== 'pip'),
      license,
    })),
  );
}

export async function bakeModelAssets(projectRoot = project) {
  const catalog = JSON.parse(readFileSync(join(projectRoot, catalogFile), 'utf8'));
  assert(
    catalog.version === 1 &&
      Array.isArray(catalog.assets) &&
      catalog.assets.length &&
      Number.isSafeInteger(catalog.maxBytes) &&
      catalog.maxBytes > 0,
    `${catalogFile}: invalid catalog`,
  );
  const entries = [...catalog.assets, ...expandDogModels(catalog.dogs)];
  const ids = new Set();
  const sources = new Set();
  const slots = Object.create(null);
  for (const { id, source, root, license, maxBytes, maxTriangles, slot = id, variant = 'gameplay' } of entries) {
    const rights = catalog.licenses?.[license];
    assert(
      typeof id === 'string' &&
        identifier.test(id) &&
        !ids.has(id) &&
        typeof slot === 'string' &&
        identifier.test(slot) &&
        ['gameplay', 'preview'].includes(variant) &&
        !slots[slot]?.[variant] &&
        /^art\/models\/(?:[a-z0-9-]+\/)+[a-z0-9-]+\.(?:gltf|glb)$/.test(source) &&
        !sources.has(source) &&
        typeof root === 'string' &&
        root.length &&
        ['rightsHolder', 'origin', 'terms'].every((key) => typeof rights?.[key] === 'string' && rights[key].trim()) &&
        [maxBytes, maxTriangles].every((value) => Number.isSafeInteger(value) && value > 0),
      `${catalogFile}: invalid declaration for ${id}`,
    );
    (slots[slot] ??= {})[variant] = id;
    ids.add(id);
    sources.add(source);
  }
  for (const [slot, details] of Object.entries(slots)) {
    assert(details.gameplay, `${catalogFile}: slot ${slot} needs gameplay detail`);
    assert(!ids.has(slot) || details.gameplay === slot, `${catalogFile}: slot ${slot} shadows an asset ID`);
  }
  const models = await Promise.all(
    entries.map(async (entry) => {
      try {
        return await bake(entry, projectRoot, catalog);
      } catch (error) {
        throw fail(entry.source, error);
      }
    }),
  );
  const dogModels = models.filter((_, index) => entries[index].dogVariant);
  assert(
    new Set(dogModels.map(({ sha256 }) => sha256)).size === dogModels.length,
    `${catalogFile}: each dog's gameplay and preview export must be a distinct GLB`,
  );
  const bytes = models.reduce((sum, model) => sum + model.bytes, 0);
  assert(
    bytes <= catalog.maxBytes,
    `${catalogFile}: baked GLBs exceed total byte budget (${bytes}/${catalog.maxBytes})`,
  );
  const budget = checkSetBudget(models, catalog.setBudget);
  return { version: 1, licenses: catalog.licenses, bytes, budget, slots, models };
}

export function flockModelAssets() {
  const resolvedId = '\0' + moduleId;
  let config, baked;
  const refs = new Map();
  const devPrefix = () => config.base + '@flock-models/';
  return {
    name: 'flock-model-assets',
    configResolved(resolved) {
      config = resolved;
    },
    async buildStart() {
      baked = await bakeModelAssets();
      this.addWatchFile(join(project, catalogFile));
      for (const model of baked.models) {
        for (const path of model.dependencies) this.addWatchFile(join(project, path));
        if (config.command === 'build') {
          refs.set(model.id, this.emitFile({ type: 'asset', fileName: model.output, source: model.payload }));
        }
      }
    },
    resolveId(id) {
      if (id === moduleId) return resolvedId;
    },
    load(id) {
      if (id !== resolvedId) return;
      this.addWatchFile(join(project, catalogFile));
      for (const model of baked.models) for (const path of model.dependencies) this.addWatchFile(join(project, path));
      const urls = ({ id, output }) => {
        const url =
          config.command === 'build'
            ? `import.meta.ROLLUP_FILE_URL_${refs.get(id)}`
            : JSON.stringify(devPrefix() + output.split('/').at(-1));
        return `${JSON.stringify(id)}: ${url}`;
      };
      const eager = baked.models.filter((model) => !model.deferred).map(urls);
      const deferred = baked.models.filter((model) => model.deferred).map(urls);
      return `export default { ${eager.join(', ')} }; export const deferred = { ${deferred.join(', ')} }; export const slots = ${JSON.stringify(baked.slots)};`;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = req.url?.split('?')[0];
        if (!name?.startsWith(devPrefix())) return next();
        const model = baked?.models.find(({ output }) => devPrefix() + output.split('/').at(-1) === name);
        if (!model) return res.writeHead(404).end();
        res.setHeader('Content-Type', 'model/gltf-binary');
        res.end(model.payload);
      });
    },
    async hotUpdate({ file }) {
      if (
        this.environment.name !== 'client' ||
        !file.startsWith(join(project, 'art') + sep) ||
        /\.blend\d*$/.test(file)
      )
        return;
      baked = await bakeModelAssets();
      const mod = this.environment.moduleGraph.getModuleById(resolvedId);
      if (mod) this.environment.moduleGraph.invalidateModule(mod);
      this.environment.hot.send({ type: 'full-reload' });
      return [];
    },
    generateBundle() {
      const { models, ...manifest } = baked;
      this.emitFile({
        type: 'asset',
        fileName: 'assets/flock-model-manifest.json',
        source: JSON.stringify({ ...manifest, models: models.map(({ payload, ...model }) => model) }, null, 2) + '\n',
      });
    },
  };
}
