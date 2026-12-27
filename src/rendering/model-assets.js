import { Group, InstancedMesh } from 'three';
import { clone as cloneScene } from 'three/addons/utils/SkeletonUtils.js';

let models = new Map();
let deferredUrls = {};
let slots = {};
let pending = new Map();
let modelLoader;
let urlCache = new Map();

function resolveSlot(id, detail) {
  if (!['gameplay', 'preview'].includes(detail)) throw new Error(`Unknown model detail "${detail}".`);
  return slots[id]?.[detail] ?? (detail === 'gameplay' ? id : undefined);
}

// Templates, materials and their image textures belong to the application.
export function getModelAsset(id, detail = 'gameplay') {
  return models.get(resolveSlot(id, detail));
}

export function hasDeferredModelAsset(id, detail = 'gameplay') {
  return Object.hasOwn(deferredUrls, resolveSlot(id, detail));
}

// Resolve original glTF node names independently of Three's animation-name sanitization.
export function getModelNode(asset, name) {
  const { associations, json } = asset.parser;
  let found;
  asset.scene.traverse((object) => {
    const index = associations.get(object)?.nodes;
    if (json.nodes[index]?.name === name) found = object;
  });
  if (!found) throw new Error(`Missing glTF scene node "${name}".`);
  return found;
}

// Skeletons are private; geometry, materials and textures remain shared.
export function cloneModelAsset(id, detail = 'gameplay') {
  const asset = getModelAsset(id, detail);
  if (!asset) throw new Error(`Model asset "${id}" (${detail}) is not loaded.`);
  const scene = cloneScene(asset.scene);
  scene.traverse((object) => {
    if (object.isMesh) object.castShadow = object.receiveShadow = true;
  });
  return scene;
}

// One batch per primitive, regardless of instance count. Transformed geometry
// belongs to this level; materials and all maps stay in the application cache.
export function instanceModelAsset(id, count, detail = 'gameplay') {
  if (!Number.isSafeInteger(count) || count < 0) throw new Error('Model instance count must be a nonnegative integer.');
  const asset = getModelAsset(id, detail);
  if (!asset) throw new Error(`Model asset "${id}" (${detail}) is not loaded.`);
  const meshes = [];
  asset.scene.updateMatrixWorld(true);
  asset.scene.traverse((object) => {
    if (object.isMesh) meshes.push(object);
  });
  if (meshes.some((mesh) => mesh.isSkinnedMesh))
    throw new Error(`Model asset "${id}" requires the ADR 0005 skinned instance path.`);
  const root = new Group();
  for (const mesh of meshes) {
    const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    // Baking a reflected node removes the negative object transform that
    // Three normally uses to reverse front-face culling.
    if (mesh.matrixWorld.determinant() < 0) {
      const source = geometry.index;
      const indices = [];
      for (let i = 0; i < (source?.count ?? geometry.attributes.position.count); i += 3)
        indices.push(source?.getX(i) ?? i, source?.getX(i + 2) ?? i + 2, source?.getX(i + 1) ?? i + 1);
      geometry.setIndex(indices);
      const tangent = geometry.getAttribute('tangent');
      if (tangent) for (let i = 0; i < tangent.count; i++) tangent.setW(i, -tangent.getW(i));
    }
    const batch = new InstancedMesh(geometry, mesh.material, count);
    batch.name = mesh.name;
    batch.castShadow = batch.receiveShadow = true;
    batch.userData.ownedGeometry = true;
    root.add(batch);
  }
  return root;
}

async function loadAsset(id, url, loader, cache) {
  let request = cache.get(url);
  if (!request) {
    request = Promise.resolve().then(() => loader.loadAsync(url));
    cache.set(url, request);
  }
  try {
    const asset = await request;
    // GLTFLoader reports an image failure to its manager but can still resolve
    // with a missing map. Keep that failure on the splash recovery path.
    if (asset.parser?.json.materials)
      asset.scene.traverse((object) => {
        if (!object.isMesh) return;
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          const index = asset.parser.associations.get(material)?.materials;
          const source = asset.parser.json.materials[index];
          if (!source) continue;
          for (const [texture, map] of [
            [source.pbrMetallicRoughness?.baseColorTexture, 'map'],
            [source.pbrMetallicRoughness?.metallicRoughnessTexture, 'roughnessMap'],
            [source.normalTexture, 'normalMap'],
            [source.occlusionTexture, 'aoMap'],
            [source.emissiveTexture, 'emissiveMap'],
          ])
            if (texture && !material[map])
              throw new Error(`Missing decoded ${map} for material "${source.name ?? index}".`);
        }
      });
    return asset;
  } catch (cause) {
    cache.delete(url);
    throw new Error(`Could not load the 3D asset "${id}" (${url}).`, { cause });
  }
}

export function ensureModelAsset(id, detail = 'gameplay') {
  id = resolveSlot(id, detail);
  const url = Object.hasOwn(deferredUrls, id) && deferredUrls[id];
  if (!url || models.has(id)) return;
  const current = pending.get(id);
  if (current) return current;
  const batch = models;
  const requests = pending;
  const request = loadAsset(id, url, modelLoader, urlCache)
    .then((asset) => {
      batch.set(id, asset);
      return asset;
    })
    .finally(() => requests.delete(id));
  requests.set(id, request);
  return request;
}

export async function loadModelAssets(urls, loader, deferred = {}, detailSlots = {}) {
  if (!loader) {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    loader = new GLTFLoader();
  }
  const cache = new Map();
  const loaded = await Promise.all(
    Object.entries(urls).map(async ([id, url]) => [id, await loadAsset(id, url, loader, cache)]),
  );
  models = new Map(loaded);
  deferredUrls = deferred;
  slots = detailSlots;
  pending = new Map();
  modelLoader = loader;
  urlCache = cache;
}
