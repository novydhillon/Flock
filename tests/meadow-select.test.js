import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { MEADOW_COUNT, meadowSelectMarkup, meadowTiles, mountMeadowSelect } from '../src/ui/meadow-select.js';
import { modalMarkup } from '../src/ui/modal-shell.js';
import { defaultProfile } from '../src/progression/profile.js';

const profile = { ...defaultProfile(), highestLevel: 27, completedLevels: [0, 4, 26] };
const sampleFacts = (index) => {
  const kinds = ['sun', 'wind', 'rain', 'heavy-rain', 'storm'];
  const total = Math.min(5 + index * 3, 65);
  const saved = index === 0 ? 5 : index === 4 ? 14 : index === 26 ? 60 : index === 99 ? 65 : null;
  return { weather: kinds[index % kinds.length], saved, total };
};

// A dialog card with the real header and body, wired the way the controller wires it.
function open(player = profile, { facts = sampleFacts, focusIndex, scrollWidth = 4600, clientWidth = 620 } = {}) {
  const dom = new JSDOM(
    `<section id="card">${modalMarkup({ icon: 'meadow', title: 'Meadows', close: { label: 'Close meadow selector' }, body: meadowSelectMarkup(player, facts) })}</section>`,
  );
  const { window } = dom;
  const { document } = window;
  const observers = [];
  window.ResizeObserver = class {
    constructor(callback) {
      this.callback = callback;
      this.watching = new Set();
      observers.push(this);
    }
    observe(node) {
      this.watching.add(node);
    }
    disconnect() {
      this.watching.clear();
    }
  };
  const card = document.getElementById('card');
  const grid = card.querySelector('[data-meadow-grid]');
  Object.defineProperties(grid, {
    scrollWidth: { value: scrollWidth, configurable: true },
    clientWidth: { value: clientWidth, configurable: true },
  });
  for (const tile of grid.querySelectorAll('[data-level]')) {
    const col = Math.floor(Number(tile.dataset.level) / 2);
    Object.defineProperties(tile, {
      offsetLeft: { value: 6 + col * 92, configurable: true },
      offsetWidth: { value: 84, configurable: true },
    });
  }
  const picked = [];
  const stop = mountMeadowSelect(card, {
    focusIndex,
    onPick: (index) => picked.push(index),
  });
  const tile = (index) => card.querySelector(`[data-level="${index}"]`);
  return { dom, window, document, card, grid, picked, tile, stop, observers };
}

test('all 100 meadows sit in one strip numbered 1-100, with no page numbers, dots or range badge', () => {
  assert.equal(MEADOW_COUNT, 100);
  const tiles = meadowTiles(profile, sampleFacts);
  assert.equal(tiles.length, 100);
  assert.equal(tiles[0].index, 0);
  assert.equal(tiles[0].number, 1);
  assert.equal(tiles[99].index, 99);
  assert.equal(tiles[99].number, 100);

  const { card } = open(profile);
  assert.equal(card.querySelectorAll('[data-level]').length, 100);
  assert.equal(card.querySelector('[data-meadow-range]'), null);
  assert.equal(card.querySelector('[data-page]'), null);
  assert.equal(card.querySelector('#meadows-prev'), null);
  assert.equal(card.querySelector('#meadows-next'), null);
  assert.doesNotMatch(card.textContent, /of 100|1–20|21–40/);
});

