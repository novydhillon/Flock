import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WGSLNodeBuilder, GLSLNodeBuilder } from 'three/webgpu';
import { context } from 'three/tsl';
import { configureTreeMaterial } from '../src/rendering/environment/tree-geometry.js';
import { RiverDetails } from '../src/rendering/water/river-details.js';
import {
  FlockStandardNodeMaterial,
  FlockWakeNodeMaterial,
  installFlockNodeMaterials,
} from '../src/rendering/tsl/flock-node-materials.js';
import { addMaterialPatch } from '../src/rendering/tsl/patch-registry.js';

// Only renderer/backend services are substituted; both builders run the real graphs.
// Building source headlessly does not validate GPU compilation or appearance.
function renderer(uniformLimit) {
  const fake = {
    isRenderer: true,
    contextNode: context({}),
    coordinateSystem: THREE.WebGPUCoordinateSystem,
    outputColorSpace: THREE.SRGBColorSpace,
    lighting: { enabled: false },
    debug: { diagnostics: { keywords: false } },
    getRenderTarget: () => null,
    getMRT: () => null,
    hasFeature: () => false,
    backend: {
      capabilities: { getUniformBufferLimit: () => uniformLimit },
      extensions: { has: () => false },
      has: () => false,
    },
    library: {
      materialNodes: new Map(),
      fromMaterial(material) {
        if (material.isNodeMaterial) return material;
        const converted = new (this.materialNodes.get(material.type))();
        // NodeLibrary.fromMaterial deliberately copies enumerable properties.
        for (const key in material) converted[key] = material[key];
        return converted;
      },
    },
  };
  installFlockNodeMaterials(fake);
  assert.equal(fake.library.materialNodes.get('FlockWakeMaterial'), FlockWakeNodeMaterial);
  assert.equal(fake.library.materialNodes.get('MeshStandardMaterial'), FlockStandardNodeMaterial);
  return fake;
}

function build(Builder, object, uniformLimit = 65536) {
  const fake = renderer(uniformLimit);
  if (Builder === GLSLNodeBuilder) fake.coordinateSystem = THREE.WebGLCoordinateSystem;
  const builder = new Builder(object, fake);
  builder.scene = new THREE.Scene();
  builder.scene.add(object);
  builder.camera = new THREE.PerspectiveCamera();
  assert.doesNotThrow(() => builder.build());
  assert.equal(typeof builder.vertexShader, 'string');
  assert.ok(builder.vertexShader.trim().length > 0);
  return builder.vertexShader;
}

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
      assert.equal(details.wakes.material.type, 'FlockWakeMaterial');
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
