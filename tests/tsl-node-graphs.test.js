import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WGSLNodeBuilder, GLSLNodeBuilder } from 'three/webgpu';
import { configureTreeMaterial } from '../src/rendering/environment/tree-geometry.js';
import { installSlopeSoil } from '../src/rendering/terrain-view.js';
import { RiverDetails } from '../src/rendering/water/river-details.js';
import { FlockWakeNodeMaterial } from '../src/rendering/tsl/flock-node-materials.js';
import { addMaterialPatch } from '../src/rendering/tsl/patch-registry.js';
import { buildNodeGraph } from './helpers/node-builder.js';

const build = (Builder, object, uniformLimit) => buildNodeGraph(Builder, object, uniformLimit).vertexShader;

function geometry(attributes) {
  const result = new THREE.BufferGeometry();
  for (const [name, size] of Object.entries({ position: 3, normal: 3, ...attributes })) {
    result.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(3 * size), size));
  }
  return result;
}

function tree(count) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true });
  configureTreeMaterial(material);
  const shape = geometry({ treeCenter: 3, treeNormal0: 3, treeNormal1: 3, treeNormal2: 3, color: 3 });
  if (count === undefined) return new THREE.Mesh(shape, material);
  shape.setAttribute('treeInstanceWidth', new THREE.InstancedBufferAttribute(new Float32Array(count).fill(1), 1));
  return new THREE.InstancedMesh(shape, material, count);
}

for (const Builder of [WGSLNodeBuilder, GLSLNodeBuilder]) {
  test(`${Builder.name}: river wake graph builds`, () => {
    const surface = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40, 1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial(),
    );
    const details = new RiverDetails(
      new THREE.Group(),
      {
        mesh: surface,
        width: 10,
        points: [
          { x: 0, z: -20 },
          { x: 0, z: 20 },
        ],
        bridges: [],
      },
      3,
    );
    try {
      assert.ok(details.wakes.material instanceof FlockWakeNodeMaterial);
      build(Builder, details.wakes);
    } finally {
      details.dispose();
      surface.geometry.dispose();
      surface.material.dispose();
    }
  });

  for (const [name, count, limit] of [
    ['lone tree', undefined, 65536],
    ['tree matrices in uniform buffer', 2, 128],
    ['tree matrices in interleaved columns', 3, 128],
  ]) {
    test(`${Builder.name}: ${name} graph builds`, () => {
      const mesh = tree(count);
      try {
        assert.match(build(Builder, mesh, limit), /treeCenter/);
      } finally {
        mesh.dispose?.();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    });
  }

  test(`${Builder.name}: animal gesture graph builds with reference attributes`, () => {
    const shape = geometry({ animalGesturePart: 2, animalGesturePivot: 3 });
    shape.setAttribute('animalGesture', new THREE.InstancedBufferAttribute(new Float32Array(8), 4));
    const material = new THREE.MeshStandardMaterial();
    addMaterialPatch(material, { name: 'animalGesture' });
    const mesh = new THREE.InstancedMesh(shape, material, 2);
    try {
      assert.match(build(Builder, mesh), /animalGesture/);
    } finally {
      mesh.dispose();
      shape.dispose();
      material.dispose();
    }
  });
}

for (const Builder of [WGSLNodeBuilder, GLSLNodeBuilder]) {
  test(`${Builder.name}: slope soil graph consumes cliff height separately from exterior mask`, () => {
    const shape = geometry({ outerSoil: 2, dirtCliff: 1, uv: 2 });
    const texture = new THREE.Texture();
    const material = new THREE.MeshStandardMaterial({ map: texture, bumpMap: texture });
    installSlopeSoil(material, texture, texture);
    try {
      const { vertexShader, fragmentShader } = buildNodeGraph(Builder, new THREE.Mesh(shape, material));
      assert.match(vertexShader, /outerSoil/);
      // The height decoder must reach the emitted fragment graph, not merely be declared.
      assert.match(fragmentShader, /clamp\(\s*\(\s*[^()\n]+\.x\s*-\s*1\.0\s*\)\s*,\s*0\.0\s*,\s*1\.0\s*\)/);
      assert.match(vertexShader, /dirtCliff/, 'separate dirt shading mask reaches the graph');
      const mask = vertexShader.match(/(nodeVarying\w*) = dirtCliff/);
      assert.ok(mask, 'dirt mask is interpolated independently of outer soil');
      const maskName = mask[1];
      const gatedMixes = fragmentShader.match(new RegExp('mix\\([^;\\n]*' + maskName, 'g')) ?? [];
      assert.ok(gatedMixes.length >= 3, 'dirt mask gates edge width, earth tint and grass shading');

    } finally {
      shape.dispose();
      material.dispose();
      texture.dispose();
    }
  });
}
