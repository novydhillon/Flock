import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// ADR 0003 / FLOCK-105: WebGPURenderer is the only renderer and every custom shader is TSL.
// WebGPURenderer ignores these WebGL-only paths, so code using them would silently stop working.
const FORBIDDEN = [
  ['WebGLRenderer', /\bWebGLRenderer\b/],
  ['ShaderMaterial or RawShaderMaterial', /\b(?:Raw)?ShaderMaterial\b/],
  ['onBeforeCompile hook', /\bonBeforeCompile\b/],
  ['GLSL source string', /#include\s*<|\bgl_(?:FragColor|Position|FragCoord)\b|\b(?:vertex|fragment)Shader\b/],
  ['GLSL chunk library', /\bShader(?:Chunk|Lib)\b/],
  ['WebGL-only depth material override', /\bcustom(?:Depth|Distance)Material\b/],
];

const root = fileURLToPath(new URL('../src/', import.meta.url));
const sources = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? sources(join(dir, entry.name))
      : /\.(?:js|mjs)$/.test(entry.name)
        ? [join(dir, entry.name)]
        : [],
  );

function forbiddenRendererUses(text) {
  return FORBIDDEN.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
}

test('runtime source has no WebGLRenderer, GLSL material or onBeforeCompile path', () => {
  const files = sources(root);
  assert.ok(files.length > 50, 'the scan reaches the runtime modules');
  const found = files
    .map((file) => [relative(root, file), forbiddenRendererUses(readFileSync(file, 'utf8'))])
    .filter(([, uses]) => uses.length);
  assert.deepEqual(found, []);
});

test('the scan recognises each forbidden renderer path', () => {
  for (const sample of [
    'new THREE.WebGLRenderer({ canvas })',
    'class Wake extends THREE.ShaderMaterial {}',
    'new RawShaderMaterial()',
    'material.onBeforeCompile = (shader) => {}',
    "shader.vertexShader.replace('#include <begin_vertex>', '')",
    'gl_FragColor = vec4(1.0);',
    'THREE.ShaderChunk.map_fragment',
    'mesh.customDepthMaterial = depth;',
  ])
    assert.ok(forbiddenRendererUses(sample).length, sample);
  assert.deepEqual(forbiddenRendererUses("import { WebGPURenderer } from 'three/webgpu';"), []);
  assert.deepEqual(forbiddenRendererUses('const glow = positionWorld.sub(center);'), []);
});
