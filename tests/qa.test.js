import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { createLevel, canOccupy, defaultProfile } from '../src/simulation/simulation.js';
import * as THREE from 'three';
import { GLSLNodeBuilder, WGSLNodeBuilder } from 'three/webgpu';
import { RENDERER_CHOICES, searchForChoice } from '../src/qa/renderer-switch.js';
import { contourLine, installQAContours } from '../src/qa/terrain-contours.js';
import { addMaterialPatch, getShared, materialPatches } from '../src/rendering/tsl/patch-registry.js';
import { buildNodeGraph } from './helpers/node-builder.js';

// Remove browser CSS and resolve JS imports for the data-URL harness.
const source = (await readFile(new URL('../src/qa/qa.js', import.meta.url), 'utf8'))
  .replace("import './qa.css';", '')
  .replace("'./renderer-switch.js'", JSON.stringify(new URL('../src/qa/renderer-switch.js', import.meta.url).href))
  .replace("'./terrain-contours.js'", JSON.stringify(new URL('../src/qa/terrain-contours.js', import.meta.url).href))
  .replace("'./frame-profile.js'", JSON.stringify(new URL('../src/qa/frame-profile.js', import.meta.url).href))
  .replace(
    "'../simulation/animal-size.js'",
    JSON.stringify(new URL('../src/simulation/animal-size.js', import.meta.url).href),
  )
  .replace("'../progression/kennel.js'", JSON.stringify(new URL('../src/progression/kennel.js', import.meta.url).href));
const { qaLevelIndex, adjustQABolts, moveQAAnimal, exportQAScenario, installQA } = await import(
  `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
);

for (const [search, choice] of [
  ['', 'auto'],
  ['?renderer=webgpu', 'auto'],
  ['?forceWebGL=1', 'webgl2'],
]) {
  test(`QA renderer choices reflect the location search ${JSON.stringify(search)}`, (t) => {
    const dom = new JSDOM('<body></body>', { url: `https://flock.test/${search}` });
    t.after(() => dom.window.close());
    const qa = installQA({}, dom.window.document);
    t.after(() => qa.destroy());
    const select = dom.window.document.querySelector('#qa-renderer');
    assert.deepEqual(
      Array.from(select.options, ({ value, textContent }) => ({ id: value, label: textContent })),
      RENDERER_CHOICES,
    );
    assert.equal(select.value, choice);
  });
}

for (const backend of ['WebGPU', 'WebGL 2', undefined]) {
  test(`QA reports backend ${backend ?? 'unknown'} and limits GPU timers to the WebGL 2 backend`, (t) => {
    const dom = new JSDOM('<body></body>');
    t.after(() => dom.window.close());
    let contextCalls = 0,
      extensionCalls = 0;
    const renderer = {
      backend,
      renderer: {
        getContext() {
          contextCalls++;
          return {
            getExtension(name) {
              assert.equal(name, 'EXT_disjoint_timer_query_webgl2');
              extensionCalls++;
              return null;
            },
          };
        },
      },
      setFrameProbe() {},
    };
    const qa = installQA({ getRenderer: () => renderer }, dom.window.document);
    t.after(() => qa.destroy());
    assert.equal(dom.window.document.querySelector('#qa-renderer-backend').textContent, backend ?? 'unknown');
    assert.equal(contextCalls, 0, 'timer remains lazy until recording starts');
    dom.window.flockFrameProfile.start();
    assert.equal(contextCalls, backend === 'WebGL 2' ? 1 : 0);
    assert.equal(extensionCalls, backend === 'WebGL 2' ? 1 : 0);
  });
}

test('QA displays an unknown backend without a renderer bridge', (t) => {
  const dom = new JSDOM('<body></body>');
  t.after(() => dom.window.close());
  const qa = installQA({}, dom.window.document);
  t.after(() => qa.destroy());
  assert.equal(dom.window.document.querySelector('#qa-renderer-backend').textContent, 'unknown');
});

