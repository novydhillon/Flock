import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WGSLNodeBuilder, GLSLNodeBuilder, MeshBasicNodeMaterial, WebGPUBackend } from 'three/webgpu';
import { createLevel, riverSurfaceHeight } from '../src/world/world.js';
import { OUTER } from '../src/world/outer-landscape.js';
import { ribbon } from '../src/rendering/surfaces.js';
import { conformSurface, meadowGeometry } from '../src/rendering/terrain-view.js';
import { WaterEffects } from '../src/rendering/water/water-effects.js';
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
  test(`${Builder.name}: level 7 river flow samples its moving texture`, () => {
    const level = createLevel(6),
      river = level.rivers[0],
      heightAt = (x, z) => riverSurfaceHeight(level, river, x, z),
      shape = conformSurface(ribbon(river.points, river.width), heightAt, { spacing: Infinity }),
      surface = new THREE.Mesh(shape, new THREE.MeshBasicMaterial()),
      effects = new WaterEffects(new THREE.Scene(), { maxPuddles: 0, maxSplashes: 0 });
    effects.setLevel(level, { rivers: [{ ...river, mesh: surface, heightAt }] });
    const overlay = effects.root.children.find((child) => child.name === 'River flow'),
      material = new MeshBasicNodeMaterial().copy(overlay.material);
    try {
      // Three's built-in MeshBasic node material handles this shared overlay
      // on both backends; it has no Flock-specific shader patch.
      const builder = buildNodeGraph(Builder, new THREE.Mesh(overlay.geometry, material));
      assert.match(builder.fragmentShader, /textureSample|texture\(/);
      const before = material.map.offset.y;
      effects.update(0.1, { weather: { type: 'sun' } });
      assert.ok(material.map.offset.y > before);
      assert.equal(material.map.offset.x, 0);
    } finally {
      material.dispose();
      effects.dispose();
      shape.dispose();
      surface.material.dispose();
    }
  });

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
    const shape = geometry({ outerSoil: 2, dirtCliff: 1, cliffLayer: 1, cliffRock: 2, uv: 2 });
    const texture = new THREE.Texture();
    const material = new THREE.MeshStandardMaterial({ map: texture, bumpMap: texture });
    installSlopeSoil(material, texture, texture);
    try {
      const { vertexShader, fragmentShader } = buildNodeGraph(Builder, new THREE.Mesh(shape, material), undefined, {
        lit: true,
      });
      assert.match(vertexShader, /outerSoil/);
      assert.match(vertexShader, /cliffLayer/);
      assert.match(vertexShader, /cliffRock/);
      assert.match(fragmentShader, /floor\(/, 'fractured courses reach fragment graph');
      assert.match(fragmentShader, /fract\(/, 'rock joints reach fragment graph');
      assert.doesNotMatch(
        fragmentShader,
        /sin\([^\n;]*\)\s*\*\s*sin\(/,
        'cliff shading must not multiply crossed sine waves into a periodic checkerboard grain pattern',
      );
      assert.doesNotMatch(
        fragmentShader,
        /abs\(\s*sin\(/,
        'rock columns must not draw thin aliased sine-zero vertical fissures inside blocks',
      );
      // Uniform cliff gate must guard both the procedural cliff block and the lit extraBump derivatives.
      const uniformGates = [...fragmentShader.matchAll(/if\s*\(\s*\(\s*([\w.]+)\s*>\s*0\.5\s*\)\s*\)\s*\{/g)];
      assert.ok(uniformGates.length >= 2, 'cliff uniform > 0.5 gates both cliff shading and extraBump');
      const uniformName = uniformGates[0][1];
      assert.equal(uniformGates[1][1], uniformName, 'extraBump uses the same cliff uniform gate');
      const bumpGateBody = fragmentShader.slice(uniformGates[1].index, uniformGates[1].index + 400);
      assert.match(bumpGateBody, /\b(?:dpdx|dFdx)\(/, 'extraBump derivatives sit inside the uniform cliff gate');
      // Per-fragment face-weight and rock-mask branches must all be emitted.
      const faceGate = fragmentShader.match(/if\s*\(\s*\(\s*([\w.]+)\s*>\s*0\.001\s*\)\s*\)\s*\{/);
      assert.ok(faceGate, 'cliff face weight > 0.001 gates per-fragment cliff work');
      const rockLowGate = fragmentShader.match(/if\s*\(\s*\(\s*([\w.]+)\s*<\s*0\.999\s*\)\s*\)\s*\{/);
      assert.ok(rockLowGate, 'rock mask < 0.999 gates dirt strata work');
      const rockName = rockLowGate[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      assert.match(
        fragmentShader,
        new RegExp(`if\\s*\\(\\s*\\(\\s*${rockName}\\s*>\\s*0\\.001\\s*\\)\\s*\\)\\s*\\{`),
        'matching rock mask > 0.001 gates columnar rock work',
      );
      // The height decoder must reach the emitted fragment graph, not merely be declared.
      assert.match(fragmentShader, /clamp\(\s*\(\s*[^()\n]+\.x\s*-\s*1\.0\s*\)\s*,\s*0\.0\s*,\s*1\.0\s*\)/);
      assert.match(vertexShader, /dirtCliff/, 'separate dirt shading mask reaches the graph');
      const mask = vertexShader.match(/(nodeVarying\w*) = dirtCliff/);
      assert.ok(mask, 'dirt mask is interpolated independently of outer soil');
      const maskName = mask[1];
      const gatedMixes = fragmentShader.match(new RegExp('mix\\([^;\\n]*' + maskName, 'g')) ?? [];
      assert.ok(gatedMixes.length >= 2, 'dirt mask gates edge width and grass shading');
    } finally {
      shape.dispose();
      material.dispose();
      texture.dispose();
    }
  });
}

test('WebGPUBackend accepts every meadowGeometry vertex attribute format within the 8-buffer minimum', () => {
  const level = createLevel(6);
  const b = level.bounds;
  const shape = meadowGeometry(
    level,
    b.maxX - b.minX + OUTER.apronSize,
    b.maxZ - b.minZ + OUTER.apronSize,
    (b.minX + b.maxX) / 2,
    (b.minZ + b.maxZ) / 2,
  );
  const backend = new WebGPUBackend();
  try {
    const entries = Object.entries(shape.attributes);
    for (const [name, attr] of entries) {
      const format = backend.attributeUtils._getVertexFormat(attr);
      assert.equal(typeof format, 'string', `${name} must map to a supported WebGPU vertex format`);
    }
    const layouts = backend.attributeUtils.getVertexBufferLayout({
      getAttributes: () => entries.map(([, attr]) => attr),
    });
    assert.ok(
      layouts.length <= 8,
      `meadowGeometry uses ${layouts.length} WebGPU vertex buffers, exceeding the 8-buffer baseline limit`,
    );
    for (const layout of layouts) {
      assert.equal(layout.arrayStride % 4, 0, 'vertex buffer stride must be 4-byte aligned');
      for (const attr of layout.attributes) {
        assert.equal(typeof attr.format, 'string', 'every pipeline vertex attribute must have a defined format');
      }
    }
  } finally {
    shape.dispose();
  }
});
