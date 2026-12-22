import { CONFIG_CONTRACTS } from '../src/config/contracts.js';
import controlsSettings from '../src/config/controls.json' with { type: 'json' };
import presentationSettings from '../src/config/presentation.json' with { type: 'json' };
import { resolveConfig } from '../src/config/resolve.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { mountKennel } from '../src/ui/kennel-ui.js';
import { mountMeadowParty } from '../src/ui/meadow-party.js';
import { prepareMeadowLineup } from '../src/progression/meadow-lineup.js';
import { loadDogModels } from '../src/rendering/border-collie.js';
import * as simulationAPI from '../src/simulation/simulation.js';
import * as deliveryAPI from '../src/simulation/delivery.js';
import * as weatherAPI from '../src/rendering/weather/weather.js';
import * as progressionAPI from '../src/progression/progression.js';
import * as gatesAPI from '../src/simulation/gates.js';
import * as worldAPI from '../src/world/world.js';
import * as barkAPI from '../src/simulation/bark.js';
import * as landingUI from '../src/ui/landing-ui.js';
import * as meadowSelectAPI from '../src/ui/meadow-select.js';
import * as iconsAPI from '../src/ui/icons.js';
import * as tooltipAPI from '../src/ui/tooltip.js';
import * as errorDialogAPI from '../src/ui/error-dialog.js';
import * as modalAccessAPI from '../src/ui/modal-accessibility.js';
import * as modalShellAPI from '../src/ui/modal-shell.js';
import * as pauseMenuAPI from '../src/ui/pause-menu.js';
import * as resultsAPI from '../src/ui/results.js';
import * as mechanicsAPI from '../src/progression/mechanics.js';
import * as tipGuideAPI from '../src/ui/tip-guide.js';
import * as tipsAPI from '../src/ui/tips.js';
import * as profileAPI from '../src/progression/profile.js';
import { Context, DeferredContext, withAudio } from './audio-fixture.js';
import { stripModuleSyntax } from './helpers/source.js';

const root = process.env.FLOCK_UI_TEST_ROOT || fileURLToPath(new URL('../', import.meta.url));

// Run the production controller and simulation together. Rendering, browser DOM,
// and WebAudio are the only substitutes; navigation and rewards are real code.
function launch({
  deniedStorage = false,
  reducedMotion = false,
  portrait = false,
  hover = false,
  points = 0,
  highestLevel = 0,
  upgrades = {},
  kennel,
  completedLevels = [],
  bestEarnedBolts,
  version,
  music = true,
  deferAudioStart = false,
  audioInstance = null,
  loadDogs = loadDogModels,
  settings = controlsSettings,
} = {}) {
  const main = stripModuleSyntax(readFileSync(path.join(root, 'src/app/main.js'), 'utf8'));
  const html = readFileSync(path.join(root, 'index.html'), 'utf8');
  const elements = new Map();
  const quietFocuses = [];
  const timers = [];
  const documentEvents = new Map(),
    windowEvents = new Map();
  const orientation = {
    matches: portrait,
    addEventListener: (event, handler) => windowEvents.set(`orientation-${event}`, handler),
  };
  // A mouse-driven desktop matches (hover: hover) and (pointer: fine); a phone does not.
  const hoverInput = {
    matches: hover,
    addEventListener: (event, handler) => windowEvents.set(`hover-${event}`, handler),
  };
  const scans = { count: 0 };
  const audioEvents = [],
    audioActors = [],
    audioFrames = [];
  let resolveAudioStart;
  const audioActivation = deferAudioStart
    ? new Promise((resolve) => {
        resolveAudioStart = resolve;
      })
    : Promise.resolve();
  let clock = 1000;
  const storage = new Map([
    [
      'flock-foundry-v1',
      JSON.stringify({
        points,
        highestLevel,
        upgrades,
        kennel,
        completedLevels,
        ...(bestEarnedBolts !== undefined ? { bestEarnedBolts } : {}),
        ...(version !== undefined ? { version } : {}),
        music,
      }),
    ],
  ]);
  // The real modal accessibility module runs on a real jsdom page: one dialog shell, one page container behind it.
  const modalDocument = new JSDOM(
    '<style>.hidden{display:none}</style><header class="topbar"><button id="stub-opener">Pause</button></header><div id="stub-modal"><div id="modal-card"></div></div>' +
      html.slice(html.indexOf('<div id="error"'), html.indexOf('\n<script')),
  ).window.document;
  const accessModal = modalDocument.getElementById('stub-modal');
  const accessPage = modalDocument.querySelector('.topbar');
  const document = {
    hidden: false,
    activeElement: null,
    createElement: (tag) => new Element('', { tag }),
    querySelectorAll: () => [],
    getElementById: (id) => modalDocument.getElementById(id) || elements.get(id) || null,
    addEventListener: (event, handler) => documentEvents.set(event, handler),
  };

  class Element {
    constructor(id = '', attrs = {}) {
      this.id = id;
      this.attrs = attrs;
      this.dataset = {};
      this.style = {
        setProperty(key, value) {
          this[key] = value;
        },
      };
      this.children = [];
      this.textContent = '';
      this.disabled = false;
      this.classes = new Set();
      this.classList = {
        contains: (value) => this.classes.has(value),
        toggle: (value, force) => {
          const add = force === undefined ? !this.classes.has(value) : force;
          add ? this.classes.add(value) : this.classes.delete(value);
          return add;
        },
      };
    }
    appendChild(child) {
      this.children.push(child);
      elements.set(child.id, child);
      return child;
    }
    addEventListener() {}
    setAttribute(key, value) {
      this.attrs[key] = value;
    }
    focus() {
      document.activeElement = this;
    }
    closest(selector) {
      if (selector === '#sound, #menu-sound' && ['sound', 'menu-sound'].includes(this.id)) return this;
      if (selector === '#joystick' && this.id === 'joystick') return this;
      if (selector === '#bark' && this.id === 'bark') return this;
      if (selector === '#controls-card, #toggle-tip' && ['controls-card', 'toggle-tip'].includes(this.id)) return this;
      if (selector === '#controls' && ['joystick', 'bark', 'controls'].includes(this.id)) return this;
      if (selector.includes('.hud-status') && this.inHud) return this;
      if (selector.includes('button') && this.attrs.tag === 'button') return this;
      return null;
    }
    setPointerCapture() {}
    querySelector() {
      return null;
    }
  }
  modalDocument.addEventListener('focusin', ({ target }) => (document.activeElement = target));
  document.body = new Element('body');
  for (const [, tag, , id] of html.matchAll(/<(\w+)\b([^>]*\bid="([^"]+)"[^>]*)>/g))
    elements.set(id, new Element(id, { tag }));
  for (const id of ['modal', 'controls', 'error', 'toast']) elements.get(id)?.classes.add('hidden');
  class MeadowRenderer {
    constructor({ onDeviceLost } = {}) {
      this.onDeviceLost = onDeviceLost;
    }
    lose() {
      this.lost = true;
      this.onDeviceLost();
    }
    setLevel(level) {
      this.level = level;
    }
    update(_level, _dog, dt) {
      if (this.lost) throw new Error('Rendered after loss');
      this.lastDt = dt;
    }
    drawMap() {}
    resize() {}
    bark(source) {
      (this.barks ||= []).push(source);
    }
    celebrate() {}
  }
  class FarmAudio {
    async start() {
      audioEvents.push('start');
      await audioActivation;
    }
    setMuted(value) {
      audioEvents.push(`muted:${value}`);
    }
    pause() {
      audioEvents.push('pause');
    }
    setGameplayPaused(value) {
      audioEvents.push(`gameplay-paused:${value}`);
    }
    resume() {
      audioEvents.push('resume');
    }
    play(name, actor) {
      audioEvents.push(name);
      audioActors.push([name, actor]);
    }
    updateLivestock(dt, state) {
      audioFrames.push({ kind: 'livestock', dt, state });
    }
    updateAmbience(dt, state) {
      audioFrames.push({ kind: 'ambience', dt, state });
    }
    resetLivestock(level) {
      audioFrames.push({ kind: 'reset', level });
    }
  }
  const context = {
    settings,
    presentationSettings,
    resolveConfig,
    CONFIG_CONTRACTS,
    ...simulationAPI,
    ...profileAPI,
    ...progressionAPI,
    ...worldAPI,
    ...gatesAPI,
    ...barkAPI,
    ...landingUI,
    ...meadowSelectAPI,
    ...iconsAPI,
    ...tooltipAPI,
    ...deliveryAPI,
    ...weatherAPI,
    ...modalShellAPI,
    ...pauseMenuAPI,
    ...resultsAPI,
    ...mechanicsAPI,
    scanNextMeadow() {
      scans.count++;
      return mechanicsAPI.scanNextMeadow();
    },
    ...tipGuideAPI,
    ...tipsAPI,
    // The backdrop is the real dialog element of the jsdom page, so a test can press and release on it.
    createBackdropDismiss: () => modalShellAPI.createBackdropDismiss(accessModal),
    showErrorDialog: () =>
      errorDialogAPI.showErrorDialog({ document: modalDocument, window: modalDocument.defaultView, reload() {} }),
    PAGE_BACKGROUND: modalAccessAPI.PAGE_BACKGROUND,
    createModalAccessibility: (options) =>
      modalAccessAPI.createModalAccessibility({
        ...options,
        document: modalDocument,
        window: modalDocument.defaultView,
        modal: accessModal,
      }),
    // The real tooltips, observed: which elements the controller moved focus to without opening a tooltip.
    mountTooltips: (doc, win) => {
      const tooltips = tooltipAPI.mountTooltips(doc, win);
      const focusQuietly = tooltips.focusQuietly;
      tooltips.focusQuietly = (element, options) => {
        quietFocuses.push(element);
        focusQuietly(element, options);
      };
      return tooltips;
    },
    mountKennel,
    mountMeadowParty,
    prepareMeadowLineup,
    loadDogModels: loadDogs,
    document,
    window: {
      matchMedia: (query) =>
        query.includes('reduced-motion')
          ? { matches: reducedMotion }
          : query.includes('hover')
            ? hoverInput
            : orientation,
      // Like the real thing, several listeners may watch one event (the controller and the tooltips both do).
      addEventListener: (event, handler) => {
        const earlier = windowEvents.get(event);
        windowEvents.set(
          event,
          earlier
            ? (...args) => {
                earlier(...args);
                handler(...args);
              }
            : handler,
        );
      },
      removeEventListener() {},
    },
    navigator: {},
    performance: { now: () => clock },
    MeadowRenderer,
    FarmAudio: audioInstance
      ? class {
          constructor() {
            return audioInstance;
          }
        }
      : FarmAudio,
    // Timers never fire on their own here; a test that needs one runs it from timers.
    setTimeout: (callback, delay) => timers.push({ callback, delay }),
    clearTimeout: (id) => {
      if (timers[id - 1]) timers[id - 1].cancelled = true;
    },
    requestAnimationFrame() {},
    console: {
      error: (...args) => {
        throw new Error(`Controller startup failed: ${args.join(' ')}`);
      },
    },
  };
  const storageDescriptor = {
    configurable: true,
    get() {
      if (deniedStorage) throw new Error('SecurityError: storage denied');
      return { getItem: (key) => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) };
    },
  };
  Object.defineProperty(context, 'localStorage', storageDescriptor);
  Object.defineProperty(globalThis, 'localStorage', storageDescriptor);
  vm.runInNewContext(
    `${main}\nrenderer=new MeadowRenderer({onDeviceLost:handleGraphicsLoss});setupShowcase();updateWallet();void activateMusic();\nglobalThis.app = {
    begin, menu, complete, frame, toast, warmTipMechanics,
    state: () => ({ mode, previousMode, input, pointer, keyCount: keys.size, level, dog, profile, renderer }),
  };`,
    context,
    { filename: 'flock-ui-integration.js' },
  );
  const app = context.app;
  const el = (id) => document.getElementById(id);
  const click = async (id) => {
    const button = el(id);
    assert.ok(button, `Expected button ${id}`);
    assert.equal(button.disabled, false);
    button.focus();
    return button.onclick({ preventDefault() {} });
  };
  const enter = (id = 'play') => {
    const opened = click(id);
    assert.equal(app.state().mode, 'party');
    modalDocument.querySelector('.party-actions .primary').click();
    return opened;
  };
  const train = (id) => {
    const button = modalDocument.querySelector(`[data-kennel-train="${id}"]`);
    assert.equal(button.disabled, false);
    button.click();
  };
  const emit = (name, event = {}) =>
    documentEvents.get(name)?.({ type: name, target: el('world'), preventDefault() {}, ...event });
  const tick = () => {
    clock += 16;
    app.frame(clock);
  };
  const advance = (seconds) => {
    for (let i = 0; i < Math.ceil(seconds * 20); i++) {
      clock += 50;
      app.frame(clock);
    }
  };
  const completeFlock = () => {
    const state = app.state();
    state.dog.x = state.level.target.x;
    state.dog.z = state.level.target.z;
    for (const animal of state.level.animals)
      Object.assign(animal, { x: state.level.target.x, z: state.level.target.z, vx: 0, vz: 0 });
    tick();
  };
  return {
    app,
    el,
    click,
    enter,
    train,
    emit,
    tick,
    advance,
    completeFlock,
    scans,
    audioEvents,
    audioActors,
    audioFrames,
    windowEvents,
    quietFocuses,
    accessModal,
    accessPage,
    timers,
    hoverInput,
    rotate: (portrait) => {
      orientation.matches = portrait;
      windowEvents.get('orientation-change')?.(orientation);
      windowEvents.get('resize')?.();
    },
    storage,
    document,
    settleAudioStart: () => resolveAudioStart?.(),
  };
}

test('a pending or failed dog model load leaves the staged lineup uncommitted until meadow entry succeeds', async () => {
  const requests = [];
  const ui = launch({
    highestLevel: 15,
    kennel: {
      openedSlots: 1,
      dogs: [
        { id: 'buddy', catalogId: 'buddy' },
        { id: 'daisy-copy', catalogId: 'dog-3' },
      ],
      lineup: ['buddy'],
    },
    loadDogs: (dogs) => new Promise((resolve, reject) => requests.push({ dogs, resolve, reject })),
  });
  const startingSave = ui.storage.get('flock-foundry-v1');
  const startingLevel = ui.app.state().level;
  const settle = () => new Promise((resolve) => setImmediate(resolve));
  async function stageDaisy() {
    await ui.click('play');
    const party = ui.el('party-content');
    party.querySelector('[data-party-position="1"]').click();
    party.querySelector('[data-party-dog="daisy-copy"]').click();
    return party;
  }
  const enter = (party) => party.querySelector('.party-actions .primary');
  const confirm = (party) => {
    const button = enter(party);
    button.click();
    assert.equal(button.disabled, true);
    assert.equal(requests.at(-1).dogs[0].catalogId, 'dog-3');
    assert.equal(ui.storage.get('flock-foundry-v1'), startingSave);
    assert.equal(ui.app.state().level, startingLevel);
  };

  const canceled = await stageDaisy();
  confirm(canceled);
  await ui.click('close');
  requests.at(-1).resolve();
  await settle();
  assert.equal(ui.app.state().mode, 'intro');
  assert.equal(ui.storage.get('flock-foundry-v1'), startingSave);

  const retrying = await stageDaisy();
  confirm(retrying);
  requests.at(-1).reject(new Error('dog model connection lost'));
  await settle();
  assert.equal(ui.app.state().mode, 'party');
  assert.match(retrying.querySelector('.party-notice').textContent, /Could not load your team/);
  assert.equal(enter(retrying).disabled, false);
  assert.equal(ui.storage.get('flock-foundry-v1'), startingSave);

  confirm(retrying);
  requests.at(-1).resolve();
  await settle();
  assert.equal(ui.app.state().mode, 'playing');
  assert.equal(ui.app.state().dog.catalogId, 'dog-3');
  assert.equal(JSON.parse(ui.storage.get('flock-foundry-v1')).kennel.lineup[0], 'daisy-copy');
});

