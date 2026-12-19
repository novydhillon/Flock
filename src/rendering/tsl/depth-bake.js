import { BackSide, DepthTexture, LessEqualCompare, LinearFilter, RenderTarget } from 'three';
import { MeshBasicNodeMaterial } from 'three/webgpu';

// WebGPURenderer builds its shadow maps lazily inside material nodes, so the
// GLSL bake (render once with a throwaway shadow-casting light, keep its map)
// is not available. This renders the static casters' depth from the fitted
// light camera into a comparison depth texture instead. Pipelines compile
// asynchronously on WebGPU, so they are built first; a draw issued before that
// is silently skipped and would bake an empty map.
const BAKE_LAYER = 30;

// Receiver graphs bind this texture when they are built, usually before the
// bake has run. Keeping one texture object for every bake means they never need
// rebuilding; each bake only resizes and refills it.
export const bakeDepthTexture = new DepthTexture(1, 1);
bakeDepthTexture.compareFunction = LessEqualCompare;
bakeDepthTexture.minFilter = bakeDepthTexture.magFilter = LinearFilter;

export async function bakeStaticDepth({ renderer, scene, casters, camera, mapSize }) {
  const depthTexture = bakeDepthTexture;
  const target = new RenderTarget(mapSize, mapSize, { depthTexture });
  const override = new MeshBasicNodeMaterial({ fog: false });
  override.colorWrite = false;
  // three's shadow pass draws the faces turned away from the light for a
  // front-sided material. Matching it keeps single-sided ground planes from
  // shadowing the decals that sit just above them.
  override.side = BackSide;
  const live = { override: null, mask: 0, target: null };
  // The live loop keeps rendering while pipelines compile, so scene state is
  // only altered inside a synchronous window and restored before any await.
  const apply = () => {
    live.override = scene.overrideMaterial;
    live.mask = camera.layers.mask;
    live.target = renderer.getRenderTarget();
    for (const object of casters) object.layers.enable(BAKE_LAYER);
    camera.layers.set(BAKE_LAYER);
    scene.overrideMaterial = override;
    renderer.setRenderTarget(target);
  };
  const restore = () => {
    renderer.setRenderTarget(live.target);
    scene.overrideMaterial = live.override;
    camera.layers.mask = live.mask;
    for (const object of casters) object.layers.disable(BAKE_LAYER);
  };
  apply();
  let compiled;
  try {
    compiled = renderer.compileAsync(scene, camera);
  } finally {
    restore();
  }
  await compiled;
  apply();
  try {
    renderer.render(scene, camera);
  } finally {
    restore();
    override.dispose();
  }
  return {
    texture: depthTexture,
    dispose() {
      target.dispose();
    },
  };
}
