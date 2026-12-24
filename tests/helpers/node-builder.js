import assert from 'node:assert/strict';
import * as THREE from 'three';
import { GLSLNodeBuilder, LightsNode } from 'three/webgpu';
import { context } from 'three/tsl';
import { FlockStandardNodeMaterial, installFlockNodeMaterials } from '../../src/rendering/tsl/flock-node-materials.js';

// Only renderer/backend services are substituted; both builders run the real graphs.
// Building source headlessly does not validate GPU compilation or appearance.
export function fakeNodeRenderer(uniformLimit = 65536) {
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
      // Textures are single-sampled; WGSL asks the backend before it declares a sampler.
      utils: { getTextureSampleData: () => ({ primarySamples: 1 }) },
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
  assert.equal(fake.library.materialNodes.get('MeshStandardMaterial'), FlockStandardNodeMaterial);
  return fake;
}

/** Builds `object` with a WGSL or GLSL node builder and returns the builder (its shader sources). */
export function buildNodeGraph(Builder, object, uniformLimit, { lit = false } = {}) {
  const fake = fakeNodeRenderer(uniformLimit);
  if (lit) fake.lighting.enabled = true;
  if (Builder === GLSLNodeBuilder) fake.coordinateSystem = THREE.WebGLCoordinateSystem;
  const builder = new Builder(object, fake);
  builder.scene = new THREE.Scene();
  builder.scene.add(object);
  if (lit) {
    const sun = new THREE.DirectionalLight(0xffffff, 1);
    builder.scene.add(sun);
    builder.lightsNode = new LightsNode().setLights([sun]);
  }
  builder.camera = new THREE.PerspectiveCamera();
  assert.doesNotThrow(() => builder.build());
  for (const stage of ['vertexShader', 'fragmentShader']) {
    assert.equal(typeof builder[stage], 'string');
    assert.ok(builder[stage].trim().length > 0, stage);
  }
  return builder;
}