test('portrait freezes the meadow, cancels held input and resumes the same session in landscape', async () => {
  const ui = launch({ portrait: true });
  const intro = ui.app.state().level;
  const landingTime = intro.time;
  ui.tick();
  ui.emit('keydown', { key: 'Escape' });
  assert.equal(ui.app.state().mode, 'intro');
  assert.equal(intro.time, landingTime);
  assert.ok(!ui.audioEvents.includes('start'));

  ui.rotate(false);
  await ui.enter();
  ui.emit('pointerdown', { pointerId: 1, clientX: 50, clientY: 100 });
  ui.emit('pointermove', { pointerId: 1, clientX: 110, clientY: 100 });
  ui.emit('keydown', { key: 'd' });
  ui.tick();
  const { level, dog } = ui.app.state();
  const time = level.time;
  const audioFrameCount = ui.audioFrames.length;
  assert.equal(ui.app.state().pointer, 1);
  assert.equal(ui.app.state().keyCount, 1);

  ui.rotate(true);
  assert.equal(ui.audioEvents.at(-1), 'pause');
  assert.equal(ui.app.state().pointer, null);
  assert.equal(ui.app.state().input.x, 0);
  assert.equal(ui.app.state().keyCount, 0);
  ui.emit('pointerup', { pointerId: 1, clientX: 110, clientY: 100 });
  ui.emit('keydown', { key: ' ' });
  ui.emit('keydown', { key: 'Escape' });
  ui.advance(2);
  assert.equal(level.time, time);
  assert.equal(ui.audioFrames.length, audioFrameCount);
  assert.equal(ui.app.state().mode, 'playing');

  ui.rotate(false);
  assert.equal(ui.audioEvents.at(-1), 'start');
  ui.emit('keydown', { key: 'd', repeat: true });
  assert.equal(ui.app.state().keyCount, 0);
  ui.tick();
  assert.equal(ui.app.state().level, level);
  assert.equal(ui.app.state().dog, dog);
  assert.ok(level.time > time && level.time - time < 0.02);

  ui.app.menu();
  ui.rotate(true);
  ui.rotate(false);
  ui.tick();
  assert.equal(ui.app.state().mode, 'paused');
});

test('party purchases and role swaps reach gameplay and storage only when confirmed', async () => {
  const ui = launch({
    points: 600,
    highestLevel: 19,
    kennel: { dogs: [{ id: 'pip', catalogId: 'pip' }], lineup: ['pip'] },
  });
  const stored = () => ui.storage.get('flock-foundry-v1');
  const initial = stored();
  const partyButton = (selector) => ui.el('party-content').querySelector(selector);
  for (const confirm of [false, true]) {
    await ui.click('play');
    partyButton('[data-party-position="2"]').click();
    partyButton('[data-party-position="1"]').click();
    partyButton('[data-party-dog="buddy"]').click();
    assert.equal(stored(), initial);
    assert.equal(ui.app.state().profile.points, 600);
    if (!confirm) {
      ui.emit('keydown', { key: 'Escape' });
      assert.equal(ui.app.state().mode, 'intro');
      assert.equal(ui.document.activeElement, ui.el('play'));
    } else partyButton('.primary').click();
  }
  const { dog, level } = ui.app.state();
  assert.equal(dog.id, 'buddy');
  assert.deepEqual(
    level.helpers.map((helper) => helper.id),
    ['pip'],
  );
  const saved = JSON.parse(stored());
  assert.equal(saved.points, 0);
  assert.deepEqual(saved.kennel.lineup, ['buddy', 'pip', null]);
  await ui.click('pause');
  await ui.click('restart');
  partyButton('[data-party-position="2"]').click();
  partyButton('.party-clear').click();
  await ui.click('close');
  assert.equal(ui.app.state().mode, 'paused');
  assert.equal(ui.document.activeElement, ui.el('restart'));
  assert.equal(ui.app.state().level, level);
  await ui.enter('restart');
  assert.deepEqual(
    ui.app.state().level.helpers.map((helper) => helper.id),
    ['pip'],
  );
  assert.deepEqual(JSON.parse(stored()), saved);
});

test('entering from the team picker gives the meadow the first Space bark', async () => {
  const ui = launch();
  await ui.enter();
  assert.equal(ui.document.activeElement, ui.el('world'));
  ui.emit('keydown', { key: ' ', target: ui.document.activeElement });
  assert.equal(ui.audioEvents.filter((event) => event === 'bark').length, 1);
  assert.equal(ui.app.state().mode, 'playing');
});

test('party cancellation restores the selected meadow or reward action without starting or paying twice', async () => {
  const ui = launch({ highestLevel: 2 });
  await ui.click('choose-meadow');
  const meadow = () => ui.el('modal-card').querySelector('[data-level="0"]');
  meadow().click();
  await ui.click('close');
  assert.equal(ui.app.state().mode, 'meadows');
  assert.equal(ui.document.activeElement, meadow());
  meadow().click();
  ui.el('party-content').querySelector('.primary').click();
  ui.completeFlock();
  const { level, profile } = ui.app.state();
  const points = profile.points;
  for (const action of ['next', 'replay']) {
    await ui.click(action);
    await ui.click('close');
    assert.equal(ui.document.activeElement, ui.el(action));
    assert.equal(ui.app.state().mode, 'complete');
    assert.equal(ui.app.state().level, level);
    assert.equal(ui.app.state().profile.points, points);
  }
});

// The Kennel shortcut in the team picker. Going there discards the unfinished draft exactly as closing does, so
// nothing is charged on the way, and the picker that comes back is built from what the kennel just saved.
test('the team picker Kennel shortcut charges nothing, returns to the same picker and shows what the kennel changed', async () => {
  const ui = launch({
    points: 600,
    highestLevel: 19,
    kennel: { dogs: [{ id: 'pip', catalogId: 'pip' }], lineup: ['pip'] },
  });
  const stored = () => ui.storage.get('flock-foundry-v1');
  const initial = stored();
  const party = () => ui.el('party-content');
  const partner = () => party().querySelector('[data-party-position="2"]');
  const title = () => ui.el('modal-card').querySelector('.modal-title').textContent;
  const amount = () => header(ui).querySelector('.balance-amount').textContent;

  await ui.click('play');
  partner().click();
  assert.equal(amount(), '0', 'the draft has staged the partner');
  ui.el('party-kennel').click();
  assert.equal(ui.app.state().mode, 'kennel');
  assert.equal(stored(), initial, 'the shortcut charged and saved nothing');
  assert.equal(amount(), '600', 'the kennel starts from the whole wallet');
  assert.equal(ui.el('close').getAttribute('aria-label'), 'Back to team');
  const training = ui.el('kennel-content').querySelector('[data-kennel-train]');
  training.click();
  const spent = ui.app.state().profile.points;
  assert.ok(spent < 600, 'training spent bones');

  await ui.click('close');
  assert.equal(ui.app.state().mode, 'party');
  assert.equal(title(), 'Meadow 20 team');
  assert.equal(amount(), String(spent), 'the picker shows the new balance');
  assert.equal(ui.app.state().profile.points, spent, 'and nothing else was spent');
  assert.equal(partner().getAttribute('aria-disabled'), 'true', 'the partner is no longer affordable');
  partner().click();
  assert.equal(party().querySelector('.party-picker').hidden, true, 'so a tap cannot buy it');
  assert.equal(ui.app.state().profile.points, spent);
  assert.equal(ui.document.activeElement, ui.el('party-kennel'));
  ui.emit('keydown', { key: 'Escape' });
  assert.equal(ui.app.state().mode, 'intro', 'the picker still closes to the landing page');
  assert.equal(ui.app.state().profile.points, spent);

  // Escape inside the kennel is the same trip back; a purchase made after returning still pays once.
  const fresh = launch({
    points: 600,
    highestLevel: 19,
    kennel: { dogs: [{ id: 'pip', catalogId: 'pip' }], lineup: ['pip'] },
  });
  await fresh.click('play');
  fresh.el('party-kennel').click();
  fresh.emit('keydown', { key: 'Escape' });
  assert.equal(fresh.app.state().mode, 'party');
  fresh.el('party-content').querySelector('[data-party-position="2"]').click();
  fresh.el('party-content').querySelector('.primary').click();
  assert.equal(JSON.parse(fresh.storage.get('flock-foundry-v1')).points, 0);
});

test('the team picker Kennel shortcut returns to the picker, and then to the dialog that opened it, from every entry', async () => {
  const profile = {
    points: 600,
    highestLevel: 19,
    kennel: { dogs: [{ id: 'pip', catalogId: 'pip' }], lineup: ['pip'] },
  };
  const viaKennel = async (ui, expectedMode) => {
    ui.el('party-kennel').click();
    assert.equal(ui.app.state().mode, 'kennel');
    await ui.click('close');
    assert.equal(ui.app.state().mode, 'party');
    await ui.click('close');
    assert.equal(ui.app.state().mode, expectedMode);
  };

  const meadows = launch(profile);
  await meadows.click('choose-meadow');
  meadows.el('modal-card').querySelector('[data-level="0"]').click();
  await viaKennel(meadows, 'meadows');

  const pause = launch(profile);
  await pause.enter();
  await pause.click('pause');
  await pause.click('restart');
  await viaKennel(pause, 'paused');
  assert.equal(pause.document.activeElement, pause.el('restart'));
  const { level } = pause.app.state();
  assert.equal(pause.app.state().level, level, 'the meadow in progress is untouched');

  const results = launch(profile);
  await results.enter();
  results.completeFlock();
  const points = results.app.state().profile.points;
  for (const action of ['replay', 'next']) {
    await results.click(action);
    await viaKennel(results, 'complete');
    assert.equal(results.document.activeElement, results.el(action));
    assert.equal(results.app.state().profile.points, points);
  }
});

test('from the meadow selector, the team picker and its Kennel shortcut step back one dialog by header, Escape and backdrop', async () => {
  const ui = launch({
    points: 600,
    highestLevel: 19,
    kennel: { dogs: [{ id: 'pip', catalogId: 'pip' }], lineup: ['pip'] },
  });
  const modeNow = () => ui.app.state().mode;
  const pick = () => ui.el('modal-card').querySelector('[data-level="0"]');
  await ui.click('choose-meadow');
  const steps = {
    header: () => ui.click('close'),
    escape: () => ui.emit('keydown', { key: 'Escape' }),
    backdrop: () => tapBackdrop(ui),
  };
  for (const [name, back] of Object.entries(steps)) {
    pick().click();
    assert.equal(modeNow(), 'party', name);
    assert.match(ui.el('modal-card').querySelector('.modal-title').textContent, /Meadow 1 team/);
    await back();
    assert.equal(modeNow(), 'meadows', `${name}: the picker goes back to the selector`);
    assert.equal(ui.document.activeElement, pick(), `${name}: on the meadow that was picked`);

    pick().click();
    ui.el('party-kennel').click();
    assert.equal(modeNow(), 'kennel', name);
    await back();
    assert.equal(modeNow(), 'party', `${name}: the Kennel goes back to the same picker`);
    assert.match(ui.el('modal-card').querySelector('.modal-title').textContent, /Meadow 1 team/);
    await back();
    assert.equal(modeNow(), 'meadows', name);
  }
  assert.equal(ui.app.state().profile.points, 600, 'none of it charged anything');
  await ui.click('close');
  assert.equal(modeNow(), 'intro');
});

test('leaving the kennel returns focus to its pause-menu button', async () => {
  const ui = launch();
  await ui.enter();
  await ui.click('pause');
  await ui.click('kennel-menu');
  await ui.click('close');
  assert.equal(ui.document.activeElement, ui.el('kennel-menu'));
  assert.equal(ui.app.state().mode, 'paused');
  await ui.click('resume');
  assert.equal(ui.app.state().mode, 'playing');
});

test('delayed audio startup cannot undo menu or visibility pause', async () => {
  for (const cause of ['menu', 'visibility']) {
    const ui = launch({ deferAudioStart: true });
    const startup = ui.enter();
    assert.equal(ui.app.state().mode, 'playing');
    if (cause === 'menu') await ui.click('pause');
    else {
      ui.document.hidden = true;
      ui.emit('visibilitychange');
    }
    assert.equal(ui.app.state().mode, 'paused');
    ui.settleAudioStart();
    await startup;
    assert.equal(ui.app.state().mode, 'paused');
    assert.equal(ui.audioEvents.at(-1), cause === 'menu' ? 'gameplay-paused:true' : 'pause');
    assert.ok(!ui.audioEvents.includes('resume'));
  }
});

test('sound activation on landing may finish without starting gameplay', async () => {
  const ui = launch({ deferAudioStart: true });
  await ui.click('sound'); // Turn sound off without requesting activation.
  const activation = ui.click('sound');
  assert.equal(ui.app.state().mode, 'intro');
  ui.settleAudioStart();
  await activation;
  assert.equal(ui.audioEvents.at(-1), 'start');
  assert.ok(!ui.audioEvents.includes('pause'));
});

test('the sound switch on the landing screen is a pressed toggle that follows the saved setting', async () => {
  const ui = launch({ music: false });
  assert.equal(ui.el('sound').attrs['aria-pressed'], 'false');
  await ui.click('sound');
  assert.equal(ui.app.state().profile.music, true);
  assert.equal(ui.el('sound').attrs['aria-pressed'], 'true');
  assert.equal(ui.el('sound').dataset.icon, 'sound-on');
  await ui.click('sound');
  assert.equal(ui.el('sound').attrs['aria-pressed'], 'false');
  assert.equal(ui.el('sound').dataset.icon, 'sound-off');
  assert.equal(JSON.parse(ui.storage.get('flock-foundry-v1')).music, false, 'the choice is saved');
});

test('the Play button keeps its icon and shows the meadow it continues as a badge and tooltip', () => {
  assert.doesNotMatch(readFileSync(path.join(root, 'src/app/main.js'), 'utf8'), /\$\('play'\)\.textContent/);
  const finished = Array.from({ length: 100 }, (_, index) => index);
  for (const [options, tooltip, badge] of [
    [{}, 'Start herding', ''],
    [{ highestLevel: 27, points: 12345, completedLevels: finished.slice(0, 27) }, 'Continue · Meadow 28', 'Meadow 28'],
    [{ highestLevel: 99, points: 12345, completedLevels: finished }, 'Continue · Meadow 100', 'Meadow 100'],
  ]) {
    const ui = launch(options);
    assert.equal(ui.el('play').attrs['data-tooltip'], tooltip);
    assert.equal(ui.el('play-badge').textContent, badge);
    assert.equal(ui.el('play-badge').classList.contains('hidden'), badge === '');
  }
});

test('the landing screen has no Pause or Reset game: Kennel, Meadows and sound are its own buttons', async () => {
  const ui = launch({ points: 600, highestLevel: 9 });
  assert.equal(ui.el('restart-game-menu'), null, 'Reset game only exists in the pause menu');
  await ui.click('wallet');
  assert.equal(ui.app.state().mode, 'kennel');
  await ui.click('close');
  await ui.click('choose-meadow');
  assert.equal(ui.app.state().mode, 'meadows');
  await ui.click('close');
  assert.equal(ui.app.state().mode, 'intro');
});

test('intro starts the tutorial, enables thumb controls and respects audio settings', async () => {
  const ui = launch();
  assert.equal(ui.app.state().mode, 'intro');
  await ui.enter();
  assert.equal(ui.app.state().mode, 'playing');
  assert.equal(ui.app.state().level.index, 0);
  assert.equal(ui.app.state().level.animals.length, 5);
  assert.ok(ui.el('intro').classList.contains('hidden'));
  assert.ok(!ui.el('controls').classList.contains('hidden'));
  assert.ok(ui.audioEvents.includes('start'));
});

test('kennel training purchases debit each price and survive returning to play', async () => {
  const ui = launch({ points: 400, highestLevel: 14 });
  await ui.enter();
  await ui.click('pause');
  await ui.click('kennel-menu');
  ui.train('speed');
  ui.train('influence');
  assert.equal(ui.app.state().profile.points, 200);
  assert.equal(ui.app.state().profile.kennel.dogs[0].training.speed, 1);
  assert.equal(ui.app.state().profile.kennel.dogs[0].training.influence, 1);
  await ui.click('close');
  assert.equal(ui.app.state().mode, 'paused');
  await ui.click('resume');
  assert.equal(ui.app.state().mode, 'playing');
  assert.ok(!ui.el('controls').classList.contains('hidden'));
});

