import {
  BackSide,
  WebGLCoordinateSystem,
  Color,
  FloatType,
  NearestFilter,
  RGBAFormat,
  RenderTarget,
  Scene,
} from 'three';
import { MeshBasicNodeMaterial } from 'three/webgpu';
import { cameraProjectionMatrix, positionView, vec4 } from 'three/tsl';

// WebGPURenderer builds its shadow maps lazily inside material nodes, so the
// GLSL bake (render once with a throwaway shadow-casting light, keep its map)
// is not available. This renders the static casters from the fitted light
// camera into a float colour target that holds each fragment's light-space
// depth. A colour texture is used on purpose: WebGPU rejected a depth texture
// that is both a render attachment and a binding of the receivers' pipelines.
//
// The casters are drawn from a private scene of proxies that share their
// geometry and copy their final transforms. Rendering the live scene with an
// override material and layer masks disturbed the frames that followed (its
// shadow passes and render state changed under the live loop).

// Receiver graphs bind this texture when they are built, usually before the
// bake has run, so one fixed-size target serves every bake.
export const BAKE_MAP_SIZE = 2048;
const options = { type: FloatType, format: RGBAFormat, samples: 0, minFilter: NearestFilter, magFilter: NearestFilter };
// Drawn into, then copied to the published target the receivers sample.
// Sampling the texture being drawn to is a WebGPU usage conflict, and a draw
// in the bake pass ended up binding it.
const bakeTarget = new RenderTarget(BAKE_MAP_SIZE, BAKE_MAP_SIZE, { ...options, depthBuffer: true });
const publishedTarget = new RenderTarget(BAKE_MAP_SIZE, BAKE_MAP_SIZE, { ...options, depthBuffer: false });
export const bakeDepthTexture = publishedTarget.texture;
bakeTarget.texture.generateMipmaps = bakeDepthTexture.generateMipmaps = false;

// Bakes share one target, and a second bake starting while the first awaits its
// pipelines would capture the first one's target as the "previous" one and
// restore it for good. Running them one at a time avoids that.
let queue = Promise.resolve();

export function bakeStaticDepth(options) {
  const run = queue.then(() => drawDepth(options));
  queue = run.catch(() => {});
  return run;
}

async function drawDepth({ renderer, casters, camera }) {
  const mapSize = BAKE_MAP_SIZE;
  const target = bakeTarget;
  // three's shadow pass draws the faces turned away from the light for a
  // front-sided material. Matching it keeps single-sided ground planes from
  // shadowing the decals that sit just above them.
  const override = new MeshBasicNodeMaterial({ fog: false, side: BackSide });
  override.toneMapped = false;
  const clip = cameraProjectionMatrix.mul(vec4(positionView, 1));
  // Receivers compare against a [0, 1] depth; WebGL's clip space is [-1, 1].
  const ndcZ = clip.z.div(clip.w);
  override.colorNode = vec4(camera.coordinateSystem === WebGLCoordinateSystem ? ndcZ.mul(0.5).add(0.5) : ndcZ, 0, 0, 1);
  const bakeScene = new Scene();
  bakeScene.background = new Color(1, 1, 1);
  for (const object of casters) {
    if (!object.isMesh) continue;
    const proxy = object.clone(false);
    proxy.material = override;
    proxy.matrixAutoUpdate = false;
    proxy.matrix.copy(object.matrixWorld);
    proxy.layers.mask = 1;
    proxy.visible = true;
    bakeScene.add(proxy);
  }
  bakeScene.updateMatrixWorld(true);
  // Pipelines compile asynchronously on WebGPU and a draw issued before then
  // is skipped, so wait for them before drawing.
  const previous = renderer.getRenderTarget() === bakeTarget ? null : renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  let compiled;
  try {
    compiled = renderer.compileAsync(bakeScene, camera);
  } finally {
    renderer.setRenderTarget(previous);
  }
  await compiled;
  renderer.setRenderTarget(target);
  try {
    renderer.render(bakeScene, camera);
  } finally {
    renderer.setRenderTarget(previous);
    override.dispose();
  }
  renderer.copyTextureToTexture(bakeTarget.texture, bakeDepthTexture);
  return {
    texture: bakeDepthTexture,
    size: mapSize,
    dispose() {},
  };
}
