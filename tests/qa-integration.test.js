import { CONFIG_CONTRACTS } from '../src/config/contracts.js';
import controlsSettings from '../src/config/controls.json' with { type: 'json' };
import presentationSettings from '../src/config/presentation.json' with { type: 'json' };
import { resolveConfig } from '../src/config/resolve.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import * as simulation from '../src/simulation/simulation.js';
import * as progression from '../src/progression/progression.js';
import * as world from '../src/world/world.js';
import * as gates from '../src/simulation/gates.js';
import * as barkAPI from '../src/simulation/bark.js';
import * as landingUI from '../src/ui/landing-ui.js';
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
import { grantKennelCatalog, KENNEL_CATALOG } from '../src/progression/kennel.js';
import { mountKennel } from '../src/ui/kennel-ui.js';
import { mountMeadowParty } from '../src/ui/meadow-party.js';
import { prepareMeadowLineup } from '../src/progression/meadow-lineup.js';
import { loadDogModels } from '../src/rendering/border-collie.js';
import { animalRadius } from '../src/simulation/animal-size.js';
import { stripModuleSyntax } from './helpers/source.js';
import * as frameProfile from '../src/qa/frame-profile.js';
import * as rendererSwitch from '../src/qa/renderer-switch.js';
import * as terrainContours from '../src/qa/terrain-contours.js';

