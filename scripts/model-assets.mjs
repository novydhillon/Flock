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

async function bake(entry, projectRoot) {
  const { id, source, root, maxBytes, maxTriangles, sockets = [], clips = [], meshes = {}, clipBindings = {} } = entry;
  const path = resolve(projectRoot, source);
  const folder = realpathSync(dirname(path));
  assert(
    realpathSync(path) === join(folder, basename(path)) &&
      folder.startsWith(realpathSync(join(projectRoot, 'art/models')) + sep),
    'source must be a regular file within its asset folder',
  );
  assert(statSync(path).size <= maxBytes * 4, 'source JSON exceeds size budget');
  const model = JSON.parse(readFileSync(path, 'utf8'));
  assert(
    model.asset?.version === '2.0' && model.buffers?.length === 1,
    'expected glTF 2.0 Separate with one local .bin',
  );
  assert(model.scenes?.length === 1, 'export a single active asset scene');
  assert(!model.extensionsRequired?.length, 'required glTF extensions are unsupported');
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
  const payload = pack(model, Buffer.concat(pieces));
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
  let triangles = 0;
  for (const node of sceneNodes) {
    for (const primitive of model.meshes?.[node.mesh]?.primitives ?? []) {
      assert((primitive.mode ?? 4) === 4, 'only triangle primitives are supported');
      triangles += model.accessors[primitive.indices ?? primitive.attributes.POSITION].count / 3;
    }
  }
  assert(
    triangles > 0 && triangles <= maxTriangles,
    `triangle count ${triangles} exceeds supported range 1–${maxTriangles}`,
  );
  const sha256 = hash(payload);
  return {
    id,
    source,
    root,
    sockets,
    clips,
    license: entry.license,
    dependencies,
    triangles,
    sha256,
    bytes: payload.length,
    output: `assets/${id}-${sha256.slice(0, 12)}.glb`,
    payload,
  };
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
  const ids = new Set();
  for (const { id, source, root, license, maxBytes, maxTriangles } of catalog.assets) {
    const rights = catalog.licenses?.[license];
    assert(
      typeof id === 'string' &&
        identifier.test(id) &&
        !ids.has(id) &&
        /^art\/models\/(?:[a-z0-9-]+\/)+[a-z0-9-]+\.gltf$/.test(source) &&
        typeof root === 'string' &&
        root.length &&
        ['rightsHolder', 'origin', 'terms'].every((key) => typeof rights?.[key] === 'string' && rights[key].trim()) &&
        [maxBytes, maxTriangles].every((value) => Number.isSafeInteger(value) && value > 0),
      `${catalogFile}: invalid declaration for ${id}`,
    );
    ids.add(id);
  }
  const models = await Promise.all(
    catalog.assets.map(async (entry) => {
      try {
        return await bake(entry, projectRoot);
      } catch (error) {
        throw fail(entry.source, error);
      }
    }),
  );
  const bytes = models.reduce((sum, model) => sum + model.bytes, 0);
  assert(
    bytes <= catalog.maxBytes,
    `${catalogFile}: baked GLBs exceed total byte budget (${bytes}/${catalog.maxBytes})`,
  );
  return { version: 1, licenses: catalog.licenses, bytes, models };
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
      const entries = baked.models.map(({ id, output }) => {
        const url =
          config.command === 'build'
            ? `import.meta.ROLLUP_FILE_URL_${refs.get(id)}`
            : JSON.stringify(devPrefix() + output.split('/').at(-1));
        return `${JSON.stringify(id)}: ${url}`;
      });
      return `export default { ${entries.join(', ')} };`;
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
