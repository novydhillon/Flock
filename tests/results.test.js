import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { defaultProfile } from '../src/progression/profile.js';
import { buyDogTraining } from '../src/progression/dog-training.js';
import { adoptKennelDog } from '../src/progression/kennel.js';
import {
  MAX_STARS,
  formatDuration,
  newlyAffordable,
  resultsMarkup,
  resultsTitle,
  starRating,
  stillAffordable,
} from '../src/ui/results.js';

const base = {
  saved: 5,
  total: 5,
  seconds: 42.9,
  reward: 120,
  hasNext: true,
  hadBest: false,
  bones: 120,
  kennelDot: false,
};
function show(overrides = {}) {
  const { document } = new JSDOM(`<div id="card">${resultsMarkup({ ...base, ...overrides })}</div>`).window;
  return document.getElementById('card');
}
const profile = (overrides) => ({ ...defaultProfile(), ...overrides });

test('stars: three only for every animal, none when nothing came home, two from half, otherwise one', () => {
  const stars = (saved, total) => starRating(saved, total);
  assert.equal(MAX_STARS, 3);
  assert.deepEqual([stars(5, 5), stars(4, 5), stars(3, 5), stars(2, 5), stars(1, 5), stars(0, 5)], [3, 2, 2, 1, 1, 0]);
  assert.deepEqual([stars(1, 2), stars(1, 3), stars(1, 1), stars(10, 20), stars(9, 20)], [2, 1, 3, 2, 1]);
  assert.equal(stars(1, 100), 1, 'any delivery earns at least one star');
  assert.equal(stars(99, 100), 2, 'one short of everyone is never three');
});

test('stars: degenerate input never invents stars', () => {
  assert.equal(starRating(0, 0), 0);
  assert.equal(starRating(3, 0), 0, 'no livestock to deliver');
  assert.equal(starRating(-2, 5), 0);
  assert.equal(starRating(Number.NaN, 5), 0);
  assert.equal(starRating(6, 5), 3, 'a count above the total still caps at three');
});

test('titles match what happened', () => {
  assert.equal(resultsTitle(5, 5), 'Everyone’s home');
  assert.equal(resultsTitle(2, 5), 'A flock brought home');
  assert.equal(resultsTitle(0, 5), 'Try this meadow again');
  assert.equal(resultsTitle(0, 0), 'Try this meadow again');
});

test('durations read m:ss and survive odd input', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(42.9), '0:42');
  assert.equal(formatDuration(61), '1:01');
  assert.equal(formatDuration(600), '10:00');
  assert.equal(formatDuration(4000), '66:40');
  assert.equal(formatDuration(-5), '0:00');
  assert.equal(formatDuration(Number.NaN), '0:00');
});

test('all delivered: three filled stars under one spoken label, three pills and the full action bar', () => {
  const card = show();
  const stars = card.querySelector('.results-stars');
  assert.equal(stars.getAttribute('role'), 'img');
  assert.equal(stars.getAttribute('aria-label'), '3 of 3 stars');
  assert.equal(stars.querySelectorAll('.results-star.is-filled').length, 3);
  assert.equal(card.querySelectorAll('[aria-label*="star"]').length, 1, 'one label for the stars, not three');
  assert.equal(card.querySelector('.results-paw'), null);

  assert.equal(card.querySelector('.results-delivered').textContent, '5/5');
  assert.equal(card.querySelector('.results-delivered').getAttribute('aria-label'), '5 of 5 animals delivered');
  assert.equal(card.querySelector('.results-time').textContent, '0:42');
  assert.equal(card.querySelector('.results-time').getAttribute('aria-label'), 'Time 42 seconds');
  assert.equal(card.querySelector('.results-bones').textContent, '+120');
  assert.equal(card.querySelector('.results-bones').getAttribute('aria-label'), '120 bones earned');
  assert.equal(card.querySelectorAll('.results-stat').length, 3);

  const next = card.querySelector('#next');
  assert.equal(next.textContent, 'Next');
  assert.equal(next.getAttribute('aria-label'), 'Next meadow');
  assert.deepEqual(
    [...card.querySelectorAll('.results-tile')].map((tile) => tile.id),
    ['replay', 'reward-kennel', 'reward-home'],
  );
});

test('some delivered: a partial rating, filled and empty stars', () => {
  const card = show({ saved: 2, total: 5, reward: 32, seconds: 65 });
  assert.equal(card.querySelector('.results-stars').getAttribute('aria-label'), '1 of 3 stars');
  assert.equal(card.querySelectorAll('.results-star.is-filled').length, 1);
  assert.equal(card.querySelectorAll('.results-star').length, 3);
  assert.equal(card.querySelector('.results-time').textContent, '1:05');
  assert.equal(card.querySelector('.results-time').getAttribute('aria-label'), 'Time 1 minute 5 seconds');
  assert.equal(card.querySelector('#next').textContent, 'Next');
});

