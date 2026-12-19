import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { addMaterialPatch, getShared, materialPatches, registerShared } from '../src/rendering/tsl/patch-registry.js';
import { installSlopeSoil, installTerrainRelief } from '../src/rendering/terrain-view.js';
import { createRoadMaterial } from '../src/rendering/surfaces.js';

test('patches survive Material.clone and are not duplicated', () => {
  const material = new THREE.MeshStandardMaterial();
  addMaterialPatch(material, { name: 'a', value: 1 });
  addMaterialPatch(material, { name: 'a', value: 2 });
  assert.deepEqual(materialPatches(material), [{ name: 'a', value: 1 }]);
  assert.deepEqual(materialPatches(material.clone()), [{ name: 'a', value: 1 }]);
  assert.deepEqual(materialPatches(new THREE.MeshStandardMaterial()), []);
});

test('shared resources resolve by name and unknown names fail loudly', () => {
  const holder = registerShared('test-holder', { value: 3 });
  assert.equal(getShared('test-holder'), holder);
  assert.throws(() => getShared('never-registered'), /not registered/);
});

test('GLSL install functions record the matching TSL patches', () => {
  const grass = new THREE.MeshStandardMaterial();
  const enabled = { value: 0 };
  installSlopeSoil(grass, new THREE.Texture(), new THREE.Texture());
  installTerrainRelief(grass, enabled);
  const road = createRoadMaterial(grass);
  assert.deepEqual(
    materialPatches(grass).map((p) => p.name),
    ['slopeSoil', 'terrainRelief'],
  );
  assert.equal(getShared('terrainReliefEnabled'), enabled);
  assert.deepEqual(
    materialPatches(road).map((p) => p.name),
    ['slopeSoil', 'terrainRelief', 'roadFade'],
  );
});
