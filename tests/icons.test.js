import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { ICON_NAMES, createIcon, hydrateIcons, iconMarkup, kennelIcon, setIcon, weatherFace } from '../src/ui/icons.js';

const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const parse = (html) => new JSDOM(`<body>${html}</body>`).window.document;

test('the set covers navigation, HUD, weather and kennel icons the screens need', () => {
  const required = [
    ...['home', 'chevron-left', 'chevron-right', 'chevron-up', 'chevron-down', 'arrow-right', 'close', 'move'],
    ...['sound-on', 'sound-off', 'pause', 'play', 'restart', 'trash', 'help', 'bark', 'flock', 'timer'],
    ...['bone', 'paw', 'kennel', 'lock', 'check', 'star', 'edit', 'meadow', 'speed', 'agility', 'influence', 'woof'],
    ...['sun', 'breeze', 'rain-light', 'rain-heavy', 'storm'],
    ...['drag', 'keys', 'herd', 'fork', 'gate'],
  ];
  for (const name of required) assert.ok(ICON_NAMES.includes(name), `${name} is in the set`);
});

test('every icon is a rounded 2px-stroke SVG on one grid, hidden from assistive tech and coloured only by currentColor', () => {
  for (const name of ICON_NAMES) {
    const svg = parse(iconMarkup(name)).querySelector('svg');
    assert.ok(svg, `${name} renders an svg`);
    assert.equal(svg.getAttribute('viewBox'), '0 0 24 24', name);
    assert.equal(svg.getAttribute('stroke-width'), '2', name);
    assert.equal(svg.getAttribute('stroke-linecap'), 'round', name);
    assert.equal(svg.getAttribute('stroke-linejoin'), 'round', name);
    assert.equal(svg.getAttribute('stroke'), 'currentColor', name);
    assert.equal(svg.getAttribute('aria-hidden'), 'true', name);
    assert.equal(svg.getAttribute('focusable'), 'false', name);
    assert.equal(svg.getAttribute('width'), '1em', name);
    assert.ok(svg.querySelector('path, circle, ellipse'), `${name} draws something`);
    assert.doesNotMatch(iconMarkup(name), /#[0-9a-f]{3,8}\b|rgb|hsl|var\(/i, `${name} holds no colour of its own`);
  }
});

test('the five weather icons are five different drawings', () => {
  const drawings = ['sun', 'breeze', 'rain-light', 'rain-heavy', 'storm'].map((name) => iconMarkup(name));
  assert.equal(new Set(drawings).size, 5);
  assert.deepEqual(weatherFace('sun'), { icon: 'sun', label: 'Clear skies' });
  assert.deepEqual(weatherFace({ kind: 'wind' }), { icon: 'breeze', label: 'Breezy' });
  assert.deepEqual(weatherFace({ type: 'rain' }), { icon: 'rain-light', label: 'Light rain' });
  assert.deepEqual(weatherFace('heavy-rain'), { icon: 'rain-heavy', label: 'Heavy rain' });
  assert.deepEqual(weatherFace('storm'), { icon: 'storm', label: 'Thunderstorm' });
  assert.deepEqual(weatherFace('unknown'), { icon: 'sun', label: 'Clear skies' });
  assert.deepEqual(weatherFace(null), { icon: 'sun', label: 'Clear skies' });
});

test('createIcon builds the same icon as an element, with an optional class', () => {
  const doc = parse('').defaultView.document;
  const svg = createIcon(doc, 'pause', 'topbar-icon');
  assert.equal(svg.namespaceURI, 'http://www.w3.org/2000/svg');
  assert.equal(svg.getAttribute('class'), 'icon topbar-icon');
  assert.equal(svg.getAttribute('viewBox'), '0 0 24 24');
  assert.equal(svg.innerHTML, parse(iconMarkup('pause')).querySelector('svg').innerHTML);
});

test('an unknown icon name is an error, not a blank control', () => {
  assert.throws(() => iconMarkup('dragon'), /Unknown icon: dragon/);
  assert.throws(() => createIcon(parse('').defaultView.document, 'dragon'), /Unknown icon/);
});

test('setIcon swaps the glyph on a host and leaves an unchanged one alone', () => {
  const doc = parse('<button id="sound"></button>');
  const host = doc.getElementById('sound');
  setIcon(host, 'sound-on');
  assert.equal(host.dataset.icon, 'sound-on');
  const first = host.querySelector('svg');
  setIcon(host, 'sound-on');
  assert.equal(host.querySelector('svg'), first, 'a frame loop may call it every tick');
  setIcon(host, 'sound-off');
  assert.equal(host.querySelectorAll('svg').length, 1);
  assert.notEqual(host.innerHTML, parse(iconMarkup('sound-on')).body.innerHTML);
});

test('index.html names every icon through data-icon, hydrates them all and keeps each control named', () => {
  const doc = new JSDOM(source('index.html')).window.document;
  const hosts = [...doc.querySelectorAll('[data-icon]')];
  assert.ok(hosts.length >= 8);
  for (const host of hosts) assert.ok(ICON_NAMES.includes(host.dataset.icon), `${host.id || host.className}`);
  hydrateIcons(doc);
  for (const host of hosts) assert.equal(host.querySelectorAll('svg').length, 1, host.dataset.icon);
  for (const host of hosts.filter((node) => node.matches('button'))) {
    assert.ok(host.getAttribute('aria-label'), `${host.id} keeps its accessible name`);
    assert.ok(host.hasAttribute('data-tooltip'), `${host.id} is icon-only, so it has a tooltip`);
  }
  assert.ok(doc.getElementById('weather-status').hasAttribute('data-tooltip'));
  assert.equal(doc.querySelector('[title]'), null, 'no native title attributes; tooltips replace them');
});

test('no raw symbol or emoji stands in for an icon in the interface sources', () => {
  const symbols = /[♫♪Ⅱ↝ϟ⌁🔒✥✦☀☂➜✓↻]/u;
  for (const path of ['index.html', 'src/app/main.js', 'src/ui/landing-ui.js', 'src/ui/style.css'])
    assert.equal(symbols.test(source(path)), false, `${path} still draws a symbol by hand`);
  const modals = source('src/ui/modal-shell.js').match(/class="close-modal"[^>]*>[^<]*/g);
  assert.equal(modals.length, 1, 'the shell draws the one close button');
  for (const close of modals) assert.equal(close.includes('×'), false, close);
});

test('the kennel stat icons are the shared stroke set, and the filled 32 glyphs that remain keep their grid and the masked bone', () => {
  assert.equal(existsSync(new URL('../src/ui/kennel-icons.js', import.meta.url)), false);
  const drawings = ['speed', 'agility', 'influence', 'woof', 'bark'].map((name) => iconMarkup(name));
  assert.equal(new Set(drawings).size, 5, 'five different drawings');
  const doc = parse('').defaultView.document;
  for (const name of ['paw', 'lock', 'add']) {
    const svg = kennelIcon(doc, name, 'kennel-stat-icon');
    assert.equal(svg.getAttribute('viewBox'), '0 0 32 32', name);
    assert.equal(svg.getAttribute('fill'), 'currentColor', name);
    assert.equal(svg.getAttribute('class'), 'kennel-stat-icon', name);
    assert.equal(svg.getAttribute('aria-hidden'), 'true', name);
    assert.ok(svg.querySelector('path, ellipse'), name);
  }
  const bone = kennelIcon(doc, 'bone', 'extra');
  assert.equal(bone.tagName, 'SPAN');
  assert.equal(bone.className, 'currency-bone extra');
  assert.equal(bone.getAttribute('aria-hidden'), 'true');
});
