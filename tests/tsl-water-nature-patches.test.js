import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { configureTreeMaterial } from '../src/rendering/environment/tree-geometry.js';
import { RiverDetails } from '../src/rendering/water/river-details.js';
import { addMaterialPatch, materialPatches } from '../src/rendering/tsl/patch-registry.js';
import { installShadowDeformers, vertexDeformer } from '../src/rendering/tsl/vertex-deformers.js';

test('tree materials record the width patch and keep the live width holder', () => {
  const material = new THREE.MeshStandardMaterial();
  configureTreeMaterial(material);
  assert.deepEqual(
    materialPatches(material).map((p) => p.name),
    ['treeWidth'],
  );
  assert.equal(material.userData.treeWidth.value, 1);
});

test('river wakes use a distinct material type so the node library can map them', () => {
  const surface = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40, 1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial(),
    ),
    river = {
      mesh: surface,
      width: 10,
      points: [
        { x: 0, z: -20 },
        { x: 0, z: 20 },
      ],
      bridges: [],
    },
    details = new RiverDetails(new THREE.Group(), river, 3);
  assert.equal(details.wakes.material.type, 'FlockWakeMaterial');
  assert.equal(details.wakes.material.isShaderMaterial, true);
  details.dispose();
});

test('only patched materials get a vertex deformer, and shadow passes see it', () => {
  installShadowDeformers();
  const plain = new THREE.MeshStandardMaterial(),
    tree = new THREE.MeshStandardMaterial();
  assert.equal(vertexDeformer(plain), null);
  assert.equal(plain.castShadowPositionNode, null);
  configureTreeMaterial(tree);
  assert.equal(tree.castShadowPositionNode.isNode, true);
  assert.equal(tree.castShadowPositionNode, vertexDeformer(tree));
  const gesture = new THREE.MeshStandardMaterial();
  addMaterialPatch(gesture, { name: 'animalGesture' });
  assert.equal(vertexDeformer(gesture).isNode, true);
});

test('node materials can still set their own castShadowPositionNode', () => {
  installShadowDeformers();
  const material = new MeshStandardNodeMaterial(),
    own = { isNode: true };
  assert.equal(material.castShadowPositionNode, null);
  material.castShadowPositionNode = own;
  assert.equal(material.castShadowPositionNode, own);
});