test('none delivered: a gentle paw instead of stars, Retry leads and Replay is not offered twice', () => {
  const card = show({ saved: 0, total: 5, reward: 0 });
  assert.equal(card.querySelector('.results-stars'), null);
  assert.equal(card.querySelectorAll('.results-star').length, 0);
  const paw = card.querySelector('.results-paw');
  assert.equal(paw.getAttribute('role'), 'img');
  assert.match(paw.getAttribute('aria-label'), /another go/);
  assert.ok(paw.querySelector('svg'));
  assert.equal(card.querySelector('.results-delivered').textContent, '0/5');
  assert.equal(card.querySelector('#next').textContent, 'Retry');
  assert.equal(card.querySelector('#replay'), null);
  assert.ok(card.querySelector('#reward-kennel') && card.querySelector('#reward-home'));
  assert.equal(card.querySelector('.results-best'), null, 'nothing to beat yet');
});

test('a replay that earns nothing shows a best-already badge, never +0', () => {
  const card = show({ saved: 3, total: 5, reward: 0, hadBest: true });
  const bones = card.querySelector('.results-bones');
  assert.equal(bones.textContent, 'Best');
  assert.ok(bones.classList.contains('results-best'));
  assert.match(bones.getAttribute('aria-label'), /No new bones.*best/);
  assert.doesNotMatch(card.textContent, /\+0/);
});

test('a replay that delivers nothing after a scored run is the badge too; a first attempt keeps +0', () => {
  const replay = show({ saved: 0, total: 5, reward: 0, hadBest: true });
  assert.equal(replay.querySelector('.results-bones').textContent, 'Best');
  assert.ok(replay.querySelector('.results-best'));
  assert.doesNotMatch(replay.textContent, /\+0/);
  const first = show({ saved: 0, total: 5, reward: 0, hadBest: false });
  assert.equal(first.querySelector('.results-bones').textContent, '+0');
  assert.equal(first.querySelector('.results-bones').getAttribute('aria-label'), '0 bones earned');
  assert.equal(first.querySelector('.results-best'), null, 'nothing to stand on yet');
  assert.equal(show({ saved: 4, reward: 32, hadBest: true }).querySelector('.results-bones').textContent, '+32');
});

test('bones use the same horizontal bone glyph as the balance pill', () => {
  for (const hadBest of [false, true]) {
    const bones = show({ reward: hadBest ? 0 : 10, hadBest }).querySelector('.results-bones');
    assert.ok(bones.querySelector('.currency-bone'), 'the shared bone');
    assert.equal(bones.querySelector('svg'), null, 'not the diagonal icon-set bone');
  }
});

test('bone amounts use the shared grouping and unit', () => {
  const card = show({ reward: 1200, bones: 1 });
  assert.equal(card.querySelector('.results-bones').textContent, '+1,200');
  assert.equal(card.querySelector('.results-bones').getAttribute('aria-label'), '1,200 bones earned');
  assert.equal(show({ reward: 1 }).querySelector('.results-bones').getAttribute('aria-label'), '1 bone earned');
  assert.equal(card.querySelector('#reward-kennel').getAttribute('aria-label'), '1 bone. Visit the kennel');
});

test('the last meadow has no Next: Replay leads, and Retry still leads when nothing was delivered', () => {
  const last = show({ hasNext: false });
  assert.equal(last.querySelector('#next'), null);
  assert.equal(last.querySelector('#replay').textContent, 'Replay');
  assert.ok(last.querySelector('#replay').classList.contains('primary'));
  assert.deepEqual(
    [...last.querySelectorAll('.results-tile')].map((tile) => tile.id),
    ['reward-kennel', 'reward-home'],
  );
  const failed = show({ hasNext: false, saved: 0, reward: 0 });
  assert.equal(failed.querySelector('#next').textContent, 'Retry');
  assert.equal(failed.querySelector('#replay'), null);
});

test('icon tiles are buttons with tooltips and spoken names; the kennel dot has a text equivalent', () => {
  const card = show({ kennelDot: true, bones: 80 });
  for (const tile of card.querySelectorAll('.results-tile')) {
    assert.equal(tile.tagName, 'BUTTON');
    assert.equal(tile.type, 'button');
    assert.ok(tile.hasAttribute('data-tooltip'), `${tile.id} has a tooltip`);
    assert.ok(tile.getAttribute('aria-label'), `${tile.id} has a name`);
    assert.equal(tile.textContent.trim(), '', 'an icon tile has no visible text');
    assert.ok(tile.querySelector('svg'));
  }
  const kennel = card.querySelector('#reward-kennel');
  assert.ok(kennel.querySelector('.results-dot'));
  assert.equal(kennel.querySelector('.results-dot').getAttribute('aria-hidden'), 'true');
  assert.match(kennel.getAttribute('aria-label'), /^80 bones\. Visit the kennel\. .*affordable/);
  assert.equal(card.querySelector('#reward-home').getAttribute('aria-label'), 'Home');

  const quiet = show({ bones: 80 }).querySelector('#reward-kennel');
  assert.equal(quiet.querySelector('.results-dot'), null);
  assert.equal(quiet.getAttribute('aria-label'), '80 bones. Visit the kennel');
});

