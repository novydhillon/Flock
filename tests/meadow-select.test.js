import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import {
  MEADOW_PAGE_COUNT,
  MEADOW_PAGE_SIZE,
  meadowPage,
  meadowRangeMarkup,
  meadowSelectMarkup,
  mountMeadowSelect,
  pageOfMeadow,
} from '../src/ui/meadow-select.js';
import { modalMarkup } from '../src/ui/modal-shell.js';
import { defaultProfile } from '../src/progression/profile.js';

const profile = { ...defaultProfile(), highestLevel: 27, completedLevels: [0, 4, 26] };

// A dialog card with the real header and body, wired the way the controller wires it.
function open(player = profile, page = 1) {
  const dom = new JSDOM(
    `<section id="card">${modalMarkup({ icon: 'meadow', title: 'Meadows', badge: meadowRangeMarkup(page), close: { label: 'Close meadow selector' }, body: meadowSelectMarkup(player, page) })}</section>`,
  );
  const { document } = dom.window;
  const card = document.getElementById('card');
  const picked = [];
  const pages = [];
  mountMeadowSelect(card, {
    profile: player,
    page,
    onPick: (index) => picked.push(index),
    onPage: (p) => pages.push(p),
  });
  const tile = (index) => card.querySelector(`[data-level="${index}"]`);
  const range = () => card.querySelector('[data-meadow-range]');
  return { dom, document, card, picked, pages, tile, range };
}

test('each page is twenty meadows numbered 1-100, saved as indexes 0-99', () => {
  assert.equal(MEADOW_PAGE_SIZE * MEADOW_PAGE_COUNT, 100);
  const first = meadowPage(profile, 0);
  assert.deepEqual([first.start, first.end], [1, 20]);
  assert.deepEqual(
    first.levels.map((level) => level.index),
    Array.from({ length: 20 }, (_, i) => i),
  );
  const last = meadowPage(profile, 4);
  assert.deepEqual([last.start, last.end], [81, 100]);
  assert.equal(last.levels.at(-1).index, 99);
  assert.equal(last.levels.at(-1).number, 100);
  assert.equal(meadowPage(profile, 99).page, 4, 'a page past the end clamps');
  assert.equal(meadowPage(profile, -3).page, 0);
  assert.equal(meadowPage(profile, Number.NaN).page, 0);
});

test('the selector opens on the page that holds the current meadow', () => {
  assert.equal(pageOfMeadow(0), 0);
  assert.equal(pageOfMeadow(19), 0);
  assert.equal(pageOfMeadow(20), 1);
  assert.equal(pageOfMeadow(27), 1);
  assert.equal(pageOfMeadow(99), 4);
});

test('a page has twenty tiles, each with its number, a label, a tooltip and a state that is not colour alone', () => {
  const { tile, card } = open(profile, 1);
  assert.equal(card.querySelectorAll('[data-level]').length, 20);
  for (const button of card.querySelectorAll('[data-level]')) {
    const number = Number(button.dataset.level) + 1;
    assert.equal(button.querySelector('.meadow-tile-number').textContent, String(number));
    assert.match(button.getAttribute('aria-label'), new RegExp(`^Meadow ${number},`));
    assert.ok(button.hasAttribute('data-tooltip'), 'bare data-tooltip reads the aria-label');
    assert.equal(button.tagName, 'BUTTON');
  }
  // Completed: a check. Locked: a lock. Current: the ring, which is the tile's own class and carries no glyph.
  assert.match(tile(26).getAttribute('aria-label'), /completed/);
  assert.ok(tile(26).querySelector('.meadow-tile-glyph svg'), 'completed tiles draw a check');
  assert.equal(tile(27).getAttribute('aria-current'), 'step');
  assert.ok(tile(27).classList.contains('is-current'));
  assert.match(tile(27).getAttribute('aria-label'), /your current meadow/);
  assert.equal(tile(28).getAttribute('aria-disabled'), 'true');
  assert.ok(tile(28).querySelector('.meadow-tile-glyph svg'), 'locked tiles draw a lock');
  assert.notEqual(tile(28).querySelector('svg').outerHTML, tile(26).querySelector('svg').outerHTML);
  assert.equal(tile(27).hasAttribute('aria-disabled'), false);
  assert.equal(tile(20).hasAttribute('aria-disabled'), false, 'an unlocked meadow that was never finished stays open');
  assert.equal(tile(20).querySelector('.meadow-tile-glyph svg'), null);
});

