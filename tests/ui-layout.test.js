import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const document = new JSDOM(readFileSync(new URL('../index.html', import.meta.url), 'utf8')).window.document;

test('page text and assistive labels call the dogs and livestock animals, never robots', () => {
  const shown = [
    'aria-label',
    'aria-description',
    'aria-roledescription',
    'title',
    'alt',
    'placeholder',
    'content',
    'value',
  ];
  const visible = [...document.querySelectorAll('title, body *:not(script):not(style)')]
    .flatMap((element) => [
      ...[...element.childNodes].filter((node) => node.nodeType === 3).map((node) => node.textContent),
      ...shown.filter((name) => element.hasAttribute(name)).map((name) => element.getAttribute(name)),
    ])
    .concat([...document.querySelectorAll('meta[content]')].map((meta) => meta.getAttribute('content')));
  for (const text of visible) assert.doesNotMatch(text, /robot/i, text.trim());
  assert.ok(visible.join(' ').includes('Choose meadow'), 'the landing labels are checked');
});

test('real HUD keeps weather beside the accessible livestock count and active countdown below', () => {
  for (const id of ['weather-status', 'saved', 'total', 'countdown', 'stick', 'bark', 'pause', 'toggle-tip']) {
    assert.equal(document.querySelectorAll(`[id="${id}"]`).length, 1, `${id} must have one controller target`);
  }
  const mission = document.getElementById('mission');
  const weather = document.getElementById('weather-status');
  const counter = mission.querySelector('.counter');
  assert.equal(weather.nextElementSibling, counter, 'weather immediately precedes the livestock count');
  assert.equal(counter.getAttribute('role'), 'group');
  assert.match(counter.getAttribute('aria-label'), /livestock.*delivered/i);
  assert.equal(counter.textContent, '0/5');
  assert.ok(counter.contains(document.getElementById('saved')));
  assert.ok(counter.contains(document.getElementById('total')));
  const countdown = document.getElementById('countdown');
  assert.equal(weather.parentElement.nextElementSibling, countdown, 'countdown follows the weather/count row');
  assert.ok(countdown.classList.contains('hidden'));
  assert.equal(countdown.getAttribute('role'), 'timer');
  for (const id of ['level-name', 'objective', 'mission-score', 'progress']) {
    assert.equal(document.getElementById(id), null, `${id} is removed`);
  }
  assert.equal(mission.querySelector('.stat-label, .score-stat, .progress'), null);
});

test('level introduction contains only the level number as its single heading', () => {
  const introduction = document.getElementById('level-introduction');
  assert.equal(introduction.children.length, 1);
  assert.equal(introduction.firstElementChild.tagName, 'H1');
  assert.equal(introduction.firstElementChild.id, 'level-number');
  assert.equal(introduction.textContent, 'Level 1');
  assert.equal(document.querySelectorAll('#level-number').length, 1);
  assert.equal(introduction.getAttribute('aria-live'), 'polite');
});

test('HUD controls retain accessible names and tip dismissal while decorative instructions are removed', () => {
  for (const id of ['bark', 'pause', 'toggle-tip', 'dismiss-tip']) {
    assert.ok(document.getElementById(id).getAttribute('aria-label'), `${id} needs an accessible name`);
  }
  assert.equal(document.getElementById('weather-status').getAttribute('role'), 'img');
  assert.ok(document.getElementById('weather-status').getAttribute('aria-label'));
  assert.ok(document.querySelector('#tip .tip-number'), 'tip sequencing hook remains available');
  assert.ok(!document.getElementById('controls').textContent.includes('DRAG TO ROAM'));
  assert.ok(!document.getElementById('bark').textContent.includes('double tap'));
});

test('title, loading subtitle and web manifest use the Little Dogs, Big Pastures subtitle', () => {
  assert.equal(document.title, 'FLOCK · Little Dogs, Big Pastures');
  const subtitles = [...document.querySelectorAll('.brand > span')];
  assert.equal(subtitles.length, 1, 'only the loading brand carries a subtitle; the landing title is just FLOCK');
  assert.equal(subtitles[0].textContent, 'LITTLE DOGS, BIG PASTURES');
  const manifest = JSON.parse(readFileSync(new URL('../public/site.webmanifest', import.meta.url), 'utf8'));
  assert.equal(manifest.name, 'Flock · Little Dogs, Big Pastures');
  assert.doesNotMatch(JSON.stringify(manifest), /meadow machine/i);
  assert.doesNotMatch(document.documentElement.outerHTML, /meadow machine/i);
});

