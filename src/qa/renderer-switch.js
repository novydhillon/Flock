// Development-only renderer selection (ADR 0003). Release builds never import this module, so the
// WebGPU renderer and its flags cannot reach players until FLOCK-105 makes it the default.
export const RENDERER_CHOICES = [
  { id: 'webgl', label: 'WebGL 2 (current)' },
  { id: 'webgpu', label: 'WebGPU (experimental)' },
  { id: 'webgpu-webgl2', label: 'WebGPU renderer, WebGL 2 backend' },
];

// `?renderer=webgpu` selects the experimental renderer; `forceWebGL=1` pins its WebGL 2 backend.
export function parseRendererFlags(search = '') {
  const params = new URLSearchParams(search);
  const webgpu = params.get('renderer') === 'webgpu';
  return { webgpu, forceWebGL: webgpu && ['1', 'true'].includes(params.get('forceWebGL')) };
}

export function rendererChoice(flags) {
  if (!flags.webgpu) return 'webgl';
  return flags.forceWebGL ? 'webgpu-webgl2' : 'webgpu';
}

// Rewrites the query string for a choice, keeping every unrelated parameter.
export function searchForChoice(search, choice) {
  const params = new URLSearchParams(search);
  params.delete('renderer');
  params.delete('forceWebGL');
  if (choice === 'webgpu' || choice === 'webgpu-webgl2') params.set('renderer', 'webgpu');
  if (choice === 'webgpu-webgl2') params.set('forceWebGL', '1');
  const text = params.toString();
  return text ? `?${text}` : '';
}

// `three/webgpu` is imported lazily so the default path never loads it.
export async function createExperimentalRenderer(
  canvas,
  flags,
  importWebGPU = () => import('three/webgpu'),
  importNodeMaterials = () => import('../rendering/tsl/flock-node-materials.js'),
) {
  const { WebGPURenderer } = await importWebGPU();
  const renderer = new WebGPURenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    forceWebGL: flags.forceWebGL,
  });
  await renderer.init();
  (await importNodeMaterials()).installFlockNodeMaterials(renderer);
  return { renderer, backend: renderer.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL 2 (WebGPU renderer)' };
}