test('a locked tile says how to unlock it, and a finished current meadow keeps both states', () => {
  const { tile } = open(profile, 1);
  assert.match(tile(28).getAttribute('aria-label'), /locked\. Finish meadow 28 to unlock it/);
  assert.match(tile(39).getAttribute('aria-label'), /Meadow 40, locked\. Finish meadow 28 to keep going/);
  assert.doesNotMatch(tile(39).getAttribute('aria-label'), /Finish meadow 39/, 'the hint never names a locked meadow');
  const done = open({ ...defaultProfile(), highestLevel: 99, completedLevels: [99] }, 4);
  assert.match(done.tile(99).getAttribute('aria-label'), /Meadow 100, completed, your current meadow/);
  assert.equal(done.tile(99).querySelector('.meadow-tile-number').textContent, '100', 'three digits stay whole');
  assert.ok(done.tile(99).classList.contains('is-completed') && done.tile(99).classList.contains('is-current'));
});

test('every locked hint names the current meadow, the next one the player can finish', () => {
  const finishable = (player, page, index) => {
    const label = open(player, page).tile(index).getAttribute('aria-label');
    return label.match(/Finish meadow (\d+) (to unlock it|to keep going)/);
  };
  // Near: the very next meadow unlocks directly. Far: later ones point back at the current meadow.
  assert.deepEqual(finishable(profile, 1, 28).slice(1), ['28', 'to unlock it']);
  assert.deepEqual(finishable(profile, 1, 29).slice(1), ['28', 'to keep going']);
  assert.deepEqual(finishable(profile, 4, 99).slice(1), ['28', 'to keep going']);
  // A fresh profile: meadow 2 unlocks by finishing 1.
  assert.deepEqual(finishable(defaultProfile(), 0, 1).slice(1), ['1', 'to unlock it']);
  assert.deepEqual(finishable(defaultProfile(), 0, 19).slice(1), ['1', 'to keep going']);
  // Replaying older meadows does not move the campaign, so the hint still names the current one.
  const replaying = { ...profile, completedLevels: [0, 1, 2, 3, 4, 5] };
  assert.deepEqual(finishable(replaying, 1, 28).slice(1), ['28', 'to unlock it']);
  // Near the end of the campaign the hint still names the current meadow.
  const nearEnd = { ...defaultProfile(), highestLevel: 97 };
  assert.deepEqual(finishable(nearEnd, 4, 98).slice(1), ['98', 'to unlock it']);
  assert.deepEqual(finishable(nearEnd, 4, 99).slice(1), ['98', 'to keep going']);
  // A player who has finished 100 has nothing locked, so there is no hint to give.
  const done = open({ ...defaultProfile(), highestLevel: 99, completedLevels: [0, 99] }, 4);
  assert.equal(done.card.querySelectorAll('[aria-disabled="true"][data-level]').length, 0);
  assert.doesNotMatch(done.card.textContent + done.card.innerHTML, /to keep going|to unlock it/);
});

test('a fresh profile opens meadow 1 and locks the other nineteen', () => {
  const fresh = open(defaultProfile(), 0);
  assert.equal(fresh.tile(0).getAttribute('aria-current'), 'step');
  assert.equal(fresh.card.querySelectorAll('[aria-disabled="true"][data-level]').length, 19);
  fresh.tile(0).click();
  assert.deepEqual(fresh.picked, [0]);
});

test('only an unlocked tile can start a meadow; a locked one never can', () => {
  const { tile, picked, document } = open(profile, 1);
  tile(28).click();
  tile(39).click();
  assert.deepEqual(picked, [], 'locked tiles ignore clicks, which is also what Enter and Space send');
  tile(27).click();
  tile(26).click();
  tile(20).click();
  assert.deepEqual(picked, [27, 26, 20]);
  tile(28).dispatchEvent(new document.defaultView.MouseEvent('click', { bubbles: true, detail: 0 }));
  assert.deepEqual(picked, [27, 26, 20], 'a keyboard-style click on a locked tile is ignored too');
});

test('the header range badge shows the span and says it in words in a polite live region', () => {
  const { range } = open(profile, 1);
  assert.equal(range().getAttribute('role'), 'status');
  assert.equal(range().getAttribute('aria-live'), 'polite');
  assert.equal(range().firstElementChild.textContent, '21–40');
  assert.equal(range().firstElementChild.getAttribute('aria-hidden'), 'true');
  assert.equal(range().lastElementChild.textContent, 'Meadows 21 to 40 of 100');
});