test('QA renderer changes rewrite the location search and retain unrelated parameters', (t) => {
  const dom = new JSDOM('<body></body>');
  t.after(() => dom.window.close());
  const doc = dom.window.document;
  // jsdom cannot navigate; replace only the window boundary used by the select.
  const location = { search: '?level=12&note=a%20b&renderer=webgpu&forceWebGL=1' };
  Object.defineProperty(doc, 'defaultView', { value: { location, Option: dom.window.Option } });
  const qa = installQA({}, doc);
  t.after(() => qa.destroy());
  const select = doc.querySelector('#qa-renderer');
  for (const choice of ['auto', 'webgl2', 'auto']) {
    const previous = location.search;
    select.value = choice;
    select.dispatchEvent(new dom.window.Event('change'));
    assert.equal(location.search, searchForChoice(previous, choice));
    const params = new URLSearchParams(location.search);
    assert.equal(params.get('level'), '12');
    assert.equal(params.get('note'), 'a b');
    assert.equal(params.get('renderer'), null);
    assert.equal(params.get('forceWebGL'), choice === 'webgl2' ? '1' : null);
  }
});

for (const [render, expected] of [
  [{ drawCalls: 42, calls: 1, triangles: 1234 }, 42],
  [{ drawCalls: 0, calls: 1, triangles: 0 }, 0],
  [{ calls: 17, triangles: 1234 }, 17],
]) {
  test(`QA frame profile records draw calls from ${JSON.stringify(render)}`, (t) => {
    const dom = new JSDOM('<body></body>');
    t.after(() => dom.window.close());
    let probe;
    const qa = installQA(
      {
        getRenderer: () => ({
          setFrameProbe(value) {
            probe = value;
          },
        }),
        getState: () => ({ level: createLevel(0) }),
        isPaused: () => false,
      },
      dom.window.document,
    );
    t.after(() => qa.destroy());
    const api = dom.window.flockFrameProfile;
    api.start();
    probe.beforeRender();
    probe.afterRender({ render });
    qa.update({ start: 0, simEnd: 2, updateEnd: 100 });
    assert.equal(api.summary().frames, 1);
    assert.equal(api.summary().fields.drawCalls.mean, expected);
  });
}

test('frame recording installs a probe only while requested and cleans up the readout API', () => {
  const dom = new JSDOM('<body></body>');
  const doc = dom.window.document;
  let probe = null;
  const renderer = {
    setFrameProbe(value) {
      probe = value;
    },
  };
  const qa = installQA(
    { getRenderer: () => renderer, getState: () => ({ level: createLevel(0) }), isPaused: () => false },
    doc,
  );
  const api = dom.window.flockFrameProfile;
  const output = doc.querySelector('#qa-frame-timing-output');
  assert.equal(probe, null);
  assert.equal(output.hidden, true);
  api.start();
  assert.ok(probe);
  assert.equal(output.hidden, true);
  probe.beforeRender();
  probe.afterRender({ render: { calls: 42, triangles: 1234 } });
  qa.update({ start: 0, simEnd: 2, updateEnd: 100 });
  assert.equal(api.summary().frames, 1);
  assert.equal(api.summary().fields.drawCalls.mean, 42);
  assert.equal(api.summary().fields.triangles.mean, 1234);
  api.stop();
  assert.equal(probe, null);
  api.reset();
  assert.equal(api.summary().frames, 0);
  const checkbox = doc.querySelector('#qa-frame-timing');
  checkbox.checked = true;
  checkbox.dispatchEvent(new dom.window.Event('change'));
  assert.ok(probe);
  assert.equal(output.hidden, false);
  qa.update();
  assert.match(output.textContent, /Simulation: n\/a/);
  api.stop();
  assert.ok(probe);
  checkbox.checked = false;
  checkbox.dispatchEvent(new dom.window.Event('change'));
  assert.equal(probe, null);
  assert.equal(output.hidden, true);
  qa.destroy();
  assert.equal(dom.window.flockFrameProfile, undefined);
  assert.equal(doc.querySelector('#qa-frame-timing-output'), null);
});