test('returning from the kennel keeps gameplay paused until Resume', async () => {
  const ui = launch({ points: 400, highestLevel: 14 });
  await ui.enter();
  await ui.click('pause');
  assert.equal(ui.app.state().mode, 'paused');
  await ui.click('kennel-menu');
  ui.train('speed');
  await ui.click('close');
  assert.equal(ui.app.state().mode, 'paused');
  await ui.click('resume');
  assert.equal(ui.app.state().mode, 'playing');
  assert.ok(ui.audioEvents.includes('gameplay-paused:true'));
  assert.equal(ui.audioEvents.at(-1), 'start');
  assert.ok(!ui.audioEvents.includes('pause'));
});

test('completed level rewards once and kennel back preserves the reward screen', async () => {
  const ui = launch();
  await ui.enter();
  ui.completeFlock();
  assert.equal(ui.app.state().mode, 'complete');
  assert.equal(ui.app.state().profile.points, 80);
  assert.equal(ui.app.state().profile.completedLevels.length, 1);
  ui.tick();
  ui.tick();
  assert.equal(ui.app.state().profile.points, 80);
  assert.equal(ui.audioEvents.filter((event) => event === 'completed').length, 1);
  await ui.click('reward-kennel');
  ui.train('speed');
  await ui.click('close');
  assert.equal(ui.app.state().mode, 'complete');
  assert.equal(ui.app.state().profile.points, 0);
  assert.ok(ui.el('next'), 'Completion actions survive the shop round trip');
  await ui.enter('replay');
  ui.completeFlock();
  assert.equal(ui.app.state().profile.points, 0, 'Replay cannot farm the same level reward');
});

test('kennel round trips through pause and results without resuming or granting a second reward', async () => {
  const ui = launch();
  await ui.enter();
  ui.app.menu();
  await ui.click('kennel-menu');
  assert.equal(ui.app.state().mode, 'kennel');
  assert.ok(ui.el('kennel-content').querySelector('[data-kennel-catalog="pip"]'));
  ui.emit('keydown', { key: 'Escape' });
  assert.equal(ui.app.state().mode, 'paused');
  assert.equal(ui.el('kennel-menu').id, 'kennel-menu');
  await ui.click('resume');

  ui.completeFlock();
  const points = ui.app.state().profile.points;
  await ui.click('reward-kennel');
  assert.equal(ui.app.state().mode, 'kennel');
  await ui.click('close');
  assert.equal(ui.app.state().mode, 'complete');
  assert.equal(ui.app.state().profile.points, points);
  assert.ok(ui.el('next'));
});

test('Escape in a completion kennel restores completion actions', async () => {
  const ui = launch();
  await ui.enter();
  ui.completeFlock();
  await ui.click('reward-kennel');
  ui.emit('keydown', { key: 'Escape' });
  assert.equal(ui.app.state().mode, 'complete');
  assert.ok(!ui.el('modal').classList.contains('hidden'));
  assert.ok(ui.el('next'));
});

test('pointercancel ends movement without a woof and permits the next thumb gesture', async () => {
  const ui = launch();
  await ui.enter();
  ui.emit('pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
  ui.emit('pointermove', { pointerId: 1, clientX: 140, clientY: 100 });
  assert.ok(ui.app.state().input.x > 0);
  ui.emit('pointercancel', { pointerId: 1 });
  assert.equal(ui.app.state().input.x, 0);
  assert.equal(ui.app.state().input.z, 0);
  assert.equal(ui.app.state().pointer, null);
  assert.equal(ui.audioEvents.filter((event) => event === 'bark').length, 0);
  ui.emit('pointerdown', { pointerId: 2, clientX: 100, clientY: 100 });
  ui.emit('pointermove', { pointerId: 2, clientX: 100, clientY: 140 });
  assert.ok(ui.app.state().input.z > 0);
  await ui.click('pause');
  assert.equal(ui.app.state().input.z, 0);
  assert.equal(ui.app.state().pointer, null);
});

test('lost pointer capture stops Pip without a woof and ignores unrelated pointers', async () => {
  const ui = launch();
  await ui.enter();
  const drag = { pointerId: 7, clientX: 100, clientY: 100 };
  ui.emit('pointerdown', drag);
  ui.emit('pointermove', { ...drag, clientX: 184 });
  ui.tick();
  const moved = ui.app.state().dog.x;
  ui.emit('lostpointercapture', { pointerId: 8 });
  assert.equal(ui.app.state().pointer, 7);
  assert.equal(ui.app.state().input.x, 1);
  ui.emit('lostpointercapture', { pointerId: 7 });
  assert.equal(ui.app.state().pointer, null);
  assert.equal(ui.app.state().input.x, 0);
  assert.equal(ui.app.state().input.z, 0);
  ui.advance(1);
  assert.equal(ui.app.state().dog.x, moved);
  // A capture lost before any move must not seed the double-tap bark gesture.
  ui.emit('pointerdown', drag);
  ui.emit('lostpointercapture', drag);
  ui.emit('pointerdown', { ...drag, pointerId: 9 });
  ui.emit('pointerup', { ...drag, pointerId: 9 });
  assert.equal(ui.audioEvents.filter((event) => event === 'bark').length, 0);
  ui.emit('pointerdown', { ...drag, pointerId: 10 });
  ui.emit('pointermove', { ...drag, pointerId: 10, clientY: 184 });
  assert.equal(ui.app.state().input.z, 1);
  ui.emit('pointerup', { pointerId: 10 });
  assert.equal(ui.app.state().input.z, 0);
});

test('idle Pip stays in place while Buddy works independently', async () => {
  const ui = launch({ highestLevel: 27, kennel: { openedSlots: 2, dogs: [{ id: 'pip', catalogId: 'pip' }] } });
  await ui.enter();
  ui.tick();
  const { level, dog } = ui.app.state();
  const before = { x: dog.x, z: dog.z, heading: dog.heading };
  const buddy = level.helpers.find((helper) => helper.type === 'helper');
  assert.ok(buddy, 'Buddy is active');
  const buddyBefore = { x: buddy.x, z: buddy.z };
  ui.advance(8);
  assert.ok(Math.hypot(buddy.x - buddyBefore.x, buddy.z - buddyBefore.z) > 0.1, 'Buddy performs autonomous work');
  assert.equal(dog.x, before.x);
  assert.equal(dog.z, before.z);
  assert.equal(dog.heading, before.heading);
  assert.equal(ui.app.state().input.x, 0);
  assert.equal(ui.app.state().input.z, 0);
});

test('focus loss pauses and clears both held keyboard and thumb movement', async () => {
  const ui = launch();
  await ui.enter();
  ui.emit('keydown', { key: 'w' });
  ui.emit('pointerdown', { pointerId: 1, clientX: 0, clientY: 0 });
  ui.emit('pointermove', { pointerId: 1, clientX: 40, clientY: 0 });
  ui.windowEvents.get('blur')();
  assert.equal(ui.app.state().mode, 'paused');
  assert.equal(ui.app.state().keyCount, 0);
  assert.equal(ui.app.state().input.x, 0);
  await ui.click('resume');
  const before = { x: ui.app.state().dog.x, z: ui.app.state().dog.z };
  ui.tick();
  assert.equal(ui.app.state().dog.x, before.x);
  assert.equal(ui.app.state().dog.z, before.z);
});

test('denied localStorage getter permits startup, play and session-only rewards', async () => {
  const ui = launch({ deniedStorage: true });
  assert.equal(ui.app.state().profile.points, 0);
  await ui.enter();
  ui.completeFlock();
  assert.equal(ui.app.state().mode, 'complete');
  assert.equal(ui.app.state().profile.points, 80);
  assert.match(ui.el('toast-label').textContent, /Session/);
});

test('keyboard movement works while Play or Resume retains browser focus', async () => {
  const ui = launch();
  await ui.enter();
  ui.emit('keydown', { key: 'd', target: ui.el('play') });
  const before = ui.app.state().dog.x;
  ui.tick();
  assert.ok(ui.app.state().dog.x > before);
  await ui.click('pause');
  await ui.click('resume');
  ui.emit('keydown', { key: 'w', target: ui.el('resume') });
  const z = ui.app.state().dog.z;
  ui.tick();
  assert.ok(ui.app.state().dog.z < z);
});

test('double taps and native touch gestures bark without changing the game viewport', async () => {
  const ui = launch();
  await ui.enter();
  let prevented = 0;
  const gesture = {
    pointerId: 1,
    clientX: 120,
    clientY: 450,
    preventDefault() {
      prevented++;
    },
  };
  ui.emit('pointerdown', gesture);
  ui.emit('pointerup', gesture);
  ui.tick();
  ui.emit('pointerdown', { ...gesture, pointerId: 2 });
  ui.emit('pointerup', { ...gesture, pointerId: 2 });
  assert.equal(ui.audioEvents.filter((e) => e === 'bark').length, 1);
  ui.emit('dblclick', {
    preventDefault() {
      prevented++;
    },
  });
  ui.emit('touchstart', {
    preventDefault() {
      prevented++;
    },
  });
  ui.emit('touchend', {
    preventDefault() {
      prevented++;
    },
  });
  ui.emit('gesturestart', {
    preventDefault() {
      prevented++;
    },
  });
  ui.emit('gesturechange', {
    preventDefault() {
      prevented++;
    },
  });
  assert.ok(prevented >= 9, 'play surface explicitly cancels native zoom defaults');
  await ui.click('pause');
  let menuPrevented = false;
  ui.emit('gesturestart', {
    preventDefault() {
      menuPrevented = true;
    },
  });
  assert.equal(menuPrevented, false, 'menus retain native behavior');
});

test('touch Woof still works when compatibility click events are suppressed', async () => {
  const ui = launch();
  await ui.enter();
  ui.emit('touchend', { target: ui.el('bark') });
  assert.equal(ui.audioEvents.filter((e) => e === 'bark').length, 1);
});

test('Reset returns a full profile to a quiet landing screen', async () => {
  const ui = launch({
    points: 1250,
    highestLevel: 20,
    completedLevels: [0, 1, 19],
    music: false,
    kennel: { openedSlots: 1, dogs: [{ id: 'buddy', catalogId: 'buddy', training: { speed: 3 } }], lineup: ['buddy'] },
    upgrades: { speed: 3, flock: 3, drone: 3, helper: 1, bark: 3, cohesion: 3 },
  });
  await ui.enter();
  ui.completeFlock();
  await ui.enter('replay');
  await ui.click('pause');
  await ui.click('restart-game-menu');
  assert.equal(ui.document.activeElement, ui.el('cancel-reset'));
  const reset = ui.el('confirm-reset');
  reset.click();
  const showcase = ui.app.state().level;
  reset.click();
  assert.equal(ui.app.state().level, showcase, 'a repeated tap cannot reset twice');
  assert.deepEqual(JSON.parse(JSON.stringify(ui.app.state().profile)), {
    ...simulationAPI.defaultProfile(),
    music: false,
  });
  assert.deepEqual(simulationAPI.loadProfile({ getItem: (key) => ui.storage.get(key) }), {
    ...simulationAPI.defaultProfile(),
    music: false,
  });
  assert.equal(ui.app.state().mode, 'intro');
  assert.equal(ui.el('points').textContent, '0');
  assert.ok(ui.el('play-badge').classList.contains('hidden'));
  assert.ok(ui.el('controls').classList.contains('hidden'));
  assert.ok(ui.el('modal').classList.contains('hidden'));
  assert.equal(ui.document.activeElement, ui.el('play'));
  assert.match(ui.el('toast-label').textContent, /reset/i);
});

test('activating the initial reset choice keeps progress', async () => {
  const ui = launch({ points: 600, highestLevel: 9 });
  await ui.enter();
  await ui.click('pause');
  await ui.click('restart-game-menu');
  const before = ui.storage.get('flock-foundry-v1');
  // jsdom does not synthesize native Enter activation; click the initially focused choice.
  ui.document.activeElement.click();
  assert.equal(ui.app.state().mode, 'paused');
  assert.equal(ui.storage.get('flock-foundry-v1'), before);
});

test('canceling Restart Game goes back to the pause menu without erasing anything', async () => {
  for (const exit of ['cancel-reset', 'close', 'Escape']) {
    const ui = launch({ points: 600, highestLevel: 9, completedLevels: [0, 8], upgrades: { speed: 2, drone: 1 } });
    await ui.enter();
    await ui.click('pause');
    const before = JSON.stringify(ui.app.state().profile),
      level = ui.app.state().level;
    const stored = ui.storage.get('flock-foundry-v1');
    await ui.click('restart-game-menu');
    ui.tick();
    if (exit === 'Escape') ui.emit('keydown', { key: 'Escape' });
    else await ui.click(exit);
    assert.equal(JSON.stringify(ui.app.state().profile), before);
    assert.equal(ui.storage.get('flock-foundry-v1'), stored);
    assert.equal(ui.app.state().level, level);
    assert.equal(ui.app.state().mode, 'paused');
    assert.ok(ui.el('restart-game-menu'));
    await ui.click('resume');
    assert.equal(ui.app.state().mode, 'playing');
  }
});

test('Restart this meadow keeps campaign progress and money', async () => {
  const ui = launch({ points: 600, highestLevel: 9, completedLevels: [0, 8], upgrades: { drone: 1 } });
  await ui.enter();
  const before = JSON.stringify(ui.app.state().profile);
  await ui.click('pause');
  await ui.enter('restart');
  assert.equal(ui.app.state().mode, 'playing');
  assert.equal(ui.app.state().level.index, 9);
  assert.equal(JSON.stringify(ui.app.state().profile), before);
});

test('Restart Game still clears session progress when storage is unavailable', async () => {
  const ui = launch({ deniedStorage: true });
  await ui.enter();
  ui.completeFlock();
  await ui.enter('next');
  await ui.click('pause');
  await ui.click('restart-game-menu');
  await ui.click('confirm-reset');
  assert.equal(ui.app.state().profile.points, 0);
  assert.equal(ui.app.state().profile.highestLevel, 0);
  assert.equal(ui.app.state().profile.completedLevels.length, 0);
  assert.equal(ui.app.state().mode, 'intro');
  assert.deepEqual(JSON.parse(JSON.stringify(ui.app.state().profile)), simulationAPI.defaultProfile());
  assert.equal(ui.el('toast-label').textContent, 'Reset for now');
});

test('delayed Restart Game audio does not move focus out of a newly opened pause menu', async () => {
  const ui = launch({ points: 600, highestLevel: 9, deferAudioStart: true });
  await ui.enter();
  await ui.click('pause');
  await ui.click('restart-game-menu');
  const restarting = ui.click('confirm-reset');
  await ui.enter();
  await ui.click('pause');
  ui.el('resume').focus();
  ui.settleAudioStart();
  await restarting;
  assert.equal(ui.app.state().mode, 'paused');
  assert.equal(ui.document.activeElement, ui.el('resume'));
  assert.equal(ui.audioEvents.at(-1), 'gameplay-paused:true');
});

test('first delivery starts the visible timer and pause, kennel and hidden tabs freeze it', async () => {
  const ui = launch();
  await ui.enter();
  const { level, dog } = ui.app.state();
  assert.equal(ui.el('countdown-text').textContent, '');
  assert.ok(ui.el('countdown').classList.contains('hidden'));
  Object.assign(dog, { x: level.target.x, z: level.target.z });
  Object.assign(level.animals[0], { x: level.target.x, z: level.target.z, vx: 0, vz: 0 });
  ui.tick();
  assert.equal(ui.app.state().mode, 'playing');
  assert.equal(level.delivery.remaining, 30);
  assert.equal(ui.el('countdown-text').textContent, '30s');
  assert.equal(ui.el('countdown').classList.contains('hidden'), false);
  assert.equal(ui.el('saved').textContent, 1);
  assert.equal(ui.el('total').textContent, 5);
  const savedAnimal = level.animals[0],
    parked = { x: savedAnimal.x, z: savedAnimal.z };
  await ui.click('pause');
  const paused = level.delivery.remaining;
  ui.tick();
  ui.tick();
  assert.equal(level.delivery.remaining, paused);
  assert.deepEqual({ x: savedAnimal.x, z: savedAnimal.z }, parked, 'pause freezes the saved animals too');
  await ui.click('kennel-menu');
  ui.tick();
  assert.equal(level.delivery.remaining, paused);
  await ui.click('close');
  ui.tick();
  assert.equal(level.delivery.remaining, paused);
  await ui.click('resume');
  ui.tick();
  assert.ok(level.delivery.remaining < paused);
  ui.document.hidden = true;
  ui.emit('visibilitychange');
  const hidden = level.delivery.remaining;
  ui.tick();
  assert.equal(level.delivery.remaining, hidden);
});

test('partial timeout displays score, awards once, unlocks next and pays only replay improvements', async () => {
  const ui = launch();
  await ui.enter();
  const deliver = (count) => {
    const { level, dog } = ui.app.state();
    Object.assign(dog, { x: level.target.x, z: level.target.z });
    for (const animal of level.animals.slice(0, count))
      Object.assign(animal, { x: level.target.x, z: level.target.z, vx: 0, vz: 0 });
    ui.tick();
    level.delivery.remaining = 0.001;
    ui.tick();
  };
  deliver(2);
  assert.equal(ui.app.state().mode, 'complete');
  assert.equal(ui.app.state().profile.points, 32);
  assert.equal(ui.app.state().profile.highestLevel, 1);
  const results = () => ui.el('modal-card');
  assert.equal(results().querySelector('.results-delivered').getAttribute('aria-label'), '2 of 5 animals delivered');
  assert.equal(
    results().querySelector('.results-stars').getAttribute('aria-label'),
    '1 of 3 stars',
    '2 of 5 is under half',
  );
  assert.equal(results().querySelector('.results-bones').textContent, '+32');
  assert.doesNotMatch(results().textContent, /robot|Score|eyebrow/i);
  assert.ok(results().querySelector('#next'), 'a partial delivery opens the next meadow');
  const level = ui.app.state().level,
    saved = level.animals[0],
    position = { x: saved.x, z: saved.z },
    result = JSON.stringify(level.result),
    remaining = level.delivery.remaining;
  for (let i = 0; i < 180; i++) ui.tick();
  assert.ok(
    Math.hypot(saved.x - position.x, saved.z - position.z) > 0.1,
    'saved animals mill while the results screen is open',
  );
  assert.equal(JSON.stringify(level.result), result, 'roaming cannot rewrite the delivered score');
  assert.equal(level.delivery.remaining, remaining, 'the recovery timer remains frozen after completion');
  assert.equal(ui.app.state().profile.points, 32);
  await ui.click('reward-kennel');
  await ui.click('close');
  assert.equal(ui.app.state().mode, 'complete');
  await ui.enter('replay');
  deliver(1);
  assert.equal(ui.app.state().profile.points, 32);
  assert.equal(
    results().querySelector('.results-bones').textContent,
    'Best',
    'a replay that earns nothing shows the badge',
  );
  assert.doesNotMatch(results().textContent, /\+0|robot/i);
  await ui.enter('replay');
  deliver(4);
  assert.equal(ui.app.state().profile.points, 64);
  assert.equal(results().querySelector('.results-bones').textContent, '+32');
  await ui.enter('next');
  assert.equal(ui.app.state().level.index, 1);
});

test('Restart Game erases both score and earned-bolt ledgers from an in-progress countdown', async () => {
  const ui = launch();
  await ui.enter();
  ui.completeFlock();
  await ui.enter('replay');
  const { level, dog } = ui.app.state();
  Object.assign(dog, { x: level.target.x, z: level.target.z });
  Object.assign(level.animals[0], { x: level.target.x, z: level.target.z, vx: 0, vz: 0 });
  ui.tick();
  assert.equal(level.delivery.started, true);
  assert.equal(ui.app.state().profile.bestEarnedBolts[0], 80);
  await ui.click('pause');
  await ui.click('restart-game-menu');
  await ui.click('confirm-reset');
  assert.equal(Object.keys(ui.app.state().profile.bestScores).length, 0);
  assert.equal(Object.keys(ui.app.state().profile.bestEarnedBolts).length, 0);
  assert.equal(ui.app.state().level.delivery, undefined);
  assert.equal(ui.el('countdown-text').textContent, '');
  assert.ok(ui.el('countdown').classList.contains('hidden'));
});

test('production movement presses ground gate buttons without barking and restart restores panels', async () => {
  const gatedIndex = Array.from({ length: 81 }, (_, i) => 19 + i).find((i) =>
    worldAPI.createLevel(i).gates.some((g) => g.operable),
  );
  const ui = launch({ highestLevel: gatedIndex });
  await ui.enter();
  const state = ui.app.state(),
    gate = state.level.gates.find((g) => g.operable),
    pads = gatesAPI.gateButtons(gate);
  const barks = ui.audioEvents.filter((e) => e === 'bark').length;
  Object.assign(state.dog, pads[0]);
  ui.tick();
  assert.equal(gate.open, true);
  const feedback = () => [
    ui.el('toast-label').textContent,
    ui.el('toast-icon').dataset.icon,
    ui.el('toast-detail').textContent,
  ];
  assert.deepEqual(feedback(), ['Gate open', 'gate', 'Guide the flock through.']);
  ui.tick();
  assert.equal(gate.open, true, 'remaining on a pad does not toggle twice');
  Object.assign(state.dog, state.level.spawn);
  ui.tick();
  Object.assign(state.level.animals[0], { x: gate.x, z: gate.z, vx: 0, vz: 0 });
  Object.assign(state.dog, pads[1]);
  ui.tick();
  assert.equal(gate.open, true, 'an animal in the passage blocks closing');
  assert.deepEqual(feedback(), ['Gate blocked', 'alert', 'Let everyone clear the gate first.']);
  Object.assign(state.level.animals[0], state.level.spawn);
  Object.assign(state.dog, state.level.spawn);
  ui.tick();
  Object.assign(state.dog, pads[1]);
  ui.tick();
  assert.equal(gate.open, false);
  assert.deepEqual(feedback(), ['Gate closed', 'gate', 'Touch a switch to open it again.']);
  assert.equal(ui.audioEvents.filter((e) => e === 'bark').length, barks);
  await ui.click('bark');
  assert.equal(ui.audioEvents.filter((e) => e === 'bark').length, barks + 1);
  await ui.click('pause');
  await ui.enter('restart');
  assert.ok(ui.app.state().level.gates.every((g) => g.operable && !g.open && !g.buttonContact));
});

test('hidden intro and results freeze presentation weather and wetness time', async () => {
  const ui = launch();
  ui.tick();
  assert.ok(ui.app.state().renderer.lastDt > 0);
  ui.document.hidden = true;
  ui.tick();
  assert.equal(ui.app.state().renderer.lastDt, 0);
  ui.document.hidden = false;
  await ui.enter();
  ui.completeFlock();
  assert.equal(ui.app.state().mode, 'complete');
  ui.document.hidden = true;
  ui.tick();
  assert.equal(ui.app.state().renderer.lastDt, 0);
  ui.document.hidden = false;
  ui.tick();
  assert.ok(ui.app.state().renderer.lastDt > 0);
});

test('mission identifies fixed weather without requiring a wait or affecting the delivery HUD', () => {
  const ui = launch(),
    renderer = ui.app.state().renderer;
  renderer.nature = { weather: { kind: 'heavy-rain', type: 'rain' } };
  ui.tick();
  assert.equal(ui.el('weather-status').dataset.icon, 'rain-heavy');
  assert.match(ui.el('weather-status').innerHTML, /^<svg [^>]*aria-hidden="true"/);
  assert.equal(ui.el('weather-status').attrs['aria-label'], 'Heavy rain');
  assert.equal(ui.el('weather-status').attrs.title, undefined, 'the tooltip replaces the native title');
  renderer.nature.weather = { kind: 'storm', type: 'rain' };
  ui.tick();
  assert.equal(ui.el('weather-status').dataset.icon, 'storm');
  assert.equal(ui.el('weather-status').attrs['aria-label'], 'Thunderstorm');
  assert.ok(ui.el('saved'));
  assert.ok(ui.el('total'));
  assert.ok(ui.el('countdown'));
});

test('autonomous partner bark reaches audio and renderer without consuming Pip cooldown', async () => {
  const ui = launch({ highestLevel: 23, kennel: { openedSlots: 2, dogs: [{ id: 'pip', catalogId: 'pip' }] } });
  await ui.enter();
  const state = ui.app.state(),
    l = state.level;
  Object.assign(l, {
    time: 0,
    bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 },
    rivers: [],
    fenceSegments: [],
    obstacles: [],
    routes: [],
    helpers: [{ ...l.helpers[0], x: -4, z: 0 }],
    animals: [0, 1].map((id) => ({
      id,
      x: 0,
      z: id * 2,
      vx: 2,
      vz: 0,
      type: 'sheep',
      saved: false,
      nextWanderCheck: 1e9,
    })),
  });
  Object.assign(state.dog, { x: -12, z: 0 });
  ui.tick();
  assert.equal(ui.audioEvents.filter((e) => e === 'bark').length, 1);
  assert.equal(state.renderer.barks.length, 1);
  assert.ok(Number.isFinite(state.renderer.barks[0].x));
  assert.equal(ui.el('bark').disabled, false, 'Buddy does not consume Pip cooldown');
  await ui.click('bark');
  assert.equal(ui.audioEvents.filter((e) => e === 'bark').length, 2);
  assert.equal(state.renderer.barks[1], undefined, 'Pip uses its own bark origin');
  assert.deepEqual(
    ui.audioActors.filter((e) => e[0] === 'bark'),
    [
      ['bark', 'buddy'],
      ['bark', 'pip'],
    ],
  );
  await ui.click('pause');
  const count = ui.audioEvents.filter((e) => e === 'bark').length;
  ui.tick();
  assert.equal(ui.audioEvents.filter((e) => e === 'bark').length, count);
});

