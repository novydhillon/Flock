// The meadow selector: all 100 meadows in one two-row sideways-scrolling strip (1 above 2, 3 above 4, ...),
// with edge fades and mouse-only paging chevrons from scroll-strip.js. It builds markup from the profile and a
// per-meadow facts callback, and touches no simulation or rendering so it runs under jsdom. Public meadow numbers
// are 1-100; `index` is the saved 0-99 value.

import { continuation } from './landing-ui.js';
import { iconMarkup, weatherFace } from './icons.js';
import { watchScrollStrip } from './scroll-strip.js';

export const MEADOW_COUNT = 100;

// Only finishing the current meadow moves the campaign on (replaying an older one never does), so a locked meadow
// further ahead points at the current one: the next meadow the player can actually finish. `currentNumber` is its public number.
function tileLabel({ number, locked, completed, current, weather, best }, currentNumber) {
  if (locked) {
    const hint = number === currentNumber + 1 ? 'to unlock it' : 'to keep going';
    return `Meadow ${number}, locked, ${weather.label}. Finish meadow ${currentNumber} ${hint}.`;
  }
  const states = [completed && 'completed', current && 'your current meadow'].filter(Boolean);
  const result = best ? `${best.saved} of ${best.total} delivered` : '';
  return [`Meadow ${number}`, states.join(', ') || 'unlocked', result, weather.label].filter(Boolean).join(', ');
}

export function meadowTiles(profile, facts) {
  const current = continuation(profile).index;
  const completed = new Set(profile.completedLevels || []);
  return Array.from({ length: MEADOW_COUNT }, (_, index) => {
    const info = facts?.(index) || {};
    const weather = weatherFace(info.weather);
    const done = completed.has(index);
    const best =
      done && Number.isInteger(info.saved) && info.saved > 0 && Number.isInteger(info.total) && info.total > 0
        ? { saved: info.saved, total: info.total }
        : null;
    const state = {
      number: index + 1,
      locked: index > current,
      completed: done,
      current: index === current,
      weather,
      best,
    };
    return { index, ...state, label: tileLabel(state, current + 1) };
  });
}

// The glyph is a second cue beside the colour: a lock, a check, or nothing for the current meadow, whose ring is its cue.
const tileGlyph = ({ locked, completed }) => (locked ? 'lock' : completed ? 'check' : '');

function tilesMarkup(levels) {
  return levels
    .map((item) => {
      const classes = [
        'meadow-tile',
        item.locked && 'is-locked',
        item.completed && 'is-completed',
        item.current && 'is-current',
      ];
      const glyph = tileGlyph(item);
      const score = item.best ? `${item.best.saved}/${item.best.total}` : '';
      return `<button type="button" class="${classes.filter(Boolean).join(' ')}" data-level="${item.index}" aria-label="${item.label}" data-tooltip${item.locked ? ' aria-disabled="true"' : ''}${item.current ? ' aria-current="step"' : ''}><span class="meadow-tile-top" aria-hidden="true"><span class="meadow-tile-glyph">${glyph ? iconMarkup(glyph) : ''}</span><span class="meadow-tile-weather">${iconMarkup(item.weather.icon)}</span></span><span class="meadow-tile-number" aria-hidden="true">${item.number}</span><span class="meadow-tile-score" aria-hidden="true">${score}</span></button>`;
    })
    .join('');
}

/** The dialog body: all 100 meadows in one two-row sideways strip with mouse-only paging chevrons. */
export function meadowSelectMarkup(profile, facts) {
  const levels = meadowTiles(profile, facts);
  return `<div class="meadow-select" data-meadow-select><button type="button" class="meadow-strip-page is-prev" data-meadow-prev aria-label="Earlier meadows" data-tooltip>${iconMarkup('chevron-left')}</button><div class="meadow-grid" data-meadow-grid role="group" aria-label="Meadows">${tilesMarkup(levels)}</div><button type="button" class="meadow-strip-page is-next" data-meadow-next aria-label="More meadows" data-tooltip>${iconMarkup('chevron-right')}</button></div>`;
}

/**
 * Wires a selector drawn with `meadowSelectMarkup` inside `card`: watches the scroll strip, centres the
 * initial tile without animation, handles clicks and 2-row arrow-key navigation, and returns a cleanup function.
 * `onPick(index)` runs for an unlocked tile; a locked one only explains itself through its tooltip.
 */
export function mountMeadowSelect(card, { focusIndex, onPick }) {
  const grid = card.querySelector('[data-meadow-grid]');
  const prev = card.querySelector('[data-meadow-prev]');
  const next = card.querySelector('[data-meadow-next]');
  const strip = watchScrollStrip(grid, { prev, next });

  const initial =
    (focusIndex !== undefined && grid.querySelector(`[data-level="${focusIndex}"]`)) ||
    grid.querySelector('[aria-current="step"]');
  if (initial) {
    const maxScroll = Math.max(0, grid.scrollWidth - grid.clientWidth);
    const targetLeft = initial.offsetLeft + initial.offsetWidth / 2 - grid.clientWidth / 2;
    grid.scrollLeft = Math.max(0, Math.min(maxScroll, targetLeft));
    strip.update();
  }

  grid.addEventListener('click', (event) => {
    const tile = event.target.closest('[data-level]');
    if (!tile || tile.getAttribute('aria-disabled') === 'true') return;
    onPick(Number(tile.dataset.level));
  });

  grid.addEventListener('keydown', (event) => {
    const tiles = [...grid.querySelectorAll('[data-level]')];
    const pos = tiles.indexOf(event.target);
    if (pos < 0) return;
    let nextPos;
    if (event.key === 'ArrowRight') nextPos = pos + 2 < tiles.length ? pos + 2 : pos;
    else if (event.key === 'ArrowLeft') nextPos = pos - 2 >= 0 ? pos - 2 : pos;
    else if (event.key === 'ArrowDown') nextPos = pos % 2 === 0 && pos + 1 < tiles.length ? pos + 1 : pos;
    else if (event.key === 'ArrowUp') nextPos = pos % 2 === 1 ? pos - 1 : pos;
    else if (event.key === 'Home') nextPos = 0;
    else if (event.key === 'End') nextPos = tiles.length - 1;
    else return;
    event.preventDefault();
    tiles[nextPos].focus();
  });

  grid.addEventListener('focusin', (event) => {
    const tile = event.target.closest('[data-level]');
    if (!tile) return;
    tile.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  });

  return () => strip.stop();
}
