import * as tsl from 'three/tsl';
import { registerPatchBuilder } from '../rendering/tsl/flock-node-materials.js';
import { addMaterialPatch, getShared, registerShared, removeMaterialPatch } from '../rendering/tsl/patch-registry.js';

const PATCH = 'qaContours';
const LINE_COLOR = [0.06, 0.035, 0.015];

/**
 * Weight of the contour line through `height` every `interval` metres, from 0 to 1.
 * `math` supplies the operations: TSL nodes in the shader, plain numbers in tests.
 */
export function contourLine(height, interval, math) {
  const { add, sub, mul, div, abs, fract, max, smoothstep, fwidth } = math;
  const h = div(height, interval);
  const distanceToLine = abs(sub(fract(add(h, 0.5)), 0.5));
  // A flat surface can coincide with an entire contour elevation.
  // Suppress its zero-width footprint rather than filling the meadow.
  const footprint = fwidth(h);
  const pixel = max(footprint, 0.00001);
  return mul(
    smoothstep(0.000001, 0.00001, footprint),
    sub(1, smoothstep(mul(pixel, 0.6), mul(pixel, 1.6), distanceToLine)),
  );
}

// Heights come from the rendered meadow mesh, lifted to the visible surface.
registerPatchBuilder(PATCH, (chain, material, { enabled }) => {
  const on = tsl.reference('value', 'float', getShared(enabled)).setGroup(tsl.renderGroup);
  const height = tsl.positionGeometry.y.add(0.035),
    minor = contourLine(height, 0.5, tsl),
    major = contourLine(height, 2, tsl),
    weight = on.mul(tsl.max(minor.mul(0.65), major.mul(0.95)));
  (chain.lit ??= []).push((rgb) => tsl.mix(rgb, tsl.vec3(...LINE_COLOR), weight));
});

/** Development-only ground diagnostic. Heights come from the rendered meadow,
 * so contour lines describe the visible surface without extra mesh work. */
export function installQAContours(material) {
  if (!material) return { setEnabled() {}, dispose() {} };
  const cacheKey = material.customProgramCacheKey;
  const enabled = { value: 0 };
  // Toggling only changes this holder, so the meadow's program is built once.
  registerShared('qaContourEnabled', enabled);
  addMaterialPatch(material, { name: PATCH, enabled: 'qaContourEnabled' });
  material.customProgramCacheKey = function () {
    return cacheKey.call(this) + ':qa-contours';
  };
  material.needsUpdate = true;
  return {
    setEnabled(value) {
      enabled.value = value ? 1 : 0;
    },
    dispose() {
      enabled.value = 0;
      removeMaterialPatch(material, PATCH);
      material.customProgramCacheKey = cacheKey;
      material.needsUpdate = true;
    },
  };
}