// The tip cue: an icon and a few words that follow what the player does, then give way.
const cue = (ui) => ({
  text: ui.el('tip-text').textContent,
  icon: ui.el('tip-icon').dataset.icon,
  shown: !ui.el('tip').classList.contains('hidden'),
});
const hold = (ui, key, seconds) => {
  ui.emit('keydown', { key });
  ui.advance(seconds);
  ui.emit('keyup', { key });
};

test('meadow 1 shows move, herd and bark cues that advance when the player does each, then go quiet', async () => {
  const ui = launch();
  await ui.enter();
  assert.deepEqual(cue(ui), { text: 'Drag to move Buddy', icon: 'drag', shown: true });
  assert.equal(ui.el('toggle-tip').classList.contains('hidden'), false, 'Help is there from the start');

  // Walking away from the flock by keyboard satisfies Move and switches the wording to the keyboard.
  ui.emit('keydown', { key: 'a' });
  ui.advance(0.5);
  ui.emit('keyup', { key: 'a' });
  assert.deepEqual(
    [cue(ui).icon, cue(ui).text],
    ['herd', 'Get behind the flock'],
    'a brush with the flock is not herding',
  );

  // Pushing the flock for a moment satisfies Herd.
  ui.emit('keydown', { key: 'd' });
  ui.advance(3);
  ui.emit('keyup', { key: 'd' });
  assert.deepEqual([cue(ui).icon, cue(ui).text], ['bark', 'Space to woof']);

  ui.emit('keydown', { key: ' ' });
  ui.tick();
  assert.equal(cue(ui).shown, false, 'barking was the last step');
  assert.ok(ui.audioEvents.includes('bark'));
});

test('without the player acting, each cue waits at least 10 seconds of play and then moves on', async () => {
  const ui = launch();
  await ui.enter();
  ui.advance(9.8);
  assert.equal(cue(ui).text, 'Drag to move Buddy');
  ui.advance(0.6);
  assert.equal(cue(ui).text, 'Get behind the flock');
  ui.advance(10.4);
  assert.equal(cue(ui).icon, 'bark');
  ui.advance(10.4);
  assert.equal(cue(ui).shown, false);
});

test('paused time does not count toward a cue, and a pause closes nothing it should not', async () => {
  const ui = launch();
  await ui.enter();
  ui.advance(6);
  await ui.click('pause');
  ui.advance(60);
  await ui.click('resume');
  ui.advance(3);
  assert.equal(cue(ui).text, 'Drag to move Buddy', 'only 9 seconds of play have passed');
  ui.advance(1.5);
  assert.equal(cue(ui).text, 'Get behind the flock');
});

test('a cue whose action was already done is skipped rather than flashed', async () => {
  const ui = launch();
  await ui.enter();
  ui.emit('keydown', { key: ' ' });
  ui.tick();
  assert.match(cue(ui).text, /to move Buddy/, 'barking early does not hide the move cue');
  ui.advance(10.4);
  assert.equal(cue(ui).text, 'Get behind the flock');
  ui.advance(10.4);
  assert.equal(cue(ui).shown, false, 'the bark cue never appeared');
});

test('the cue follows the last real play input and names the dog that is playing', async () => {
  const ui = launch({ hover: true });
  await ui.enter();
  assert.deepEqual([cue(ui).icon, cue(ui).text], ['keys', 'WASD to move Buddy'], 'a mouse and keyboard start on keys');
  ui.emit('pointerdown', { pointerId: 1, clientX: 50, clientY: 100 });
  assert.deepEqual([cue(ui).icon, cue(ui).text], ['drag', 'Drag to move Buddy']);
  ui.emit('pointerup', { pointerId: 1, clientX: 50, clientY: 100 });
  ui.emit('keydown', { key: 'Tab' });
  assert.equal(cue(ui).icon, 'drag', 'a key that does not play the game says nothing about the input');
  ui.app.state().dog.name = 'Pip';
  ui.emit('keydown', { key: 'ArrowLeft' });
  assert.deepEqual([cue(ui).icon, cue(ui).text], ['keys', 'WASD to move Pip'], 'it names the dog in play');
});

test('the dismiss button closes the cue for the rest of the meadow and Help brings the controls back', async () => {
  const ui = launch();
  await ui.enter();
  await ui.click('dismiss-tip');
  assert.equal(cue(ui).shown, false);
  ui.advance(40);
  assert.equal(cue(ui).shown, false);
  await ui.click('toggle-tip');
  assert.equal(ui.el('controls-card').classList.contains('hidden'), false);
});

test('Help opens a compact controls card with Move, Herd and Bark, without pausing play', async () => {
  const ui = launch();
  await ui.enter();
  await ui.click('toggle-tip');
  const card = ui.el('controls-card');
  assert.equal(card.classList.contains('hidden'), false);
  assert.equal(ui.el('toggle-tip').attrs['aria-expanded'], 'true');
  for (const word of ['Move', 'Herd', 'Bark']) assert.match(card.innerHTML, new RegExp(`>${word}<`));
  assert.match(card.innerHTML, /Controls\. Move: drag anywhere/, 'announced to screen readers');
  assert.equal(cue(ui).shown, false, 'the cue gives way to the card');
  assert.equal(ui.app.state().mode, 'playing');
  const time = ui.app.state().level.time ?? 0;
  ui.advance(1);
  assert.ok(ui.app.state().level.time > time, 'the game keeps running');
  ui.emit('keydown', { key: 'd' });
  assert.match(card.innerHTML, /WASD/, 'the card follows the input too');
  ui.emit('keyup', { key: 'd' });

  await ui.click('toggle-tip');
  assert.equal(card.classList.contains('hidden'), true);
  assert.equal(ui.el('toggle-tip').attrs['aria-expanded'], 'false');
  assert.equal(cue(ui).shown, true, 'the cue returns when the card closes');
});

test('Escape closes the card before it opens Pause, and the card never survives a dialog', async () => {
  const ui = launch();
  await ui.enter();
  await ui.click('toggle-tip');
  ui.emit('keydown', { key: 'Escape' });
  assert.equal(ui.el('controls-card').classList.contains('hidden'), true);
  assert.equal(ui.app.state().mode, 'playing', 'the first Escape only closed the card');
  ui.emit('keydown', { key: 'Escape' });
  assert.equal(ui.app.state().mode, 'paused');

  await ui.click('resume');
  await ui.click('toggle-tip');
  ui.app.menu();
  assert.equal(ui.el('controls-card').classList.contains('hidden'), true, 'opening Pause closes the card');
  assert.equal(ui.app.state().mode, 'paused');
});

