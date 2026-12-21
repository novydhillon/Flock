import { WebGPURenderer } from 'three/webgpu';
import { installFlockNodeMaterials } from './tsl/flock-node-materials.js';

// ADR 0003: WebGPURenderer uses WebGPU where the browser has it and its own WebGL 2 backend
// otherwise. `forceWebGL` pins that backend; only the development renderer switch sets it.
export function createWebGPURenderer(parameters, Renderer = WebGPURenderer) {
  const renderer = new Renderer({ antialias: true, ...parameters });
  // Node materials are mapped before the first build, so every program carries Flock's TSL patches.
  installFlockNodeMaterials(renderer);
  return renderer;
}

export const backendName = (renderer) => (renderer.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL 2');

/** The meadow's renderer, initialized: WebGPURenderer starts asynchronously. */
export async function createGameRenderer(canvas, { forceWebGL = false } = {}, Renderer = WebGPURenderer) {
  const renderer = createWebGPURenderer({ canvas, powerPreference: 'high-performance', forceWebGL }, Renderer);
  await renderer.init();
  return { renderer, backend: backendName(renderer) };
}