test('every tile carries its number, weather icon, state cue, and completed meadows show delivered/total', () => {
  const { tile, card } = open(profile);
  for (const button of card.querySelectorAll('[data-level]')) {
    const number = Number(button.dataset.level) + 1;
    assert.equal(button.querySelector('.meadow-tile-number').textContent, String(number));
    assert.ok(button.querySelector('.meadow-tile-weather svg'), `meadow ${number} shows a weather icon`);
    assert.match(button.getAttribute('aria-label'), new RegExp(`^Meadow ${number},`));
    assert.ok(button.hasAttribute('data-tooltip'), 'bare data-tooltip reads the aria-label');
    assert.equal(button.tagName, 'BUTTON');
  }
  // Completed: check glyph, best result visible and in aria-label, weather in aria-label.
  assert.equal(tile(4).querySelector('.meadow-tile-score').textContent, '14/17');
  assert.match(tile(4).getAttribute('aria-label'), /completed, 14 of 17 delivered, Thunderstorm/);
  assert.ok(tile(4).querySelector('.meadow-tile-glyph svg'), 'completed tiles draw a check');
  // Current: ring class and aria-current, weather in aria-label, no score when incomplete.
  assert.equal(tile(27).getAttribute('aria-current'), 'step');
  assert.ok(tile(27).classList.contains('is-current'));
  assert.match(tile(27).getAttribute('aria-label'), /your current meadow, Light rain/);
  assert.equal(tile(27).querySelector('.meadow-tile-score').textContent, '');
  assert.equal(tile(27).hasAttribute('aria-disabled'), false);
  // Locked: lock glyph, weather icon and label still present, aria-disabled.
  assert.equal(tile(28).getAttribute('aria-disabled'), 'true');
  assert.ok(tile(28).querySelector('.meadow-tile-glyph svg'), 'locked tiles draw a lock');
  assert.ok(tile(28).querySelector('.meadow-tile-weather svg'), 'locked tiles still draw weather');
  assert.match(tile(28).getAttribute('aria-label'), /locked, Heavy rain\. Finish meadow 28 to unlock it\./);
  assert.notEqual(
    tile(28).querySelector('.meadow-tile-glyph svg').outerHTML,
    tile(26).querySelector('.meadow-tile-glyph svg').outerHTML,
  );
  // Unlocked but not completed: no glyph, no score.
  assert.equal(tile(20).hasAttribute('aria-disabled'), false);
  assert.equal(tile(20).querySelector('.meadow-tile-glyph svg'), null);
  assert.equal(tile(20).querySelector('.meadow-tile-score').textContent, '');
});

test('a locked tile says how to unlock it, and meadow 100 with 65/65 keeps both completed and current states', () => {
  const { tile } = open(profile);
  assert.match(tile(28).getAttribute('aria-label'), /Finish meadow 28 to unlock it/);
  assert.match(tile(39).getAttribute('aria-label'), /Finish meadow 28 to keep going/);
  assert.doesNotMatch(tile(39).getAttribute('aria-label'), /Finish meadow 39/, 'the hint never names a locked meadow');
  const done = open({ ...defaultProfile(), highestLevel: 99, completedLevels: [99] });
  assert.match(
    done.tile(99).getAttribute('aria-label'),
    /Meadow 100, completed, your current meadow, 65 of 65 delivered/,
  );
  assert.equal(done.tile(99).querySelector('.meadow-tile-number').textContent, '100', 'three digits stay whole');
  assert.equal(done.tile(99).querySelector('.meadow-tile-score').textContent, '65/65');
  assert.ok(done.tile(99).classList.contains('is-completed') && done.tile(99).classList.contains('is-current'));
});

test('every locked hint names the current meadow, and a fresh profile unlocks only meadow 1', () => {
  const fresh = open(defaultProfile());
  assert.equal(fresh.tile(0).getAttribute('aria-current'), 'step');
  assert.equal(fresh.card.querySelectorAll('[aria-disabled="true"][data-level]').length, 99);
  assert.match(fresh.tile(1).getAttribute('aria-label'), /Finish meadow 1 to unlock it/);
  assert.match(fresh.tile(99).getAttribute('aria-label'), /Finish meadow 1 to keep going/);
  fresh.tile(0).click();
  assert.deepEqual(fresh.picked, [0]);

  const done = open({ ...defaultProfile(), highestLevel: 99, completedLevels: [0, 99] });
  assert.equal(done.card.querySelectorAll('[aria-disabled="true"][data-level]').length, 0);
  assert.doesNotMatch(done.card.textContent + done.card.innerHTML, /to keep going|to unlock it/);
});

