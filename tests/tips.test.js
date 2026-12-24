import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { ICON_NAMES } from '../src/ui/icons.js';
import { cuesFor } from '../src/ui/tip-guide.js';
import {
  controlsCardAnnouncement,
  controlsCardMarkup,
  cueContent,
  initialInputKind,
  inputKindOf,
} from '../src/ui/tips.js';

const CUES = ['move', 'herd', 'bark', 'trail', 'gate'];

test('every cue the guide can ask for has an icon from the set and two to five words, for each input', () => {
  assert.deepEqual([...new Set(cuesFor(['basics', 'split-trail', 'gate']))].sort(), [...CUES].sort());
  for (const kind of ['touch', 'keys'])
    for (const cue of CUES) {
      const { icon, text } = cueContent(cue, kind, 'Pip');
      assert.ok(ICON_NAMES.includes(icon), `${cue}/${kind} uses ${icon}`);
      const words = text.split(/\s+/);
      assert.ok(words.length >= 2 && words.length <= 5, `"${text}" is ${words.length} words`);
      assert.doesNotMatch(text, /[.!]$/, 'a cue is a label, not a sentence');
    }
});

test('the move cue follows the input and names the dog, and has a fallback when there is no name', () => {
  assert.deepEqual(cueContent('move', 'touch', 'Pip'), { icon: 'drag', text: 'Drag to move Pip' });
  assert.deepEqual(cueContent('move', 'keys', 'Daisy'), { icon: 'keys', text: 'WASD to move Daisy' });
  assert.equal(cueContent('move', 'touch', '').text, 'Drag to move your dog');
  assert.equal(cueContent('move', 'keys', undefined).text, 'WASD to move your dog');
  assert.equal(cueContent('bark', 'touch').text, 'Double-tap to woof');
  assert.equal(cueContent('bark', 'keys').text, 'Space to woof');
  assert.equal(cueContent('herd', 'touch', 'Pip').text, cueContent('herd', 'keys', 'Pip').text);
});

test('an unknown cue is an error', () => {
  assert.throws(() => cueContent('fly', 'touch'), /Unknown tip cue: fly/);
});

test('the input starts from the device and follows only input that plays the game', () => {
  assert.equal(initialInputKind(true), 'keys');
  assert.equal(initialInputKind(false), 'touch');
  for (const key of ['w', 'A', 's', 'D', 'ArrowUp', 'ArrowLeft', ' '])
    assert.equal(inputKindOf({ type: 'keydown', key }), 'keys', key);
  for (const key of ['Tab', 'Escape', 'Enter', 'Shift', 'p'])
    assert.equal(inputKindOf({ type: 'keydown', key }), null, key);
  assert.equal(inputKindOf({ type: 'pointerdown' }), 'touch');
  for (const type of ['pointerup', 'pointermove', 'keyup', 'click', 'resize'])
    assert.equal(inputKindOf({ type }), null, type);
});

test('the controls card shows Move, Herd and Bark side by side, each an icon, a word and how to do it', () => {
  for (const kind of ['touch', 'keys']) {
    const card = new JSDOM(`<div>${controlsCardMarkup(kind)}</div>`).window.document;
    const items = [...card.querySelectorAll('.tip-card-item')];
    assert.deepEqual(
      items.map((item) => item.querySelector('.tip-card-label').textContent),
      ['Move', 'Herd', 'Bark'],
    );
    for (const item of items) {
      assert.equal(item.querySelectorAll('svg').length, 1, 'one icon each');
      assert.ok(item.querySelector('.tip-card-how').textContent.length > 0);
    }
    assert.equal(card.querySelector('.tip-card-items').getAttribute('aria-hidden'), 'true', 'read once, not twice');
    assert.equal(card.querySelector('.sr-only').textContent, controlsCardAnnouncement(kind));
  }
  const how = (kind) =>
    [...new JSDOM(controlsCardMarkup(kind)).window.document.querySelectorAll('.tip-card-how')].map(
      (n) => n.textContent,
    );
  assert.deepEqual(how('touch'), ['Drag', 'Walk behind', 'Double-tap']);
  assert.deepEqual(how('keys'), ['WASD', 'Walk behind', 'Space']);
});

test('the card announcement says what each control does for the input in use', () => {
  assert.match(
    controlsCardAnnouncement('touch'),
    /^Controls\. Move: drag anywhere\..*Bark: double-tap or press Woof\.$/,
  );
  assert.match(controlsCardAnnouncement('keys'), /Move: WASD or the arrow keys\..*Bark: press Space\.$/);
});
