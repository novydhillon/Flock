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

// Everything the kennel could sell right now, as stable keys, so two profiles can be compared item by item. A key
// names the offer as it stands (the next training step, the next copy of a dog), so buying it retires the key.
function affordableKeys(profile) {
  const keys = new Set();
  const dogs = profile?.kennel?.dogs ?? [];
  for (const { id } of KENNEL_CATALOG)
    if (adoptionAvailability(profile, id).available)
      keys.add(`adopt:${id}:${dogs.filter((dog) => dog.catalogId === id).length}`);
  for (let slot = 1; slot <= KENNEL_SLOT_COUNT; slot++)
    if (slotAvailability(profile, slot).available) keys.add(`slot:${slot}`);
  for (const dog of dogs)
    for (const { id } of DOG_TRAINING_CATALOG) {
      const offer = trainingAvailability(profile, dog.id, id);
      if (offer.available) keys.add(`train:${dog.id}:${id}:${offer.level}`);
    }
  return keys;
}

/**
 * What the kennel offers in `after` that it did not in `before` (the profile just before this result paid out), as
 * keys. The kennel's own checks decide, so balance, meadow gating and ownership all count. The caller keeps the
 * keys with the result, because later purchases must not add to them.
 */
export function newlyAffordable(before, after) {
  const earlier = affordableKeys(before);
  return [...affordableKeys(after)].filter((key) => !earlier.has(key));
}

/** True while at least one of the `keys` from `newlyAffordable` is still on offer and affordable in `profile`. */
export function stillAffordable(keys, profile) {
  if (!keys.length) return false;
  const now = affordableKeys(profile);
  return keys.some((key) => now.has(key));
}

const pill = (className, label, icon, text) =>
  `<span class="results-stat ${className}" role="img" aria-label="${label}"><span class="results-stat-icon" aria-hidden="true">${icon}</span><span class="results-stat-value">${text}</span></span>`;

function heroMarkup(saved, total) {
  const stars = starRating(saved, total);
  if (!stars)
    return `<div class="results-hero results-paw" role="img" aria-label="No animals delivered yet. Give it another go.">${iconMarkup('paw')}</div>`;
  const star = (index) => `<span class="results-star${index < stars ? ' is-filled' : ''}">${iconMarkup('star')}</span>`;
  return `<div class="results-hero results-stars" role="img" aria-label="${stars} of ${MAX_STARS} stars">${Array.from({ length: MAX_STARS }, (_, index) => star(index)).join('')}</div>`;
}

// The shared bone glyph (the one in the balance pill), so bones look the same wherever they show.
const BONE = '<span class="currency-bone"></span>';

// A reward of 0 reads as a badge when the meadow already had a best, so a replay never looks like a failure. A first
// attempt has no best to stand on, so it keeps its honest `+0`.
function statsMarkup({ saved, total, seconds, reward, hadBest }) {
  const bones =
    reward > 0 || !hadBest
      ? pill('results-bones', `${boneCount(reward)} earned`, BONE, `+${formatBones(reward)}`)
      : pill('results-bones results-best', 'No new bones: your best for this meadow still stands', BONE, 'Best');
  return `<div class="results-stats">${pill('results-delivered', `${saved} of ${total} animals delivered`, iconMarkup('flock'), `${saved}/${total}`)}${pill('results-time', `Time ${spokenDuration(seconds)}`, iconMarkup('timer'), formatDuration(seconds))}${bones}</div>`;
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
 * bone pills, and the action bar. `reward` is the bones this run earned and `hadBest` says the meadow already had
 * a best before it (a zero reward is then the Best badge, not +0). `hasNext` is false on the last meadow, `bones`
 * is the balance the Kennel tile speaks and `kennelDot` marks that tile when this result made something affordable.
 */
export function resultsMarkup({ saved, total, seconds, reward, hadBest, hasNext, bones, kennelDot }) {
  return `<div class="results">${heroMarkup(saved, total)}${statsMarkup({ saved, total, seconds, reward, hadBest })}${actionsMarkup({ saved, hasNext, bones, kennelDot })}</div>`;
}
