const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./GLTFLoader-BA1HNdMX.js","./BufferGeometryUtils-B8eEiPYs.js"])))=>i.map(i=>d[i]);
import { _ as __vitePreload } from "./index-5zmJH689.js";
let models = /* @__PURE__ */ new Map();
let deferredUrls = {};
let pending = /* @__PURE__ */ new Map();
let modelLoader;
function getModelAsset(id) {
  return models.get(id);
}
function hasDeferredModelAsset(id) {
  return Object.hasOwn(deferredUrls, id);
}
function getModelNode(asset, name) {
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
function ensureModelAsset(id) {
  const url = hasDeferredModelAsset(id) && deferredUrls[id];
  if (!url || models.has(id)) return;
  const current = pending.get(id);
  if (current) return current;
  const batch = models;
  const requests = pending;
  const request = loadAsset(id, url, modelLoader).then((asset) => {
    batch.set(id, asset);
    return asset;
  }).finally(() => requests.delete(id));
  requests.set(id, request);
  return request;
}
async function loadModelAssets(urls, loader, deferred = {}) {
  if (!loader) {
    const { GLTFLoader } = await __vitePreload(async () => {
      const { GLTFLoader: GLTFLoader2 } = await import("./GLTFLoader-BA1HNdMX.js");
      return { GLTFLoader: GLTFLoader2 };
    }, true ? __vite__mapDeps([0,1]) : void 0, import.meta.url);
    loader = new GLTFLoader();
  }
  const loaded = await Promise.all(
    Object.entries(urls).map(async ([id, url]) => [id, await loadAsset(id, url, loader)])
  );
  models = new Map(loaded);
  deferredUrls = deferred;
  pending = /* @__PURE__ */ new Map();
  modelLoader = loader;
}
export {
  ensureModelAsset,
  getModelAsset,
  getModelNode,
  hasDeferredModelAsset,
  loadModelAssets
};