const style = readFileSync(new URL('../src/ui/style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
// The declarations of every rule whose selector list contains `selector` exactly, joined.
const bodyOf = (selector) =>
  [...style.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, list]) => list.split(',').some((part) => part.trim() === selector))
    .map(([, , body]) => body)
    .join('\n');

test('HUD status pills: a flock icon beside the counter, and a countdown pill with its own clock icon', () => {
  const mission = document.getElementById('mission');
  const counter = mission.querySelector('.counter');
  assert.equal(counter.querySelector('[data-icon="flock"]')?.getAttribute('aria-hidden'), 'true');
  assert.equal(counter.textContent, '0/5', 'the icon adds no text to the count');
  assert.ok(mission.contains(document.getElementById('weather-status')));
  const countdown = document.getElementById('countdown');
  assert.equal(countdown.querySelector('[data-icon="timer"]')?.getAttribute('aria-hidden'), 'true');
  assert.ok(countdown.contains(document.getElementById('countdown-text')), 'the text updates without losing the icon');
  assert.equal(countdown.parentElement, mission.parentElement, 'the two pills stack in one status group');
  assert.equal(document.querySelectorAll('.hud-status').length, 1);
});

test('status pills are frosted cream with a sage border; only the mission pill blurs the canvas', () => {
  const shared = bodyOf('.mission') + bodyOf('#countdown');
  assert.match(shared, /background:\s*var\(--surface-frost\)/);
  assert.match(shared, /border:\s*1px solid var\(--border-sage\)/);
  assert.match(shared, /box-shadow:\s*var\(--shadow-chip\)/);
  assert.match(shared, /font-variant-numeric:\s*tabular-nums/);
  assert.match(bodyOf('.mission'), /backdrop-filter/);
  assert.doesNotMatch(bodyOf('#countdown'), /backdrop-filter/, 'no second blurred layer for a transient pill');
  assert.doesNotMatch(bodyOf('.level-introduction h1'), /backdrop-filter/);
});

test('urgent countdown turns coral and pulses, and the shared reduced-motion rule stops the pulse', () => {
  const urgent = bodyOf('#countdown.urgent');
  assert.match(urgent, /--text-danger/);
  assert.match(urgent, /--surface-danger/);
  assert.match(urgent, /animation:\s*countdown-pulse/);
  assert.match(style, /@keyframes countdown-pulse/);
  // The one global reduced-motion rule ends every animation after 0.01 ms, so the pulse needs none of its own.
  assert.match(style, /prefers-reduced-motion:\s*reduce\)\s*\{\s*\*,[^}]*animation-duration:\s*0\.01ms\s*!important/);
  assert.doesNotMatch(style, /prefers-reduced-motion:\s*reduce\)\s*\{\s*#countdown/, 'no duplicate per-rule override');
});

test('Pause sits in the top-right corner with Help stacked under it, so hiding Help moves nothing', () => {
  const column = bodyOf('.in-game .top-actions');
  assert.match(column, /flex-direction:\s*column/);
  assert.match(column, /align-items:\s*flex-end/, 'both buttons hug the safe-area edge');
  assert.match(column, /gap:\s*var\(--space-2\)/);
  const topbar = bodyOf('.in-game .topbar');
  assert.match(topbar, /top:\s*var\(--hud-top\)/);
  assert.match(topbar, /right:\s*var\(--hud-right\)/);
  const buttons = [...document.querySelectorAll('.top-actions > button')].map((button) => button.id);
  assert.deepEqual(buttons.slice(-2), ['pause', 'toggle-tip'], 'Pause comes first, so it is the top of the column');
  assert.match(style, /--hud-cluster-width:\s*44px/);
  assert.match(style, /right:\s*calc\(var\(--hud-right\) \+ var\(--hud-cluster-width\) \+ var\(--space-3\)\)/);
});

test('the Pause and Help column ends above the tip panel that sits under the smallest landscape map', () => {
  const px = (pattern) => Number(style.match(pattern)[1]);
  const smallest = px(
    /orientation: landscape\) and \(max-height: 360px\)\s*\{\s*:root\s*\{\s*--map-diameter:\s*(\d+)px/,
  );
  const orbitGap = px(/--map-orbit-gap:(\d+)px/);
  const column = 44 + 8 + 44;
  // The tip starts a map diameter plus 10 px below the HUD top, and its own margin adds the orbit gap.
  const tipTop = smallest + 10 + orbitGap;
  assert.ok(tipTop - column >= 8, `Help ends ${tipTop - column}px above the tip, needs 8`);
  assert.match(bodyOf('.tip'), /margin-top:\s*var\(--map-orbit-gap\)/);
});

test('the minimap has a light cream ring and the level number a soft light halo', () => {
  const ring = style.match(/\.map-box::before\s*\{([^}]*)\}/)[1];
  assert.match(ring, /border:[^;]*var\(--cream\)/);
  assert.match(ring, /border-radius:\s*var\(--radius-round\)/);
  const halo = bodyOf('.level-introduction h1');
  assert.match(halo, /box-shadow:[^;]*var\(--overlay-line\)/);
  assert.match(halo, /text-shadow:[^;]*var\(--overlay-line\)/);
});

