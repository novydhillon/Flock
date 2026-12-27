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
  assert.ok(document.querySelector('#tip #tip-icon') && document.querySelector('#tip #tip-text'), 'cue icon and words');
  assert.equal(document.getElementById('toggle-tip').getAttribute('aria-controls'), 'controls-card');
  assert.equal(document.getElementById('controls-card').getAttribute('role'), 'status', 'the card is announced');
  assert.equal(document.querySelector('.tip-number'), null, 'the unexplained step number is gone');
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

test('the tip cue and the controls card sit in the top slot between the status pills and the map', () => {
  const tips = readFileSync(new URL('../src/ui/tips.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const px = (css, pattern) => Number(css.match(pattern)[1]);
  for (const selector of ['.tip', '.tip-card']) assert.ok(tips.includes(selector), `${selector} is styled in tips.css`);
  const shared = tips.match(/\.tip,\s*\.tip-card\s*\{([^}]*)\}/)[1];
  assert.match(shared, /top:\s*var\(--hud-top\)/, 'level with the status pills, not under the map or over the lane');
  assert.match(shared, /left:\s*var\(--tip-slot-left\)/);
  assert.match(shared, /right:\s*var\(--tip-slot-right\)/);
  assert.match(shared, /margin-inline:\s*auto/, 'centred in the gap that is left');
  assert.doesNotMatch(tips, /backdrop-filter/, 'no new blurred layer over the live canvas');
  assert.doesNotMatch(tips, /bottom:/, 'never in the lower thumb lane');

  // The smallest supported landscape phone (568 x 320, 12 px edge insets, an 88 px map) must still leave the card
  // room for three 52 px columns, their gaps and padding.
  const reserve = px(tips, /--hud-status-reserve:\s*(\d+)px/);
  const column = Number(style.match(/--hud-cluster-width:\s*(\d+)px/)[1]);
  const map = px(
    style,
    /min-aspect-ratio: 1\/1\) and \(max-height: 360px\)\s*\{\s*:root\s*\{\s*--map-diameter:\s*(\d+)px/,
  );
  const slot = 568 - (12 + reserve + 8) - (12 + column + 12 + map + 16);
  const card = 3 * 52 + 2 * 8 + 2 * 12 + 2;
  assert.ok(slot >= card, `the slot is ${slot}px wide at 568 px and the card needs ${card}px`);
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
  for (const id of ['toggle-tip', 'tip', 'controls-card'])
    assert.match(bodyOf(`body:not(.in-game) #${id}`), /display:\s*none/, `${id} is hidden on the landing screen`);
  for (const id of ['toggle-tip', 'tip', 'controls-card'])
    assert.ok(document.getElementById(id).classList.contains('hidden'), `${id} starts hidden`);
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

test('toast geometry uses the tip slot and leaves its tallest card and the play centre clear', () => {
  const tips = readFileSync(new URL('../src/ui/tips.css', import.meta.url), 'utf8');
  const tokens = readFileSync(new URL('../src/ui/tokens.css', import.meta.url), 'utf8');
  const px = (css, name) => Number(css.match(new RegExp(`${name}:\\s*(\\d+)px`))[1]);
  const toast = bodyOf('.toast');
  assert.match(toast, /top:\s*calc\(var\(--hud-top\) \+ var\(--tip-slot-height\) \+ var\(--space-2\)\)/);
  assert.match(toast, /left:\s*var\(--tip-slot-left\)/);
  assert.match(toast, /right:\s*var\(--tip-slot-right\)/);
  assert.match(toast, /max-width:\s*calc\(100% - var\(--tip-slot-left\) - var\(--tip-slot-right\)\)/);
  const slotHeight = px(tips, '--tip-slot-height');
  const gap = px(tokens, '--space-2');
  // Actual card typography from tips.css: icon + two label lines + padding and border.
  const cardHeight = 32 + 13 * 1.3 + 12 * 1.3 + 2 * gap + 2;
  assert.ok(slotHeight >= cardHeight);
  for (const [width, height, inset] of [
    [568, 320, 12],
    [667, 375, 12],
    [844, 390, 47],
    [932, 430, 59],
    [1024, 768, 12],
  ]) {
    const map = height <= 360 ? 88 : height <= 480 ? 104 : 158;
    const left = inset + px(tips, '--hud-status-reserve') + gap;
    const right = inset + px(style, '--hud-cluster-width') + px(tokens, '--space-3') + map + px(tokens, '--space-4');
    assert.ok(width - left - right >= 180, `toast fits the shared horizontal slot at ${width}`);
    const top = (height <= 480 ? 8 : 12) + slotHeight + gap;
    assert.ok(top >= (height <= 480 ? 8 : 12) + cardHeight + gap);
    assert.ok(top + 34 < height / 2, `toast stays above centre play at ${width}`);
  }
  const modal = bodyOf('body:has(.modal:not(.hidden)) .toast');
  const landing = bodyOf('body:not(.in-game) .toast');
  for (const rule of [modal, landing]) {
    assert.match(rule, /top:\s*auto/);
    assert.match(rule, /bottom:\s*max\(var\(--space-2\), var\(--safe-bottom, env\(safe-area-inset-bottom\)\)\)/);
  }
  assert.match(toast, /z-index:\s*var\(--z-tooltip\)/);
  assert.match(tokens, /--z-tooltip: 6/);
  assert.match(tokens, /--z-modal: 5/);
});

test('press feedback excludes Woof, disabled buttons and hold-to-steer surfaces', () => {
  const selector = style
    .match(/(button:active[^{}]+)\{/)[1]
    .trim()
    .replace(':active', '');
  for (const id of ['bark', 'joystick', 'stick'])
    assert.equal(document.getElementById(id).matches(selector), false, id);
  assert.equal(document.getElementById('play').matches(selector), true);
  for (const attrs of ['', 'disabled', 'aria-disabled="true"']) {
    const button = document.createElement('button');
    button.className = 'meadow-tile';
    button.innerHTML = '1';
    if (attrs === 'disabled') button.disabled = true;
    if (attrs.includes('aria')) button.setAttribute('aria-disabled', 'true');
    assert.equal(button.matches(selector), attrs === '');
  }
});

test('splash layout and art override the fallback on the real markup', () => {
  const css = readFileSync(new URL('../src/ui/loading.css', import.meta.url), 'utf8');
  const rule = css.match(/body\s*>\s*#loading\s*\{([^}]+)\}/)[1];
  const dom = new JSDOM(`<style>body > #loading {${rule}}</style>` + document.body.outerHTML);
  const computed = dom.window.getComputedStyle(dom.window.document.getElementById('loading'));
  assert.equal(computed.display, 'flex');
  assert.equal(computed.justifyContent, 'space-between');
  assert.match(computed.backgroundImage, /splash\.webp/);
  dom.window.close();
});

test('splash art is a Vite CSS asset with readable fallback and no old vignette', () => {
  const css = readFileSync(new URL('../src/ui/loading.css', import.meta.url), 'utf8');
  const splash = document.getElementById('loading');
  assert.match(css, /url\(["']?\.\.\/\.\.\/art\/splash\/splash\.webp/);
  assert.match(css, /background-size:\s*cover/);
  assert.match(css, /background-position:\s*center/);
  assert.match(css, /background-color:\s*var\(--cream\)/);
  assert.doesNotMatch(css, /loading-(vignette|wag|graze|tail|sheep)/);
  assert.equal(splash.querySelector('.loading-vignette'), null);
  assert.ok(splash.querySelector('.brand').textContent.includes('FLOCK'));
  const card = splash.querySelector('.loading-card');
  for (const id of ['loading-status', 'loading-detail', 'loading-headline', 'loading-retry'])
    assert.ok(card.contains(document.getElementById(id)), `${id} has the cream backing`);
  assert.ok(card.querySelector('.loading-dots'));
  assert.equal(splash.querySelector('img'), null, 'art never supplies a broken-image icon or load gate');
});

test('centered cover preserves the supplied PiP bounds across landscape and turned-phone frames', () => {
  for (const [physicalWidth, physicalHeight] of [
    [1024, 768],
    [568, 320],
    [1920, 1080],
    [2520, 1080],
    [390, 844],
  ]) {
    const width = Math.max(physicalWidth, physicalHeight);
    const height = Math.min(physicalWidth, physicalHeight);
    const scale = Math.max(width / 1344, height / 672);
    const left = (width - 1344 * scale) / 2;
    const top = (height - 672 * scale) / 2;
    assert.ok(left + 1344 * 0.36 * scale >= 0, 'left bound');
    assert.ok(left + 1344 * 0.66 * scale <= width, 'right bound');
    assert.ok(top + 672 * 0.12 * scale >= 0, 'ears');
    assert.ok(top + 672 * 0.92 * scale <= height, 'paws');
  }
});
