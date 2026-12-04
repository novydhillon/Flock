let models = new Map();

// The loader owns these templates for the application lifetime. Consumers can
// clone a geometry or scene before modifying it or taking ownership.
export function getModelAsset(id) {
  return models.get(id);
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

export async function loadModelAssets(urls, loader) {
  if (!loader) {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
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
    }),
  );
  models = new Map(loaded);
}
