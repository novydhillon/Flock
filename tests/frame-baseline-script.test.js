import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { parseArgs, formatReport, describeRenderer, gameReady } from '../scripts/frame-baseline.mjs';
import { gameExpression } from '../scripts/lib/chrome-session.mjs';
import { createLoading } from '../src/ui/loading.js';
import { createFrameProfile } from '../src/qa/frame-profile.js';

test('capture defaults select public baselines and local server', () => {
  const args = parseArgs([]);
  assert.deepEqual(args.levels, [1, 24, 38]);
  assert.equal(args.seconds, 20);
  assert.equal(args.url, undefined);
  assert.match(args.out, /flock-frame-baseline.*\.json$/);
});
test('capture rejects invalid levels and durations', () => {
  for (const value of ['0', '101', 'abc', '1,', '1.5']) assert.throws(() => parseArgs(['--levels', value]));
  for (const value of ['0', '-1', 'abc', 'Infinity']) assert.throws(() => parseArgs(['--seconds', value]));
  assert.throws(() => parseArgs(['--unknown']));
  assert.throws(() => parseArgs(['--out', 'baseline.json']));
});
test('capture accepts explicit inputs', () => {
  const args = parseArgs([
    '--levels',
    '24,38',
    '--seconds',
    '3.5',
    '--url',
    'http://localhost:4173',
    '--chrome',
    '/chrome',
  ]);
  assert.deepEqual(args.levels, [24, 38]);
  assert.equal(args.seconds, 3.5);
  assert.equal(args.url, 'http://localhost:4173');
  assert.equal(args.chrome, '/chrome');
});
test('report formats one row per level with rounded metrics, GPU n/a and software warning', () => {
  const p = createFrameProfile();
  const value = { simMs: 1.234, sceneMs: 2.456, renderMs: 3.789, drawCalls: 12, triangles: 345, gpuMs: null };
  p.record(value);
  const renderer = 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader ...))';
  const first = { level: 1, renderer, summary: p.summary() };
  p.reset();
  p.record({ ...value, gpuMs: 2.555 });
  const report = formatReport([first, { level: 24, renderer, summary: p.summary() }]);
  assert.equal(report.split('\n').filter((line) => /^\| (1|24) \|/.test(line)).length, 2);
  for (const text of [
    '1.23',
    '2.46',
    '3.79',
    '12.00',
    '345.00',
    '2.56',
    'n/a / n/a',
    renderer,
    'WARNING: SOFTWARE RENDERING',
    'INVALID',
  ])
    assert.ok(report.includes(text), text);
  assert.ok(!formatReport([{ ...first, renderer: 'Hardware GPU' }]).includes('WARNING'));
  assert.ok(formatReport([{ ...first, fps: 143.456 }]).includes('| 143.46 |'));
  assert.ok(formatReport([first]).includes('| n/a |'));
});

// Page substitutes: the probe runs in Chrome against the game canvas and navigator.gpu.
function page({ backend, gl = null, adapter = null }) {
  const canvas = { getContext: (type) => (type === 'webgl2' ? gl : null) };
  return {
    document: {
      querySelector: (selector) =>
        selector === '#world' ? canvas : backend === undefined ? null : { textContent: backend },
    },
    navigator: {
      gpu: { requestAdapter: async (options) => (assert.equal(options.powerPreference, 'high-performance'), adapter) },
    },
  };
}

test('renderer probe names the WebGL 2 backend GPU from the game context', async () => {
  const gl = {
    RENDERER: 7937,
    getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 37446 }),
    getParameter: (key) => (key === 37446 ? 'ANGLE (NVIDIA GeForce RTX 4070)' : 'WebKit WebGL'),
  };
  assert.equal(await describeRenderer(page({ backend: 'WebGL 2', gl })), 'WebGL 2: ANGLE (NVIDIA GeForce RTX 4070)');
  assert.equal(
    await describeRenderer(page({ backend: 'WebGL 2', gl: { ...gl, getExtension: () => null } })),
    'WebGL 2: WebKit WebGL',
  );
});