test('a tap elsewhere closes the card without steering or barking', async () => {
  const ui = launch();
  await ui.enter();
  await ui.click('toggle-tip');
  const barks = () => ui.audioEvents.filter((event) => event === 'bark').length;
  ui.emit('pointerdown', { pointerId: 1, clientX: 300, clientY: 200 });
  assert.equal(ui.el('controls-card').classList.contains('hidden'), true);
  assert.equal(ui.app.state().pointer, null, 'the press did not start steering');
  ui.emit('pointerup', { pointerId: 1, clientX: 300, clientY: 200 });

  await ui.click('toggle-tip');
  ui.emit('pointerdown', { pointerId: 2, clientX: 700, clientY: 300, target: ui.el('bark') });
  ui.emit('touchend', { target: ui.el('bark') });
  await ui.el('bark').onclick({});
  assert.equal(ui.el('controls-card').classList.contains('hidden'), true);
  assert.equal(barks(), 0, 'the tap that closed the card did not bark');

  ui.emit('pointerdown', { pointerId: 3, clientX: 700, clientY: 300, target: ui.el('bark') });
  ui.emit('touchend', { target: ui.el('bark') });
  assert.equal(barks(), 1, 'the next tap on Woof barks as usual');
});

test('the press that closes the card leaves Pause and Help to do their own job', async () => {
  const ui = launch();
  await ui.enter();
  await ui.click('toggle-tip');
  // Pause: the press closes the card, the click pauses.
  ui.emit('pointerdown', { pointerId: 1, clientX: 700, clientY: 20, target: ui.el('pause') });
  assert.equal(ui.el('controls-card').classList.contains('hidden'), true);
  assert.equal(ui.app.state().pointer, null);
  ui.emit('pointerup', { pointerId: 1, clientX: 700, clientY: 20 });
  await ui.click('pause');
  assert.equal(ui.app.state().mode, 'paused', 'Pause paused');
  await ui.click('resume');

  // Help: a press on it is not an outside press, so the click alone closes the card and it stays closed.
  await ui.click('toggle-tip');
  ui.emit('pointerdown', { pointerId: 2, clientX: 700, clientY: 70, target: ui.el('toggle-tip') });
  assert.equal(ui.el('controls-card').classList.contains('hidden'), false, 'the press itself does not close it');
  ui.emit('pointerup', { pointerId: 2, clientX: 700, clientY: 70 });
  await ui.click('toggle-tip');
  assert.equal(ui.el('controls-card').classList.contains('hidden'), true, 'the click closed it');
  assert.equal(ui.app.state().mode, 'playing');
});

test('a mouse click on Help, the tip close button or Pause hands focus to the meadow so Space barks; the keyboard keeps its place', async () => {
  const ui = launch({ hover: true });
  await ui.enter();
  const focused = () => ui.document.activeElement;
  const mouse = (id) => ui.el(id).onclick({ detail: 1, preventDefault() {} });

  ui.el('toggle-tip').focus();
  mouse('toggle-tip');
  assert.equal(focused(), ui.el('world'), 'Help');
  ui.el('toggle-tip').focus();
  await ui.click('toggle-tip');
  assert.equal(focused(), ui.el('toggle-tip'), 'keyboard activation keeps focus on Help');
  await ui.click('toggle-tip');

  ui.el('dismiss-tip').focus();
  mouse('dismiss-tip');
  assert.equal(focused(), ui.el('world'), 'the tip close button');

  ui.el('pause').focus();
  mouse('pause');
  assert.equal(ui.app.state().mode, 'paused');
  await ui.click('resume');
  assert.equal(focused(), ui.el('world'), 'after a mouse Pause and Resume, Space barks again');
  ui.emit('keydown', { key: ' ' });
  assert.ok(ui.audioEvents.includes('bark'));

  ui.el('pause').focus();
  await ui.click('pause');
  await ui.click('resume');
  assert.equal(focused(), ui.el('pause'), 'a keyboard Pause returns focus to its button, as before');
});

test('a tap on the card itself closes it', async () => {
  const ui = launch();
  await ui.enter();
  await ui.click('toggle-tip');
  await ui.click('controls-card');
  assert.equal(ui.el('controls-card').classList.contains('hidden'), true);
});

test('a meadow that introduces a mechanic shows its cue once, and not after the meadow is completed', async () => {
  const ui = launch();
  const profile = ui.app.state().profile;
  await ui.app.begin(5);
  assert.deepEqual([cue(ui).icon, cue(ui).text], ['fork', 'Choose a trail']);
  await ui.app.begin(6);
  assert.equal(cue(ui).shown, false, 'a later meadow with trails says nothing');
  await ui.app.begin(19);
  assert.deepEqual([cue(ui).icon, cue(ui).text], ['gate', 'Touch a gate switch']);
  await ui.app.begin(20);
  assert.equal(cue(ui).shown, false);

  profile.completedLevels.push(5);
  await ui.app.begin(5);
  assert.equal(cue(ui).shown, false, 'a completed meadow stays quiet');
  assert.equal(ui.el('toggle-tip').classList.contains('hidden'), false, 'Help is still there');
});

test('the landing screen hides the cue, the card and Help', async () => {
  const ui = launch();
  await ui.enter();
  await ui.click('toggle-tip');
  ui.app.menu();
  await ui.click('quit');
  for (const id of ['tip', 'controls-card', 'toggle-tip']) assert.ok(ui.el(id).classList.contains('hidden'), id);
});

test('losing graphics with a cue or the card showing removes both for good and stops the idle scan', async () => {
  for (const openCard of [false, true]) {
    const ui = launch();
    await ui.enter();
    if (openCard) await ui.click('toggle-tip');
    else assert.equal(cue(ui).shown, true);
    ui.app.state().renderer.lose();
    assert.equal(ui.app.state().mode, 'error');
    for (const id of ['tip', 'controls-card', 'toggle-tip']) assert.ok(ui.el(id).classList.contains('hidden'), id);
    assert.equal(ui.el('controls-card').innerHTML, '', 'the card content is dropped too');
    assert.equal(ui.el('toggle-tip').attrs['aria-expanded'], 'false');
    ui.advance(30);
    assert.equal(cue(ui).shown, false, 'no cue runs behind the alert');
    const before = ui.scans.count;
    ui.app.warmTipMechanics();
    assert.equal(ui.scans.count, before, 'a scan timer that fires after the loss does nothing');
  }
});

test('the idle scan runs before a loss, so the guard above is what stops it', async () => {
  const ui = launch();
  const before = ui.scans.count;
  ui.app.warmTipMechanics();
  assert.equal(ui.scans.count, before + 1);
});

test('after a confirmed reset, meadow 1 teaches again from the fresh profile', async () => {
  const ui = launch({ points: 600, highestLevel: 3 });
  const old = ui.app.state().profile;
  old.completedLevels.push(0);
  await ui.app.begin(0);
  assert.equal(cue(ui).shown, false, 'a completed meadow 1 is quiet');
  ui.app.menu();
  await ui.click('restart-game-menu');
  await ui.click('confirm-reset');
  assert.equal(ui.app.state().mode, 'intro');
  for (const id of ['tip', 'controls-card', 'toggle-tip']) assert.ok(ui.el(id).classList.contains('hidden'), id);
  assert.notEqual(ui.app.state().profile, old, 'the profile object was replaced');
  await ui.enter();
  assert.deepEqual(cue(ui), { text: 'Drag to move Buddy', icon: 'drag', shown: true });
});

test('minimal HUD keeps only livestock count and resets it per meadow without changing rewards', async () => {
  const ui = launch();
  await ui.enter();
  assert.ok(ui.document.body.classList.contains('in-game'));
  assert.equal(ui.el('level-number').textContent, 'Level 1');
  assert.equal(ui.el('mission').attrs['aria-label'], 'Level 1 · Livestock delivery status');
  assert.equal(ui.el('saved').textContent, 0);
  assert.equal(ui.el('total').textContent, 5);
  for (const id of ['level-name', 'mission-score', 'objective', 'progress']) assert.equal(ui.el(id), null);
  ui.completeFlock();
  assert.equal(ui.el('saved').textContent, 5);
  assert.equal(ui.app.state().profile.bestScores[0], 80, 'reward scoring remains active internally');
  assert.equal(ui.el('modal-card').querySelector('.results-bones').textContent, '+80', 'results show the bones earned');
  await ui.app.begin(1);
  const { level } = ui.app.state();
  assert.equal(ui.el('level-number').textContent, 'Level 2');
  assert.equal(ui.el('saved').textContent, 0);
  assert.equal(ui.el('total').textContent, level.animals.length);
  assert.equal(ui.el('mission').attrs['aria-label'], 'Level 2 · Livestock delivery status');
});

test('toasts replace their label, explanation and icon, and plain strings retain a default icon', () => {
  const ui = launch();
  ui.app.toast('Gate blocked', 'close', 'Let everyone clear the gate first.');
  assert.equal(ui.el('toast-label').textContent, 'Gate blocked');
  assert.equal(ui.el('toast-detail').textContent, 'Let everyone clear the gate first.');
  assert.equal(ui.el('toast-icon').dataset.icon, 'close');
  const previousTimer = ui.timers.at(-1);
  ui.app.toast('Progress reset');
  assert.equal(previousTimer.cancelled, true, 'replacement cancels the old expiry');
  assert.equal(ui.timers.at(-1).cancelled, undefined, 'replacement has a fresh timer');
  assert.equal(ui.el('toast-label').textContent, 'Progress reset');
  assert.equal(ui.el('toast-detail').textContent, '');
  assert.equal(ui.el('toast-icon').dataset.icon, 'paw');
  assert.equal(ui.el('toast').classList.contains('hidden'), false);
  ui.timers.at(-1).callback();
  assert.equal(ui.el('toast').classList.contains('hidden'), true);
});

test('reduced motion leaves delivery feedback still', async () => {
  const ui = launch({ reducedMotion: true });
  let pops = 0;
  ui.el('mission').animate = () => {
    pops++;
  };
  await ui.enter();
  ui.completeFlock();
  assert.equal(pops, 0);
});

test('delivery feedback restarts for increases and cancels when a meadow starts', async () => {
  const ui = launch();
  const pops = [];
  ui.el('mission').animate = (frames, options) => {
    const pop = {
      frames,
      options,
      cancelled: false,
      cancel() {
        this.cancelled = true;
      },
    };
    pops.push(pop);
    return pop;
  };
  await ui.enter();
  assert.equal(pops.length, 0, 'entry is quiet');
  const { level } = ui.app.state();
  Object.assign(ui.app.state().dog, { x: level.target.x, z: level.target.z });
  const deliver = (animal) => {
    Object.assign(animal, { x: level.target.x, z: level.target.z, vx: 0, vz: 0 });
    ui.tick();
  };
  deliver(level.animals[0]);
  assert.equal(pops.length, 1);
  ui.tick();
  assert.equal(pops.length, 1, 'unchanged count stays quiet');
  deliver(level.animals[1]);
  assert.equal(pops.length, 2);
  assert.equal(pops[0].cancelled, true, 'rapid delivery replaces the previous pop');
  await ui.app.begin(1);
  assert.equal(pops[1].cancelled, true);
  assert.equal(pops.length, 2, 'reset does not pop');
});

test('Level number fades in while expanding, freezes on pause and fades out before replaying', async () => {
  const ui = launch();
  await ui.enter();
  const title = ui.el('level-introduction');
  assert.equal(title.classList.contains('hidden'), false);
  assert.equal(title.style.opacity, '0');
  const initialScale = Number(title.style['--level-scale']);
  ui.advance(0.3);
  assert.ok(Number(title.style.opacity) > 0 && Number(title.style.opacity) < 1);
  const incomingScale = Number(title.style['--level-scale']);
  assert.ok(incomingScale > initialScale);
  ui.advance(0.4);
  assert.equal(title.style.opacity, '1');
  ui.advance(1.5);
  const fading = Number(title.style.opacity);
  const pausedScale = Number(title.style['--level-scale']);
  assert.ok(fading > 0 && fading < 1);
  assert.ok(pausedScale > incomingScale);
  await ui.click('pause');
  assert.ok(title.classList.contains('hidden'));
  ui.advance(10);
  assert.equal(Number(title.style.opacity), fading);
  assert.equal(Number(title.style['--level-scale']), pausedScale);
  await ui.click('resume');
  assert.equal(title.classList.contains('hidden'), false);
  assert.equal(Number(title.style.opacity), fading);
  ui.advance(0.9);
  assert.ok(title.classList.contains('hidden'));
  assert.equal(title.style.opacity, '0');
  await ui.app.begin(1);
  assert.equal(ui.el('level-number').textContent, 'Level 2');
  assert.equal(title.classList.contains('hidden'), false);
  assert.equal(title.style.opacity, '0');
  assert.equal(Number(title.style['--level-scale']), initialScale);
  ui.completeFlock();
  assert.ok(title.classList.contains('hidden'), 'completion hides the overlay immediately');
  await ui.app.begin(99);
  assert.equal(title.style.opacity, '0');
  assert.equal(ui.el('level-number').textContent, 'Level 100');
  assert.equal(title.classList.contains('hidden'), false);
});

test('delivery countdown becomes urgent at ten seconds and restart clears all timer state', async () => {
  const ui = launch();
  await ui.enter();
  ui.advance(1);
  assert.ok(ui.el('countdown').classList.contains('hidden'));
  const { level, dog } = ui.app.state();
  Object.assign(dog, { x: level.target.x, z: level.target.z });
  Object.assign(level.animals[0], { x: level.target.x, z: level.target.z, vx: 0, vz: 0 });
  ui.tick();
  assert.equal(ui.el('countdown').attrs['aria-label'], '30 seconds remaining to deliver the flock');
  level.delivery.remaining = 10.1;
  ui.tick();
  assert.equal(ui.el('countdown').classList.contains('urgent'), false);
  level.delivery.remaining = 10;
  ui.tick();
  assert.equal(ui.el('countdown-text').textContent, '10s');
  assert.ok(ui.el('countdown').classList.contains('urgent'));
  await ui.click('pause');
  await ui.enter('restart');
  assert.ok(ui.el('countdown').classList.contains('hidden'));
  assert.equal(ui.el('countdown').classList.contains('urgent'), false);
  assert.equal(ui.el('countdown').classList.contains('running'), false);
  assert.equal(ui.el('countdown-text').textContent, '');
});

test('pause sound reflects and persists changes while delayed activation cannot override a later mute', async () => {
  const ui = launch({ music: false });
  await ui.enter();
  await ui.click('pause');
  assert.equal(ui.el('menu-sound').getAttribute('aria-pressed'), 'false');
  const soundTile = ui.el('menu-sound');
  soundTile.focus();
  await ui.click('menu-sound');
  assert.equal(ui.el('menu-sound'), soundTile, 'toggling does not rebuild the dialog');
  assert.equal(ui.document.activeElement, soundTile, 'and keeps focus on the tile');
  assert.equal(ui.el('menu-sound').textContent, 'Sound on');
  assert.equal(ui.el('menu-sound').getAttribute('aria-pressed'), 'true');
  assert.equal(ui.app.state().mode, 'paused');
  assert.equal(ui.audioEvents.at(-1), 'start');
  assert.equal(simulationAPI.loadProfile({ getItem: (key) => ui.storage.get(key) }).music, true);
  await ui.click('resume');
  await ui.click('pause');
  assert.match(ui.el('modal-card').innerHTML, /Sound on/);
  await ui.click('menu-sound');
  assert.equal(ui.app.state().profile.music, false);
  assert.equal(simulationAPI.loadProfile({ getItem: (key) => ui.storage.get(key) }).music, false);

  const delayed = launch({ deferAudioStart: true, music: false });
  const starting = delayed.enter();
  await delayed.click('pause');
  const enabling = delayed.click('menu-sound');
  assert.equal(delayed.el('menu-sound').textContent, 'Sound on', 'label updates before activation resolves');
  await delayed.click('resume');
  await delayed.click('pause');
  await delayed.click('menu-sound');
  delayed.settleAudioStart();
  await Promise.all([starting, enabling]);
  assert.equal(delayed.app.state().profile.music, false);
  assert.equal(delayed.el('menu-sound').textContent, 'Sound off');
  assert.equal(delayed.app.state().mode, 'paused');
  assert.equal(delayed.audioEvents.at(-1), 'muted:true');
});

