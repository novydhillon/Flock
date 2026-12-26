import { bakeModelAssets } from './model-assets.mjs';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { parseAst } from 'rollup/parseAst';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const assetRoot = 'src/assets';
const catalogPath = `${assetRoot}/catalog.json`;
const validId = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const hash = (text) => createHash('sha256').update(text).digest('hex');
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const ordered = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

function fail(source, message) {
  throw new Error(`${source}: ${message}`);
}

function readText(directory, source) {
  try {
    return readFileSync(join(directory, source), 'utf8');
  } catch (error) {
    fail(source, error.message);
  }
}

function readJson(directory, source) {
  const text = readText(directory, source);
  try {
    return JSON.parse(text);
  } catch (error) {
    fail(source, error.message);
  }
}

function filesUnder(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return filesUnder(path);
    if (!entry.isFile()) fail(path, 'asset source must be a regular file');
    return [path];
  });
}

function assertShape(value, shape, source, path = '$') {
  if (typeof shape === 'string') {
    if (typeof value === shape && (shape !== 'number' || Number.isFinite(value))) return;
    if (shape === 'null' && value === null) return;
    fail(source, `${path} must be ${shape}`);
  }
  if (Array.isArray(shape)) {
    if (!Array.isArray(value) || value.length !== shape.length) {
      fail(source, `${path} must be an array of length ${shape.length}`);
    }
    shape.forEach((item, index) => assertShape(value[index], item, source, `${path}[${index}]`));
    return;
  }
  if (!isObject(value) || !isObject(shape)) fail(source, `${path} must be an object`);
  for (const key of Object.keys(value)) {
    if (!Object.hasOwn(shape, key)) fail(source, `${path}.${key} is unknown`);
  }
  for (const [key, item] of Object.entries(shape)) {
    if (!Object.hasOwn(value, key)) fail(source, `${path}.${key} is required`);
    assertShape(value[key], item, source, `${path}.${key}`);
  }
}

export function assetShape(value) {
  if (Array.isArray(value)) return value.map(assetShape);
  if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, assetShape(item)]));
  return value === null ? 'null' : typeof value;
}

function atPath(value, path, source) {
  if (!Array.isArray(path) || path.length === 0) fail(source, 'invalid contract path');
  return path.reduce((item, key) => {
    if (item === null || typeof item !== 'object' || !Object.hasOwn(item, key)) {
      fail(source, `missing required key ${path.join('.')}`);
    }
    return item[key];
  }, value);
}

function validateBindings(data, bindings, source) {
  for (const [first, second] of bindings.equal ?? []) {
    if (atPath(data, first, source) !== atPath(data, second, source)) {
      fail(source, `${first.join('.')} must equal ${second.join('.')}`);
    }
  }
  for (const path of bindings.vectors ?? []) {
    const value = atPath(data, path, source);
    if (!Array.isArray(value) || value.length !== 3 || !value.every(Number.isFinite)) {
      fail(source, `${path.join('.')} must be an XYZ vector`);
    }
  }
  for (const { values, allowed } of bindings.references ?? []) {
    if (!Array.isArray(allowed) || allowed.length === 0 || !Array.isArray(values)) {
      fail(source, 'invalid reference table');
    }
    for (const path of values) {
      const value = atPath(data, path, source);
      if (!allowed.includes(value)) fail(source, `${path.join('.')} references unknown value ${JSON.stringify(value)}`);
    }
  }
  for (const { path, min, max, integer = false } of bindings.limits ?? []) {
    const value = atPath(data, path, source);
    if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
      fail(source, `${path.join('.')} must be ${integer ? 'an integer' : 'a number'} between ${min} and ${max}`);
    }
  }
  for (const path of bindings.positive ?? []) {
    const value = atPath(data, path, source);
    if (!Number.isFinite(value) || value <= 0) fail(source, `${path.join('.')} must be positive`);
  }
}

