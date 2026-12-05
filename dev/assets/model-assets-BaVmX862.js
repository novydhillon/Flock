const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./GLTFLoader-BkxA2Lhr.js","./BufferGeometryUtils-iOo1CnOm.js"])))=>i.map(i=>d[i]);
import { _ as __vitePreload } from "./index-BKVY6c0C.js";
let models = /* @__PURE__ */ new Map();
function getModelAsset(id) {
  return models.get(id);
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
async function loadModelAssets(urls, loader) {
  if (!loader) {
    const { GLTFLoader } = await __vitePreload(async () => {
      const { GLTFLoader: GLTFLoader2 } = await import("./GLTFLoader-BkxA2Lhr.js");
      return { GLTFLoader: GLTFLoader2 };
    }, true ? __vite__mapDeps([0,1]) : void 0, import.meta.url);
    loader = new GLTFLoader();
  }
  const loaded = await Promise.all(
    Object.entries(urls).map(async ([id, url]) => {
      try {
        const asset = await loader.loadAsync(url);
        return [id, asset];
      } catch (cause) {
        throw new Error(`Could not load the 3D asset "${id}".`, { cause });
      }
    })
  );
  models = new Map(loaded);
}
export {
  getModelAsset,
  getModelNode,
  loadModelAssets
};