test('the landing screen is a compact title, a kennel button, a sound switch, Play and Choose meadow', () => {
  for (const gone of [
    '#scene-tag',
    '#intro .eyebrow',
    '#intro p',
    '#intro small',
    '.intro-meta',
    '.intro-note',
    '#home',
  ])
    assert.equal(document.querySelector(gone), null, `${gone} is removed from the landing screen`);
  const brand = document.querySelector('.topbar .brand');
  assert.equal(brand.tagName, 'H1', 'the title is the page heading');
  assert.equal(brand.textContent, 'FLOCK');
  assert.equal(document.querySelectorAll('.topbar a, .topbar [href]').length, 0, 'the title is plain text, not a link');
  assert.equal(
    [...document.querySelectorAll('h1')].filter((h1) => !h1.closest('.hidden')).length,
    1,
    'one visible heading; the level banner is hidden until play',
  );
  assert.equal(document.querySelector('#intro').getAttribute('aria-label'), 'Start playing');

  const sound = document.getElementById('sound');
  assert.equal(sound.getAttribute('aria-pressed'), 'true', 'the sound switch is a toggle button');
  assert.ok(sound.hasAttribute('data-tooltip') && sound.dataset.icon === 'sound-on');

  const play = document.getElementById('play');
  assert.equal(play.querySelector('.play-icon').dataset.icon, 'play', 'Play leads with its icon');
  assert.equal(play.querySelector('.play-label').textContent, 'Play');
  assert.ok(play.querySelector('#play-badge').classList.contains('hidden'), 'no meadow badge until continuing');
  assert.equal(play.dataset.tooltip, 'Start herding');

  const meadows = document.getElementById('choose-meadow');
  assert.equal(meadows.dataset.icon, 'meadow');
  assert.equal(meadows.textContent, '', 'an icon-only button...');
  assert.equal(meadows.getAttribute('aria-label'), 'Choose meadow', '...so it is named for assistive technology');
  assert.equal(meadows.dataset.tooltip, 'Choose meadow');
});

test('Pause only shows during play, and the landing chrome uses only tokens at touch-target size', () => {
  assert.match(bodyOf('body:not(.in-game) #pause'), /display:\s*none/);
  assert.match(bodyOf('.top-actions .landing-chip'), /height:\s*48px/);
  assert.match(bodyOf('.intro-actions .play-button'), /min-height:\s*var\(--play-size\)/);
  assert.match(bodyOf('.intro-actions .meadow-button'), /width:\s*var\(--play-size\)/);
  // A phone keeps 56px; only a screen taller than 480px and at least 560px wide scales the capsule up, to at most 80px.
  assert.match(bodyOf('.intro-actions'), /--play-size:\s*56px/);
  assert.match(
    style,
    /@media \(min-height: 481px\) and \(min-width: 560px\)\s*\{\s*\.intro-actions\s*\{\s*--play-size:\s*clamp\(56px, 8\.5vh, 80px\)/,
  );
  assert.match(bodyOf('.intro-actions'), /background:\s*var\(--surface-frost\)/, 'a light backing behind the controls');
  assert.match(bodyOf('.topbar .brand'), /background:\s*var\(--surface-frost\)/, 'and behind the title');
  assert.match(bodyOf('.play-button .play-badge'), /font-variant-numeric:\s*tabular-nums/);
  for (const dead of [
    '.scene-tag',
    '.live-dot',
    '.desktop-label',
    '.intro-copy',
    '.intro-meta',
    '.intro-note',
    '.note-icon',
  ])
    assert.equal(bodyOf(dead), '', `${dead} CSS is gone with its markup`);
});

test('loading keeps decorative dots and self-contained labelled recovery controls', () => {
  const splash = document.getElementById('loading');
  assert.equal(splash.querySelector('.loading-dots').getAttribute('aria-hidden'), 'true');
  assert.equal(splash.querySelectorAll('.loading-dots i').length, 3);
  assert.ok(splash.querySelector('#loading-recovery[hidden] svg'));
  const retry = splash.querySelector('#loading-retry');
  assert.equal(retry.textContent, 'Retry');
  assert.ok(retry.querySelector('svg[aria-hidden="true"]'));
  assert.equal(splash.querySelector('[role="progressbar"]'), null);
});