test('only an unlocked tile can start a meadow; a locked one never can', () => {
  const { tile, picked, window } = open(profile);
  tile(28).click();
  tile(99).click();
  assert.deepEqual(picked, [], 'locked tiles ignore clicks, which is also what Enter and Space send');
  tile(27).click();
  tile(26).click();
  tile(20).click();
  assert.deepEqual(picked, [27, 26, 20]);
  tile(28).dispatchEvent(new window.MouseEvent('click', { bubbles: true, detail: 0 }));
  assert.deepEqual(picked, [27, 26, 20], 'a keyboard-style click on a locked tile is ignored too');
});

test('opening centres the current meadow without animation, wires scroll-strip chevrons, and stops on close', () => {
  const { card, grid, tile, stop, observers } = open(profile);
  assert.ok(grid.classList.contains('scroll-strip'));
  // Current meadow is index 27 (col 13 -> offsetLeft = 6 + 13 * 92 = 1202, center = 1244, half viewport = 310 -> 934).
  assert.equal(grid.scrollLeft, 934, 'current meadow is centred immediately with no animation');
  assert.ok(grid.classList.contains('can-scroll-start'));
  assert.ok(grid.classList.contains('can-scroll-end'));
  const prev = card.querySelector('[data-meadow-prev]');
  const next = card.querySelector('[data-meadow-next]');
  assert.equal(prev.tabIndex, -1);
  assert.equal(next.tabIndex, -1);
  assert.equal(prev.getAttribute('aria-label'), 'Earlier meadows');
  assert.equal(next.getAttribute('aria-label'), 'More meadows');
  assert.equal(prev.hasAttribute('aria-disabled'), false);
  assert.equal(next.hasAttribute('aria-disabled'), false);

  // Opening on meadow 1 clamps scrollLeft to 0 and disables prev.
  const start = open(defaultProfile());
  assert.equal(start.grid.scrollLeft, 0);
  assert.equal(start.card.querySelector('[data-meadow-prev]').getAttribute('aria-disabled'), 'true');
  assert.equal(start.card.querySelector('[data-meadow-next]').hasAttribute('aria-disabled'), false);

  // Explicit focusIndex: 0 (falsy) overrides current > 0, e.g. returning from meadow 1's team picker.
  const backToFirst = open(profile, { focusIndex: 0 });
  assert.equal(backToFirst.grid.scrollLeft, 0, 'explicit focusIndex 0 scrolls to start instead of current meadow');
  assert.equal(backToFirst.card.querySelector('[data-meadow-prev]').getAttribute('aria-disabled'), 'true');
  assert.equal(backToFirst.card.querySelector('[data-meadow-next]').hasAttribute('aria-disabled'), false);

  // Opening on meadow 100 (index 99) clamps scrollLeft to maxScroll and disables next.
  const end = open({ ...defaultProfile(), highestLevel: 99, completedLevels: [99] });
  assert.equal(end.grid.scrollLeft, 4600 - 620, 'meadow 100 clamps scrollLeft to maxScroll');
  assert.equal(end.card.querySelector('[data-meadow-prev]').hasAttribute('aria-disabled'), false);
  assert.equal(end.card.querySelector('[data-meadow-next]').getAttribute('aria-disabled'), 'true');

  // Cleanup stops observing.
  assert.equal(observers[0].watching.size, 1);
  stop();
  assert.equal(observers[0].watching.size, 0);
  // Tile 27 still exists without side effects.
  assert.ok(tile(27));
});

