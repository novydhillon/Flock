import assert from 'node:assert/strict';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { bakeModelAssets } from '../../scripts/model-assets.mjs';
import { loadModelAssets } from '../../src/rendering/model-assets.js';

/** Bakes the committed exports that `wanted` picks by id and loads them into the game's model cache. */
export async function loadBakedModels(wanted) {
  const { models } = await bakeModelAssets();
  const files = new Map(models.filter(({ id }) => wanted(id)).map(({ id, payload }) => [id, payload]));
  const loader = new GLTFLoader();
  // The real loader resolves the embedded image blobs. Node has no native image decoder.
  globalThis.self = globalThis;
  globalThis.createImageBitmap = async (blob) => {
    assert.equal(blob.type, 'image/png');
    const header = Buffer.from(await blob.slice(0, 24).arrayBuffer());
    assert.equal(header.toString('hex', 0, 8), '89504e470d0a1a0a');
    return { width: header.readUInt32BE(16), height: header.readUInt32BE(20) };
  };
  try {
    await loadModelAssets(Object.fromEntries([...files.keys()].map((id) => [id, id])), {
      loadAsync(id) {
        const bytes = files.get(id);
        return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
      },
    });
  } finally {
    delete globalThis.createImageBitmap;
    delete globalThis.self;
  }
}