function sourceImports(directory, consumers) {
  const importsByAsset = new Map();
  for (const consumer of consumers) {
    const text = readText(directory, consumer);
    const imports = parseAst(text).body.filter((node) => node.type === 'ImportDeclaration');
    for (const { source: specifier } of imports) {
      if (!specifier.value.startsWith('.')) continue;
      const path = relative(directory, resolve(directory, dirname(consumer), specifier.value))
        .split(sep)
        .join('/');
      if (!path.startsWith(`${assetRoot}/`)) continue;
      if (!importsByAsset.has(path)) importsByAsset.set(path, new Set());
      importsByAsset.get(path).add(consumer);
    }
  }
  return importsByAsset;
}

export function validateAssets(directory = root) {
  const catalog = readJson(directory, catalogPath);
  if (
    !isObject(catalog) ||
    catalog.version !== 1 ||
    !Number.isSafeInteger(catalog.maxGzipBytes) ||
    catalog.maxGzipBytes < 1 ||
    !isObject(catalog.licenses) ||
    !Array.isArray(catalog.assets) ||
    catalog.assets.length === 0
  ) {
    fail(catalogPath, 'invalid catalog version, budget, license table or asset list');
  }
  const contractPath = `${assetRoot}/contracts.json`;
  const contracts = readJson(directory, contractPath);
  if (!isObject(contracts)) fail(contractPath, 'expected an object keyed by asset ID');
  const ids = new Set();
  const sources = new Set();
  const code = filesUnder(join(directory, 'src/rendering'))
    .filter((path) => path.endsWith('.js'))
    .map((path) => relative(directory, path).split(sep).join('/'));
  const imports = sourceImports(directory, code);
  const assets = catalog.assets.map((entry) => {
    if (!isObject(entry)) fail(catalogPath, 'each asset declaration must be an object');
    const { id, source, license, consumers, maxBytes, dormant = false, dependencies = [] } = entry;
    if (typeof id !== 'string' || !validId.test(id) || ids.has(id)) fail(catalogPath, `invalid or duplicate ID ${id}`);
    if (
      typeof source !== 'string' ||
      !/^src\/assets\/(?:actors|environment)\/[a-z][a-z0-9-]+\.json$/.test(source) ||
      sources.has(source)
    ) {
      fail(catalogPath, `invalid or duplicate source ${source}`);
    }
    ids.add(id);
    sources.add(source);
    const attribution = Object.hasOwn(catalog.licenses, license) && catalog.licenses[license];
    const hasAttribution = ['rightsHolder', 'origin', 'terms'].every(
      (field) => typeof attribution?.[field] === 'string' && attribution[field].trim(),
    );
    if (!hasAttribution) {
      fail(source, `unknown or incomplete license metadata (${license})`);
    }
    if (typeof dormant !== 'boolean') fail(source, 'dormant must be a boolean');
    if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) fail(source, 'maxBytes must be a positive integer');
    if (!Array.isArray(dependencies) || new Set(dependencies).size !== dependencies.length) {
      fail(source, 'invalid or duplicate dependencies');
    }
    const actual = [...(imports.get(source) ?? [])].sort(ordered);
    if (!Array.isArray(consumers) || consumers.length === 0 || [...consumers].sort(ordered).join() !== actual.join()) {
      fail(source, `consumer declarations must match static imports: ${actual.join(', ') || '(none)'}`);
    }
    const contract = Object.hasOwn(contracts, id) && contracts[id];
    if (!isObject(contract?.shape)) fail(contractPath, `missing object contract for ${id}`);
    const data = readJson(directory, source);
    assertShape(data, contract.shape, source);
    validateBindings(data, contract.bindings ?? {}, source);
    const compiled = JSON.stringify(data);
    const bytes = Buffer.byteLength(compiled);
    if (bytes > maxBytes) fail(source, `compiled payload ${bytes} bytes exceeds ${maxBytes}`);
    return { id, source, license, consumers, dependencies, dormant, sha256: hash(compiled), bytes };
  });
  for (const file of filesUnder(join(directory, assetRoot))) {
    const path = relative(directory, file).split(sep).join('/');
    if (path !== catalogPath && path !== contractPath && !sources.has(path)) fail(path, 'uncataloged asset file');
  }
  for (const id of Object.keys(contracts)) {
    if (!ids.has(id)) fail(contractPath, `unused contract for ${id}`);
  }
  const byId = new Map(assets.map((asset) => [asset.id, asset]));
  const seen = new Set();
  function checkDependencies(asset, active) {
    if (active.has(asset.id)) fail(asset.source, `cyclic asset dependency at ${asset.id}`);
    if (seen.has(asset.id)) return;
    active.add(asset.id);
    for (const dependency of asset.dependencies) {
      const target = byId.get(dependency);
      if (!target || (!asset.dormant && target.dormant)) fail(asset.source, `missing runtime dependency ${dependency}`);
      checkDependencies(target, active);
    }
    active.delete(asset.id);
    seen.add(asset.id);
  }
  assets.forEach((asset) => checkDependencies(asset, new Set()));
  const gzipBytes = gzipSync(
    assets
      .filter((asset) => !asset.dormant)
      .map((asset) => JSON.stringify(readJson(directory, asset.source)))
      .join('\n'),
  ).length;
  if (gzipBytes > catalog.maxGzipBytes) {
    fail(catalogPath, `compressed asset data ${gzipBytes} bytes exceeds ${catalog.maxGzipBytes}`);
  }
  return {
    version: catalog.version,
    licenses: catalog.licenses,
    gzipBytes,
    assets: assets.sort((a, b) => ordered(a.id, b.id)),
  };
}

