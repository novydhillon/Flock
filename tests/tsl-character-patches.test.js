import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ThrusterGroundGlow } from '../src/rendering/animation/thruster-glow.js';
import rig from '../src/assets/actors/dog-rig.json' with { type: 'json' };
import { applyCoatVariation } from '../src/rendering/border-collie.js';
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
