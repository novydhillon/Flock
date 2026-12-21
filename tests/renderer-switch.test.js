import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseRendererFlags,
  rendererChoice,
  searchForChoice,
  createExperimentalRenderer,
} from '../src/qa/renderer-switch.js';

for (const [search, expected] of [
  ['', { webgpu: false, forceWebGL: false }],
  [undefined, { webgpu: false, forceWebGL: false }],
  ['?renderer=webgpu', { webgpu: true, forceWebGL: false }],
  ['?renderer=webgpu&forceWebGL=1', { webgpu: true, forceWebGL: true }],
  ['?renderer=webgpu&forceWebGL=true', { webgpu: true, forceWebGL: true }],
  ['?forceWebGL=1', { webgpu: false, forceWebGL: false }],
  ['?forceWebGL=true', { webgpu: false, forceWebGL: false }],
  ['?renderer=other', { webgpu: false, forceWebGL: false }],
  ['?renderer=other&forceWebGL=1', { webgpu: false, forceWebGL: false }],
  ['?renderer=webgpu&forceWebGL=false', { webgpu: true, forceWebGL: false }],
]) {
  test(`parseRendererFlags handles ${String(search) || 'empty search'}`, () => {
    assert.deepEqual(parseRendererFlags(search), expected);
  });
}

const choices = [
  ['webgl', { webgpu: false, forceWebGL: false }, ''],
  ['webgpu', { webgpu: true, forceWebGL: false }, '?renderer=webgpu'],
  ['webgpu-webgl2', { webgpu: true, forceWebGL: true }, '?renderer=webgpu&forceWebGL=1'],
];

for (const [choice, flags, search] of choices) {
  test(`rendererChoice selects ${choice}`, () => {
    assert.equal(rendererChoice(flags), choice);
  });

  test(`searchForChoice writes and round-trips ${choice}`, () => {
    assert.equal(searchForChoice('', choice), search);
    for (const previous of [
      '',
      '?level=5&renderer=webgpu&forceWebGL=1',
      '?level=5&renderer=other&renderer=webgpu&forceWebGL=true&forceWebGL=1',
    ]) {
      const result = searchForChoice(previous, choice);
      const params = new URLSearchParams(result);
      assert.equal(rendererChoice(parseRendererFlags(result)), choice);
      assert.equal(params.getAll('renderer').length, flags.webgpu ? 1 : 0);
      assert.equal(params.getAll('forceWebGL').length, flags.forceWebGL ? 1 : 0);
      assert.equal(params.get('level'), previous ? '5' : null);
      assert.equal(searchForChoice(result, choice), result, 'repeated selection is idempotent');
    }
    if (choice === 'webgl') {
      assert.equal(searchForChoice('?level=5&renderer=webgpu&forceWebGL=1', choice), '?level=5');
    }
  });
}

for (const forceWebGL of [false, true]) {
  for (const [backend, label] of [
    [{ isWebGPUBackend: true }, 'WebGPU'],
    [{ isWebGPUBackend: false }, 'WebGL 2 (WebGPU renderer)'],
    [undefined, 'WebGL 2 (WebGPU renderer)'],
  ]) {
    test(`experimental renderer initializes before returning ${label}, forceWebGL=${forceWebGL}, backend=${JSON.stringify(backend)}`, async () => {
      const canvas = {};
      let instance,
        options,
        finishInit,
        initStarted = false,
        settled = false;
      const initialized = new Promise((resolve) => {
        finishInit = resolve;
      });
      class WebGPURenderer {
        constructor(received) {
          options = received;
          instance = this;
          this.backend = backend;
        }
        async init() {
          initStarted = true;
          await initialized;
        }
      }
      const patched = [];
      const pending = createExperimentalRenderer(
        canvas,
        { webgpu: true, forceWebGL },
        async () => ({ WebGPURenderer }),
        async () => ({ installFlockNodeMaterials: (renderer) => patched.push(renderer) }),
      );
      const observed = pending.then((result) => {
        settled = true;
        return result;
      });
      try {
        await Promise.resolve();
        await Promise.resolve();
        assert.equal(initStarted, true);
        assert.equal(settled, false, 'the renderer must wait for init to finish');
        assert.deepEqual(options, { canvas, antialias: true, powerPreference: 'high-performance', forceWebGL });
        assert.equal(options.canvas, canvas);
      } finally {
        finishInit();
      }
      const result = await observed;
      assert.equal(result.renderer, instance);
      assert.equal(result.backend, label);
      assert.deepEqual(patched, [instance], 'node materials are installed on the initialized renderer');
    });
  }
}

test('experimental renderer propagates the original initialization error', async () => {
  const error = new Error('GPU initialization failed');
  class WebGPURenderer {
    async init() {
      throw error;
    }
  }
  await assert.rejects(
    createExperimentalRenderer(
      {},
      { webgpu: true, forceWebGL: false },
      async () => ({ WebGPURenderer }),
      async () => ({ installFlockNodeMaterials() {} }),
    ),
    (received) => received === error,
  );
});
