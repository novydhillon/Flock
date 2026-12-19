import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { createLoading, requireGraphics } from '../src/ui/loading.js';

function launch({ reduced = false } = {}) {
  const dom = new JSDOM(readFileSync(new URL('../index.html', import.meta.url), 'utf8'));
  const { window } = dom,
    document = window.document,
    timers = new Map();
  let next = 0,
    reloads = 0;
  window.setTimeout = (fn) => {
    timers.set(++next, fn);
    return next;
  };
  window.clearTimeout = (id) => timers.delete(id);
  window.matchMedia = () => ({ matches: reduced });
  const loading = createLoading({ document, window, reload: () => reloads++ });
  return {
    dom,
    document,
    window,
    loading,
    timers,
    get reloads() {
      return reloads;
    },
    tick() {
      const callbacks = [...timers.values()];
      timers.clear();
      callbacks.forEach((fn) => fn());
    },
  };
}

test('real stage announcements stay indeterminate and slow work offers safe retry', () => {
  const run = launch();
  run.loading.stage('Building the scene');
  assert.equal(run.document.getElementById('loading-status').textContent, 'Building the scene');
  assert.equal(run.document.querySelector('[role="progressbar"]'), null);
  run.tick();
  const retry = run.document.getElementById('loading-retry');
  assert.equal(retry.hidden, false);
  assert.match(run.document.getElementById('loading-detail').textContent, /Still/);
  retry.click();
  retry.click();
  assert.equal(run.reloads, 1);
  run.loading.dispose();
  run.dom.window.close();
});

test('input stays blocked through reveal, then prior inert state and event access return', async () => {
  const run = launch(),
    play = run.document.getElementById('play');
  let clicks = 0;
  play.addEventListener('click', () => clicks++);
  play.click();
  assert.equal(clicks, 0);
  assert.equal(play.closest('#intro').inert, true);
  const ready = run.loading.ready();
  play.click();
  assert.equal(clicks, 0);
  assert.ok(run.document.getElementById('loading'));
  run.tick();
  await ready;
  assert.equal(run.document.getElementById('loading'), null);
  play.click();
  assert.equal(clicks, 1);
  run.dom.window.close();
});

test('reduced motion reveals immediately and loading animation pauses when hidden', async () => {
  const run = launch({ reduced: true });
  Object.defineProperty(run.document, 'hidden', { value: true, configurable: true });
  run.document.dispatchEvent(new run.window.Event('visibilitychange'));
  assert.equal(run.document.getElementById('loading').classList.contains('loading-paused'), true);
  await run.loading.ready();
  assert.equal(run.timers.size, 0);
  assert.equal(run.document.getElementById('loading'), null);
  run.dom.window.close();
});