test('QA tutorial alias and every public level map to exactly 100 campaign entries', () => {
  assert.equal(qaLevelIndex(0), 0);
  for (let number = 1; number <= 100; number++) assert.equal(qaLevelIndex(number), number - 1);
  for (const value of [-1, 101, 1.5, Infinity, NaN, '', 'invalid']) assert.throws(() => qaLevelIndex(value));
});

test('QA bolt adjustments reject invalid values and never create negative balances', () => {
  const profile = defaultProfile();
  assert.equal(adjustQABolts(profile, 300), 300);
  assert.equal(adjustQABolts(profile, 50, -1), 250);
  assert.equal(adjustQABolts(profile, 999, -1), 0);
  for (const value of [-1, Infinity, NaN, 'x', '', 1.5, Number.MAX_SAFE_INTEGER + 1])
    assert.throws(() => adjustQABolts(profile, value));
  profile.points = Number.MAX_SAFE_INTEGER;
  assert.throws(() => adjustQABolts(profile, 1));
});

test('manual animal placement requires pause; finite bounds apply even with invalid override', () => {
  const level = createLevel(4),
    animal = level.animals[0],
    original = { ...animal };
  assert.throws(() => moveQAAnimal(level, animal.id, animal.x, animal.z, { canOccupy }));
  for (const coordinates of [
    [Infinity, 0],
    [NaN, 0],
    ['', 0],
    [level.bounds.maxX + 1, 0],
  ])
    assert.throws(() => moveQAAnimal(level, animal.id, ...coordinates, { paused: true, override: true }));
  assert.deepEqual(animal, original);
  assert.throws(() => moveQAAnimal(level, 'missing', 0, 0, { paused: true, override: true }));
  const position = { x: level.bounds.minX, z: level.bounds.minZ };
  assert.throws(() => moveQAAnimal(level, animal.id, position.x, position.z, { paused: true, canOccupy }));
  animal.saved = true;
  animal.deliveryRemaining = 12;
  animal.vx = 7;
  animal.vz = 8;
  moveQAAnimal(level, animal.id, position.x, position.z, { paused: true, override: true, canOccupy });
  assert.equal(animal.x, position.x);
  assert.equal(animal.vx, 0);
  assert.equal(animal.vz, 0);
  assert.equal(animal.saved, true);
  assert.equal(animal.deliveryRemaining, 12);
});

test('safe placement uses sheep/cow physical radii and canOccupy', () => {
  const level = createLevel(4),
    animal = level.animals[0],
    calls = [];
  for (const [type, scale, radius] of [
    ['cow', 1, 0.78],
    ['cow', 1.25, 0.78 * 1.25],
    ['sheep', 1.25, 0.55],
  ]) {
    animal.type = type;
    animal.scale = scale;
    moveQAAnimal(level, animal.id, animal.x, animal.z, {
      paused: true,
      canOccupy: (...args) => {
        calls.push(args);
        return true;
      },
    });
    assert.equal(calls.at(-1)[3], radius);
  }
});

test('scenario export retains seed, per-animal delivery and level countdown state', () => {
  const level = createLevel(99);
  level.deliveryRemaining = 24;
  level.animals[0].deliveryRemaining = 3;
  const state = { level, dog: { ...level.dog }, profile: defaultProfile(), elapsed: 31 };
  const exported = JSON.parse(exportQAScenario(state));
  assert.equal(exported.publicLevel, 100);
  assert.equal(exported.seed, level.seed);
  assert.equal(exported.level.deliveryRemaining, 24);
  assert.equal(exported.animals[0].deliveryRemaining, 3);
});