export function flockAssets(mode) {
  let manifest;
  return {
    name: 'flock-3d-assets',
    buildStart() {
      manifest = validateAssets();
      for (const file of [
        catalogPath,
        `${assetRoot}/contracts.json`,
        ...manifest.assets.map((asset) => asset.source),
      ]) {
        this.addWatchFile(join(root, file));
      }
    },
    generateBundle(_options, bundle) {
      const outputByModule = new Map();
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue;
        for (const [module, info] of Object.entries(chunk.modules)) {
          if (info.renderedLength === 0) continue;
          const path = relative(root, module).split(sep).join('/');
          if (!outputByModule.has(path)) outputByModule.set(path, []);
          outputByModule.get(path).push(chunk.fileName);
        }
      }
      const entries = manifest.assets.map((asset) => {
        const outputs = (outputByModule.get(asset.source) ?? []).sort(ordered);
        if (!asset.dormant && outputs.length === 0) this.error(`${asset.source}: no runtime output in ${mode} build`);
        return { ...asset, outputs };
      });
      this.emitFile({
        type: 'asset',
        fileName: 'assets/flock-3d-manifest.json',
        source: `${JSON.stringify({ ...manifest, mode, assets: entries }, null, 2)}\n`,
      });
    },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { assets, gzipBytes } = validateAssets();
  const baked = await bakeModelAssets();
  console.table(
    baked.models.map(
      ({ id, triangles, bytes, textureSize, textureCount, materials, drawCalls, gpuBytes, instanceCount }) => ({
        id,
        triangles,
        bytes,
        textureSize,
        textureCount,
        materials,
        drawCalls,
        gpuBytes,
        instanceCount,
      }),
    ),
  );
  console.log(baked.budget);
  if (process.argv.includes('--transfer')) {
    const mode = process.argv[process.argv.indexOf('--transfer') + 1];
    const baseline = { release: 279482, development: 401072 }[mode];
    if (!baseline) throw Error('--transfer requires release or development and a matching dist build');
    const builtMode = readJson(root, 'dist/assets/flock-3d-manifest.json').mode;
    if (builtMode !== (mode === 'release' ? 'production' : 'development'))
      throw Error(`whole build: dist mode ${builtMode} does not match requested ${mode}`);

    const bytes = filesUnder(join(root, 'dist'))
      .filter((file) => /\.(html|css|js|glb)$/.test(file))
      .reduce((sum, file) => sum + gzipSync(readFileSync(file)).length, 0);
    const limit = Math.floor(baseline * 1.2);
    console.log({
      mode,
      recipeGzipBytes: baseline,
      gzipBytes: bytes,
      approvedLimit: limit,
      percentIncrease: (bytes / baseline - 1) * 100,
    });
    if (bytes > limit)
      throw Error(`whole build: transfer ${bytes} exceeds approved 20% limit ${limit}; human approval required`);
  }

  console.log(
    `Baked ${baked.models.length} models (${baked.bytes} bytes) and validated ${assets.length} procedural sources (${gzipBytes} compressed bytes).`,
  );
}
