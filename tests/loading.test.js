import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { mountDogPreview } from '../src/rendering/dog-preview.js';
import { loadModelAssets } from '../src/rendering/model-assets.js';
import { defaultProfile } from '../src/progression/profile.js';
import { createLoading, graphicsUnavailable, requireGraphics } from '../src/ui/loading.js';
import { mountMeadowParty } from '../src/ui/meadow-party.js';
import { modalMarkup, setModalBalance } from '../src/ui/modal-shell.js';
import { loadBakedDogs } from './helpers/dog-models.js';

const settle = () => new Promise((resolve) => setImmediate(resolve));

before(loadBakedDogs);

after(() => loadModelAssets({}, { loadAsync() {} }));

function launch({ reduced = false, initiallyInert = false } = {}) {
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
  document.getElementById('intro').inert = initiallyInert;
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
  assert.match(run.document.getElementById('loading-detail').textContent, /You can wait/);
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
  const probing = (context) => ({ ownerDocument: { createElement: () => ({ getContext: () => context }) } });
  assert.throws(
    () => requireGraphics(probing(null), { navigator: {} }),
    (error) => error.code === 'GRAPHICS_UNAVAILABLE',
  );
  assert.equal(requireGraphics(probing({ usable: true }), { navigator: {} }).context.usable, true);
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
  assert.equal(run.reloads, 0);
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
    document: new JSDOM('<body></body>').window.document,
    mountDogPreview,
    profile: defaultProfile(),
    preparedPartyPreview: null,
    requireGraphics: (target, options) => calls.push(['graphics', target, options]),
    developmentForceWebGL: async () => false,
    createGameRenderer: async (target, options) => {
      calls.push(['renderer', target, options]);
      return { renderer: 'initialized', backend: 'WebGPU' };
    },
    $: () => canvas,
    renderer: null,
    level: {},
    dog: {},
    last: 0,
    MeadowRenderer: class {
      constructor(options) {
        calls.push(['meadow', options]);
      }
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
    warmTipMechanics() {},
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
  // The probe, then the initialized WebGPURenderer, both on the world canvas, before the meadow is built.
  const steps = calls.slice(1, 4);
  assert.deepEqual(JSON.parse(JSON.stringify(steps)), [
    ['graphics', {}, { forceWebGL: false }],
    ['renderer', {}, { forceWebGL: false }],
    ['meadow', { renderer: 'initialized', backend: 'WebGPU' }],
  ]);
  assert.equal(steps[0][1], canvas);
  assert.equal(steps[1][1], canvas);
  assert.ok(calls.indexOf('render') < calls.indexOf('ready'));
  assert.ok(calls.indexOf('ready') < calls.indexOf('music'));
  assert.ok(calls.indexOf('render') < calls.indexOf('qa'));
  assert.ok(calls.indexOf('qa') < calls.indexOf('ready'), 'QA installs with a ready renderer before input is released');
  assert.equal(rafs.length, 1, 'only the gameplay frame loop remains scheduled');
});

