let models = new Map();
let deferredUrls = {};
let pending = new Map();
let modelLoader;

// The loader owns these templates for the application lifetime. Consumers can
// clone a geometry or scene before modifying it or taking ownership.
export function getModelAsset(id) {
  return models.get(id);
}

export function hasDeferredModelAsset(id) {
  return Object.hasOwn(deferredUrls, id);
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

async function loadAsset(id, url, loader) {
  try {
    return await loader.loadAsync(url);
  } catch (cause) {
    throw new Error(`Could not load the 3D asset "${id}".`, { cause });
  }
}

export function ensureModelAsset(id) {
  const url = hasDeferredModelAsset(id) && deferredUrls[id];
  if (!url || models.has(id)) return;
  const current = pending.get(id);
  if (current) return current;
  const batch = models;
  const requests = pending;
  const request = loadAsset(id, url, modelLoader)
    .then((asset) => {
      batch.set(id, asset);
      return asset;
    })
    .finally(() => requests.delete(id));
  requests.set(id, request);
  return request;
}

export async function loadModelAssets(urls, loader, deferred = {}) {
  if (!loader) {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    loader = new GLTFLoader();
  }
  const loaded = await Promise.all(
    Object.entries(urls).map(async ([id, url]) => [id, await loadAsset(id, url, loader)]),
  );
  models = new Map(loaded);
  deferredUrls = deferred;
  pending = new Map();
  modelLoader = loader;
}