test('QA editor hides positioning, closes safely, and isolates background controls', async () => {
  const dom = new JSDOM('<body><button id="game">Normal game</button></body>');
  const doc = dom.window.document,
    state = { level: createLevel(0), profile: defaultProfile(), dog: {}, elapsed: 0 };
  let paused = false,
    entered = 0,
    resumed = 0,
    jumpIndex = null;
  const qa = installQA(
    {
      getState: () => state,
      enterSession: async () => {
        entered++;
      },
      pause: () => {
        paused = true;
      },
      isPaused: () => paused,
      resume: () => {
        paused = false;
        resumed++;
      },
      jump: async (index) => {
        jumpIndex = index;
        state.level = createLevel(index);
      },
      resetSession: async () => {},
      updateWallet: () => {},
      canOccupy,
    },
    doc,
  );
  const toggle = doc.querySelector('#qa-toggle');
  assert.equal(toggle.textContent, '⚙');
  assert.equal(toggle.getAttribute('aria-label'), 'QA · development test session');
  assert.equal(toggle.title, 'QA · development test session');
  doc.querySelector('#qa-toggle').click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(toggle.textContent, '⚙');
  assert.match(toggle.getAttribute('aria-label'), /QA.*test session/i);
  assert.equal(entered, 1);
  assert.equal(paused, true);
  assert.equal(doc.querySelector('#game').inert, true);
  assert.equal(doc.querySelector('#qa-panel').hidden, false);
  assert.equal(doc.querySelector('#qa-move').hidden, true);
  assert.equal(doc.querySelector('#qa-level').options.length, 101);
  doc.querySelector('#qa-level').value = '100';
  doc.querySelector('#qa-jump').dispatchEvent(new dom.window.Event('submit', { cancelable: true }));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(jumpIndex, 99);
  const key = new dom.window.KeyboardEvent('keydown', { key: 'Escape', cancelable: true, bubbles: true });
  doc.body.dispatchEvent(key);
  assert.equal(paused, false);
  assert.equal(doc.querySelector('#qa-panel').hidden, true);
  assert.equal(resumed, 1);
  doc.querySelector('#qa-toggle').click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  doc.querySelector('#qa-close').click();
  assert.equal(resumed, 2);
  assert.equal(doc.querySelector('#qa-panel').hidden, true);
  assert.ok(!doc.querySelector('#game').inert);
  assert.equal(toggle.textContent, '⚙');
  assert.match(toggle.getAttribute('aria-label'), /QA.*test session/i);
  assert.match(toggle.title, /QA.*test session/i);
  qa.destroy();
  assert.equal(doc.querySelector('#qa-toggle'), null);
});

test('QA hides meadow-only tools on landing and requires two presses for Reset game', async (t) => {
  const dom = new JSDOM('<body></body>');
  t.after(() => dom.window.close());
  const doc = dom.window.document;
  const state = { level: createLevel(0), profile: defaultProfile(), dog: {}, elapsed: 0 };
  let paused = false,
    inMeadow = false,
    inSession = false,
    ensureCalls = 0,
    resetGameCalls = 0,
    saveOk = true;
  const qa = installQA(
    {
      getState: () => state,
      inMeadow: () => inMeadow,
      inSession: () => inSession,
      ensureSession: () => {
        ensureCalls++;
        inSession = true;
      },
      enterSession: async () => {},
      pause: () => {
        paused = true;
      },
      isPaused: () => paused,
      resume: () => {
        paused = false;
      },
      jump: async (index) => {
        inSession = true;
        inMeadow = true;
        state.level = createLevel(index);
      },
      resetSession: async () => {
        inSession = true;
      },
      resetGame: () => {
        resetGameCalls++;
        return { saved: saveOk, qaSession: inSession };
      },
      updateWallet: () => {},
      canOccupy,
    },
    doc,
  );
  t.after(() => qa.destroy());

  doc.querySelector('#qa-toggle').click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(doc.querySelector('#qa-export').hidden, true);
  assert.equal(doc.querySelector('#qa-export').disabled, true);
  assert.equal(doc.querySelector('#qa-resume').textContent, 'Resume');

  // Invalid bone input must not start a test session.
  doc.querySelector('#qa-amount').value = '-5';
  doc.querySelector('#qa-bolts').dispatchEvent(new dom.window.Event('submit', { cancelable: true }));
  assert.equal(ensureCalls, 0);

  // First Reset game press only arms; closing disarms without erasing.
  const resetBtn = doc.querySelector('#qa-reset-game');
  resetBtn.click();
  assert.equal(resetGameCalls, 0);
  assert.equal(resetBtn.classList.contains('is-armed'), true);
  assert.match(doc.querySelector('#qa-status').textContent, /Press Reset game again/);
  doc.querySelector('#qa-close').click();
  assert.equal(resetBtn.classList.contains('is-armed'), false);
  assert.equal(resetGameCalls, 0);

  // Reopen, arm, then confirm; test both saved and storage-failure status messages.
  doc.querySelector('#qa-toggle').click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  resetBtn.click();
  resetBtn.click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(resetGameCalls, 1);
  assert.match(doc.querySelector('#qa-status').textContent, /Normal saved game erased/);

  saveOk = false;
  resetBtn.click();
  resetBtn.click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(resetGameCalls, 2);
  assert.match(doc.querySelector('#qa-status').textContent, /browser storage could not be written/);
});

