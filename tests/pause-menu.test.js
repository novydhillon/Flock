import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { pauseMenuMarkup, syncPauseSound } from '../src/ui/pause-menu.js';

const render = (options) => new JSDOM(`<div id="body">${pauseMenuMarkup(options)}</div>`).window.document;
const ids = (root) => [...root.querySelectorAll('.pause-tiles button')].map((button) => button.id);

test('the meadow variant has Resume, five icon tiles and the reset in a separate footer', () => {
  const doc = render({ variant: 'game', points: 12345, music: true });
  assert.deepEqual(ids(doc), ['kennel-menu', 'choose-meadow-menu', 'restart', 'quit', 'menu-sound']);
  const resume = doc.querySelector('#resume');
  assert.equal(resume.textContent.trim(), 'Resume');
  assert.ok(resume.querySelector('svg'), 'Resume has the play icon');
  assert.equal(resume.dataset.tooltip, 'Keep herding');
  for (const tile of doc.querySelectorAll('.pause-tiles button')) {
    assert.ok(tile.classList.contains('icon-tile'), `${tile.id} is an icon tile`);
    assert.ok(tile.querySelector('.icon-tile-icon svg'), `${tile.id} has an icon`);
    assert.ok(tile.dataset.tooltip, `${tile.id} has a tooltip`);
    assert.doesNotMatch(tile.querySelector('.icon-tile-label').textContent.trim(), /\s.*\s/, 'a short label');
  }
  const reset = doc.querySelector('.pause-footer #restart-game-menu');
  assert.ok(reset, 'the whole-game reset is in the footer');
  assert.equal(doc.querySelector('.pause-tiles #restart-game-menu'), null, 'and not among the tiles');
  assert.equal(reset.textContent.trim(), 'Reset game', 'a visible label, so touch players need no long-press');
  assert.equal(reset.hasAttribute('aria-label'), false, 'the accessible name is the visible label');
  assert.match(reset.dataset.tooltip, /erase all progress/, 'the tooltip says what is lost');
  assert.ok(reset.querySelector('svg'));
  assert.equal(doc.querySelector('p, .eyebrow'), null, 'no herding paragraph or eyebrow');
});

test('the landing variant keeps only the actions that make sense without a meadow in play', () => {
  const doc = render({ variant: 'landing', points: 0, music: false });
  assert.deepEqual(ids(doc), ['kennel-menu', 'choose-meadow-menu', 'menu-sound']);
  assert.equal(doc.querySelector('#restart'), null);
  assert.equal(doc.querySelector('#quit'), null);
  assert.equal(doc.querySelector('#resume').dataset.tooltip, 'Back to the meadow');
  assert.ok(doc.querySelector('#restart-game-menu'));
});

test('the kennel tile carries the bone count once, as a badge, and names it for assistive technology', () => {
  const kennel = render({ variant: 'game', points: 12345, music: true }).querySelector('#kennel-menu');
  assert.equal(kennel.querySelector('.icon-tile-badge .balance-amount').textContent, '12,345');
  assert.ok(kennel.querySelector('.icon-tile-badge .currency-bone'));
  assert.equal(kennel.querySelector('.icon-tile-badge').getAttribute('aria-hidden'), 'true');
  assert.equal(kennel.getAttribute('aria-label'), 'Kennel, 12,345 bones');
  const order = [...kennel.children].map((child) => child.className.split(' ')[0]);
  assert.deepEqual(order, ['icon-tile-icon', 'icon-tile-label', 'balance-pill'], 'the badge follows the label');
  assert.equal(
    render({ variant: 'game', points: 1, music: true }).querySelector('#kennel-menu').ariaLabel,
    'Kennel, 1 bone',
  );
  assert.equal(
    render({ variant: 'game', points: 0, music: true }).querySelector('.icon-tile-badge .balance-amount').textContent,
    '0',
  );
});

test('the sound tile shows its state in the label, icon and aria-pressed, and flips in place', () => {
  const doc = render({ variant: 'game', points: 0, music: false });
  const sound = doc.querySelector('#menu-sound');
  assert.equal(sound.getAttribute('aria-pressed'), 'false');
  assert.equal(sound.querySelector('.icon-tile-label').textContent, 'Sound off');
  const off = sound.querySelector('.icon-tile-icon').innerHTML;
  const tooltip = sound.dataset.tooltip;

  syncPauseSound(sound, true);
  assert.equal(doc.querySelector('#menu-sound'), sound, 'the same element, so focus is never lost');
  assert.equal(sound.getAttribute('aria-pressed'), 'true');
  assert.equal(sound.querySelector('.icon-tile-label').textContent, 'Sound on');
  assert.equal(sound.textContent, 'Sound on');
  assert.notEqual(sound.querySelector('.icon-tile-icon').innerHTML, off, 'the icon changes with the label');
  assert.equal(sound.dataset.tooltip, tooltip, 'the tooltip names the control, not its state, so it never goes stale');

  syncPauseSound(sound, false);
  assert.equal(sound.querySelector('.icon-tile-label').textContent, 'Sound off');
  assert.equal(sound.querySelector('.icon-tile-icon').innerHTML, off);
});