test('renderer probe names the WebGPU adapter and flags software fallbacks as invalid', async () => {
  const hardware = { info: { vendor: 'nvidia', architecture: 'ada', device: '', description: 'RTX 4070' } };
  const named = await describeRenderer(page({ backend: 'WebGPU', adapter: hardware }));
  assert.equal(named, 'WebGPU: nvidia ada RTX 4070');
  assert.ok(
    !formatReport([{ level: 1, renderer: named, summary: createFrameProfile().summary() }]).includes('WARNING'),
  );
  for (const info of [
    { vendor: 'google', architecture: 'swiftshader' },
    { vendor: 'unknown', isFallbackAdapter: true },
  ]) {
    const renderer = await describeRenderer(page({ backend: undefined, adapter: { info } }));
    assert.match(renderer, /^unknown backend: /);
    assert.ok(
      formatReport([{ level: 1, renderer, summary: createFrameProfile().summary() }]).includes('INVALID'),
      renderer,
    );
  }
  await assert.rejects(describeRenderer(page({ backend: 'WebGPU' })), /No WebGL 2 context or WebGPU adapter/);
});

// JSDOM has no layout, so the Play button is given the visible state Chrome reports under the overlay.
function pageUnderLoading() {
  const dom = new JSDOM(readFileSync(new URL('../index.html', import.meta.url), 'utf8')),
    { window } = dom,
    { document } = window,
    timers = [];
  window.setTimeout = (fn) => timers.push(fn);
  window.clearTimeout = () => {};
  window.matchMedia = () => ({ matches: false });
  Object.defineProperty(document.getElementById('play'), 'offsetParent', { value: document.body, configurable: true });
  const toggle = document.createElement('button');
  toggle.id = 'qa-toggle';
  let opened = 0;
  toggle.onclick = () => opened++;
  document.body.append(toggle);
  window.flockFrameProfile = {};
  const loading = createLoading({ document, window, reload() {} });
  return { dom, document, window, toggle, loading, timers, opened: () => opened };
}

test('the capture does not open QA until the loading overlay has finished revealing the game', async () => {
  const page = pageUnderLoading();
  assert.equal(gameReady(page), false, 'still loading');
  const ready = page.loading.ready();
  assert.equal(gameReady(page), false, 'the overlay is fading out and still swallowing clicks');
  page.toggle.click();
  assert.equal(page.opened(), 0, 'a click during the reveal never reaches the QA toggle');
  page.timers.forEach((fn) => fn());
  await ready;
  assert.equal(gameReady(page), true);
  page.toggle.click();
  assert.equal(page.opened(), 1);
  page.dom.window.close();
});
test('the capture waits for the QA hooks and a visible Play button as well', () => {
  const page = pageUnderLoading();
  page.loading.dispose();
  assert.equal(gameReady(page), true);
  delete page.window.flockFrameProfile;
  assert.equal(gameReady(page), false);
  page.window.flockFrameProfile = {};
  Object.defineProperty(page.document.getElementById('play'), 'offsetParent', { value: null, configurable: true });
  assert.equal(gameReady(page), false);
  page.dom.window.close();
});

test('capture expressions find the child game realm and QA readiness, preserving standalone pages', async () => {
  for (const hosted of [false, true]) {
    const dom = new JSDOM(hosted ? '<iframe id="landscape-game"></iframe>' : '<body></body>', {
      runScripts: 'outside-only',
    });
    const top = dom.window;
    const win = hosted ? top.document.querySelector('iframe').contentWindow : top;
    const doc = win.document;
    doc.body.innerHTML = '<button id="play"></button><button id="qa-toggle"></button><div id="loading"></div>';
    Object.defineProperty(doc.getElementById('play'), 'offsetParent', { value: doc.body });
    win.flockFrameProfile = { summary: () => ({ frames: 24 }) };
    assert.equal(gameReady({ document: top.document, window: top }), false);
    doc.getElementById('loading').remove();
    assert.equal(gameReady({ document: top.document, window: top }), true);
    assert.equal(top.eval(gameExpression('document.querySelector("#play").id')), 'play');
    assert.equal(top.eval(gameExpression('window.flockFrameProfile.summary().frames')), 24);
    assert.equal(
      await top.eval(gameExpression('Promise.resolve(document.querySelector("#qa-toggle").id)')),
      'qa-toggle',
    );
    delete win.flockFrameProfile;
    assert.equal(gameReady({ document: top.document, window: top }), false);
    dom.window.close();
  }
  assert.equal(gameReady({ document: null, window: null }), false);
});