test('the results say animals, never robots, and keep no score line or eyebrow', () => {
  for (const overrides of [{}, { saved: 0, reward: 0 }, { saved: 2, reward: 0 }, { hasNext: false }]) {
    const card = show(overrides);
    const spoken = [...card.querySelectorAll('[aria-label]')].map((node) => node.getAttribute('aria-label'));
    assert.doesNotMatch(`${card.textContent} ${spoken.join(' ')}`, /robot|score|best \d|\d+ \/ \d+/i);
    assert.equal(card.querySelector('.eyebrow, h1, h2, p'), null);
  }
});

test('newly affordable: lists only what this result made affordable', () => {
  const before = profile({ points: 0, highestLevel: 0 });
  const earned = profile({ points: 80, highestLevel: 1, completedLevels: [0] });
  assert.deepEqual(newlyAffordable(before, earned), ['train:buddy:speed:0'], 'speed training opens at meadow 2 for 80');
  assert.deepEqual(newlyAffordable(earned, earned), [], 'a replay that changes nothing');
  assert.deepEqual(
    newlyAffordable(profile({ points: 200, highestLevel: 1 }), profile({ points: 280, highestLevel: 1 })),
    [],
  );
});

test('newly affordable needs the balance, the meadow and an item the player does not already own', () => {
  const some = (from, to) => newlyAffordable(from, to).length > 0;
  assert.equal(some(profile({ points: 0 }), profile({ points: 50, highestLevel: 1 })), false, 'too poor');
  assert.equal(some(profile({ points: 0 }), profile({ points: 500, highestLevel: 0 })), false, 'gated');
  // Bones alone: meadow 2 is already reached, only the balance moves from just short to enough.
  assert.equal(some(profile({ points: 79, highestLevel: 1 }), profile({ points: 80, highestLevel: 1 })), true);
  // Gating alone: the bones were already there, the result opened the meadow.
  assert.equal(some(profile({ points: 80, highestLevel: 0 }), profile({ points: 80, highestLevel: 1 })), true);
});

test('newly affordable tolerates a missing or empty profile', () => {
  assert.deepEqual(newlyAffordable(undefined, undefined), []);
  assert.deepEqual(newlyAffordable({}, {}), []);
  assert.deepEqual(
    newlyAffordable(profile({ points: 0 }), { ...profile({ points: 80, highestLevel: 1 }), kennel: null }),
    [],
  );
});

test('the dot follows the result, not later purchases: adopting elsewhere never turns it on', () => {
  // Rich player on meadow 61: everything was already affordable, so a +10 result newly offers nothing.
  const before = profile({ points: 5000, highestLevel: 60, completedLevels: [0] });
  const after = { ...structuredClone(before), points: 5010 };
  const offered = newlyAffordable(before, after);
  assert.deepEqual(offered, []);
  const adopted = structuredClone(after);
  assert.equal(adoptKennelDog(adopted, 'dog-3').ok, true);
  assert.equal(
    stillAffordable(offered, adopted),
    false,
    'a new dog adds training offers, none of them from this result',
  );
  assert.equal(stillAffordable([], adopted), false);
});

test('the dot goes away when the newly affordable item is bought, and stays while any one remains', () => {
  const before = profile({ points: 0, highestLevel: 0 });
  const earned = profile({ points: 80, highestLevel: 1, completedLevels: [0] });
  const offered = newlyAffordable(before, earned);
  assert.equal(stillAffordable(offered, earned), true);
  const trained = structuredClone(earned);
  assert.equal(buyDogTraining(trained, 'buddy', 'speed').ok, true);
  assert.equal(stillAffordable(offered, trained), false, 'bought, and the next step is a different offer');

  const rich = profile({ points: 2000, highestLevel: 20 });
  const richer = { ...structuredClone(rich), points: 4000, highestLevel: 45 };
  const many = newlyAffordable(rich, richer);
  assert.ok(many.length > 1);
  const adoptedOne = structuredClone(richer);
  assert.equal(adoptKennelDog(adoptedOne, 'dog-10').ok, true);
  assert.equal(stillAffordable(many, adoptedOne), true, 'other offers from the result remain');
  assert.equal(stillAffordable(many, { ...adoptedOne, points: 0 }), false, 'spent down: nothing is affordable');
});
