import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createAnimalGestureDepthMaterial } from '../src/rendering/models.js';
import { ThrusterGroundGlow } from '../src/rendering/animation/thruster-glow.js';
import rig from '../src/assets/actors/dog-rig.json' with { type: 'json' };
import { applyCoatVariation } from '../src/rendering/border-collie.js';
import { getShared, materialPatches } from '../src/rendering/tsl/patch-registry.js';

test('animal gesture materials record the gesture patch for the node path', () => {
  const material = createAnimalGestureDepthMaterial();
  assert.deepEqual(
    materialPatches(material).map((p) => p.name),
    ['animalGesture'],
  );
});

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

test('dog coat variation records two 9-float matrices that match the GLSL uniforms', () => {
  const material = new THREE.MeshStandardMaterial();
  const [from, to] = Object.keys(rig.coats);
  applyCoatVariation(material, from, to);
  const shader = { uniforms: {}, vertexShader: '#include <color_vertex>', fragmentShader: '#include <map_fragment>' };
  material.onBeforeCompile(shader);
  const [patch] = materialPatches(material);
  assert.equal(patch.name, 'dogCoat');
  assert.equal(patch.from.length, 9);
  assert.equal(patch.to.length, 9);
  assert.deepEqual(patch.from, shader.uniforms.dogCoatFrom.value.toArray());
  assert.deepEqual(patch.to, shader.uniforms.dogCoatTo.value.toArray());
  assert.notDeepEqual(patch.from, patch.to);
});