test('Woof cooldown fills progressively, blocks repeated barks and resets on restart', async () => {
  const ui = launch();
  await ui.enter();
  assert.equal(ui.el('bark').style['--bark-progress'], '1');
  await ui.click('bark');
  assert.equal(ui.el('bark').disabled, true);
  assert.equal(ui.el('bark').style['--bark-progress'], '0');
  ui.emit('touchend', { target: ui.el('bark') });
  assert.equal(ui.audioEvents.filter((e) => e === 'bark').length, 1);
  ui.advance(1);
  const progress = Number(ui.el('bark').style['--bark-progress']);
  assert.ok(progress > 0.4 && progress < 0.6);
  ui.advance(1.2);
  assert.equal(ui.el('bark').disabled, false);
  assert.equal(ui.el('bark').style['--bark-progress'], '1');
  await ui.click('bark');
  await ui.click('pause');
  await ui.enter('restart');
  assert.equal(ui.el('bark').disabled, false);
  assert.equal(ui.el('bark').style['--bark-progress'], '1');
});

test('Quit discards only the current meadow, stops input and preserves the campaign', async () => {
  const ui = launch({ points: 120, highestLevel: 4, upgrades: { speed: 1 }, completedLevels: [0, 1] });
  await ui.enter();
  const oldLevel = ui.app.state().level;
  const saved = ui.storage.get('flock-foundry-v1');
  ui.emit('keydown', { key: 'ArrowRight' });
  ui.tick();
  await ui.click('bark');
  await ui.click('pause');
  await ui.click('quit');
  const state = ui.app.state();
  assert.equal(state.mode, 'intro');
  assert.notEqual(state.level, oldLevel);
  assert.equal(state.keyCount, 0);
  assert.equal(state.pointer, null);
  assert.equal(state.input.x, 0);
  assert.equal(state.profile.points, 120);
  assert.equal(state.profile.highestLevel, 4);
  assert.equal(ui.storage.get('flock-foundry-v1'), saved);
  for (const id of ['mission', 'controls', 'map-box', 'tip', 'countdown'])
    assert.ok(ui.el(id).classList.contains('hidden'), id);
  assert.ok(!ui.el('intro').classList.contains('hidden'));
  assert.equal(ui.document.activeElement, ui.el('play'));
  ui.advance(3);
  assert.equal(state.level.time ?? 0, 0);
  assert.equal(ui.audioEvents.filter((event) => event.startsWith('gameplay-paused:')).at(-1), 'gameplay-paused:true');
  await ui.enter();
  assert.equal(ui.app.state().level.index, 4);
  assert.notEqual(ui.app.state().level, oldLevel);
});

test('tier-three Woof consumes distinct gestures, freezes on pause and restores two charges', async () => {
  const ui = launch({ highestLevel: 20, kennel: { dogs: [{ id: 'pip', catalogId: 'pip', training: { bark: 3 } }] } });
  await ui.enter();
  assert.equal(ui.el('bark').dataset.charges, '2');
  ui.emit('touchend', { target: ui.el('bark') });
  await ui.click('bark');
  assert.equal(ui.audioEvents.filter((x) => x === 'bark').length, 1);
  assert.equal(ui.el('bark').dataset.charges, '1');
  assert.equal(ui.el('bark').disabled, false);
  ui.emit('keydown', { key: ' ', repeat: false });
  ui.emit('keydown', { key: ' ', repeat: true });
  assert.equal(ui.audioEvents.filter((x) => x === 'bark').length, 2);
  assert.equal(ui.el('bark').disabled, true);
  ui.advance(0.5);
  const progress = ui.el('bark').style['--bark-progress'];
  await ui.click('pause');
  ui.advance(10);
  assert.equal(ui.el('bark').style['--bark-progress'], progress);
  await ui.click('resume');
  ui.advance(1.7);
  assert.equal(ui.el('bark').disabled, false);
  assert.equal(ui.el('bark').dataset.charges, '2');
  await ui.click('pause');
  await ui.enter('restart');
  assert.equal(ui.el('bark').dataset.charges, '2');
});

test('restarting a meadow clears the first half of a pending double tap', async () => {
  const ui = launch({ highestLevel: 20, kennel: { dogs: [{ id: 'pip', catalogId: 'pip', training: { bark: 3 } }] } });
  await ui.enter();
  const tap = () => {
    ui.emit('pointerdown', { pointerId: 1, clientX: 150, clientY: 300 });
    ui.emit('pointerup', { pointerId: 1, clientX: 150, clientY: 300 });
  };
  tap();
  await ui.click('pause');
  await ui.enter('restart');
  tap();
  assert.equal(ui.audioEvents.filter((x) => x === 'bark').length, 0);
  assert.equal(ui.el('bark').dataset.charges, '2');
  tap();
  assert.equal(ui.audioEvents.filter((x) => x === 'bark').length, 1);
});

test('controller feeds current livestock only during play and resets ownership on level replacement', async () => {
  const ui = launch();
  ui.tick();
  assert.equal(ui.audioFrames.length, 0, 'intro cannot schedule animal calls');
  await ui.enter();
  const first = ui.app.state().level;
  assert.equal(ui.audioFrames.at(-1).kind, 'reset');
  assert.equal(ui.audioFrames.at(-1).level, first);
  ui.tick();
  const livestock = ui.audioFrames.find((f) => f.kind === 'livestock'),
    ambience = ui.audioFrames.find((f) => f.kind === 'ambience');
  assert.ok(livestock.dt > 0);
  assert.equal(livestock.state.level, first);
  assert.equal(livestock.state.animals, first.animals);
  assert.equal(livestock.state.listener, ui.app.state().dog);
  assert.equal(ambience.state.animals, first.animals);
  assert.equal(ambience.state.level, 1);
  await ui.click('pause');
  const frozen = ui.audioFrames.length;
  ui.advance(3);
  assert.equal(ui.audioFrames.length, frozen);
  await ui.enter('restart');
  const second = ui.app.state().level;
  assert.notEqual(first, second);
  assert.equal(ui.audioFrames.at(-1).kind, 'reset');
  assert.equal(ui.audioFrames.at(-1).level, second);
  ui.tick();
  assert.equal(ui.audioFrames.filter((f) => f.kind === 'livestock').at(-1).state.level, second);
  ui.document.hidden = true;
  ui.emit('visibilitychange');
  const hidden = ui.audioFrames.length;
  ui.advance(3);
  assert.equal(ui.audioFrames.length, hidden, 'hidden-page pause cannot feed animal clocks');
  ui.document.hidden = false;
  await ui.click('resume');
  ui.tick();
  assert.ok(ui.audioFrames.length > hidden);
});

const settleAudio = () => new Promise((resolve) => setImmediate(resolve));

test('real soundtrack keeps one transport from landing through play, overlays, results, restart and quit', async () => {
  await withAudio(async (audio, timers) => {
    const ui = launch({ audioInstance: audio });
    await settleAudio();
    assert.equal(ui.app.state().mode, 'intro');
    assert.equal(audio.gameplayPaused, true);
    assert.equal(audio.context.state, 'running');
    assert.equal(timers.size, 1, 'landing starts music when autoplay is allowed');
    const context = audio.context,
      generator = audio.musicGenerator,
      timer = audio.timer;
    const voices = [...generator.voices.keys()],
      step = audio.step,
      next = audio.nextNoteTime;
    const continuous = () => {
      assert.equal(audio.context, context);
      assert.equal(audio.musicGenerator, generator);
      assert.equal(audio.timer, timer);
      assert.equal(timers.size, 1);
      assert.equal(audio.paused, false);
      assert.equal(audio.step, step);
      assert.equal(audio.nextNoteTime, next, 'navigation never resets the next beat');
      assert.ok(
        voices.every((source) => source.stops.length === 1 && !source.disconnected),
        'navigation never releases the sounding music voices',
      );
    };
    await ui.click('wallet');
    continuous();
    await ui.click('close');
    continuous();
    await ui.click('choose-meadow');
    continuous();
    await ui.click('close');
    continuous();
    await ui.enter();
    continuous();
    assert.equal(audio.gameplayPaused, false);
    await ui.click('pause');
    continuous();
    assert.equal(audio.gameplayPaused, true);
    await ui.click('restart-game-menu');
    continuous();
    await ui.click('cancel-reset');
    continuous();
    await ui.click('kennel-menu');
    continuous();
    await ui.click('close');
    continuous();
    await ui.click('resume');
    ui.completeFlock();
    assert.equal(ui.app.state().mode, 'complete');
    continuous();
    await ui.click('reward-kennel');
    continuous();
    await ui.click('close');
    continuous();
    await ui.enter('next');
    continuous();
    ui.completeFlock();
    assert.equal(ui.app.state().mode, 'complete');
    continuous();
    await ui.enter('replay');
    continuous();
    await ui.click('pause');
    await ui.enter('restart');
    continuous();
    await ui.click('pause');
    await ui.click('quit');
    continuous();
    assert.equal(ui.app.state().mode, 'intro');
    await ui.enter();
    await ui.click('pause');
    await ui.click('restart-game-menu');
    continuous();
    await ui.click('confirm-reset');
    continuous();
    assert.equal(ui.app.state().mode, 'intro');
    context.currentTime = 0.3;
    timer.callback();
    assert.notEqual(audio.step, step, 'the same score advances while landing is visible');
    await ui.click('wallet');
    const before = audio.step;
    context.currentTime = 0.8;
    timer.callback();
    assert.notEqual(audio.step, before, 'the score also advances under a menu');
  });
});

test('landing respects saved mute and retries a rejected autoplay request from normal gestures', async () => {
  class RestrictedContext extends Context {
    async resume() {
      this.attempts = (this.attempts || 0) + 1;
      if (this.attempts === 1) throw Error('NotAllowedError');
      return super.resume();
    }
  }
  await withAudio(async (audio, timers) => {
    const ui = launch({ audioInstance: audio });
    await settleAudio();
    assert.equal(audio.context.state, 'suspended');
    assert.equal(timers.size, 0, 'rejected autoplay creates no running scheduler');
    ui.emit('pointerup');
    await settleAudio();
    assert.equal(audio.context.attempts, 2);
    assert.equal(audio.context.state, 'running');
    assert.equal(timers.size, 1);
    const timer = audio.timer;
    ui.emit('keydown', { key: 'Tab' });
    await settleAudio();
    assert.equal(audio.timer, timer);
    assert.equal(audio.context.attempts, 2, 'later gestures do not touch a running context');
  }, RestrictedContext);
  await withAudio(async (audio, timers) => {
    const ui = launch({ audioInstance: audio, music: false });
    await settleAudio();
    ui.emit('pointerdown');
    ui.emit('pointerup');
    ui.emit('keydown', { key: 'Tab' });
    await settleAudio();
    assert.equal(audio.context, null);
    assert.equal(timers.size, 0, 'saved mute blocks landing autoplay and gesture retries');
    await ui.click('sound');
    assert.equal(audio.context.state, 'running');
    assert.equal(ui.app.state().mode, 'intro');
    const timer = audio.timer;
    await ui.enter();
    assert.equal(audio.timer, timer, 'enabling sound on landing joins play without restarting');
    await ui.click('pause');
    await ui.click('menu-sound');
    assert.equal(audio.master.gain.value, 0);
    await ui.click('menu-sound');
    assert.equal(audio.master.gain.value, 0.975);
    assert.equal(audio.music.gain.value, 0.63);
    assert.equal(audio.timer, timer);
  });
});

test('background and focus suspend music independently of the paused gameplay mode', async () => {
  await withAudio(async (audio, timers) => {
    const ui = launch({ audioInstance: audio });
    await settleAudio();
    await ui.enter();
    ui.document.hidden = true;
    ui.emit('visibilitychange');
    assert.equal(ui.app.state().mode, 'paused');
    assert.equal(audio.paused, true);
    assert.equal(timers.size, 0);
    const step = audio.step;
    audio.context.currentTime = 30;
    ui.document.hidden = false;
    ui.emit('visibilitychange');
    await settleAudio();
    assert.equal(ui.app.state().mode, 'paused');
    assert.equal(audio.gameplayPaused, true);
    assert.equal(timers.size, 1);
    assert.equal(audio.step, (step + 1) % 128, 'return resumes the next score step without a catch-up burst');
    ui.windowEvents.get('blur')();
    assert.equal(timers.size, 0);
    ui.emit('visibilitychange');
    await settleAudio();
    assert.equal(timers.size, 0, 'visibility alone cannot override loss of focus');
    ui.windowEvents.get('focus')();
    await settleAudio();
    assert.equal(timers.size, 1);
    assert.equal(ui.app.state().mode, 'paused');
  });
});

test('pending landing and level activation can finish in menus but cannot override a hidden-page pause', async () => {
  await withAudio(async (audio, timers) => {
    const ui = launch({ audioInstance: audio });
    const startup = ui.enter();
    await ui.click('pause');
    for (const resolve of [...audio.context.pendingResumes].reverse()) resolve();
    await startup;
    await settleAudio();
    assert.equal(ui.app.state().mode, 'paused');
    assert.equal(audio.gameplayPaused, true);
    assert.equal(timers.size, 1);
    ui.windowEvents.get('blur')();
    ui.windowEvents.get('focus')();
    const pending = audio.context.pendingResumes.at(-1);
    ui.document.hidden = true;
    ui.emit('visibilitychange');
    pending();
    await settleAudio();
    assert.equal(audio.paused, true);
    assert.equal(timers.size, 0, 'late context resume cannot recreate a background soundtrack');
  }, DeferredContext);
});

test('touchend and click recover pending launch audio even without a browser focus event', async () => {
  for (const gesture of ['touchend', 'click'])
    await withAudio(async (audio, timers) => {
      const ui = launch({ audioInstance: audio }),
        context = audio.context;
      assert.equal(context.pendingResumes.length, 1);
      assert.equal(timers.size, 0);
      ui.windowEvents.get('blur')();
      ui.emit(gesture, { target: ui.el('intro') });
      assert.equal(context.pendingResumes.length, 2, 'visible interaction supersedes a stale blur gate synchronously');
      assert.equal(context.sources.length, 1, 'touch/click unlock is issued before its resume settles');
      context.pendingResumes[1]();
      await settleAudio();
      assert.equal(timers.size, 1);
      assert.equal(ui.app.state().mode, 'intro');
      const timer = audio.timer;
      context.pendingResumes[0]();
      await settleAudio();
      assert.equal(audio.timer, timer, 'old autoplay completion cannot replace gesture playback');
    }, DeferredContext);
});

test('touch/click retries respect saved mute and cannot activate a hidden page', async () => {
  await withAudio(async (audio, timers) => {
    const ui = launch({ audioInstance: audio, music: false });
    for (const gesture of ['touchend', 'click']) ui.emit(gesture);
    assert.equal(audio.context, null);
    assert.equal(timers.size, 0);
    await ui.click('sound');
    const timer = audio.timer;
    ui.document.hidden = true;
    ui.emit('visibilitychange');
    for (const gesture of ['touchend', 'click']) ui.emit(gesture);
    await settleAudio();
    assert.equal(timers.size, 0);
    ui.document.hidden = false;
    ui.emit('visibilitychange');
    await settleAudio();
    assert.equal(timers.size, 1);
    assert.notEqual(audio.timer, timer);
  });
});

test('foreground visibility and pageshow restore music without focus while gameplay stays paused', async () => {
  await withAudio(async (audio, timers) => {
    const ui = launch({ audioInstance: audio });
    await settleAudio();
    await ui.enter();
    ui.windowEvents.get('blur')();
    ui.document.hidden = true;
    ui.emit('visibilitychange');
    assert.equal(timers.size, 0);
    assert.equal(ui.app.state().mode, 'paused');
    audio.context.state = 'interrupted';
    ui.document.hidden = false;
    ui.emit('visibilitychange');
    await settleAudio();
    assert.equal(timers.size, 1);
    assert.equal(audio.gameplayPaused, true);
    ui.windowEvents.get('pagehide')();
    assert.equal(timers.size, 0);
    ui.windowEvents.get('pageshow')();
    await settleAudio();
    assert.equal(timers.size, 1);
    assert.equal(ui.app.state().mode, 'paused');
    const timer = audio.timer;
    ui.windowEvents.get('pageshow')();
    await settleAudio();
    assert.equal(audio.timer, timer);
  });
});

