// Development-only backend switch (ADR 0003). Every build renders with WebGPURenderer, which picks
// WebGPU when the browser has it; `?forceWebGL=1` pins its WebGL 2 backend for side-by-side checks.
// Release builds never import this module, so players always get the automatic choice.
export const RENDERER_CHOICES = [
  { id: 'auto', label: 'Automatic (WebGPU, else WebGL 2)' },
  { id: 'webgl2', label: 'WebGL 2 backend (forced)' },
];

export function parseRendererFlags(search = '') {
  return { forceWebGL: ['1', 'true'].includes(new URLSearchParams(search).get('forceWebGL')) };
}

export const rendererChoice = (flags) => (flags.forceWebGL ? 'webgl2' : 'auto');

// Rewrites the query string for a choice, keeping every unrelated parameter. `renderer` was the
// pre-flip opt-in flag (FLOCK-100); it is dropped so old bookmarks don't carry it forward.
export function searchForChoice(search, choice) {
  const params = new URLSearchParams(search);
  params.delete('renderer');
  params.delete('forceWebGL');
  if (choice === 'webgl2') params.set('forceWebGL', '1');
  const text = params.toString();
  return text ? `?${text}` : '';
}