test('a renderer that cannot start on either backend reports unavailable graphics, not a connection fault', async () => {
  const source = readFileSync(new URL('../src/app/main.js', import.meta.url), 'utf8');
  const init = source
    .slice(source.indexOf('export async function initializeMeadow'), source.indexOf('// Vite removes'))
    .replace('export ', '');
  const cause = new Error('No available adapters, and WebGL 2 failed');
  let built = false;
  const context = {
    document: new JSDOM('<body></body>').window.document,
    mountDogPreview,
    profile: defaultProfile(),
    preparedPartyPreview: null,
    requireGraphics: () => ({ backend: 'webgpu' }),
    developmentForceWebGL: async () => false,
    createGameRenderer: async () => {
      throw cause;
    },
    graphicsUnavailable,
    $: () => ({}),
    MeadowRenderer: class {
      constructor() {
        built = true;
      }
    },
    requestAnimationFrame: (fn) => setImmediate(fn),
  };
  vm.runInNewContext(init + ';globalThis.initialize=initializeMeadow', context);
  let failure;
  await context.initialize({ stage() {} }).catch((error) => (failure = error));
  assert.equal(failure?.code, 'GRAPHICS_UNAVAILABLE');
  assert.equal(failure.cause, cause, 'the renderer error is kept for the console');
  assert.equal(built, false);
  const run = launch();
  run.loading.fail(failure);
  assert.match(run.document.getElementById('loading-detail').textContent, /Graphics acceleration/);
  run.loading.dispose();
  run.dom.window.close();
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

test('WebGPU availability leaves the world canvas unclaimed', () => {
  let calls = 0;
  const canvas = {
    getContext() {
      calls++;
      throw new Error('world canvas claimed');
    },
  };
  assert.deepEqual(requireGraphics(canvas, { navigator: { gpu: {} } }), { backend: 'webgpu' });
  assert.equal(calls, 0);
});

for (const outcome of ['context', 'null', 'throw']) {
  test(`without navigator.gpu the WebGL 2 probe uses only a scratch canvas: ${outcome}`, () => {
    const context = {
      document: new JSDOM('<body></body>').window.document,
      mountDogPreview,
      profile: defaultProfile(),
      preparedPartyPreview: null,
    };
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
    const probe = () => requireGraphics(canvas, { navigator: {} });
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
  assert.throws(() => requireGraphics(canvas, { forceWebGL: true, navigator: { gpu: {} } }), {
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
  assert.match(headline, /can’t open here/i);
  assert.doesNotMatch(headline, /WebGL|WebGPU/i);
  assert.equal(run.document.getElementById('loading').classList.contains('loading-failed'), true);
  assert.equal(run.document.getElementById('loading-retry').hidden, true);
});

test('slow recovery focuses Retry and clicks on its icon reload only once', () => {
  const run = launch();
  run.tick();
  const retry = run.document.getElementById('loading-retry');
  assert.equal(run.document.activeElement, retry);
  const icon = retry.querySelector('svg');
  assert.ok(icon);
  icon.dispatchEvent(new run.window.MouseEvent('click', { bubbles: true }));
  retry.click();
  assert.equal(run.reloads, 1);
  run.loading.dispose();
  run.dom.window.close();
});
test('stages remain in a polite hidden region and recovery clears on a new stage', () => {
  const run = launch();
  const status = run.document.getElementById('loading-status');
  assert.equal(status.getAttribute('aria-live'), 'polite');
  assert.ok(status.classList.contains('sr-only'));
  run.tick();
  run.loading.stage('Drawing the meadow');
  assert.equal(run.document.getElementById('loading-headline').textContent, '');
  assert.equal(run.document.getElementById('loading-retry').hidden, true);
  assert.equal(status.textContent, 'Drawing the meadow');
  run.loading.dispose();
  run.loading.stage('Too late');
  assert.equal(status.textContent, 'Drawing the meadow');
  run.dom.window.close();
});

test('disposal restores an already inert page and cancels slow recovery', () => {
  const run = launch({ initiallyInert: true });
  run.loading.dispose();
  run.loading.dispose();
  run.tick();
  assert.equal(run.document.getElementById('intro').inert, true);
  assert.equal(run.document.getElementById('loading'), null);
  assert.equal(run.timers.size, 0);
  run.dom.window.close();
});
test('connection failure focuses Retry and permits reload', () => {
  const run = launch();
  run.loading.fail(new Error('fetch failed'));
  const retry = run.document.getElementById('loading-retry');
  assert.equal(retry.hidden, false);
  assert.equal(run.document.activeElement, retry);
  retry.click();
  assert.equal(run.reloads, 1);
  run.loading.dispose();
  run.dom.window.close();
});

for (const lossAt of ['before first render', 'after first render', 'during reveal']) {
  test(`startup device loss ${lossAt} never starts the frame loop or music`, async () => {
    const source = readFileSync(new URL('../src/app/main.js', import.meta.url), 'utf8');
    const init = source
      .slice(source.indexOf('export async function initializeMeadow'), source.indexOf('// Vite removes'))
      .replace('export ', '');
    const rafs = [];
    let lose,
      releaseReady,
      failure,
      settled = false;
    let renders = 0,
      readyCalls = 0,
      musicStarts = 0,
      lossHandled = 0;
    const context = {
      document: new JSDOM('<body></body>').window.document,
      mountDogPreview,
      profile: defaultProfile(),
      preparedPartyPreview: null,
      requireGraphics() {},
      graphicsUnavailable,
      developmentForceWebGL: async () => false,
      createGameRenderer: async (_canvas, { onDeviceLost }) => {
        lose = () => onDeviceLost({ api: 'WebGPU', reason: 'unknown' });
        if (lossAt === 'before first render') lose();
        return { renderer: {}, backend: 'WebGPU' };
      },
      $: () => ({}),
      level: {},
      dog: {},
      renderer: null,
      last: 0,
      MeadowRenderer: class {
        update() {
          renders++;
        }
        drawMap() {
          if (lossAt === 'after first render') lose();
        }
      },
      setupShowcase() {},
      updateWallet() {},
      initializeDevelopmentQA: async () => {},
      requestAnimationFrame: (fn) => rafs.push(fn),
      performance: { now: () => 1 },
      frame() {},
      activateMusic() {
        musicStarts++;
      },
      handleGraphicsLoss() {
        lossHandled++;
      },
    };
    vm.runInNewContext(init + ';globalThis.initialize=initializeMeadow', context);
    const pending = context
      .initialize({
        stage() {},
        ready() {
          readyCalls++;
          return new Promise((resolve) => {
            releaseReady = resolve;
          });
        },
      })
      .catch((error) => {
        failure = error;
      })
      .finally(() => {
        settled = true;
      });
    for (let i = 0; i < 40 && !settled && !releaseReady; i++) {
      if (rafs.length && rafs[0] !== context.frame) rafs.shift()();
      await Promise.resolve();
    }
    if (lossAt === 'during reveal') {
      assert.equal(readyCalls, 1);
      assert.equal(settled, false);
      lose();
      assert.equal(lossHandled, 0, 'loss waits until the reveal finishes');
      releaseReady();
    } else {
      // Let a missing guard finish instead of leaving the test awaiting ready forever.
      releaseReady?.();
    }
    await pending;
    assert.equal(musicStarts, 0);
    assert.equal(rafs.length, 0, 'no gameplay frame is scheduled');
    if (lossAt === 'during reveal') {
      assert.equal(failure, undefined);
      assert.equal(lossHandled, 1);
    } else {
      assert.equal(failure?.code, 'GRAPHICS_UNAVAILABLE');
      assert.equal(readyCalls, 0);
      assert.equal(lossHandled, 0);
      assert.equal(renders, lossAt === 'before first render' ? 0 : 1);
    }
  });
}

test('recovery controls work inside the splash card', () => {
  const run = launch();
  run.loading.stage('Opening the meadow');
  assert.equal(run.document.getElementById('loading-status').textContent, 'Opening the meadow');
  run.loading.fail(new Error('offline'));
  const card = run.document.querySelector('.loading-card');
  assert.equal(card.querySelector('#loading-recovery').hidden, false);
  assert.match(card.querySelector('#loading-detail').textContent, /connection/);
  const retry = card.querySelector('#loading-retry');
  assert.equal(retry.hidden, false);
  retry.click();
  assert.equal(run.reloads, 1);
  run.loading.dispose();
  run.dom.window.close();
});

// Drive the real startup and party orchestration with real DOM, party UI and preview rigs.
// Only GPU, audio and the dialog's DOM host are browser substitutes.
async function preloadFlow(
  t,
  { failInit = false, failCreate = false, failStartup = false, failModels = false, startupLoss = false } = {},
) {
  const unhandled = [];
  const recordUnhandled = (reason) => unhandled.push(reason);
  process.on('unhandledRejection', recordUnhandled);
  if (failModels) {
    await loadModelAssets(
      {},
      {
        async loadAsync() {
          throw new Error('offline');
        },
      },
      { 'dog-buddy-preview': 'buddy.glb' },
    );
    t.after(loadBakedDogs);
  }
  const dom = new JSDOM(
    '<body><div id="modal"><div id="modal-card"></div></div><canvas id="world"></canvas><canvas id="map"></canvas></body>',
    { pretendToBeVisual: true },
  );
  const { window } = dom,
    { document } = window;
  window.WebGL2RenderingContext = true;
  window.matchMedia = () => ({ matches: false });
  const previewFrames = new Map();
  let nextPreviewFrame = 0;
  let now = 0;
  window.requestAnimationFrame = (callback) => {
    const id = ++nextPreviewFrame;
    previewFrames.set(id, callback);
    return id;
  };
  window.cancelAnimationFrame = (id) => previewFrames.delete(id);
  const renderers = [];
  let createAttempts = 0;
  const source = readFileSync(new URL('../src/app/main.js', import.meta.url), 'utf8');
  const context = {
    document,
    profile: defaultProfile(),
    preparedPartyPreview: null,
    renderer: null,
    level: {},
    dog: {},
    mountDogPreview(stage, options) {
      Object.defineProperties(stage, { clientWidth: { value: 360 }, clientHeight: { value: 160 } });
      return mountDogPreview(stage, {
        ...options,
        createRenderer() {
          const isFirst = createAttempts++ === 0;
          if (failCreate && isFirst) throw new Error('renderer construction failed');
          let started;
          const gpu = {
            domElement: document.createElement('canvas'),
            disposed: 0,
            frames: 0,
            init() {
              return (started = (async () => {
                if (failInit && isFirst) throw new Error('no adapter');
              })());
            },
            setPixelRatio() {},
            setSize() {},
            render() {
              this.frames++;
            },
            async dispose() {
              this.disposed++;
              await started;
            },
          };
          renderers.push(gpu);
          return gpu;
        },
      });
    },
    mountMeadowParty,
    modalMarkup,
    setModalBalance,
    $: (id) => document.getElementById(id),
    kennelProfile() {
      return context.profile;
    },
    openModal(html) {
      context.disposeModalContent?.();
      context.disposeModalContent = null;
      document.getElementById('modal-card').innerHTML = html;
    },
    disposeModalContent: null,
    requireGraphics() {},
    developmentForceWebGL: async () => false,
    createGameRenderer: async (_canvas, options) => {
      context.lose = options.onDeviceLost;
      if (startupLoss) options.onDeviceLost({ api: 'WebGPU', reason: 'lost' });
      return {};
    },
    MeadowRenderer: class {
      update() {}
      drawMap() {}
    },
    setupShowcase() {
      if (failStartup) throw new Error('startup failed');
    },
    updateWallet() {},
    initializeDevelopmentQA: async () => {},
    graphicsUnavailable,
    requestAnimationFrame: (callback) => {
      setImmediate(callback);
      return 1;
    },
    performance: { now: () => 0 },
    frame() {},
    activateMusic() {},
    warmTipMechanics() {},
    graphicsFailed: false,
    closeModal() {
      context.disposeModalContent?.();
      context.disposeModalContent = null;
      document.getElementById('modal-card').innerHTML = '';
    },
    mode: 'intro',
    resetInput() {},
    audio: { setGameplayPaused() {}, pause() {} },
    visible() {},
    tipGuide: null,
    setControlsCard() {},
    showErrorDialog() {},
  };
  const section = (from, to) => source.slice(source.indexOf(from), source.indexOf(to));
  vm.createContext(context);
  vm.runInContext(
    section('function handleGraphicsLoss()', 'function activateMusic(') +
      section('function chooseParty(', 'function startFromLanding(') +
      section('export async function initializeMeadow(', '// Vite removes').replace('export ', '') +
      ';globalThis.api={initializeMeadow,chooseParty,handleGraphicsLoss};',
    context,
  );
  t.after(() => {
    context.disposeModalContent?.();
    context.disposeModalContent = null;
    context.preparedPartyPreview?.dispose();
    context.preparedPartyPreview = null;
    dom.window.close();
    process.off('unhandledRejection', recordUnhandled);
    assert.deepEqual(unhandled, []);
  });
  let failure;
  await context.api.initializeMeadow({ stage() {}, async ready() {} }).catch((error) => (failure = error));
  return {
    context,
    renderers,
    document,
    failure,
    get activePreviewLoops() {
      return previewFrames.size;
    },
    tickPreview() {
      const callbacks = [...previewFrames.values()];
      previewFrames.clear();
      callbacks.forEach((callback) => callback((now += 34)));
    },
    open() {
      context.api.chooseParty(0, () => {});
    },
    close() {
      context.closeModal();
    },
  };
}

test('startup reuses the prepared frame on first party open and allocates fresh on reopen', async (t) => {
  const flow = await preloadFlow(t);
  assert.equal(flow.failure, undefined);
  const first = flow.renderers[0];
  assert.ok(first.frames > 0);
  assert.equal(flow.activePreviewLoops, 0, 'parked preview stays suspended until first open');
  assert.equal(flow.document.querySelector('.dog-preview-preload canvas'), first.domElement);
  flow.open();
  const stage = flow.document.querySelector('.dog-preview-crew');
  assert.equal(stage.querySelector('canvas'), first.domElement);
  assert.equal(stage.classList.contains('dog-preview-active'), true);
  assert.equal(flow.renderers.length, 1);
  assert.equal(flow.document.querySelector('.dog-preview-preload'), null);
  assert.equal(flow.context.preparedPartyPreview, null);
  assert.equal(flow.activePreviewLoops, 1);
  assert.equal(first.disposed, 0);
  flow.close();
  assert.equal(first.disposed, 1);
  assert.equal(flow.activePreviewLoops, 0);
  flow.open();
  await settle();
  flow.tickPreview();
  assert.equal(flow.renderers.length, 2);
  assert.equal(flow.document.querySelector('.dog-preview-crew canvas'), flow.renderers[1].domElement);
  assert.ok(flow.renderers[1].frames > 0);
});

for (const options of [
  { failInit: true },
  { failCreate: true },
  { failModels: true },
  { failStartup: true },
  { startupLoss: true },
]) {
  test(`startup clears parked preview on ${JSON.stringify(options)}`, async (t) => {
    const flow = await preloadFlow(t, options);
    assert.equal(flow.document.querySelector('.dog-preview-preload'), null);
    assert.equal(flow.context.preparedPartyPreview, null);
    assert.equal(flow.activePreviewLoops, 0);
    if (!options.failCreate) assert.equal(flow.renderers[0].disposed, 1);
    else assert.equal(flow.renderers.length, 0);
    if (options.failStartup) {
      assert.match(flow.failure.message, /startup failed/);
    } else if (options.startupLoss) {
      assert.equal(flow.failure?.code, 'GRAPHICS_UNAVAILABLE');
    } else {
      assert.equal(flow.failure, undefined);
      flow.open();
      await settle();
      flow.tickPreview();
      const fresh = flow.renderers.at(-1);
      assert.equal(flow.renderers.length, options.failCreate ? 1 : 2);
      assert.equal(flow.document.querySelector('.dog-preview-crew canvas'), fresh.domElement);
      if (!options.failModels) assert.ok(fresh.frames > 0);
    }
  });
}

test('parked device loss clears its host and the first party retries with a fresh renderer', async (t) => {
  const flow = await preloadFlow(t);
  flow.renderers[0].onDeviceLost();
  assert.equal(flow.renderers[0].disposed, 1);
  assert.equal(flow.document.querySelector('.dog-preview-preload'), null);
  assert.equal(flow.context.preparedPartyPreview, null);
  flow.open();
  await settle();
  flow.tickPreview();
  assert.equal(flow.renderers.length, 2);
  assert.equal(flow.document.querySelector('.dog-preview-crew canvas'), flow.renderers[1].domElement);
  assert.ok(flow.renderers[1].frames > 0);
});

test('main graphics loss disposes the parked preview and removes its host', async (t) => {
  const flow = await preloadFlow(t);
  flow.context.lose({ reason: 'lost' });
  assert.equal(flow.context.preparedPartyPreview, null);
  assert.equal(flow.document.querySelector('.dog-preview-preload'), null);
  assert.equal(flow.renderers[0].disposed, 1);
  assert.equal(flow.activePreviewLoops, 0);
});

test('a stale disposed parked preview falls back when attachment fails', async (t) => {
  const flow = await preloadFlow(t);
  const stale = flow.context.preparedPartyPreview;
  stale.preview.dispose();
  flow.context.preparedPartyPreview = stale;
  flow.open();
  await settle();
  flow.tickPreview();
  assert.equal(flow.renderers.length, 2);
  assert.equal(flow.context.preparedPartyPreview, null);
  assert.equal(flow.document.querySelector('.dog-preview-preload'), null);
  assert.equal(flow.document.querySelector('.dog-preview-crew canvas'), flow.renderers[1].domElement);
  assert.ok(flow.renderers[1].frames > 0);
});
