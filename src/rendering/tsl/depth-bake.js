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
import { vertexDeformer } from './vertex-deformers.js';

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
// restore it for good. Running them one at a time avoids that; any queued bake
// whose level was already replaced or disposed is skipped before compiling.
let queue = Promise.resolve();
let latest = 0;

function disposeSnapshot({ scene, overrides }) {
  for (const material of overrides) material.dispose();
  // The clones own copies of the instance buffers.
  for (const proxy of scene.children) proxy.dispose?.();
}

export function bakeStaticDepth({ renderer, casters, camera, isCurrent = () => true }) {
  const ticket = ++latest;
  const active = () => ticket === latest && isCurrent();
  // Proxies are taken now, not when the queue reaches this bake: the renderer
  // culls instanced scenery to the first camera's frustum right after the
  // level loads, and a later snapshot would miss everything offscreen.
  const snapshot = snapshotCasters(casters, camera);
  const run = queue.then(() => {
    if (!active()) {
      disposeSnapshot(snapshot);
      return { texture: bakeDepthTexture, size: BAKE_MAP_SIZE, dispose() {} };
    }
    return drawDepth(renderer, camera, snapshot, active);
  });
  queue = run.catch(() => {});
  return run;
}

function snapshotCasters(casters, camera) {
  // three's shadow pass draws the faces turned away from the light for a
  // front-sided material. Matching it keeps single-sided ground planes from
  // shadowing the decals that sit just above them.
  const override = new MeshBasicNodeMaterial({ fog: false, side: BackSide });
  override.toneMapped = false;
  const clip = cameraProjectionMatrix.mul(vec4(positionView, 1));
  // Receivers compare against a [0, 1] depth; WebGL's clip space is [-1, 1].
  const ndcZ = clip.z.div(clip.w);
  override.colorNode = vec4(camera.coordinateSystem === WebGLCoordinateSystem ? ndcZ.mul(0.5).add(0.5) : ndcZ, 0, 0, 1);
  // Casters that deform in the vertex stage (batched trees) cast the deformed
  // shape, as they do in the live shadow pass.
  const deformed = new Map();
  const overrideFor = (material) => {
    const deformer = vertexDeformer(material);
    if (!deformer) return override;
    if (!deformed.has(material)) {
      const clone = override.clone();
      clone.positionNode = deformer;
      deformed.set(material, clone);
    }
    return deformed.get(material);
  };
  const scene = new Scene();
  scene.background = new Color(1, 1, 1);
  for (const object of casters) {
    if (!object.isMesh) continue;
    const proxy = object.clone(false);
    proxy.material = overrideFor(object.material);
    proxy.matrixAutoUpdate = false;
    proxy.matrix.copy(object.matrixWorld);
    proxy.layers.mask = 1;
    proxy.visible = true;
    scene.add(proxy);
  }
  scene.updateMatrixWorld(true);
  return { scene, overrides: [override, ...deformed.values()] };
}

async function drawDepth(renderer, camera, snapshot, active) {
  const { scene: bakeScene } = snapshot;
  const mapSize = BAKE_MAP_SIZE;
  const target = bakeTarget;
  // Pipelines compile asynchronously on WebGPU and a draw issued before then
  // is skipped, so wait for them before drawing.
  const previous = renderer.getRenderTarget() === bakeTarget ? null : renderer.getRenderTarget();
  let drawn = false;
  try {
    renderer.setRenderTarget(target);
    let compiled;
    try {
      compiled = renderer.compileAsync(bakeScene, camera);
    } finally {
      renderer.setRenderTarget(previous);
    }
    await compiled;
    if (!active()) return { texture: bakeDepthTexture, size: mapSize, dispose() {} };
    renderer.setRenderTarget(target);
    try {
      renderer.render(bakeScene, camera);
      drawn = true;
    } finally {
      renderer.setRenderTarget(previous);
    }
  } finally {
    disposeSnapshot(snapshot);
  }
  if (drawn) renderer.copyTextureToTexture(bakeTarget.texture, bakeDepthTexture);
  return {
    texture: bakeDepthTexture,
    size: mapSize,
    dispose() {},
  };
}