test('only an unavailable context produces graphics-specific recovery; retry preserves storage', () => {
  assert.throws(
    () => requireGraphics({ getContext: () => null }),
    (error) => error.code === 'GRAPHICS_UNAVAILABLE',
  );
  assert.equal(requireGraphics({ getContext: () => ({ usable: true }) }).context.usable, true);
  const run = launch();
  run.loading.fail(new Error('network fetch failed'));
  assert.match(run.document.getElementById('loading-detail').textContent, /connection/);
  assert.doesNotMatch(run.document.getElementById('loading-detail').textContent, /WebGL/);
  const error = Object.assign(new Error('context unavailable'), { code: 'GRAPHICS_UNAVAILABLE' });
  run.loading.fail(error);
  assert.match(run.document.getElementById('loading-detail').textContent, /Graphics acceleration/);
  run.document
    .getElementById('loading-retry')
    .dispatchEvent(new run.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  assert.equal(run.reloads, 1);
  run.loading.dispose();
  run.dom.window.close();
});

test('initialization submits and paints the scene before revealing or starting the loop', async () => {
  const source = readFileSync(new URL('../src/app/main.js', import.meta.url), 'utf8');
  const init = source
    .slice(source.indexOf('export async function initializeMeadow'), source.indexOf('// Vite removes'))
    .replace('export ', '');
  const calls = [],
    rafs = [],
    canvas = {},
    loading = { stage: (s) => calls.push(s), ready: async () => calls.push('ready') };
  const context = {
    requireGraphics: () => calls.push('graphics'),
    createExperimentalRendererIfFlagged: async () => null,
    $: () => canvas,
    renderer: null,
    level: {},
    dog: {},
    last: 0,
    MeadowRenderer: class {
      update() {
        calls.push('render');
      }
      drawMap() {
        calls.push('map');
      }
    },
    setupShowcase() {
      calls.push('scene');
    },
    updateWallet() {},
    requestAnimationFrame: (fn) => rafs.push(fn),
    performance: { now: () => 1 },
    frame() {},
    initializeDevelopmentQA: async () => calls.push('qa'),
    activateMusic: () => calls.push('music'),
  };
  vm.runInNewContext(init + ';globalThis.initialize=initializeMeadow', context);
  const pending = context.initialize(loading);
  for (let i = 0; i < 16; i++) {
    if (rafs.length && rafs[0] !== context.frame) rafs.shift()();
    await Promise.resolve();
  }
  await pending;
  assert.ok(calls.indexOf('render') < calls.indexOf('ready'));
  assert.ok(calls.indexOf('ready') < calls.indexOf('music'));
  assert.ok(calls.indexOf('render') < calls.indexOf('qa'));
  assert.ok(calls.indexOf('qa') < calls.indexOf('ready'), 'QA installs with a ready renderer before input is released');
  assert.equal(rafs.length, 1, 'only the gameplay frame loop remains scheduled');
});

const graphicsOptions = {
  antialias: true,
  powerPreference: 'high-performance',
  alpha: true,
  depth: true,
  stencil: false,
  premultipliedAlpha: true,
  preserveDrawingBuffer: false,
};

test('default graphics probe opens WebGL 2 on the supplied canvas', () => {
  const context = {};
  const calls = [];
  const result = requireGraphics({
    getContext: (...args) => {
      calls.push(args);
      return context;
    },
  });
  assert.deepEqual(calls, [['webgl2', graphicsOptions]]);
  assert.deepEqual(result, { backend: 'webgl2', context });
  assert.equal(result.context, context);
});

for (const throws of [false, true]) {
  test(`default graphics probe reports GRAPHICS_UNAVAILABLE when getContext ${throws ? 'throws' : 'returns null'}`, () => {
    assert.throws(
      () =>
        requireGraphics({
          getContext() {
            if (throws) throw new Error('context refused');
            return null;
          },
        }),
      { code: 'GRAPHICS_UNAVAILABLE' },
    );
  });
}

test('WebGPU availability leaves the world canvas unclaimed', () => {
  let calls = 0;
  const canvas = {
    getContext() {
      calls++;
      throw new Error('world canvas claimed');
    },
  };
  assert.deepEqual(requireGraphics(canvas, { webgpu: true, navigator: { gpu: {} } }), { backend: 'webgpu' });
  assert.equal(calls, 0);
});

for (const outcome of ['context', 'null', 'throw']) {
  test(`WebGPU without navigator.gpu probes only a scratch canvas: ${outcome}`, () => {
    const context = {};
    const created = [],
      probes = [];
    let worldCalls = 0;
    const canvas = {
      getContext() {
        worldCalls++;
        throw new Error('world canvas claimed');
      },
      ownerDocument: {
        createElement(tag) {
          created.push(tag);
          return {
            getContext(...args) {
              probes.push(args);
              if (outcome === 'throw') throw new Error('scratch context refused');
              return outcome === 'context' ? context : null;
            },
          };
        },
      },
    };
    const probe = () => requireGraphics(canvas, { webgpu: true, navigator: {} });
    if (outcome === 'context') {
      const result = probe();
      assert.deepEqual(result, { backend: 'webgl2', context });
      assert.equal(result.context, context);
    } else assert.throws(probe, { code: 'GRAPHICS_UNAVAILABLE' });
    assert.deepEqual(created, ['canvas']);
    assert.deepEqual(probes, [['webgl2', graphicsOptions]]);
    assert.equal(worldCalls, 0);
  });
}

test('forced WebGL probes a scratch canvas even when navigator.gpu is available', () => {
  const created = [],
    probes = [];
  let worldCalls = 0;
  const canvas = {
    getContext() {
      worldCalls++;
      throw new Error('world canvas claimed');
    },
    ownerDocument: {
      createElement(tag) {
        created.push(tag);
        return {
          getContext(...args) {
            probes.push(args);
            return null;
          },
        };
      },
    },
  };
  assert.throws(() => requireGraphics(canvas, { webgpu: true, forceWebGL: true, navigator: { gpu: {} } }), {
    code: 'GRAPHICS_UNAVAILABLE',
  });
  assert.deepEqual(created, ['canvas']);
  assert.deepEqual(probes, [['webgl2', graphicsOptions]]);
  assert.equal(worldCalls, 0);
});

test('unavailable graphics headline uses backend-neutral recovery wording', (t) => {
  const run = launch();
  t.after(() => {
    run.loading.dispose();
    run.dom.window.close();
  });
  run.loading.fail(Object.assign(new Error('context unavailable'), { code: 'GRAPHICS_UNAVAILABLE' }));
  const headline = run.document.getElementById('loading-status').textContent;
  assert.match(headline, /could not/i);
  assert.doesNotMatch(headline, /WebGL|WebGPU/i);
  assert.equal(run.document.getElementById('loading').classList.contains('loading-failed'), true);
  assert.equal(run.document.getElementById('loading-retry').hidden, false);
});