const settle = () => new Promise((resolve) => setImmediate(resolve));
function launch({ music = false } = {}) {
  const dom = new JSDOM(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), {
      url: 'https://example.test/Flock/dev2/',
    }),
    document = dom.window.document;
  dom.window.matchMedia = () => ({ matches: false, addEventListener() {} });
  const initial = JSON.stringify({
      version: 1,
      points: 315,
      highestLevel: 7,
      completedLevels: [0, 1],
      upgrades: { speed: 1 },
      music,
    }),
    saved = new Map([['flock-foundry-v1', initial]]);
  const storage = { getItem: (key) => saved.get(key), setItem: (key, value) => saved.set(key, value) };
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  let now = 1000;
  const muteEvents = [];
  class MeadowRenderer {
    updateAnimalBatches() {}
    setLevel() {}
    update() {}
    drawMap() {}
    bark() {}
    celebrate() {}
  }
  class FarmAudio {
    async start() {}
    pause() {}
    setGameplayPaused() {}
    resume() {}
    play() {}
    setMuted(value) {
      muteEvents.push(value);
    }
  }
  const context = vm.createContext({
    settings: controlsSettings,
    presentationSettings,
    resolveConfig,
    CONFIG_CONTRACTS,
    animalRadius,
    mountKennel,
    mountMeadowParty,
    grantKennelCatalog,
    prepareMeadowLineup,
    loadDogModels,
    ...simulation,
    ...profileAPI,
    ...progression,
    ...world,
    ...gates,
    ...barkAPI,
    ...frameProfile,
    ...rendererSwitch,
    ...terrainContours,
    ...landingUI,
    ...iconsAPI,
    ...tooltipAPI,
    ...modalAccessAPI,
    ...errorDialogAPI,
    ...modalShellAPI,
    ...pauseMenuAPI,
    ...resultsAPI,
    ...mechanicsAPI,
    ...tipGuideAPI,
    ...tipsAPI,
    document,
    window: dom.window,
    navigator: dom.window.navigator,
    MeadowRenderer,
    FarmAudio,
    __FLOCK_QA__: true,
    localStorage: storage,
    performance: { now: () => now },
    requestAnimationFrame() {},
    setTimeout: () => 1,
    clearTimeout() {},
    Blob: dom.window.Blob,
    URL: dom.window.URL,
    console,
  });
  const qa = stripModuleSyntax(readFileSync(new URL('../src/qa/qa.js', import.meta.url), 'utf8'));
  vm.runInContext(qa, context);
  const main = stripModuleSyntax(readFileSync(new URL('../src/app/main.js', import.meta.url), 'utf8')).replace(
    /import\s*\(\s*(['"])\.\.\/qa\/qa\.js\1\s*\)/g,
    'Promise.resolve({installQA})',
  );
  vm.runInContext(
    main +
      '\nrenderer=new MeadowRenderer();setupShowcase();updateWallet();void activateMusic();void initializeDevelopmentQA();\nglobalThis.app={frame,state:()=>({mode,level,dog,profile,elapsed,qaSession,renderer})};',
    context,
  );
  return {
    dom,
    document,
    saved,
    initial,
    muteEvents,
    app: context.app,
    tick: () => {
      now += 16;
      context.app.frame(now);
    },
    close() {
      if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
      else delete globalThis.localStorage;
      dom.window.close();
    },
  };
}
function submit(ui, id, submitter) {
  const event = new ui.dom.window.Event('submit', { bubbles: true, cancelable: true });
  if (submitter) Object.defineProperty(event, 'submitter', { value: submitter });
  ui.document.getElementById(id).dispatchEvent(event);
}

test('QA unlocks each missing kennel dog only in the paused test profile', async () => {
  const ui = launch();
  try {
    await settle();
    const click = (id) => ui.document.getElementById(id).click();
    const campaign = structuredClone(ui.app.state().profile);
    click('qa-unlock-kennel');
    assert.deepEqual(ui.app.state().profile, campaign);

    click('qa-toggle');
    await settle();
    const { profile } = ui.app.state();
    click('qa-unlock-kennel');
    await settle();
    const catalogIds = () => profile.kennel.dogs.map((dog) => dog.catalogId);
    assert.deepEqual(new Set(catalogIds()), new Set(KENNEL_CATALOG.map((entry) => entry.id)));
    const roster = structuredClone(profile.kennel.dogs);
    assert.equal(roster.length, KENNEL_CATALOG.length);
    assert.equal(profile.points, 0);
    assert.equal(profile.kennel.openedSlots, 1);
    assert.deepEqual(profile.kennel.lineup, ['buddy', null, null]);

    click('qa-unlock-kennel');
    await settle();
    assert.deepEqual(profile.kennel.dogs, roster);
    ui.document.getElementById('qa-level').value = '2';
    submit(ui, 'qa-jump');
    await settle();
    assert.equal(ui.app.state().level.index, 1);
    click('qa-close');
    click('wallet');
    assert.equal(ui.document.querySelectorAll('[data-kennel-dog]').length, KENNEL_CATALOG.length);
    click('close');

    click('qa-toggle');
    await settle();
    click('qa-reset');
    await settle();
    assert.deepEqual(
      ui.app.state().profile.kennel.dogs.map((dog) => dog.catalogId),
      ['buddy'],
    );
    assert.equal(ui.saved.get('flock-foundry-v1'), ui.initial);
  } finally {
    ui.close();
  }
});

test('QA kennel and party use the tested meadow and test wallet without charging the campaign', async () => {
  const ui = launch();
  try {
    const doc = ui.document;
    const click = (id) => doc.getElementById(id).click();
    const jump = async (number) => {
      click('qa-toggle');
      await settle();
      doc.getElementById('qa-level').value = String(number);
      submit(ui, 'qa-jump');
      await settle();
      click('qa-close');
    };
    const restartParty = () => {
      click('pause');
      click('restart');
      return doc.querySelector('[data-party-position="2"]');
    };
    await settle();
    click('qa-toggle');
    await settle();
    doc.getElementById('qa-amount').value = '680';
    submit(ui, 'qa-bolts');
    await settle();
    click('qa-close');
    await jump(20);
    const buddy = restartParty();
    assert.equal(buddy.disabled, false);
    buddy.click();
    doc.querySelector('.party-actions .primary').click();
    assert.equal(ui.app.state().level.dog.id, 'buddy');
    assert.deepEqual(ui.app.state().level.helpers, []);
    assert.equal(ui.app.state().profile.points, 80);
    click('wallet');
    doc.querySelector('[data-kennel-train="speed"]').click();
    assert.equal(ui.app.state().profile.kennel.dogs[0].training.speed, 1);
    assert.equal(ui.app.state().profile.points, 0);
    click('close');
    Object.assign(ui.app.state().profile, { highestLevel: 99, completedLevels: [98], points: 10000 });
    await jump(1);
    click('wallet');
    assert.equal(doc.querySelector('[data-kennel-train="speed"]').getAttribute('aria-disabled'), 'true');
    click('close');
    restartParty();
    const third = doc.querySelector('[data-party-position="3"]');
    assert.equal(third.getAttribute('aria-disabled'), 'true');
    assert.equal(third.querySelector('.party-lock-badge').textContent, '40');
    assert.match(third.getAttribute('aria-label'), /locked until Meadow 40/i);

    // The Kennel shortcut uses the same test wallet and returns to the same meadow's picker.
    const title = () => doc.querySelector('.modal-title').textContent;
    const meadowTitle = title();
    const testWallet = ui.app.state().profile.points;
    click('party-kennel');
    assert.equal(ui.app.state().mode, 'kennel');
    assert.equal(doc.querySelector('[data-modal-balance] .balance-amount').textContent, testWallet.toLocaleString());
    click('close');
    assert.equal(ui.app.state().mode, 'party');
    assert.equal(title(), meadowTitle);
    assert.equal(doc.querySelector('[data-modal-balance] .balance-amount').textContent, testWallet.toLocaleString());
    assert.equal(ui.app.state().profile.points, testWallet);
    assert.equal(ui.saved.get('flock-foundry-v1'), ui.initial);
  } finally {
    ui.close();
  }
});

test('production controller and QA editor freeze timed delivery and protect the normal save', async () => {
  const ui = launch();
  try {
    await settle();
    ui.document.getElementById('play').click();
    ui.document.querySelector('.party-actions .primary').click();
    const campaignSave = ui.saved.get('flock-foundry-v1');
    await settle();
    assert.equal(ui.app.state().level.index, 7);
    ui.document.getElementById('qa-toggle').click();
    await settle();
    assert.equal(ui.app.state().mode, 'qa');
    assert.equal(
      ui.document.activeElement,
      ui.document.getElementById('qa-panel'),
      'opening QA focuses the dialog, not a control',
    );
    assert.notEqual(ui.document.activeElement, ui.document.getElementById('qa-level'));
    assert.equal(ui.app.state().qaSession, true);
    assert.equal(ui.app.state().level.index, 0);
    assert.equal(ui.app.state().profile.points, 0);
    assert.equal(
      ui.document.getElementById('qa-move').hidden,
      true,
      'animal selection and coordinate positioning are temporarily hidden',
    );
    assert.equal(
      ui.document.getElementById('qa-animal').closest('[hidden]') !== null,
      true,
      'hidden positioning controls are outside the focus trap',
    );
    ui.document.getElementById('qa-toggle').click();
    assert.equal(ui.app.state().mode, 'qa');
    assert.equal(
      ui.document.getElementById('qa-panel').hidden,
      false,
      'repeated QA trigger click keeps the QA panel open',
    );
    const state = ui.app.state();
    state.level.delivery = { started: true, duration: 30, remaining: 12 };
    const time = state.level.time || 0,
      elapsed = state.elapsed;
    for (let i = 0; i < 100; i++) ui.tick();
    assert.equal(state.level.delivery.remaining, 12);
    assert.equal(state.level.time || 0, time);
    assert.equal(ui.app.state().elapsed, elapsed);
    ui.document.getElementById('qa-amount').value = '500';
    submit(ui, 'qa-bolts');
    await settle();
    assert.equal(ui.app.state().profile.points, 500);
    assert.equal(ui.saved.get('flock-foundry-v1'), campaignSave);
    ui.document.getElementById('qa-close').click();
    assert.equal(ui.app.state().mode, 'playing');
    assert.equal(
      ui.document.getElementById('modal').classList.contains('hidden'),
      true,
      'closing QA does not open the level menu',
    );
    Object.assign(state.dog, { x: state.level.target.x, z: state.level.target.z });
    for (const a of state.level.animals)
      Object.assign(a, { x: state.level.target.x, z: state.level.target.z, vx: 0, vz: 0 });
    ui.tick();
    assert.equal(ui.app.state().mode, 'complete');
    assert.ok(ui.app.state().profile.points > 500);
    assert.equal(
      ui.saved.get('flock-foundry-v1'),
      campaignSave,
      'QA completion cannot persist rewards over the real profile',
    );
    const earned = ui.app.state().profile.points,
      completed = ui.app.state().level,
      result = JSON.stringify(completed.result),
      savedStart = completed.animals.map((a) => ({ x: a.x, z: a.z }));
    Object.defineProperty(ui.document, 'hidden', { configurable: true, value: false });
    for (let i = 0; i < 120; i++) ui.tick();
    assert.ok(
      completed.animals.some((a, i) => Math.hypot(a.x - savedStart[i].x, a.z - savedStart[i].z) > 0.1),
      'visible QA results still animate delivered animals',
    );
    assert.equal(JSON.stringify(completed.result), result, 'QA roaming leaves the displayed score intact');
    assert.equal(ui.app.state().profile.points, earned, 'QA roaming does not issue another reward');
    ui.document.getElementById('qa-toggle').click();
    await settle();
    assert.equal(ui.app.state().mode, 'qa');
    ui.document.getElementById('qa-close').click();
    assert.equal(ui.app.state().mode, 'complete');
    assert.ok(!ui.document.getElementById('modal').classList.contains('hidden'));
    assert.ok(ui.document.getElementById('next'));
    assert.equal(ui.app.state().profile.points, earned, 'Restoring results must not award again');
  } finally {
    ui.close();
  }
});

test('QA public-level jump remains paused through controller startup and cannot bypass into background play', async () => {
  const ui = launch();
  try {
    await settle();
    ui.document.getElementById('qa-toggle').click();
    await settle();
    ui.document.getElementById('qa-level').value = '100';
    submit(ui, 'qa-jump');
    assert.equal(ui.app.state().mode, 'qa');
    await settle();
    assert.equal(ui.app.state().level.index, 99);
    assert.equal(ui.app.state().mode, 'qa');
    ui.document.dispatchEvent(
      new ui.dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    assert.equal(ui.app.state().mode, 'playing');
    assert.equal(
      ui.document.getElementById('modal').classList.contains('hidden'),
      true,
      'Escape closes QA without leaking to the level menu',
    );
    ui.document.getElementById('qa-toggle').click();
    await settle();
    assert.equal(ui.app.state().mode, 'qa');
    ui.document.getElementById('qa-resume').click();
    assert.equal(ui.app.state().mode, 'playing');
    assert.equal(ui.saved.get('flock-foundry-v1'), ui.initial);
  } finally {
    ui.close();
  }
});

test('quitting QA restores campaign continuation and sound without saving test settings', async () => {
  for (const music of [false, true]) {
    const ui = launch({ music });
    try {
      await settle();
      const doc = ui.document;
      doc.getElementById('qa-toggle').click();
      await settle();
      doc.getElementById('qa-close').click();
      doc.getElementById('pause').click();
      if (music) doc.getElementById('menu-sound').click();
      doc.getElementById('quit').click();
      assert.equal(ui.app.state().qaSession, false);
      assert.equal(ui.app.state().profile.music, music);
      assert.equal(ui.muteEvents.at(-1), !music);
      assert.equal(doc.getElementById('play').dataset.tooltip, 'Continue · Meadow 8');
      assert.equal(doc.getElementById('play-badge').textContent, 'Meadow 8');
      assert.ok(doc.querySelector('#play .play-icon svg'), 'the Play icon survives every wallet update');
      assert.equal(ui.saved.get('flock-foundry-v1'), ui.initial);
    } finally {
      ui.close();
    }
  }
});

test('development QA attaches its tint wrapper to the initialized renderer', async () => {
  const ui = launch();
  try {
    await settle();
    const renderer = ui.app.state().renderer;
    assert.notEqual(renderer.updateAnimalBatches, Object.getPrototypeOf(renderer).updateAnimalBatches);
  } finally {
    ui.close();
  }
});

test('Reset game in QA leaves the campaign save untouched', async () => {
  const ui = launch();
  try {
    await settle();
    const click = (id) => ui.document.getElementById(id).click();
    click('qa-toggle');
    await settle();
    click('qa-close');
    click('pause');
    click('restart-game-menu');
    click('confirm-reset');
    assert.equal(ui.app.state().mode, 'intro');
    assert.equal(ui.saved.get('flock-foundry-v1'), ui.initial);
    assert.equal(ui.app.state().profile.points, 0);
  } finally {
    ui.close();
  }
});
