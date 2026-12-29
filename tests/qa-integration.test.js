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
import * as deliveryAPI from '../src/simulation/delivery.js';
import * as weatherAPI from '../src/rendering/weather/weather.js';
import * as landingUI from '../src/ui/landing-ui.js';
import * as iconsAPI from '../src/ui/icons.js';
import * as tooltipAPI from '../src/ui/tooltip.js';
import * as errorDialogAPI from '../src/ui/error-dialog.js';
import * as modalAccessAPI from '../src/ui/modal-accessibility.js';
import * as modalShellAPI from '../src/ui/modal-shell.js';
import * as meadowSelectAPI from '../src/ui/meadow-select.js';
import * as pauseMenuAPI from '../src/ui/pause-menu.js';
import * as resultsAPI from '../src/ui/results.js';
import * as mechanicsAPI from '../src/progression/mechanics.js';
import * as tipGuideAPI from '../src/ui/tip-guide.js';
import * as tipsAPI from '../src/ui/tips.js';
import * as profileAPI from '../src/progression/profile.js';
import { grantKennelCatalog, KENNEL_CATALOG } from '../src/progression/kennel.js';
import { mountKennel } from '../src/ui/kennel-ui.js';
import { mountMeadowParty } from '../src/ui/meadow-party.js';
import { mountDogPreview } from '../src/rendering/dog-preview.js';
import { prepareMeadowLineup } from '../src/progression/meadow-lineup.js';
import { loadDogModels } from '../src/rendering/border-collie.js';
import { animalRadius } from '../src/simulation/animal-size.js';
import { stripModuleSyntax } from './helpers/source.js';
import * as frameProfile from '../src/qa/frame-profile.js';
import * as rendererSwitch from '../src/qa/renderer-switch.js';
import * as terrainContours from '../src/qa/terrain-contours.js';