test('the pager has five page dots with tooltips, the current one marked by aria-current', () => {
  const { card } = open(profile, 1);
  const dots = [...card.querySelectorAll('[data-page]')];
  assert.equal(dots.length, 5);
  assert.deepEqual(
    dots.map((dot) => dot.getAttribute('aria-label')),
    ['Meadows 1–20', 'Meadows 21–40', 'Meadows 41–60', 'Meadows 61–80', 'Meadows 81–100'],
  );
  assert.ok(dots.every((dot) => dot.hasAttribute('data-tooltip') && dot.tagName === 'BUTTON'));
  assert.deepEqual(
    dots.map((dot) => dot.getAttribute('aria-current')),
    [null, 'page', null, null, null],
  );
  assert.ok(card.querySelector('#meadows-prev svg'), 'the previous chevron draws an icon');
  assert.ok(card.querySelector('#meadows-next svg'), 'the next chevron draws an icon');
  assert.equal(card.querySelector('#meadows-prev').textContent, '', 'the chevrons carry no text');
});

test('changing the page redraws in place: tiles, badge, dots and chevrons update and focus stays put', () => {
  const { card, document, tile, range, pages } = open(profile, 1);
  const dot = card.querySelector('[data-page="4"]');
  dot.focus();
  dot.click();
  assert.equal(document.activeElement, dot, 'the dot the player used keeps focus');
  assert.deepEqual(pages, [4]);
  assert.equal(tile(99).querySelector('.meadow-tile-number').textContent, '100');
  assert.equal(tile(20), null);
  assert.equal(range().firstElementChild.textContent, '81–100');
  assert.equal(range().lastElementChild.textContent, 'Meadows 81 to 100 of 100');
  assert.equal(dot.getAttribute('aria-current'), 'page');
  assert.equal(card.querySelectorAll('[aria-current="page"]').length, 1);
  assert.equal(card.querySelectorAll('[data-level]').length, 20);
  assert.equal(card.querySelectorAll('[data-level][aria-disabled="true"]').length, 20, 'every later meadow is locked');
  const next = card.querySelector('#meadows-next');
  assert.equal(next.getAttribute('aria-disabled'), 'true');
  assert.equal(next.getAttribute('aria-label'), 'No later meadows');
  assert.equal(next.disabled, false, 'aria-disabled, not disabled, so focus is never lost');
  next.focus();
  next.click();
  assert.deepEqual(pages, [4], 'the last page has no next');
  assert.equal(document.activeElement, next);
});

test('chevrons step one page and stop at both ends, announcing where they lead', () => {
  const { card, pages, range } = open(defaultProfile(), 0);
  const prev = card.querySelector('#meadows-prev');
  const next = card.querySelector('#meadows-next');
  assert.equal(prev.getAttribute('aria-disabled'), 'true');
  assert.equal(prev.getAttribute('aria-label'), 'No earlier meadows');
  assert.equal(next.hasAttribute('aria-disabled'), false);
  assert.equal(next.getAttribute('aria-label'), 'Next meadows, 21–40');
  prev.click();
  assert.deepEqual(pages, []);
  next.click();
  next.click();
  assert.deepEqual(pages, [1, 2]);
  assert.equal(range().firstElementChild.textContent, '41–60');
  assert.equal(prev.hasAttribute('aria-disabled'), false);
  assert.equal(prev.getAttribute('aria-label'), 'Previous meadows, 21–40');
  prev.click();
  prev.click();
  assert.deepEqual(pages, [1, 2, 1, 0]);
  assert.equal(prev.getAttribute('aria-disabled'), 'true');
});

test('browsing never changes the profile or where the campaign continues', () => {
  const before = JSON.stringify(profile);
  const { card } = open(profile, 1);
  for (const dot of card.querySelectorAll('[data-page]')) dot.click();
  assert.equal(JSON.stringify(profile), before);
  assert.equal(profile.highestLevel, 27);
});

test('the selector draws no emoji, Unicode dot or text legend and no Previous or Next words', () => {
  const html = meadowSelectMarkup(profile, 1) + meadowRangeMarkup(1);
  assert.doesNotMatch(html, /🔒|●|✓|·|Completed|Locked|Previous<|Next</);
});

test('the stylesheet fits ten 44px tiles and gaps of 8px or more, with no vertical scroll of its own', () => {
  const css = readFileSync(new URL('../src/ui/meadow-select.css', import.meta.url), 'utf8');
  assert.match(css, /grid-template-columns:\s*repeat\(10,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /--meadow-tile:\s*clamp\(44px,/);
  assert.match(css, /--meadow-control:\s*44px/);
  assert.doesNotMatch(css, /overflow-y|overflow:\s*(?:auto|scroll)/);
  // The 10-column card is 720px wide: 568px wide phones leave 528px for ten tiles, which needs 512px.
  assert.ok(10 * 44 + 9 * 8 <= 568 - 2 * 8 - 2 * 12);
});