test('control settings change joystick movement and cap the live controller frame', async () => {
  const settings = structuredClone(controlsSettings);
  settings.pointer.joystickRangePixels.value = 168;
  settings.frame.maxDeltaSeconds.value = 0.01;
  const ui = launch({ settings });
  await ui.enter();
  ui.emit('pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
  ui.emit('pointermove', { pointerId: 1, clientX: 184, clientY: 100 });
  assert.ok(ui.app.state().input.x > 0 && ui.app.state().input.x < 1);
  // The thumb is a fraction of the drag range, so the stylesheet can draw it inside a ring of any size.
  assert.equal(ui.el('stick').style['--stick-x'], '0.5');
  assert.equal(ui.el('stick').style['--stick-z'], '0');
  ui.tick();
  assert.equal(ui.app.state().renderer.lastDt, 0.01);
});

test('floating joystick follows the movement touch, retains its origin, and resets on every cancellation path', async () => {
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture', 'pause', 'resize', 'hidden']) {
    const ui = launch();
    await ui.enter();
    const gesture = { pointerId: 7, clientX: 202, clientY: 440 };
    ui.emit('pointerdown', gesture);
    assert.equal(ui.el('joystick').style.left, '202px');
    assert.equal(ui.el('joystick').style.top, '440px');
    ui.emit('pointermove', { ...gesture, clientX: 286 });
    assert.equal(ui.app.state().input.x, 1);
    assert.equal(ui.el('joystick').style.left, '202px');
    ui.emit('pointerup', { ...gesture, pointerId: 8 });
    assert.equal(ui.app.state().pointer, 7, 'unrelated finger cannot end movement');
    if (end === 'pause') await ui.click('pause');
    else if (end === 'resize') ui.windowEvents.get('resize')();
    else if (end === 'hidden') {
      ui.document.hidden = true;
      ui.emit('visibilitychange');
    } else ui.emit(end, gesture);
    assert.equal(ui.app.state().pointer, null);
    assert.equal(ui.app.state().input.x, 0);
    assert.equal(ui.el('joystick').style.left, '');
    assert.equal(ui.el('joystick').style.top, '');
  }
});
test('bark readiness accent matches restored charges, expires and stays quiet across restart and pause', async () => {
  const ui = launch();
  await ui.enter();
  assert.equal(ui.el('bark').classList.contains('ready-accent'), false);
  await ui.click('bark');
  ui.advance(barkAPI.BARK_COOLDOWN + 0.1);
  assert.equal(ui.el('bark').disabled, false);
  assert.equal(ui.el('bark').classList.contains('ready-accent'), true);
  assert.equal(ui.el('bark-ready').textContent, 'Woof ready');
  ui.advance(1);
  assert.equal(ui.el('bark').classList.contains('ready-accent'), false);
  await ui.click('bark');
  await ui.click('pause');
  ui.advance(10);
  assert.equal(ui.el('bark').classList.contains('ready-accent'), false);
  await ui.enter('restart');
  assert.equal(ui.el('bark').classList.contains('ready-accent'), false);
});

test('joystick radial speed is progressive, continuous, and saturated over the outer 10 percent', async () => {
  const ui = launch();
  await ui.enter();
  const gesture = { pointerId: 1, clientX: 100, clientY: 100 };
  ui.emit('pointerdown', gesture);
  let previous = 0;
  for (const fraction of [0, 0.01, 0.1, 0.3, 0.5, 0.7, 0.85, 0.899, 0.9, 1, 2]) {
    ui.emit('pointermove', { ...gesture, clientX: 100 + 84 * fraction });
    const speed = ui.app.state().input.x;
    assert.ok(Number.isFinite(speed) && speed >= previous && speed <= 1);
    if (fraction === 0) assert.equal(speed, 0);
    else if (fraction < 0.9) assert.ok(speed > 0 && speed < fraction / 0.9);
    else assert.ok(Math.abs(speed - 1) < 1e-12);
    previous = speed;
  }
  // A half-threshold drag stays in the lower speed range in every direction.
  for (const angle of [0, Math.PI / 4, Math.PI, -Math.PI / 2]) {
    const distance = 84 * 0.9 * 0.5;
    ui.emit('pointermove', {
      ...gesture,
      clientX: 100 + distance * Math.cos(angle),
      clientY: 100 + distance * Math.sin(angle),
    });
    const input = ui.app.state().input;
    assert.ok(Math.abs(Math.hypot(input.x, input.z) - 0.5 ** 1.65) < 1e-12);
    assert.ok(Math.abs(input.x - Math.cos(angle) * 0.5 ** 1.65) < 1e-12);
    assert.ok(Math.abs(input.z - Math.sin(angle) * 0.5 ** 1.65) < 1e-12);
  }
  ui.emit('pointerup', gesture);
  assert.equal(ui.app.state().input.x, 0);
  assert.equal(ui.app.state().input.z, 0);
});

test('focus the controller moves into and out of dialogs goes through the tooltip layer, so it never opens a tooltip', async () => {
  const ui = launch();
  await ui.enter();
  const pause = ui.el('pause');
  await ui.click('pause');
  ui.document.activeElement = null; // the page has not put focus inside the dialog yet
  ui.timers.find(({ delay }) => delay === controlsSettings.feedback.modalFocusDelayMs.value).callback();
  const dialogFocus = ui.document.activeElement;
  assert.equal(dialogFocus?.id, 'close', 'the dialog took focus');
  assert.ok(ui.quietFocuses.includes(dialogFocus), 'opening focuses the dialog quietly');
  ui.quietFocuses.length = 0;
  await ui.click('resume');
  assert.ok(ui.quietFocuses.includes(pause), 'closing returns focus to the opener quietly');
});

test('an open dialog shields the page behind it, is named by its own heading and releases the page on close', async () => {
  const ui = launch();
  assert.equal(ui.accessPage.inert, undefined, 'the page is live before any dialog');
  await ui.enter();
  await ui.click('pause');
  assert.equal(ui.accessPage.inert, true);
  assert.equal(ui.accessPage.getAttribute('aria-hidden'), 'true');
  const title = ui.accessModal.getAttribute('aria-labelledby');
  assert.match(ui.el('modal-card').querySelector(`#${title}`).textContent, /Paws/);
  assert.equal(ui.accessModal.hasAttribute('aria-label'), false);
  await ui.click('resume');
  assert.equal(ui.accessPage.inert, false);
  assert.equal(ui.accessPage.hasAttribute('aria-hidden'), false);
});

test('dialogs that replace each other keep the page shielded and follow the current heading', async () => {
  const ui = launch();
  await ui.enter();
  await ui.click('pause');
  const pauseTitle = ui
    .el('modal-card')
    .querySelector(`#${ui.accessModal.getAttribute('aria-labelledby')}`).textContent;
  await ui.click('restart-game-menu');
  assert.equal(ui.accessPage.inert, true, 'still shielded while the restart dialog replaces the pause dialog');
  const restartTitle = ui
    .el('modal-card')
    .querySelector(`#${ui.accessModal.getAttribute('aria-labelledby')}`).textContent;
  assert.match(restartTitle, /Reset game/);
  assert.notEqual(restartTitle, pauseTitle);
  ui.el('cancel-reset').onclick();
  assert.equal(ui.accessPage.inert, true, 'back in the pause dialog');
  await ui.click('resume');
  assert.equal(ui.accessPage.inert, false, 'closing releases it once, back to its own prior state');
});

test('the drawn thumb is a 0 to 1 fraction of the drag range, so ring size never changes steering', async () => {
  const ui = launch();
  await ui.enter();
  const range = controlsSettings.pointer.joystickRangePixels.value;
  const gesture = { pointerId: 1, clientX: 300, clientY: 200 };
  const joystick = ui.el('joystick');
  assert.equal(joystick.classList.contains('active'), false);
  ui.emit('pointerdown', gesture);
  assert.equal(joystick.classList.contains('active'), true, 'the joystick is lit while a drag holds it');
  const speeds = [];
  for (const [fraction, drawn] of [
    [0.25, 0.25],
    [0.5, 0.5],
    [0.9, 0.9],
    [1, 1],
    [3, 1],
  ]) {
    ui.emit('pointermove', { ...gesture, clientY: 200 + range * fraction });
    assert.equal(ui.el('stick').style['--stick-x'], '0');
    assert.ok(Math.abs(Number(ui.el('stick').style['--stick-z']) - drawn) < 1e-12, `${fraction} of the range`);
    speeds.push(ui.app.state().input.z);
  }
  // The stylesheet, not the controller, knows the ring's size; the speed for a drag is the same on every phone.
  assert.ok(speeds.every((speed, i) => i === 0 || speed >= speeds[i - 1]));
  assert.ok(Math.abs(speeds[3] - 1) < 1e-12 && Math.abs(speeds[4] - 1) < 1e-12);
  ui.emit('pointerup', gesture);
  assert.equal(ui.el('stick').style['--stick-z'], '0');
  assert.equal(joystick.classList.contains('active'), false);
});

test('a touch on the status pills, weather or countdown never starts steering or moves the joystick', async () => {
  const ui = launch();
  await ui.enter();
  for (const id of ['mission', 'weather-status', 'countdown']) {
    ui.el(id).inHud = true;
    ui.emit('pointerdown', { pointerId: 3, clientX: 40, clientY: 30, target: ui.el(id) });
    assert.equal(ui.app.state().pointer, null, `${id} does not capture movement`);
    assert.ok(!ui.el('joystick').style.left, `${id} leaves the joystick resting`);
  }
  ui.emit('pointerdown', { pointerId: 4, clientX: 40, clientY: 30 });
  assert.equal(ui.app.state().pointer, 4, 'the canvas still steers');
});

test('Woof names itself for the input it has: a tooltip with the key on desktop, plain on touch', async () => {
  const touch = launch();
  assert.equal(touch.el('bark').attrs['data-tooltip'], 'Woof');
  const desktop = launch({ hover: true });
  assert.equal(desktop.el('bark').attrs['data-tooltip'], 'Woof (Space)');
  desktop.hoverInput.matches = false;
  desktop.windowEvents.get('hover-change')();
  assert.equal(desktop.el('bark').attrs['data-tooltip'], 'Woof', 'it follows a mouse being unplugged');
  const html = readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(html, /id="bark"[^>]*data-tooltip-on="hover"/, 'a held press is never a tooltip long-press');
  assert.doesNotMatch(html, /<strong>Woof/, 'the button is an icon, not a word');
});

test('Woof shows a pip per charge in step with the simulation and bounces on every bark', async () => {
  const ui = launch({ highestLevel: 20, kennel: { dogs: [{ id: 'pip', catalogId: 'pip', training: { bark: 3 } }] } });
  await ui.enter();
  const bark = ui.el('bark');
  assert.deepEqual([bark.dataset.capacity, bark.dataset.charges], ['2', '2']);
  assert.equal(bark.classes.has('bounce'), false);
  await ui.click('bark');
  assert.deepEqual([bark.dataset.capacity, bark.dataset.charges], ['2', '1']);
  assert.equal(bark.classes.has('bounce'), true);
  assert.match(bark.attrs['aria-label'], /^Woof · 1 bark ready$/, 'the live label still reports the state');
  ui.emit('keydown', { key: ' ', repeat: false });
  assert.equal(bark.dataset.charges, '0');
  assert.equal(bark.attrs['aria-label'], 'Woof recharging');
  ui.advance(barkAPI.BARK_COOLDOWN + 0.2);
  assert.deepEqual([bark.dataset.capacity, bark.dataset.charges], ['2', '2']);
  await ui.click('pause');
  await ui.enter('restart');
  assert.equal(bark.classes.has('bounce'), false, 'a restart starts without a half-played bounce');
  const single = launch();
  await single.enter();
  assert.equal(single.el('bark').dataset.capacity, '1', 'one charge shows no pips');
});

// --- The one modal shell: header, close pattern, backdrop dismissal and Escape on the landing screen ---

// A tap on the real dialog element of the jsdom page. `down` and `up` are what the finger pressed and released
// on; a plain tap on the backdrop is the default. A click follows like a browser sends it.
function tapBackdrop(ui, { down = ui.accessModal, up = ui.accessModal, click = true } = {}) {
  const { MouseEvent } = ui.accessModal.ownerDocument.defaultView;
  const fire = (target, type) =>
    target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0 }));
  fire(down, 'pointerdown');
  fire(up, 'pointerup');
  if (click) fire(ui.accessModal, 'click');
}
const header = (ui) => ui.el('modal-card').querySelector('.modal-header');

test('every dialog has the same header: a title without a final period, one close or back button, no bottom Back or Cancel', async () => {
  const ui = launch({ points: 1200, highestLevel: 2 });
  const shown = [];
  const seen = (name) => {
    const bar = header(ui);
    const card = ui.el('modal-card');
    assert.ok(bar, `${name} has the shared header`);
    assert.equal(card.querySelectorAll('#close').length, 1, `${name} has one close or back button`);
    const close = card.querySelector('#close');
    assert.ok(close.hasAttribute('data-tooltip'), `${name} close button has a tooltip`);
    assert.ok(close.getAttribute('aria-label'), `${name} close button is named`);
    const title = bar.querySelector('[data-dialog-title]').textContent;
    if (name === 'reset confirmation') assert.equal(title, 'Reset game?');
    else assert.doesNotMatch(title, /[.!?]$/, `${name} title has no final punctuation: ${title}`);
    for (const label of ['Back', 'Cancel']) {
      const bottom = [...card.querySelectorAll('.modal-body button')].filter((b) => b.textContent.trim() === label);
      assert.equal(bottom.length, 0, `${name} has no bottom ${label} button`);
    }
    shown.push(name);
  };
  await ui.click('choose-meadow');
  seen('meadows');
  ui.el('modal-card').querySelector('[data-level="0"]').click();
  seen('party');
  await ui.click('close');
  await ui.click('close');
  await ui.click('wallet');
  seen('kennel');
  await ui.click('close');
  await ui.enter();
  await ui.click('pause');
  seen('pause');
  await ui.click('restart-game-menu');
  seen('reset confirmation');
  assert.deepEqual(shown, ['meadows', 'party', 'kennel', 'pause', 'reset confirmation']);
});

test('the results dialog has the shared header and balance but no close button: the player must choose', async () => {
  const ui = launch();
  await ui.enter();
  ui.completeFlock();
  const bar = header(ui);
  assert.ok(bar);
  assert.equal(ui.el('modal-card').querySelector('#close'), null);
  assert.doesNotMatch(bar.querySelector('[data-dialog-title]').textContent, /[.!?]$/);
  assert.equal(
    bar.querySelector('[data-modal-balance] .balance-amount').textContent,
    String(ui.app.state().profile.points),
  );
});

test('the bone balance is the same pill in the kennel, party and results, and follows what is spent', async () => {
  const ui = launch({
    points: 600,
    highestLevel: 19,
    kennel: { dogs: [{ id: 'pip', catalogId: 'pip' }], lineup: ['pip'] },
  });
  const pill = () => header(ui).querySelector('[data-modal-balance]');
  const amount = () => pill().querySelector('.balance-amount').textContent;
  await ui.click('play');
  assert.equal(amount(), '600');
  ui.el('party-content').querySelector('[data-party-position="2"]').click();
  assert.equal(amount(), '0', 'opening a partner spends from the staged balance');
  assert.equal(ui.app.state().profile.points, 600, 'nothing is paid until the meadow is entered');
  await ui.click('close');

  await ui.click('wallet');
  assert.equal(amount(), '600');
  const before = ui.app.state().profile.points;
  const training = ui.el('kennel-content').querySelector('[data-kennel-train]');
  training.click();
  assert.equal(Number(amount()), ui.app.state().profile.points);
  assert.ok(ui.app.state().profile.points < before, 'training spent bones');
  await ui.click('close');

  await ui.enter();
  await ui.click('pause');
  assert.equal(pill(), null, 'pause shows the balance once, as the badge on the kennel tile');
  assert.equal(
    ui.el('kennel-menu').querySelector('.balance-amount').textContent,
    String(ui.app.state().profile.points),
  );
});

test('the landing screen has no Pause, and Escape and the FLOCK title open nothing there', async () => {
  const ui = launch();
  ui.emit('keydown', { key: 'Escape' });
  assert.equal(ui.app.state().mode, 'intro');
  assert.ok(ui.el('modal').classList.contains('hidden'));
  await ui.el('pause').onclick();
  assert.equal(ui.app.state().mode, 'intro', 'even a stray Pause press leaves the landing screen as it is');
  assert.ok(ui.el('modal').classList.contains('hidden'));
});

