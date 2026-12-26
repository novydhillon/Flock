import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ThrusterGroundGlow } from '../src/rendering/animation/thruster-glow.js';
import rig from '../src/assets/actors/dog-rig.json' with { type: 'json' };
import { applyCoatVariation } from '../src/rendering/border-collie.js';
import { paintedCoat } from '../src/rendering/tsl/flock-node-materials.js';
import { getShared, materialPatches } from '../src/rendering/tsl/patch-registry.js';

test('thruster glow records plain-data falloffs and shares its live uniforms by name', () => {
  const glow = new ThrusterGroundGlow(),
    material = glow.install(new THREE.MeshStandardMaterial());
  const [patch] = materialPatches(material);
  assert.equal(patch.name, 'thrusterGlow');
  assert.equal(getShared(patch.source), glow);
  assert.equal(patch.heightFalloff.length, 2);
  assert.equal(patch.gradeFalloff.length, 2);
  assert.doesNotThrow(() => JSON.stringify(patch));
});

test('a cloned thruster material keeps its patch and does not duplicate it', () => {
  const glow = new ThrusterGroundGlow(),
    clone = glow.install(new THREE.MeshStandardMaterial()).clone();
  glow.install(clone);
  assert.equal(materialPatches(clone).length, 1);
});

test('dog coat variation records two 9-float sRGB matrices and a program per coat pair', () => {
  const [from, to, other] = Object.keys(rig.coats);
  const coat = (target) => {
    const material = new THREE.MeshStandardMaterial();
    applyCoatVariation(material, from, target);
    return material;
  };
  const material = coat(to);
  const [patch] = materialPatches(material);
  assert.equal(patch.name, 'dogCoat');
  assert.equal(patch.from.length, 9);
  assert.equal(patch.to.length, 9);
  assert.ok([...patch.from, ...patch.to].every((v) => v >= 0 && v <= 1));
  assert.notDeepEqual(patch.from, patch.to);
  // The node graph bakes the colours in, so two coats must never share a compiled program.
  assert.notEqual(material.customProgramCacheKey(), coat(other).customProgramCacheKey());
  assert.equal(material.customProgramCacheKey(), coat(to).customProgramCacheKey());
  assert.equal(patch.paintedBorders, false);
  const painted = new THREE.MeshStandardMaterial();
  applyCoatVariation(painted, from, to, { paintedBorders: true });
  assert.equal(materialPatches(painted)[0].paintedBorders, true);
  assert.notEqual(painted.customProgramCacheKey(), material.customProgramCacheKey());
});

// The shader's `paintedCoat`, evaluated on numbers.
const readTexel = (texel) =>
  paintedCoat(texel, {
    clamp: THREE.MathUtils.clamp,
    max: Math.max,
    min: Math.min,
    mul: (a, b) => a * b,
    smoothstep: (low, high, x) => THREE.MathUtils.smoothstep(x, low, high),
    sub: (a, b) => a - b,
  });
const luminance = ({ r, g, b }) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const tone = (value) => new THREE.Color(value, value, value).convertLinearToSRGB().r;
// Mixes the dark coat and the cream of a patch matrix in sRGB, as the baked atlas does.
const fur = (matrix, pale) =>
  new THREE.Color()
    .setRGB(...[0, 1, 2].map((k) => matrix[k] * (1 - pale) + matrix[6 + k] * pale))
    .convertSRGBToLinear();
const texelOf = (color, from, cream, coverage = 1) => {
  const [dark, light] = [0, 1].map((pale) => luminance(fur(from, pale)));
  return {
    shade: luminance(color) / dark,
    brightness: (tone(luminance(color)) - tone(dark)) / (tone(light) - tone(dark)),
    redness: color.r / color.g,
    coverage,
    cream,
  };
};

test('a painted colour edge never recolours brighter than both coat colours', () => {
  for (const coat of Object.keys(rig.coats)) {
    const material = new THREE.MeshStandardMaterial();
    applyCoatVariation(material, 'black-white', coat, { paintedBorders: true });
    const [{ from, to }] = materialPatches(material);
    const brightest = Math.max(luminance(fur(to, 0)), luminance(fur(to, 1)));
    for (let step = 0; step <= 40; step++) {
      const edge = fur(from, step / 40);
      // The mask interpolates across the triangle, so an edge texel can carry any cream weight.
      for (const cream of [0, 0.25, 0.5, 0.75, 1]) {
        const { pale } = readTexel(texelOf(edge, from, cream));
        const [before, after] = [fur(from, pale), fur(to, pale)];
        const recolored = new THREE.Color(
          (edge.r * after.r) / before.r,
          (edge.g * after.g) / before.g,
          (edge.b * after.b) / before.b,
        );
        const ratio = luminance(recolored) / brightest;
        assert.ok(ratio < 1.02, `${coat}: edge ${step / 40}, cream ${cream} is ${ratio.toFixed(2)} times too bright`);
      }
    }
  }
});

test('a painted coat recolours shaded fur but leaves the nose, eyes and inner ears alone', () => {
  const material = new THREE.MeshStandardMaterial();
  applyCoatVariation(material, 'black-white', 'blonde-auburn', { paintedBorders: true });
  const [{ from }] = materialPatches(material);
  const share = (color, cream, coverage) => readTexel(texelOf(color, from, cream, coverage)).fur;
  assert.ok(share(fur(from, 0).multiplyScalar(0.5), 0) > 0.95, 'dark fur in shade');
  assert.ok(share(fur(from, 1), 1) > 0.95, 'cream');
  // The colours painted by scripts/blender/collies.py. A triangle half on fur carries half the mask.
  assert.ok(share(new THREE.Color('#1a191b'), 0, 1) < 0.1, 'nose');
  assert.ok(share(new THREE.Color('#74504c'), 0, 1) < 0.1, 'inner ear');
  assert.ok(share(new THREE.Color('#efe9e0'), 0, 0.5) < 0.1, 'white of the eye');
});