test('arrow keys move across the two-row column-major grid without picking, and focused tiles scroll into view', () => {
  const { window, document, grid, tile, picked } = open(profile);
  const errors = [];
  window.addEventListener('error', (event) => errors.push(event.error || event.message));
  const scrolled = [];
  for (const button of grid.querySelectorAll('[data-level]')) {
    button.scrollIntoView = (options) => scrolled.push({ index: Number(button.dataset.level), options });
  }
  const send = (key) =>
    document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

  tile(0).focus();
  assert.equal(document.activeElement, tile(0));
  assert.deepEqual(scrolled.at(-1), { index: 0, options: { block: 'nearest', inline: 'nearest' } });

  // Edge clamping at tile 0 (top-left).
  send('ArrowLeft');
  assert.equal(document.activeElement, tile(0), 'ArrowLeft clamps at first column');
  send('ArrowUp');
  assert.equal(document.activeElement, tile(0), 'ArrowUp clamps at top row');

  send('ArrowDown');
  assert.equal(document.activeElement, tile(1), '1 sits above 2');
  send('ArrowDown');
  assert.equal(document.activeElement, tile(1), 'ArrowDown clamps on bottom row');
  send('ArrowRight');
  assert.equal(document.activeElement, tile(3), 'right moves to the next column, same row');
  send('ArrowUp');
  assert.equal(document.activeElement, tile(2), 'up moves back to top row');
  send('ArrowUp');
  assert.equal(document.activeElement, tile(2), 'ArrowUp clamps on top row');
  send('ArrowLeft');
  assert.equal(document.activeElement, tile(0), 'left returns to column 1');
  send('End');
  assert.equal(document.activeElement, tile(99));
  // Edge clamping at tile 99 (bottom-right).
  send('ArrowRight');
  assert.equal(document.activeElement, tile(99), 'ArrowRight clamps at last column');
  send('ArrowDown');
  assert.equal(document.activeElement, tile(99), 'ArrowDown clamps at bottom row');
  send('Home');
  assert.equal(document.activeElement, tile(0));
  assert.deepEqual(errors, [], 'edge clamping never throws');
  assert.deepEqual(picked, [], 'arrow navigation never starts a meadow');
});

test('the selector has no simulation or rendering imports, no emoji or text legend', () => {
  const source = readFileSync(new URL('../src/ui/meadow-select.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\.\.\/(?:simulation|world|rendering)\//);
  const html = meadowSelectMarkup(profile, sampleFacts);
  assert.doesNotMatch(html, /🔒|●|✓|·|Completed|Locked|Previous<|Next</);
});

test('the stylesheet lays out two column-major rows with grown tiles, explicit 1fr strip placement, and mouse-only chevrons', () => {
  const css = readFileSync(new URL('../src/ui/meadow-select.css', import.meta.url), 'utf8').replace(
    /\/\*[\s\S]*?\*\//g,
    '',
  );
  assert.match(css, /grid-auto-flow:\s*column/);
  assert.match(css, /grid-template-rows:\s*repeat\(2,\s*var\(--meadow-tile\)\)/);
  assert.match(css, /\.meadow-grid\s*\{[^}]*grid-column:\s*2/);
  assert.match(css, /\.meadow-select\s*\{[^}]*grid-template-columns:\s*0\s+minmax\(0,\s*1fr\)\s+0/);
  assert.match(css, /\.meadow-select\s*\{[^}]*gap:\s*0/);
  assert.match(css, /\.meadow-strip-page\s*\{[^}]*display:\s*none/);
  assert.match(css, /@media \(pointer: fine\)\s*\{[\s\S]*?\.meadow-strip-page\s*\{\s*display:\s*grid/);
  assert.match(css, /--meadow-tile:\s*clamp\(72px,/);
  assert.match(css, /\.meadow-tile-glyph\s*\{[^}]*font-size:\s*19px/);
  assert.match(css, /\.meadow-tile-score\s*\{[^}]*font:\s*600\s+12px/);
  assert.doesNotMatch(css, /overflow-y:\s*(?:auto|scroll)|overflow:\s*(?:auto|scroll)/);
});