test('Escape still pauses a game in play and closes or goes back from every dialog', async () => {
  const ui = launch({ points: 600, highestLevel: 9 });
  await ui.enter();
  ui.emit('keydown', { key: 'Escape' });
  assert.equal(ui.app.state().mode, 'paused', 'Escape in play opens the pause menu');
  await ui.click('kennel-menu');
  ui.emit('keydown', { key: 'Escape' });
  assert.equal(ui.app.state().mode, 'paused', 'Escape in the kennel goes back to the pause menu');
  assert.ok(ui.el('kennel-menu'));
  ui.emit('keydown', { key: 'Escape' });
  assert.equal(ui.app.state().mode, 'playing', 'Escape in the pause menu resumes');
});

test('Escape does not skip the results choice', async () => {
  const ui = launch({ points: 600, highestLevel: 9 });
  await ui.enter();
  ui.completeFlock();
  const points = ui.app.state().profile.points;
  ui.emit('keydown', { key: 'Escape' });
  assert.equal(ui.app.state().mode, 'complete');
  assert.ok(ui.el('next'));
  assert.equal(ui.app.state().profile.points, points);
});

test('tapping the backdrop closes the pause menu exactly as its close button does', async () => {
  const ui = launch({ points: 600, highestLevel: 9 });
  await ui.enter();
  const level = ui.app.state().level;
  await ui.click('pause');
  assert.equal(ui.app.state().mode, 'paused');
  tapBackdrop(ui);
  assert.equal(ui.app.state().mode, 'playing');
  assert.equal(ui.app.state().level, level, 'the meadow carries on');
  assert.ok(ui.el('modal').classList.contains('hidden'));
  assert.equal(ui.app.state().pointer, null, 'the release started no steering');
});

test('the meadow selector shows all 100 meadows, real weather and best scores, focuses the current one and never starts a locked meadow', async () => {
  // Partial completion on meadow 5 (index 4: 14/17 -> floor(180 * 14 / 17) = 148) and full completions on 1 and 24.
  const ui = launch({
    version: 2,
    points: 0,
    highestLevel: 27,
    bestEarnedBolts: { 0: 80, 4: 148, 23: 655 },
  });
  await ui.click('choose-meadow');
  const card = ui.el('modal-card');
  assert.equal(ui.app.state().mode, 'meadows');
  assert.equal(card.querySelectorAll('[data-level]').length, 100, 'all 100 meadows are in one strip');
  assert.equal(card.querySelector('[data-meadow-range]'), null, 'no page range badge');
  assert.equal(card.querySelector('[data-level="27"]').getAttribute('aria-current'), 'step');
  assert.equal(ui.document.activeElement, card.querySelector('[data-level="27"]'), 'current meadow receives focus');

  // Best delivered/total scores come from bestEarnedBolts through savedFromDeliveryScore.
  assert.equal(card.querySelector('[data-level="0"] .meadow-tile-score').textContent, '5/5');
  assert.equal(card.querySelector('[data-level="4"] .meadow-tile-score').textContent, '14/17');
  assert.match(card.querySelector('[data-level="4"]').getAttribute('aria-label'), /14 of 17 delivered/);
  assert.equal(card.querySelector('[data-level="23"] .meadow-tile-score').textContent, '65/65');
  assert.equal(card.querySelector('[data-level="27"] .meadow-tile-score').textContent, '');
  assert.equal(card.querySelector('[data-level="28"] .meadow-tile-score').textContent, '');

  // Tile weather labels match weatherForLevel for completed, unlocked, current and locked meadows.
  for (const index of [0, 4, 8, 15, 23, 27, 28, 99]) {
    const expected = iconsAPI.weatherFace(
      weatherAPI.weatherForLevel({ index, seed: worldAPI.defaultLevelSeed(index) }),
    );
    assert.ok(
      card.querySelector(`[data-level="${index}"]`).getAttribute('aria-label').includes(expected.label),
      `meadow ${index + 1} label includes real weather (${expected.label})`,
    );
  }

  card.querySelector('[data-level="28"]').click();
  assert.equal(ui.app.state().mode, 'meadows', 'a locked meadow never opens the team picker');
  card.querySelector('[data-level="0"]').click();
  assert.equal(ui.app.state().mode, 'party');
  await ui.click('close');
  assert.equal(ui.app.state().mode, 'meadows');
  assert.equal(ui.document.activeElement, ui.el('modal-card').querySelector('[data-level="0"]'));
  assert.equal(ui.app.state().profile.highestLevel, 27, 'browsing does not move the campaign');
});

test('tapping the backdrop of the meadows, kennel and party dialogs does what their close or back button does', async () => {
  const ui = launch({ points: 600, highestLevel: 9 });
  await ui.click('choose-meadow');
  assert.equal(ui.app.state().mode, 'meadows');
  ui.el('modal-card').querySelector('[data-level="0"]').click();
  assert.equal(ui.app.state().mode, 'party');
  tapBackdrop(ui);
  assert.equal(ui.app.state().mode, 'meadows', 'the party picker goes back to the meadows');
  tapBackdrop(ui);
  assert.equal(ui.app.state().mode, 'intro', 'the meadows close');

  await ui.click('wallet');
  assert.equal(ui.app.state().mode, 'kennel');
  tapBackdrop(ui);
  assert.equal(ui.app.state().mode, 'intro');

  await ui.enter();
  await ui.click('pause');
  await ui.click('kennel-menu');
  tapBackdrop(ui);
  assert.equal(ui.app.state().mode, 'paused', 'a kennel opened from pause goes back to pause');
  assert.ok(ui.el('kennel-menu'));
});

test('the backdrop never dismisses the results or the restart confirmation', async () => {
  const ui = launch({ points: 600, highestLevel: 9 });
  await ui.enter();
  await ui.click('pause');
  await ui.click('restart-game-menu');
  assert.equal(ui.app.state().mode, 'reset-confirm');
  tapBackdrop(ui);
  assert.equal(ui.app.state().mode, 'reset-confirm');
  assert.equal(ui.app.state().profile.points, 600);
  await ui.click('close');
  await ui.click('resume');

  ui.completeFlock();
  tapBackdrop(ui);
  assert.equal(ui.app.state().mode, 'complete');
  assert.ok(ui.el('next'));
});

test('a drag, a selection or the tap that opened the dialog does not dismiss it', async () => {
  const ui = launch({ points: 600, highestLevel: 9 });
  await ui.enter();
  await ui.click('pause');
  const card = ui.el('modal-card');
  tapBackdrop(ui, { down: card, up: ui.accessModal });
  assert.equal(ui.app.state().mode, 'paused', 'pressed in the card, released outside');
  tapBackdrop(ui, { down: ui.accessModal, up: card });
  assert.equal(ui.app.state().mode, 'paused', 'pressed outside, released in the card');
  tapBackdrop(ui, { down: card, up: card });
  assert.equal(ui.app.state().mode, 'paused', 'a tap inside the card');
  // The press that opened the dialog finished before it existed: only a click arrives on the new backdrop.
  const { MouseEvent } = ui.accessModal.ownerDocument.defaultView;
  ui.accessModal.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  assert.equal(ui.app.state().mode, 'paused', 'a lone click on the backdrop is not a tap');
  tapBackdrop(ui, { down: ui.accessModal, up: ui.accessModal, click: false });
  assert.equal(ui.app.state().mode, 'paused', 'no click, no dismissal');
  ui.accessModal.dispatchEvent(new MouseEvent('pointercancel', { bubbles: true }));
  tapBackdrop(ui);
  assert.equal(ui.app.state().mode, 'playing', 'a whole tap still dismisses');
});

test('a dialog opened by tapping the backdrop of another does not inherit that press', async () => {
  const ui = launch({ points: 600, highestLevel: 9 });
  await ui.enter();
  await ui.click('pause');
  await ui.click('kennel-menu');
  const { MouseEvent } = ui.accessModal.ownerDocument.defaultView;
  ui.accessModal.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
  await ui.click('close'); // the dialog behind is replaced between the press and the release
  ui.accessModal.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, button: 0 }));
  ui.accessModal.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  assert.equal(ui.app.state().mode, 'paused');
});

test('the landing wallet shows the balance as the shared pill, a kennel button with a spoken balance and action', () => {
  for (const [points, text, label] of [
    [0, '0', '0 bones. Visit the kennel'],
    [1, '1', '1 bone. Visit the kennel'],
    [12345, '12,345', '12,345 bones. Visit the kennel'],
  ]) {
    const ui = launch({ points });
    assert.equal(ui.el('points').textContent, text);
    assert.equal(ui.el('wallet').attrs['aria-label'], label);
  }
});

// --- Results: stars, stat pills and the compact action bar ---

test('results show stars, pills and a compact action bar, and Escape never closes them', async () => {
  const ui = launch();
  await ui.enter();
  ui.completeFlock();
  const card = ui.el('modal-card');
  assert.equal(card.querySelector('.results-stars').getAttribute('aria-label'), '3 of 3 stars');
  assert.equal(card.querySelector('.results-delivered').textContent, '5/5');
  assert.equal(card.querySelector('.results-bones').textContent, '+80');
  assert.match(card.querySelector('.results-time').textContent, /^\d+:\d\d$/);
  assert.equal(card.querySelector('[data-modal-balance] .balance-amount').textContent, '80');
  assert.doesNotMatch(card.textContent, /robot|Score|Best \d/);
  assert.equal(card.querySelector('#close'), null, 'results need an explicit choice');
  ui.emit('keydown', { key: 'Escape' });
  assert.equal(ui.app.state().mode, 'complete');
  assert.ok(!ui.el('modal').classList.contains('hidden'));
});

test('results Home returns to the landing screen like Pause does, with the reward paid once', async () => {
  const ui = launch();
  await ui.enter();
  ui.completeFlock();
  await ui.click('reward-home');
  assert.equal(ui.app.state().mode, 'intro');
  assert.ok(ui.el('modal').classList.contains('hidden'));
  assert.ok(!ui.el('intro').classList.contains('hidden'));
  assert.equal(ui.document.activeElement, ui.el('play'), 'focus lands on Play');
  assert.equal(ui.el('play').attrs['data-tooltip'], 'Continue · Meadow 2', 'which now continues at the next meadow');
  assert.equal(ui.el('play-badge').textContent, 'Meadow 2');
  assert.equal(ui.app.state().profile.points, 80);
  assert.equal(ui.app.state().profile.completedLevels.length, 1);
});

test('results Replay and Next still open team selection for the right meadow', async () => {
  const ui = launch();
  await ui.enter();
  ui.completeFlock();
  await ui.click('replay');
  assert.equal(ui.app.state().mode, 'party');
  assert.match(ui.el('modal-card').querySelector('.modal-title').textContent, /Meadow 1 team/);
  await ui.click('close');
  await ui.click('next');
  assert.equal(ui.app.state().mode, 'party');
  assert.match(ui.el('modal-card').querySelector('.modal-title').textContent, /Meadow 2 team/);
});

test('results with nothing delivered show the paw and Retry, and no reward or Replay duplicate', async () => {
  const ui = launch();
  await ui.enter();
  ui.app.complete();
  const card = ui.el('modal-card');
  assert.equal(ui.app.state().mode, 'complete');
  assert.ok(card.querySelector('.results-paw'));
  assert.equal(card.querySelector('.results-stars'), null);
  assert.equal(card.querySelector('.results-delivered').textContent, '0/5');
  assert.equal(card.querySelector('#next').textContent, 'Retry');
  assert.equal(card.querySelector('#replay'), null);
  assert.equal(ui.app.state().profile.points, 0);
  await ui.click('next');
  assert.equal(ui.app.state().mode, 'party');
  assert.match(
    ui.el('modal-card').querySelector('.modal-title').textContent,
    /Meadow 1 team/,
    'Retry stays on the meadow',
  );
});

test('the last meadow has no Next and leads with Replay', async () => {
  const ui = launch({ highestLevel: 99 });
  await ui.app.begin(99);
  ui.completeFlock();
  const card = ui.el('modal-card');
  assert.equal(ui.app.state().level.index, 99);
  assert.equal(card.querySelector('#next'), null);
  assert.equal(card.querySelector('#replay').textContent, 'Replay');
  assert.ok(card.querySelector('#reward-kennel') && card.querySelector('#reward-home'));
});

test('the kennel dot marks a newly affordable purchase, and a replay that earns nothing shows none', async () => {
  const ui = launch();
  await ui.enter();
  ui.completeFlock();
  const kennelButton = () => ui.el('modal-card').querySelector('#reward-kennel');
  assert.ok(kennelButton().querySelector('.results-dot'), 'the first reward opens the first training');
  assert.match(kennelButton().getAttribute('aria-label'), /^80 bones\. Visit the kennel\. .*affordable/);
  // Looking in the kennel and coming back does not change what the result made affordable.
  await ui.click('reward-kennel');
  await ui.click('close');
  assert.ok(kennelButton().querySelector('.results-dot'));
  await ui.enter('replay');
  ui.completeFlock();
  assert.equal(ui.el('modal-card').querySelector('.results-bones').textContent, 'Best');
  assert.equal(kennelButton().querySelector('.results-dot'), null, 'a replay changes nothing the kennel sells');
  assert.equal(kennelButton().getAttribute('aria-label'), '80 bones. Visit the kennel');
});

test('a zero-delivery replay after a scored run shows the Best badge, and a first attempt keeps +0', async () => {
  const first = launch();
  await first.enter();
  first.app.complete();
  assert.equal(first.el('modal-card').querySelector('.results-bones').textContent, '+0');
  assert.equal(first.el('modal-card').querySelector('.results-best'), null);

  const ui = launch();
  await ui.enter();
  ui.completeFlock();
  await ui.enter('replay');
  ui.app.complete();
  assert.ok(ui.el('modal-card').querySelector('.results-paw'), 'nothing was delivered');
  assert.equal(ui.el('modal-card').querySelector('.results-bones').textContent, 'Best');
  assert.doesNotMatch(ui.el('modal-card').textContent, /\+0/);
  assert.equal(ui.app.state().profile.points, 80);
});

test('the kennel dot follows the result: adopting a dog from Results never turns it on, buying the offer turns it off', async () => {
  const rich = launch({ points: 5000, highestLevel: 60 });
  await rich.enter();
  rich.completeFlock();
  const dot = () => rich.el('modal-card').querySelector('#reward-kennel .results-dot');
  assert.equal(dot(), null, 'everything was already affordable, so this result opened nothing');
  await rich.click('reward-kennel');
  rich.el('modal-card').querySelector('[data-kennel-offer="dog-3"]').click();
  rich.el('modal-card').querySelector('.kennel-adopt').click();
  assert.ok(
    rich.app.state().profile.kennel.dogs.some((entry) => entry.catalogId === 'dog-3'),
    'adopted in the kennel',
  );
  await rich.click('close');
  assert.equal(rich.app.state().mode, 'complete');
  assert.equal(dot(), null, 'a purchase made here is not something the result made affordable');
  assert.equal(
    rich.el('reward-kennel').attrs?.['aria-label'] ?? rich.el('reward-kennel').getAttribute('aria-label'),
    `${rich.app.state().profile.points.toLocaleString()} bones. Visit the kennel`,
  );

  const ui = launch();
  await ui.enter();
  ui.completeFlock();
  assert.ok(ui.el('modal-card').querySelector('#reward-kennel .results-dot'));
  await ui.click('reward-kennel');
  ui.train('speed');
  await ui.click('close');
  assert.equal(ui.el('modal-card').querySelector('#reward-kennel .results-dot'), null, 'bought the offered training');
  assert.doesNotMatch(ui.el('reward-kennel').getAttribute('aria-label'), /affordable/);
});

for (const screen of ['landing', 'play', 'dialog']) {
  test(`main graphics loss on ${screen} stops frames and audio without saving`, async () => {
    const ui = launch({ points: 600 });
    if (screen !== 'landing') await ui.enter();
    if (screen === 'dialog') await ui.click('pause');
    const save = ui.storage.get('flock-foundry-v1');
    const view = ui.app.state().renderer;
    view.lose();
    assert.equal(ui.app.state().mode, 'error');
    assert.ok(ui.el('modal').classList.contains('hidden'));
    assert.equal(ui.document.activeElement.id, 'error-retry');
    const events = ui.audioEvents.length;
    view.lose();
    ui.tick();
    ui.tick();
    assert.equal(ui.audioEvents.length, events);
    assert.equal(ui.audioEvents.at(-1), 'pause');
    assert.equal(ui.storage.get('flock-foundry-v1'), save);
  });
}
