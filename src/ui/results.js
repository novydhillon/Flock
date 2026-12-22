// The end-of-level screen's pure parts: the star rating, the stat pills, the action bar and the "something is
// newly affordable" check behind the kennel dot. Presentation only: scores, rewards and the saved profile are
// decided elsewhere, and this module reads them. It touches no DOM, so it runs under node and jsdom.

import { iconMarkup } from './icons.js';
import { balanceLabel, boneCount, formatBones } from './modal-shell.js';
import { KENNEL_CATALOG, KENNEL_SLOT_COUNT, adoptionAvailability, slotAvailability } from '../progression/kennel.js';
import { DOG_TRAINING_CATALOG, trainingAvailability } from '../progression/dog-training.js';

export const MAX_STARS = 3;

/**
 * Stars for a delivery: none when nothing came home, three only when every animal did, two when at least half
 * did, otherwise one. Presentation only: it never feeds the score, the bone reward or the saved ledger.
 */
export function starRating(saved, total) {
  if (!(total > 0) || !(saved > 0)) return 0;
  if (saved >= total) return MAX_STARS;
  return saved * 2 >= total ? 2 : 1;
}

/** "Everyone's home", "A flock brought home" or, when nothing came home, an invitation to try again. */
export function resultsTitle(saved, total) {
  if (saved > 0 && saved >= total) return 'Everyone’s home';
  return saved > 0 ? 'A flock brought home' : 'Try this meadow again';
}

/** Whole seconds as `m:ss`, e.g. `0:42`; minutes are not capped. */
export function formatDuration(seconds) {
  const whole = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

const spokenDuration = (seconds) => {
  const whole = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  const unit = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
  return minutes ? `${unit(minutes, 'minute')} ${unit(rest, 'second')}` : unit(rest, 'second');
};

// Everything the kennel could sell right now, as stable keys, so two profiles can be compared item by item.
function affordableKeys(profile) {
  const keys = new Set();
  for (const { id } of KENNEL_CATALOG) if (adoptionAvailability(profile, id).available) keys.add(`adopt:${id}`);
  for (let slot = 1; slot <= KENNEL_SLOT_COUNT; slot++)
    if (slotAvailability(profile, slot).available) keys.add(`slot:${slot}`);
  for (const dog of profile?.kennel?.dogs ?? [])
    for (const { id } of DOG_TRAINING_CATALOG)
      if (trainingAvailability(profile, dog.id, id).available) keys.add(`train:${dog.id}:${id}`);
  return keys;
}

/**
 * True when the kennel offers something to buy in `after` that it did not in `before` (the profile as it stood
 * when the level began). The kennel's own checks decide, so balance, meadow gating and ownership all count.
 */
export function newlyAffordable(before, after) {
  const earlier = affordableKeys(before);
  for (const key of affordableKeys(after)) if (!earlier.has(key)) return true;
  return false;
}

const pill = (className, label, icon, text) =>
  `<span class="results-stat ${className}" role="img" aria-label="${label}"><span class="results-stat-icon" aria-hidden="true">${iconMarkup(icon)}</span><span class="results-stat-value">${text}</span></span>`;

function heroMarkup(saved, total) {
  const stars = starRating(saved, total);
  if (!stars)
    return `<div class="results-hero results-paw" role="img" aria-label="No animals delivered yet. Give it another go.">${iconMarkup('paw')}</div>`;
  const star = (index) => `<span class="results-star${index < stars ? ' is-filled' : ''}">${iconMarkup('star')}</span>`;
  return `<div class="results-hero results-stars" role="img" aria-label="${stars} of ${MAX_STARS} stars">${Array.from({ length: MAX_STARS }, (_, index) => star(index)).join('')}</div>`;
}

function statsMarkup({ saved, total, seconds, reward }) {
  const bones =
    reward > 0 || saved <= 0
      ? pill('results-bones', `${boneCount(reward)} earned`, 'bone', `+${formatBones(reward)}`)
      : pill('results-bones results-best', 'No new bones: your best for this meadow still stands', 'bone', 'Best');
  return `<div class="results-stats">${pill('results-delivered', `${saved} of ${total} animals delivered`, 'flock', `${saved}/${total}`)}${pill('results-time', `Time ${spokenDuration(seconds)}`, 'timer', formatDuration(seconds))}${bones}</div>`;
}

function actionsMarkup({ saved, hasNext, bones, kennelDot }) {
  const primary = (id, label, spoken, icon) =>
    `<button type="button" class="primary results-primary" id="${id}" aria-label="${spoken}"><span class="results-primary-label">${label}</span><span class="results-primary-icon" aria-hidden="true">${iconMarkup(icon)}</span></button>`;
  const tile = (id, label, icon, extra = '') =>
    `<button type="button" class="results-tile" id="${id}" aria-label="${label}" data-tooltip>${iconMarkup(icon)}${extra}</button>`;
  // Retrying and replaying both reopen team selection for this meadow, so a lone meadow action is the big one.
  const lead =
    saved <= 0
      ? primary('next', 'Retry', 'Retry this meadow', 'restart')
      : hasNext
        ? primary('next', 'Next', 'Next meadow', 'arrow-right')
        : primary('replay', 'Replay', 'Replay this meadow', 'restart');
  const replay = saved > 0 && hasNext ? tile('replay', 'Replay this meadow', 'restart') : '';
  const kennelLabel = balanceLabel(bones, 'Visit the kennel');
  const kennel = tile(
    'reward-kennel',
    kennelDot ? `${kennelLabel}. Something new is now affordable` : kennelLabel,
    'kennel',
    kennelDot ? '<span class="results-dot" aria-hidden="true"></span>' : '',
  );
  return `<div class="results-actions">${lead}${replay}${kennel}${tile('reward-home', 'Home', 'home')}</div>`;
}

/**
 * The body of the results dialog: stars (or a gentle paw when nothing was delivered), the delivered, time and
 * bone pills, and the action bar. `hasNext` is false on the last meadow, `reward` is the bones this run earned
 * and `bones` is the balance the Kennel tile speaks. `kennelDot` marks the kennel button when something has just become affordable.
 */
export function resultsMarkup({ saved, total, seconds, reward, hasNext, bones, kennelDot }) {
  return `<div class="results">${heroMarkup(saved, total)}${statsMarkup({ saved, total, seconds, reward })}${actionsMarkup({ saved, hasNext, bones, kennelDot })}</div>`;
}