test('terrain contour toggle drives one holder and restores the meadow material on dispose', () => {
  const material = new THREE.MeshStandardMaterial();
  const key = (material.customProgramCacheKey = () => 'existing-material');
  addMaterialPatch(material, { name: 'terrainRelief' });
  const version = material.version;
  const overlay = installQAContours(material);
  const patch = materialPatches(material).find((p) => p.name === 'qaContours');
  assert.ok(patch, 'the contour patch is added after existing patches');
  assert.deepEqual(
    materialPatches(material).map((p) => p.name),
    ['terrainRelief', 'qaContours'],
  );
  const enabled = getShared(patch.enabled);
  assert.equal(enabled.value, 0);
  assert.equal(material.customProgramCacheKey(), 'existing-material:qa-contours');
  assert.ok(material.version > version, 'the meadow program is rebuilt once with the patch');
  const built = material.version;
  overlay.setEnabled(true);
  assert.equal(enabled.value, 1);
  overlay.setEnabled(false);
  assert.equal(enabled.value, 0);
  assert.equal(material.version, built, 'toggling never rebuilds the program');
  overlay.setEnabled(true);
  overlay.dispose();
  assert.equal(enabled.value, 0);
  assert.deepEqual(
    materialPatches(material).map((p) => p.name),
    ['terrainRelief'],
  );
  assert.equal(material.customProgramCacheKey, key);
  assert.ok(material.version > built);
  material.dispose();
});

test('without a meadow material the contour overlay is inert', () => {
  const overlay = installQAContours(undefined);
  assert.doesNotThrow(() => overlay.setEnabled(true));
  assert.doesNotThrow(() => overlay.dispose());
});

test('the contour shader graph builds for both backends and leaves after dispose', () => {
  for (const Builder of [WGSLNodeBuilder, GLSLNodeBuilder]) {
    const material = new THREE.MeshStandardMaterial();
    const fragment = () => buildNodeGraph(Builder, new THREE.Mesh(new THREE.PlaneGeometry(), material)).fragmentShader;
    const plain = fragment();
    assert.doesNotMatch(plain, /fwidth/, Builder.name);
    const overlay = installQAContours(material);
    assert.match(fragment(), /fwidth/, `${Builder.name} draws screen-space contour lines`);
    overlay.dispose();
    assert.equal(fragment(), plain, `${Builder.name} restores the meadow program`);
    material.dispose();
  }
});

test('contour lines leave constant-height planes unshaded, including exact contour heights', () => {
  const smoothstep = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  // The same function the shader uses, evaluated on numbers with a fixed screen-space gradient.
  const weight = (height, interval, gradient) =>
    contourLine(height, interval, {
      add: (a, b) => a + b,
      sub: (a, b) => a - b,
      mul: (a, b) => a * b,
      div: (a, b) => a / b,
      abs: Math.abs,
      fract: (x) => x - Math.floor(x),
      max: Math.max,
      smoothstep,
      fwidth: () => gradient,
    });
  for (const interval of [0.5, 2])
    for (const height of [0, 0.5, 2, -2, 0.27]) assert.equal(weight(height, interval, 0), 0);
  assert.ok(weight(2, 0.5, 0.01) > 0.99, 'sloped contour crossing remains visible');
  assert.equal(weight(2.25, 0.5, 0.01), 0, 'sloped ground between contours retains its color');
});
