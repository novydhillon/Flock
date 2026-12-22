// The meadow selector: a 10 x 2 grid of numbered tiles for one page of twenty meadows, a range badge for the
// dialog header and a pager of two chevrons and five dots. It builds markup from the profile and wires the
// controls; the controller decides what picking a meadow does. It touches no simulation or rendering, so it runs
// under jsdom. Public meadow numbers are 1-100; `index` is the saved 0-99 value.

import { continuation } from './landing-ui.js';
import { iconMarkup } from './icons.js';

export const MEADOW_PAGE_SIZE = 20;
export const MEADOW_PAGE_COUNT = 5;

const lastPage = MEADOW_PAGE_COUNT - 1;
const clampPage = (page) => Math.max(0, Math.min(lastPage, Math.floor(Number(page) || 0)));
const rangeOf = (page) => ({ start: page * MEADOW_PAGE_SIZE + 1, end: (page + 1) * MEADOW_PAGE_SIZE });
const rangeText = (page) => {
  const { start, end } = rangeOf(page);
  return `${start}–${end}`;
};

/** The page that holds the meadow at `index` (0-99). */
export const pageOfMeadow = (index) => clampPage(Math.floor(index / MEADOW_PAGE_SIZE));

// Only finishing the current meadow moves the campaign on (replaying an older one never does), so a locked meadow
// further ahead points at the current one: the next meadow the player can actually finish. `currentNumber` is its public number.
function tileLabel({ number, locked, completed, current }, currentNumber) {
  if (locked) {
    const hint = number === currentNumber + 1 ? 'to unlock it' : 'to keep going';
    return `Meadow ${number}, locked. Finish meadow ${currentNumber} ${hint}.`;
  }
  const states = [completed && 'completed', current && 'your current meadow'].filter(Boolean);
  return `Meadow ${number}, ${states.join(', ') || 'unlocked'}`;
}

export function meadowPage(profile, page = 0) {
  const current = continuation(profile).index;
  const completed = new Set(profile.completedLevels || []);
  page = clampPage(page);
  return {
    page,
    ...rangeOf(page),
    levels: Array.from({ length: MEADOW_PAGE_SIZE }, (_, offset) => {
      const index = page * MEADOW_PAGE_SIZE + offset;
      const state = {
        number: index + 1,
        locked: index > current,
        completed: completed.has(index),
        current: index === current,
      };
      return { index, ...state, label: tileLabel(state, current + 1) };
    }),
  };
}

// The glyph is a second cue beside the colour: a lock, a check, or nothing for the current meadow, whose ring is its cue.
const tileGlyph = ({ locked, completed }) => (locked ? 'lock' : completed ? 'check' : '');

function tilesMarkup(data) {
  return data.levels
    .map((item) => {
      const classes = [
        'meadow-tile',
        item.locked && 'is-locked',
        item.completed && 'is-completed',
        item.current && 'is-current',
      ];
      const glyph = tileGlyph(item);
      return `<button type="button" class="${classes.filter(Boolean).join(' ')}" data-level="${item.index}" aria-label="${item.label}" data-tooltip${item.locked ? ' aria-disabled="true"' : ''}${item.current ? ' aria-current="step"' : ''}><span class="meadow-tile-glyph" aria-hidden="true">${glyph ? iconMarkup(glyph) : ''}</span><span class="meadow-tile-number" aria-hidden="true">${item.number}</span></button>`;
    })
    .join('');
}

/** The header chip: the visible range, and a polite live region that says it in words when the page changes. */
export function meadowRangeMarkup(page) {
  page = clampPage(page);
  const { start, end } = rangeOf(page);
  return `<span class="meadow-range" data-meadow-range role="status" aria-live="polite"><span aria-hidden="true">${rangeText(page)}</span><span class="sr-only">Meadows ${start} to ${end} of 100</span></span>`;
}

const pagerLabels = (page) => ({
  prev: page === 0 ? 'No earlier meadows' : `Previous meadows, ${rangeText(page - 1)}`,
  next: page === lastPage ? 'No later meadows' : `Next meadows, ${rangeText(page + 1)}`,
});

function pagerMarkup(page) {
  const labels = pagerLabels(page);
  const dots = Array.from(
    { length: MEADOW_PAGE_COUNT },
    (_, dot) =>
      `<button type="button" class="meadow-dot" data-page="${dot}" aria-label="Meadows ${rangeText(dot)}" data-tooltip${dot === page ? ' aria-current="page"' : ''}><span aria-hidden="true"></span></button>`,
  ).join('');
  // The chevrons use aria-disabled, never disabled, so focus stays on one when the last page makes it inert.
  return `<button type="button" class="meadow-step" id="meadows-prev" aria-label="${labels.prev}" data-tooltip${page === 0 ? ' aria-disabled="true"' : ''}>${iconMarkup('chevron-left')}</button><div class="meadow-dots" role="group" aria-label="Meadow pages">${dots}</div><button type="button" class="meadow-step" id="meadows-next" aria-label="${labels.next}" data-tooltip${page === lastPage ? ' aria-disabled="true"' : ''}>${iconMarkup('chevron-right')}</button>`;
}

/** The dialog body for `page`: the tile grid and the pager. */
export function meadowSelectMarkup(profile, page) {
  const data = meadowPage(profile, page);
  return `<div class="meadow-select" data-meadow-select><div class="meadow-grid" data-meadow-grid>${tilesMarkup(data)}</div><nav class="meadow-pager" aria-label="Meadow pages" data-meadow-pager>${pagerMarkup(data.page)}</nav></div>`;
}

const setInert = (button, inert) =>
  inert ? button.setAttribute('aria-disabled', 'true') : button.removeAttribute('aria-disabled');

/**
 * Wires a selector drawn with `meadowSelectMarkup` and `meadowRangeMarkup` inside `card`. Changing the page
 * redraws the tiles and updates the pager and badge in place, so focus stays on the control the player used.
 * `onPick(index)` runs for an unlocked tile; a locked one only explains itself through its tooltip.
 * `onPage(page)` reports the page the player moved to.
 */
export function mountMeadowSelect(card, { profile, page, onPick, onPage }) {
  const grid = card.querySelector('[data-meadow-grid]');
  const prev = card.querySelector('#meadows-prev');
  const next = card.querySelector('#meadows-next');
  const dots = [...card.querySelectorAll('[data-page]')];
  const range = card.querySelector('[data-meadow-range]');
  let shown = clampPage(page);

  function show(target) {
    target = clampPage(target);
    if (target === shown) return;
    shown = target;
    const labels = pagerLabels(shown);
    grid.innerHTML = tilesMarkup(meadowPage(profile, shown));
    prev.setAttribute('aria-label', labels.prev);
    next.setAttribute('aria-label', labels.next);
    setInert(prev, shown === 0);
    setInert(next, shown === lastPage);
    for (const dot of dots) {
      if (Number(dot.dataset.page) === shown) dot.setAttribute('aria-current', 'page');
      else dot.removeAttribute('aria-current');
    }
    const { start, end } = rangeOf(shown);
    range.firstElementChild.textContent = rangeText(shown);
    range.lastElementChild.textContent = `Meadows ${start} to ${end} of 100`;
    onPage?.(shown);
  }

  grid.addEventListener('click', (event) => {
    const tile = event.target.closest('[data-level]');
    if (!tile || tile.getAttribute('aria-disabled') === 'true') return;
    onPick(Number(tile.dataset.level));
  });
  prev.addEventListener('click', () => show(shown - 1));
  next.addEventListener('click', () => show(shown + 1));
  for (const dot of dots) dot.addEventListener('click', () => show(Number(dot.dataset.page)));
}
