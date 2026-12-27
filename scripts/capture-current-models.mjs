import { DOG_MODEL_SCALE } from '../src/rendering/dog-model-scale.js';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { bakeModelAssets } from './model-assets.mjs';
import { BUDDY_BODY_SCALE } from '../src/rendering/animation/pip-motion.js';
import { exportModel } from './lib/reference-export.mjs';

const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log('node scripts/capture-current-models.mjs [--blender PATH] (or BLENDER environment variable)');
  process.exit(0);
}
if (args.length && (args.length !== 2 || args[0] !== '--blender')) throw new Error('Unknown arguments; use --help');
const blender = args[1] ?? process.env.BLENDER;
if (!blender) throw new Error('Supply --blender PATH or BLENDER');
const out = resolve('art/references/current');
const temp = mkdtempSync(join(tmpdir(), 'flock-references-'));
try {
  const { buildCurrentModels } = await import('./lib/current-models.mjs');
  const entries = await buildCurrentModels();
  const catalog = await bakeModelAssets();
  globalThis.ProgressEvent ??= class ProgressEvent {};
  for (const asset of catalog.models) {
    const bytes = asset.payload;
    const jsonLength = bytes.readUInt32LE(12);
    const model = JSON.parse(bytes.subarray(20, 20 + jsonLength));
    // Blender decodes embedded albedo images; Node only needs geometry.
    const albedos = (model.materials ?? []).map((material, index) => {
      const texture = model.textures?.[material.pbrMetallicRoughness?.baseColorTexture?.index];
      const image = model.images?.[texture?.source];
      if (image?.bufferView === undefined) return null;
      const view = model.bufferViews[image.bufferView];
      const imagePath = join(temp, `${asset.id}-${index}.png`);
      const start = 28 + jsonLength + (view.byteOffset ?? 0);
      writeFileSync(imagePath, bytes.subarray(start, start + view.byteLength));
      return imagePath;
    });
    for (const material of model.materials ?? []) {
      delete material.normalTexture;
      delete material.occlusionTexture;
      delete material.emissiveTexture;
      if (material.pbrMetallicRoughness) {
        delete material.pbrMetallicRoughness.baseColorTexture;
        delete material.pbrMetallicRoughness.metallicRoughnessTexture;
      }
    }
    model.images = [];
    model.textures = [];
    model.buffers[0].uri = 'data:application/octet-stream;base64,' + bytes.subarray(28 + jsonLength).toString('base64');
    const loaded = await new GLTFLoader().parseAsync(JSON.stringify(model), '');
    loaded.scene.traverse((mesh) => {
      if (!mesh.isMesh) return;
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        const index = loaded.parser.associations.get(material)?.materials;
        material.userData.referenceAlbedo = albedos[index] ?? null;
      }
    });
    if (asset.id.startsWith('dog-'))
      loaded.scene.scale.setScalar(DOG_MODEL_SCALE * (asset.id.includes('buddy') ? BUDDY_BODY_SCALE : 1));
    entries.push({
      id: asset.id,
      object: loaded.scene,
      source: asset.source,
      notes: 'Catalog neutral/bind pose; embedded albedo retained; dog gameplay scale also applied to previews.',
    });
  }
  const measurements = { units: 'metres', axes: { height: 'Y', length: 'Z', width: 'X' }, models: {} };
  const references = JSON.parse(readFileSync('art/reference-dimensions.json'));
  mkdirSync(out, { recursive: true });
  const jobs = [];
  for (const entry of entries) {
    const data = exportModel(entry.object);
    if (references[entry.id])
      for (const axis of ['height', 'length'])
        if (Math.abs(data.dimensions[axis] - references[entry.id][axis]) > 0.00001)
          throw new Error(`${entry.id}: reference mismatch ${axis}`);
    measurements.models[entry.id] = { ...data.dimensions, source: entry.source, notes: entry.notes };
    const path = join(temp, entry.id + '.json');
    writeFileSync(path, JSON.stringify(data));
    jobs.push({ id: entry.id, path });
  }
  const manifest = join(temp, 'jobs.json');
  writeFileSync(manifest, JSON.stringify({ out, jobs }));
  execFileSync(
    blender,
    [
      '--background',
      '--python-exit-code',
      '1',
      '--python',
      resolve('scripts/render-current-models.py'),
      '--',
      manifest,
    ],
    { stdio: 'inherit' },
  );
  for (const { id } of jobs)
    if (statSync(join(out, id + '.png')).size >= 300000) throw new Error(`${id}: PNG exceeds 300 KB`);
  writeFileSync(join(out, 'measurements.json'), JSON.stringify(measurements, null, 2) + '\n');
  console.log(`Captured ${jobs.length} models in ${out}`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
