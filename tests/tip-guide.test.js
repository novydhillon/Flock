import test from 'node:test';
import assert from 'node:assert/strict';
import { BASICS, HERD_SECONDS, createTipGuide, cuesFor } from '../src/ui/tip-guide.js';

const run = (guide, seconds, actions = [], dt = 0.05) => {
  for (let elapsed = 0; elapsed < seconds - 1e-9; elapsed += dt) guide.step(dt, actions);
};

test('cuesFor turns the mechanics to teach into cues, and ignores one with no action to ask for', () => {
  assert.deepEqual(cuesFor(['basics']), ['move', 'herd', 'bark']);
  assert.deepEqual(cuesFor(['split-trail']), ['trail']);
  assert.deepEqual(cuesFor(['gate']), ['gate']);
  assert.deepEqual(cuesFor([]), []);
  assert.deepEqual(cuesFor(['basics', 'gate']), [...BASICS, 'gate']);
});

test('each cue waits for its action and the next one follows', () => {
  const guide = createTipGuide(BASICS, 10);
  assert.equal(guide.current(), 'move');
  assert.equal(guide.step(0.05, []), false, 'nothing changed, nothing to redraw');
  assert.equal(guide.step(0.05, ['move']), true);
  assert.equal(guide.current(), 'herd');
  run(guide, HERD_SECONDS - 0.2, ['pushing']);
  assert.equal(guide.current(), 'herd', 'a short push is not herding');
  run(guide, 0.5, ['pushing']);
  assert.equal(guide.current(), 'bark');
  assert.equal(guide.step(0.05, ['bark']), true);
  assert.equal(guide.current(), null);
});

test('pushing adds up over separate pushes', () => {
  const guide = createTipGuide(['herd'], 100);
  for (let i = 0; i < 10; i++) {
    run(guide, 0.2, ['pushing']);
    run(guide, 0.2, []);
  }
  assert.equal(guide.current(), null, 'ten 0.2 s pushes are 2 s of herding');
});

test('a cue gives way after its dwell, never sooner', () => {
  const guide = createTipGuide(BASICS, 10);
  run(guide, 9.9);
  assert.equal(guide.current(), 'move');
  run(guide, 0.2);
  assert.equal(guide.current(), 'herd');
  // The steps left over after the first cue gave way (up to 0.15 s) already count toward the next one.
  run(guide, 9.7);
  assert.equal(guide.current(), 'herd', 'the next cue gets a dwell of its own');
  run(guide, 0.5);
  assert.equal(guide.current(), 'bark');
  run(guide, 10.1);
  assert.equal(guide.current(), null);
});

test('an action done before its cue came up skips that cue', () => {
  const guide = createTipGuide(BASICS, 10);
  guide.step(0.05, ['bark']);
  assert.equal(guide.current(), 'move', 'the cue in front is still the one not done');
  guide.step(0.05, ['move']);
  assert.equal(guide.current(), 'herd');
  run(guide, HERD_SECONDS + 0.1, ['pushing']);
  assert.equal(guide.current(), null, 'bark was done at the start, so it never shows');
});

test('one frame can finish several cues at once without flashing the ones between', () => {
  const guide = createTipGuide(BASICS, 10);
  guide.step(0.05, ['move', 'bark']);
  assert.equal(guide.current(), 'herd');
  const seen = [];
  const watched = createTipGuide(BASICS, 10);
  seen.push(watched.current());
  watched.step(0.05, ['move', 'bark', 'herd']);
  seen.push(watched.current());
  assert.deepEqual(seen, ['move', null]);
});

test('time that is not played adds nothing: a frame is only counted when it is stepped', () => {
  const guide = createTipGuide(BASICS, 10);
  run(guide, 9);
  // A pause means the controller does not call step; a stray zero, negative or non-finite step adds nothing either.
  for (const dt of [0, -5, NaN, Infinity, undefined]) guide.step(dt, []);
  assert.equal(guide.current(), 'move');
  run(guide, 1.1);
  assert.equal(guide.current(), 'herd');
});

test('dismissing ends the cues for good, and a meadow with nothing to teach has none', () => {
  const guide = createTipGuide(BASICS, 10);
  guide.dismiss();
  assert.equal(guide.current(), null);
  guide.step(0.05, ['move']);
  assert.equal(guide.current(), null);
  const quiet = createTipGuide([], 10);
  assert.equal(quiet.current(), null);
  assert.equal(quiet.step(1, ['move']), false);
});

test('a mechanic with no action simply times out, and the gate cue ends when the gate is used', () => {
  const trail = createTipGuide(['trail'], 10);
  trail.step(0.05, ['move', 'bark']);
  assert.equal(trail.current(), 'trail', 'nothing the player does satisfies it');
  run(trail, 10.1);
  assert.equal(trail.current(), null);
  const gate = createTipGuide(['gate'], 10);
  gate.step(0.05, ['gate']);
  assert.equal(gate.current(), null);
});