const settle = () => new Promise((resolve) => setImmediate(resolve));
function launch({ music = false, failSave = false } = {}) {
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
  const storage = {
    getItem: (key) => saved.get(key),
    setItem: (key, value) => {
      if (failSave) throw new Error('SecurityError: storage denied');
      saved.set(key, value);
    },
  };
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  let now = 1000;
  const muteEvents = [];
  class MeadowRenderer {
    updateAnimalBatches() {}
    setLevel() {}
    update(...args) {
      this.updates.push(args);
    }
    updates = [];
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
    mountDogPreview,
    grantKennelCatalog,
    prepareMeadowLineup,
    loadDogModels,
    ...simulation,
    ...profileAPI,
    ...progression,
    ...world,
    ...gates,
    ...barkAPI,
    ...deliveryAPI,
    ...weatherAPI,
    ...frameProfile,
    ...rendererSwitch,
    ...terrainContours,
    ...landingUI,
    ...meadowSelectAPI,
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
    click('qa-unlock-kennel');
    await settle();
    const { profile } = ui.app.state();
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
    assert.equal(ui.app.state().qaSession, false);
    assert.equal(ui.app.state().level.index, 7);
    assert.equal(ui.app.state().profile.points, 315);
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
      doc.getElementById('qa-level').value = '1';
      submit(ui, 'qa-jump');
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

test('opening QA on the landing screen stays on landing without starting a meadow or test session', async () => {
  const ui = launch({ music: true });
  try {
    await settle();
    const doc = ui.document;
    const click = (id) => doc.getElementById(id).click();
    const before = structuredClone(ui.app.state().profile);

    click('qa-toggle');
    await settle();
    assert.equal(ui.app.state().mode, 'qa');
    assert.equal(ui.app.state().qaSession, false, 'opening QA on landing must not start a test session yet');
    assert.deepEqual(ui.app.state().profile, before, 'normal profile is untouched');
    assert.equal(doc.getElementById('intro').classList.contains('hidden'), false, 'landing screen stays visible');
    assert.equal(doc.getElementById('controls').classList.contains('hidden'), true, 'gameplay controls stay hidden');
    assert.equal(doc.getElementById('qa-export').disabled, true, 'meadow export is disabled on landing');
    assert.equal(doc.getElementById('qa-export').hidden, true, 'meadow export is hidden on landing');

    for (const closer of ['qa-close', 'qa-resume']) {
      if (ui.app.state().mode !== 'qa') {
        click('qa-toggle');
        await settle();
      }
      click(closer);
      assert.equal(ui.app.state().mode, 'intro', `${closer} returns to landing`);
      assert.equal(ui.app.state().qaSession, false);
      assert.equal(doc.getElementById('intro').classList.contains('hidden'), false);
      assert.equal(doc.getElementById('controls').classList.contains('hidden'), true);
      assert.equal(doc.getElementById('mission').classList.contains('hidden'), true);
      assert.equal(ui.saved.get('flock-foundry-v1'), ui.initial);
    }
  } finally {
    ui.close();
  }
});

test('opening QA over a landing dialog closes cleanly to a working landing screen', async () => {
  for (const opener of ['wallet', 'choose-meadow']) {
    const ui = launch({ music: true });
    try {
      await settle();
      const doc = ui.document;
      const click = (id) => doc.getElementById(id).click();
      click(opener);
      assert.notEqual(ui.app.state().mode, 'intro');
      click('qa-toggle');
      await settle();
      assert.equal(ui.app.state().mode, 'qa');
      assert.equal(ui.app.state().qaSession, false);
      click('qa-close');
      assert.equal(ui.app.state().mode, 'intro', `${opener}: closing QA lands on intro`);
      assert.equal(doc.getElementById('modal').classList.contains('hidden'), true);
      assert.equal(doc.getElementById('intro').classList.contains('hidden'), false);
      assert.equal(doc.getElementById('intro').inert, false, 'landing UI is interactive again');
      assert.equal(doc.getElementById('controls').classList.contains('hidden'), true);
      // Confirm landing buttons still work after returning.
      click('wallet');
      assert.equal(ui.app.state().mode, 'kennel');
      click('close');
      assert.equal(ui.app.state().mode, 'intro');
    } finally {
      ui.close();
    }
  }
});

test('QA actions on the landing screen start the isolated test session without entering a meadow', async () => {
  const ui = launch();
  try {
    await settle();
    const doc = ui.document;
    const click = (id) => doc.getElementById(id).click();

    click('qa-toggle');
    await settle();
    doc.getElementById('qa-amount').value = '450';
    submit(ui, 'qa-bolts');
    await settle();
    assert.equal(ui.app.state().qaSession, true);
    assert.equal(ui.app.state().profile.points, 450);
    assert.equal(doc.getElementById('points').textContent, '450', 'landing wallet shows the test balance');
    assert.equal(ui.saved.get('flock-foundry-v1'), ui.initial, 'normal save is untouched');

    click('qa-close');
    assert.equal(ui.app.state().mode, 'intro', 'adding bones stays on the landing screen');
    assert.equal(doc.getElementById('controls').classList.contains('hidden'), true);
    assert.equal(doc.getElementById('points').textContent, '450');

    // Resetting test session on landing resets the test profile and stays on landing.
    click('qa-toggle');
    await settle();
    click('qa-reset');
    await settle();
    assert.equal(ui.app.state().qaSession, true);
    assert.equal(ui.app.state().profile.points, 0);
    assert.equal(doc.getElementById('points').textContent, '0');
    assert.equal(ui.saved.get('flock-foundry-v1'), ui.initial);
    click('qa-close');
    assert.equal(ui.app.state().mode, 'intro');
  } finally {
    ui.close();
  }
});

test('starting or resetting a QA test session inherits the current muted sound setting on landing and in a meadow', async () => {
  const ui = launch({ music: false });
  try {
    await settle();
    const doc = ui.document;
    const click = (id) => doc.getElementById(id).click();
    assert.equal(doc.getElementById('sound').getAttribute('aria-pressed'), 'false');
    assert.equal(ui.muteEvents.at(-1), true);

    // On landing: adding bones starts a test session without changing mute or #sound.
    click('qa-toggle');
    await settle();
    doc.getElementById('qa-amount').value = '200';
    submit(ui, 'qa-bolts');
    await settle();
    assert.equal(ui.app.state().qaSession, true);
    assert.equal(ui.app.state().profile.music, false);
    assert.equal(doc.getElementById('sound').getAttribute('aria-pressed'), 'false');
    assert.equal(ui.muteEvents.at(-1), true);

    // Resetting test session on landing keeps music: false.
    click('qa-reset');
    await settle();
    assert.equal(ui.app.state().profile.music, false);
    assert.equal(doc.getElementById('sound').getAttribute('aria-pressed'), 'false');
    assert.equal(ui.muteEvents.at(-1), true);
    click('qa-close');
    assert.equal(ui.app.state().mode, 'intro');
    assert.equal(doc.getElementById('sound').getAttribute('aria-pressed'), 'false');
    assert.equal(ui.muteEvents.at(-1), true);
  } finally {
    ui.close();
  }

  // In a meadow: opening QA and resetting the test session both keep music: false.
  const inPlay = launch({ music: false });
  try {
    await settle();
    const doc = inPlay.document;
    const click = (id) => doc.getElementById(id).click();
    click('play');
    doc.querySelector('.party-actions .primary').click();
    await settle();
    assert.equal(inPlay.app.state().mode, 'playing');
    assert.equal(inPlay.muteEvents.at(-1), true);

    click('qa-toggle');
    await settle();
    assert.equal(inPlay.app.state().qaSession, false);
    assert.equal(inPlay.app.state().profile.music, false);
    assert.equal(doc.getElementById('sound').getAttribute('aria-pressed'), 'false');
    assert.equal(inPlay.muteEvents.at(-1), true);

    click('qa-reset');
    await settle();
    assert.equal(inPlay.app.state().profile.music, false);
    assert.equal(doc.getElementById('sound').getAttribute('aria-pressed'), 'false');
    assert.equal(inPlay.muteEvents.at(-1), true);
    click('qa-close');
    assert.equal(inPlay.app.state().mode, 'playing');
    assert.equal(inPlay.muteEvents.at(-1), true);
  } finally {
    inPlay.close();
  }
});

test('QA Reset game erases the normal saved game after a second press, keeping sound and updating landing', async () => {
  const ui = launch({ music: false });
  try {
    await settle();
    const doc = ui.document;
    const click = (id) => doc.getElementById(id).click();
    assert.equal(doc.getElementById('play-badge').textContent, 'Meadow 8');
    assert.equal(doc.getElementById('points').textContent, '315');

    click('qa-toggle');
    await settle();
    // First press arms only; normal save is untouched.
    click('qa-reset-game');
    assert.equal(ui.saved.get('flock-foundry-v1'), ui.initial);
    assert.equal(ui.app.state().profile.points, 315);

    // Second press erases and saves while keeping music: false.
    click('qa-reset-game');
    await settle();
    const savedProfile = profileAPI.loadProfile({ getItem: (key) => ui.saved.get(key) });
    assert.deepEqual(savedProfile, { ...simulation.defaultProfile(), music: false });
    assert.deepEqual(JSON.parse(JSON.stringify(ui.app.state().profile)), {
      ...simulation.defaultProfile(),
      music: false,
    });
    assert.equal(doc.getElementById('points').textContent, '0');
    assert.equal(doc.getElementById('play-badge').classList.contains('hidden'), true);
    assert.equal(doc.getElementById('sound').getAttribute('aria-pressed'), 'false');
    assert.match(doc.getElementById('qa-status').textContent, /Normal saved game erased/);

    click('qa-close');
    assert.equal(ui.app.state().mode, 'intro');
    click('choose-meadow');
    assert.equal(doc.querySelector('[data-level="0"]').getAttribute('aria-current'), 'step');
    assert.equal(doc.querySelector('[data-level="1"]').getAttribute('aria-disabled'), 'true');
  } finally {
    ui.close();
  }
});

test('QA Reset game erases the normal saved game even while a test session is active, and reports storage failure', async () => {
  const ui = launch({ music: false });
  try {
    await settle();
    const doc = ui.document;
    const click = (id) => doc.getElementById(id).click();

    // Enter a test meadow with test bones and flip sound on inside the test session.
    click('qa-toggle');
    await settle();
    doc.getElementById('qa-amount').value = '500';
    submit(ui, 'qa-bolts');
    await settle();
    doc.getElementById('qa-level').value = '2';
    submit(ui, 'qa-jump');
    await settle();
    assert.equal(ui.app.state().qaSession, true);
    click('qa-close');
    click('pause');
    click('menu-sound');
    assert.equal(ui.app.state().profile.music, true, 'test session toggled sound on');

    // Reset normal saved game while in the test session: preserves normal campaign music (false).
    click('qa-toggle');
    await settle();
    click('qa-reset-game');
    click('qa-reset-game');
    await settle();
    const savedProfile = profileAPI.loadProfile({ getItem: (key) => ui.saved.get(key) });
    assert.deepEqual(savedProfile, { ...simulation.defaultProfile(), music: false });
    assert.equal(ui.app.state().profile.points, 500, 'active test session stays intact');

    // Going Home restores the freshly reset normal profile with music: false.
    click('qa-close');
    click('pause');
    click('quit');
    assert.equal(ui.app.state().qaSession, false);
    assert.equal(ui.app.state().profile.points, 0);
    assert.equal(ui.app.state().profile.highestLevel, 0);
    assert.equal(ui.app.state().profile.music, false);
    assert.equal(ui.muteEvents.at(-1), true);
  } finally {
    ui.close();
  }

  // Storage failure is reported in the QA status line while keeping music: false.
  const denied = launch({ music: false, failSave: true });
  try {
    await settle();
    const doc = denied.document;
    doc.getElementById('qa-toggle').click();
    await settle();
    doc.getElementById('qa-reset-game').click();
    doc.getElementById('qa-reset-game').click();
    await settle();
    assert.equal(denied.app.state().profile.points, 0);
    assert.equal(denied.app.state().profile.music, false);
    assert.match(doc.getElementById('qa-status').textContent, /browser storage could not be written/);
  } finally {
    denied.close();
  }
});

test('QA preserves earned results rewards across repeated opens and clears them on an explicit jump', async () => {
  const ui = launch();
  try {
    await settle();
    const doc = ui.document;
    doc.getElementById('play').click();
    doc.querySelector('.party-actions .primary').click();
    await settle();
    const { level, dog } = ui.app.state();
    Object.assign(dog, { x: level.target.x, z: level.target.z });
    for (const animal of level.animals) Object.assign(animal, { x: level.target.x, z: level.target.z, vx: 0, vz: 0 });
    ui.tick();
    assert.equal(ui.app.state().mode, 'complete');
    const rewardText = () => doc.querySelector('.results-bones .results-stat-value').textContent;
    const earned = rewardText();
    assert.match(earned, /^\+[1-9]/, 'the normal meadow earned bones');
    const saved = ui.saved.get('flock-foundry-v1');
    for (let i = 0; i < 2; i++) {
      doc.getElementById('qa-toggle').click();
      await settle();
      doc.getElementById('qa-close').click();
      assert.equal(ui.app.state().mode, 'complete');
      assert.equal(rewardText(), earned, 'restoring results preserves the run reward');
      assert.equal(ui.saved.get('flock-foundry-v1'), saved, 'QA leaves the saved profile unchanged');
    }
    doc.getElementById('qa-toggle').click();
    await settle();
    doc.getElementById('qa-amount').value = '500';
    submit(ui, 'qa-bolts');
    await settle();
    doc.getElementById('qa-close').click();
    assert.equal(rewardText(), earned, 'adding test bones preserves the earned result');
    assert.equal(ui.saved.get('flock-foundry-v1'), saved);
    doc.getElementById('qa-toggle').click();
    await settle();
    doc.getElementById('qa-level').value = '1';
    submit(ui, 'qa-jump');
    await settle();
    assert.notEqual(ui.app.state().level, level);
    assert.ok(!ui.app.state().level.completed);
    // Restore a zero-delivery result before awarding anything in the new meadow.
    ui.app.state().level.completed = true;
    doc.getElementById('qa-close').click();
    assert.equal(ui.app.state().mode, 'complete');
    assert.equal(rewardText(), '+0', 'a QA jump cannot reuse the previous meadow reward');
    assert.equal(ui.saved.get('flock-foundry-v1'), saved);
  } finally {
    ui.close();
  }
});

test('first QA opening preserves the live meadow and repeated closes and jumps retain isolation', async () => {
  const ui = launch();
  try {
    await settle();
    const doc = ui.document;
    doc.getElementById('play').click();
    doc.querySelector('.party-actions .primary').click();
    await settle();
    const before = ui.app.state();
    const savedBeforeQA = ui.saved.get('flock-foundry-v1');
    assert.equal(before.level.index, 7);
    for (let i = 0; i < 3; i++) {
      doc.getElementById('qa-toggle').click();
      await settle();
      assert.equal(ui.app.state().level, before.level, 'QA opening must keep the active meadow object');
      assert.equal(ui.app.state().dog, before.dog);
      assert.equal(ui.app.state().elapsed, before.elapsed);
      assert.equal(doc.getElementById('qa-level').value, '8');
      doc.getElementById('qa-close').click();
      assert.equal(ui.app.state().mode, 'playing');
    }
    doc.getElementById('qa-toggle').click();
    await settle();
    doc.getElementById('qa-level').value = '';
    submit(ui, 'qa-jump');
    await settle();
    assert.equal(ui.app.state().level, before.level, 'invalid choice keeps the meadow');
    for (const number of [1, 5, 100]) {
      doc.getElementById('qa-level').value = String(number);
      submit(ui, 'qa-jump');
      await settle();
      assert.equal(ui.app.state().level.index, number - 1);
      assert.equal(ui.app.state().mode, 'qa');
    }
    assert.equal(ui.saved.get('flock-foundry-v1'), savedBeforeQA);
  } finally {
    ui.close();
  }
});

test('QA inspection keeps the real run and its completion reward', async () => {
  const ui = launch();
  try {
    await settle();
    const doc = ui.document;
    doc.getElementById('play').click();
    doc.querySelector('.party-actions .primary').click();
    await settle();
    const before = ui.app.state();
    const saved = ui.saved.get('flock-foundry-v1');
    const snapshot = structuredClone(before.profile);
    doc.getElementById('qa-toggle').click();
    await settle();
    assert.equal(ui.app.state().qaSession, false);
    assert.equal(ui.app.state().profile, before.profile);
    assert.deepEqual(before.profile, snapshot);
    assert.equal(ui.saved.get('flock-foundry-v1'), saved);
    assert.equal(doc.getElementById('qa-resume').textContent, 'Resume');
    assert.match(doc.getElementById('qa-balance').textContent, /first change/);
    assert.match(doc.querySelector('#qa-panel > p').textContent, /normal game.*resuming/i);
    doc.getElementById('qa-close').click();
    assert.equal(ui.app.state().qaSession, false);
    assert.equal(ui.saved.get('flock-foundry-v1'), saved);
    Object.assign(before.dog, { x: before.level.target.x, z: before.level.target.z });
    for (const animal of before.level.animals)
      Object.assign(animal, { x: before.level.target.x, z: before.level.target.z, vx: 0, vz: 0 });
    ui.tick();
    assert.equal(ui.app.state().mode, 'complete');
    assert.equal(ui.app.state().profile, before.profile);
    assert.ok(before.profile.points > snapshot.points);
    assert.notEqual(ui.saved.get('flock-foundry-v1'), saved);
  } finally {
    ui.close();
  }
});

for (const accepted of [false, true])
  test(`QA ${accepted ? 'successful' : 'rejected'} move starts isolation only on success`, async () => {
    const ui = launch();
    try {
      await settle();
      const doc = ui.document;
      doc.getElementById('play').click();
      doc.querySelector('.party-actions .primary').click();
      await settle();
      const before = ui.app.state();
      const saved = ui.saved.get('flock-foundry-v1');
      doc.getElementById('qa-toggle').click();
      await settle();
      assert.equal(ui.app.state().qaSession, false, 'inspection before moving must not start isolation');
      const animal = before.level.animals[1];
      doc.getElementById('qa-animal').value = String(animal.id);
      doc.getElementById('qa-x').value = accepted ? animal.x : 100000;
      doc.getElementById('qa-z').value = animal.z;
      doc.getElementById('qa-override').checked = true;
      submit(ui, 'qa-move');
      await settle();
      assert.equal(ui.app.state().qaSession, accepted);
      assert.equal(doc.getElementById('qa-animal').value, String(animal.id));
      assert.equal(doc.getElementById('qa-override').checked, true);
      if (accepted) {
        assert.match(doc.querySelector('#qa-panel > p').textContent, /isolated test session/i);
        const firstX = before.level.animals[0].x;
        const nextX = animal.x + 0.1;
        doc.getElementById('qa-x').value = nextX;
        submit(ui, 'qa-move');
        await settle();
        assert.equal(before.level.animals[0].x, firstX);
        assert.equal(animal.x, nextX);
      }
      assert.equal(ui.saved.get('flock-foundry-v1'), saved);
      assert.equal(ui.app.state().profile === before.profile, !accepted);
    } finally {
      ui.close();
    }
  });

test('controller passes showcase presence through every dialog and meadow mode', async () => {
  const ui = launch();
  try {
    await settle();
    const doc = ui.document;
    const check = (preview) => {
      const renderer = ui.app.state().renderer;
      renderer.updates.length = 0;
      ui.tick();
      ui.tick();
      assert.ok(renderer.updates.length > 0);
      for (const args of renderer.updates) assert.equal(args[3], preview, ui.app.state().mode);
    };
    check(true);
    for (const id of ['wallet', 'choose-meadow', 'play']) {
      doc.getElementById(id).click();
      check(true);
      doc.getElementById('close').click();
      check(true);
    }
    doc.getElementById('qa-toggle').click();
    await settle();
    check(true);
    doc.getElementById('qa-close').click();
    check(true);
    doc.getElementById('play').click();
    doc.querySelector('.party-actions .primary').click();
    await settle();
    check(false);
    doc.getElementById('pause').click();
    check(false);
    doc.getElementById('resume').click();
    check(false);
    doc.getElementById('qa-toggle').click();
    await settle();
    check(false);
    doc.getElementById('qa-close').click();
    check(false);
    const { level, dog } = ui.app.state();
    Object.assign(dog, { x: level.target.x, z: level.target.z });
    for (const animal of level.animals) Object.assign(animal, { x: level.target.x, z: level.target.z, vx: 0, vz: 0 });
    ui.tick();
    assert.equal(ui.app.state().mode, 'complete');
    check(false);
    doc.getElementById('qa-toggle').click();
    await settle();
    check(false);
    doc.getElementById('qa-close').click();
    check(false);
  } finally {
    ui.close();
  }
});

test('QA reset of the real save while inspecting a meadow preserves the live run', async () => {
  const ui = launch();
  try {
    await settle();
    const doc = ui.document;
    doc.getElementById('play').click();
    doc.querySelector('.party-actions .primary').click();
    await settle();
    const before = ui.app.state();
    doc.getElementById('qa-toggle').click();
    await settle();
    doc.getElementById('qa-reset-game').click();
    doc.getElementById('qa-reset-game').click();
    await settle();
    assert.equal(ui.app.state().qaSession, true, 'the live run is isolated from the erased save');
    assert.equal(doc.title, 'FLOCK \u00b7 QA test session');
    assert.match(doc.getElementById('qa-status').textContent, /Test session is active/);
    assert.doesNotMatch(doc.getElementById('qa-status').textContent, /still active/);
    assert.equal(ui.app.state().level, before.level);
    assert.equal(ui.app.state().dog, before.dog);
    const erased = ui.saved.get('flock-foundry-v1');
    assert.equal(profileAPI.loadProfile({ getItem: (key) => ui.saved.get(key) }).points, 0);
    doc.getElementById('qa-close').click();
    assert.equal(ui.app.state().mode, 'playing');
    const { level, dog } = ui.app.state();
    Object.assign(dog, { x: level.target.x, z: level.target.z });
    for (const animal of level.animals) Object.assign(animal, { x: level.target.x, z: level.target.z, vx: 0, vz: 0 });
    ui.tick();
    assert.equal(ui.app.state().mode, 'complete');
    assert.equal(ui.saved.get('flock-foundry-v1'), erased, 'finishing leaves the erased save alone');
  } finally {
    ui.close();
  }
});
