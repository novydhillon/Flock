// Backend-neutral record of the shader patches a material carries. The GLSL
// install functions (WebGLRenderer) call addMaterialPatch next to their
// onBeforeCompile hook; the TSL node materials (WebGPURenderer) read the same
// list in flock-node-materials.js. Patches are plain data so Material.clone()
// copies them (three clones userData through JSON). Anything that cannot
// survive a JSON copy, such as a texture or a shared uniform, is registered
// once by name and referenced from the patch.
const PATCH_KEY = 'flockTsl';
const shared = new Map();

export function addMaterialPatch(material, patch) {
  const patches = (material.userData[PATCH_KEY] ??= []);
  if (!patches.some((p) => p.name === patch.name)) patches.push(patch);
  return material;
}

export const materialPatches = (material) => material.userData?.[PATCH_KEY] ?? [];

/** Name a texture or `{ value }` holder so patches can refer to it by string. */
export function registerShared(name, value) {
  shared.set(name, value);
  return value;
}

export function getShared(name) {
  if (!shared.has(name)) throw new Error(`Shared shader resource "${name}" is not registered`);
  return shared.get(name);
}

export const hasShared = (name) => shared.has(name);
