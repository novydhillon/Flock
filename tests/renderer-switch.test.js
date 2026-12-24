import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRendererFlags, rendererChoice, searchForChoice } from '../src/qa/renderer-switch.js';
import { backendName, createGameRenderer, createWebGPURenderer } from '../src/rendering/game-renderer.js';
import { FlockStandardNodeMaterial } from '../src/rendering/tsl/flock-node-materials.js';

for (const [search, expected] of [
  ['', { forceWebGL: false }],
  [undefined, { forceWebGL: false }],
  ['?forceWebGL=1', { forceWebGL: true }],
  ['?forceWebGL=true', { forceWebGL: true }],
  ['?forceWebGL=false', { forceWebGL: false }],
  ['?forceWebGL=', { forceWebGL: false }],
  // The pre-flip opt-in flag no longer selects anything.
  ['?renderer=webgpu', { forceWebGL: false }],
  ['?renderer=webgpu&forceWebGL=1', { forceWebGL: true }],
]) {
  test(`parseRendererFlags handles ${String(search) || 'empty search'}`, () => {
    assert.deepEqual(parseRendererFlags(search), expected);
  });
}

for (const [choice, flags, search] of [
  ['auto', { forceWebGL: false }, ''],
  ['webgl2', { forceWebGL: true }, '?forceWebGL=1'],
]) {
  test(`rendererChoice selects ${choice}`, () => {
    assert.equal(rendererChoice(flags), choice);
  });

  test(`searchForChoice writes and round-trips ${choice}`, () => {
    assert.equal(searchForChoice('', choice), search);
    for (const previous of ['', '?level=5&forceWebGL=1', '?level=5&renderer=webgpu&forceWebGL=true&forceWebGL=1']) {
      const result = searchForChoice(previous, choice);
      const params = new URLSearchParams(result);
      assert.equal(rendererChoice(parseRendererFlags(result)), choice);
      assert.equal(params.getAll('renderer').length, 0, 'the retired opt-in flag is dropped');
      assert.equal(params.getAll('forceWebGL').length, flags.forceWebGL ? 1 : 0);
      assert.equal(params.get('level'), previous ? '5' : null);
      assert.equal(searchForChoice(result, choice), result, 'repeated selection is idempotent');
    }
  });
}

// Substitutes only the renderer class (the GPU boundary); the node-material installation is real.
function fakeRendererClass(backend, init = async () => {}) {
  const created = [];
  class WebGPURenderer {
    constructor(options) {
      this.options = options;
      this.backend = backend;
      this.library = { materialNodes: new Map() };
      created.push(this);
    }
    init() {
      return init(this);
    }
  }
  return { WebGPURenderer, created };
}

for (const forceWebGL of [false, true]) {
  for (const [backend, label] of [
    [{ isWebGPUBackend: true }, 'WebGPU'],
    [{ isWebGPUBackend: false }, 'WebGL 2'],
    [undefined, 'WebGL 2'],
  ]) {
    test(`game renderer initializes before returning ${label}, forceWebGL=${forceWebGL}, backend=${JSON.stringify(backend)}`, async () => {
      const canvas = {};
      let finishInit,
        settled = false;
      const initialized = new Promise((resolve) => (finishInit = resolve));
      const { WebGPURenderer, created } = fakeRendererClass(backend, () => initialized);
      const pending = createGameRenderer(canvas, { forceWebGL }, WebGPURenderer).then((result) => {
        settled = true;
        return result;
      });
      await Promise.resolve();
      await Promise.resolve();
      assert.equal(created.length, 1);
      assert.equal(settled, false, 'the renderer must wait for init to finish');
      assert.deepEqual(created[0].options, {
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
        forceWebGL,
      });
      assert.equal(
        created[0].library.materialNodes.get('MeshStandardMaterial'),
        FlockStandardNodeMaterial,
        'node materials are mapped before the first program build',
      );
      finishInit();
      const result = await pending;
      assert.equal(result.renderer, created[0]);
      assert.equal(result.backend, label);
      assert.equal(backendName(created[0]), label);
    });
  }
}

test('game renderer propagates the original initialization error', async () => {
  const error = new Error('GPU initialization failed');
  const { WebGPURenderer } = fakeRendererClass(undefined, async () => {
    throw error;
  });
  await assert.rejects(createGameRenderer({}, {}, WebGPURenderer), (received) => received === error);
});

test('the preview renderer keeps its own options and gets the node materials without waiting', () => {
  const { WebGPURenderer, created } = fakeRendererClass({ isWebGPUBackend: true });
  const renderer = createWebGPURenderer({ canvas: 'preview', alpha: true }, WebGPURenderer);
  assert.equal(renderer, created[0]);
  assert.deepEqual(renderer.options, { canvas: 'preview', alpha: true, antialias: true });
  assert.equal(renderer.library.materialNodes.get('MeshStandardMaterial'), FlockStandardNodeMaterial);
});

for (const api of ['WebGPU', 'WebGL']) {
  test(`${api} main loss keeps default handling, reports once and ignores disposal`, async () => {
    const defaults = [],
      losses = [];
    class Renderer {
      constructor() {
        this.library = { materialNodes: new Map() };
        this.backend = {};
      }
      async init() {}
      onDeviceLost(info) {
        defaults.push(info);
        this.lost = true;
      }
      async dispose() {
        this.onDeviceLost({ api, reason: 'destroyed' });
      }
    }
    const { renderer } = await createGameRenderer({}, { onDeviceLost: (info) => losses.push(info) }, Renderer);
    const info = { api, reason: null };
    renderer.onDeviceLost(info);
    renderer.onDeviceLost(info);
    assert.equal(renderer.lost, true);
    assert.equal(defaults.length, 2);
    assert.deepEqual(losses, [info]);
    const other = await createGameRenderer({}, { onDeviceLost: (info) => losses.push(info) }, Renderer);
    const preview = createWebGPURenderer({}, Renderer);
    preview.onDeviceLost({ api });
    assert.equal(losses.length, 1, 'preview loss stays local');
    await other.renderer.dispose();
    assert.equal(losses.length, 1);
    other.renderer.onDeviceLost({ api });
    assert.equal(losses.length, 1);
  });
}
