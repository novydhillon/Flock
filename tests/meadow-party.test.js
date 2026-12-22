import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { defaultProfile } from '../src/progression/profile.js';
import { KENNEL_CATALOG, adoptKennelDog, buyKennelSlot } from '../src/progression/kennel.js';
import { mountMeadowParty } from '../src/ui/meadow-party.js';

function open(profile, { kennel = true, observer = false } = {}) {
  const { window } = new JSDOM('<main></main>');
  const root = window.document.querySelector('main');
  const events = [];
  const previews = [];
  const balances = [];
  const shortcuts = [];
  const observers = [];
  if (observer)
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
  const dispose = mountMeadowParty(root, {
    profile,
    onConfirm: (draft) => events.push(draft),
    onBalance: (points) => balances.push(points),
    onKennel: kennel ? () => shortcuts.push('kennel') : undefined,
    mountPreview: () => ({ show: (dogs) => previews.push(dogs), dispose: () => previews.push([]) }),
  });
  return {
    root,
    events,
    balances,
    previews,
    shortcuts,
    observers,
    dispose,
    position: (number) => root.querySelector(`[data-party-position="${number}"]`),
    dog: (id) => root.querySelector(`[data-party-dog="${id}"]`),
    kennelButton: () => root.querySelector('#party-kennel'),
    clear: () => root.querySelector('.party-clear').click(),
    confirm: () => root.querySelector('.primary').click(),
  };
}

const labelOf = (node) => node.getAttribute('aria-label');
const unavailable = (node) => node.getAttribute('aria-disabled') === 'true';

test('opening a partner stages the price, Buddy and the lineup together until entering the meadow', () => {
  const profile = {
    ...defaultProfile(),
    highestLevel: 19,
    points: 600,
    kennel: { dogs: [{ id: 'pip', catalogId: 'pip' }], lineup: ['pip'] },
  };
  const original = structuredClone(profile);
  for (const finish of ['abandon', 'confirm']) {
    const ui = open(profile);
    assert.equal(ui.root.querySelector('select'), null);
    assert.equal(ui.dog('pip'), null);
    assert.doesNotMatch(ui.root.textContent, /slot/i);
    assert.equal(ui.root.querySelectorAll('[data-party-position]').length, 3);
    assert.equal(ui.position(3).querySelector('.currency-bone'), null);
    assert.ok(ui.position(2).querySelector('.party-price .currency-bone'));
    assert.equal(ui.position(2).querySelector('.party-price').textContent, '600');
    assert.equal(unavailable(ui.position(2)), false);
    assert.equal(unavailable(ui.position(3)), true);
    assert.deepEqual(
      ui.previews.at(-1).map((dog) => dog.id),
      ['pip'],
    );
    ui.position(2).click();
    assert.deepEqual(
      ui.previews.at(-1).map((dog) => dog.id),
      ['pip', 'buddy'],
    );
    assert.equal(labelOf(ui.position(2)), 'Partner 1: Buddy');
    assert.equal(ui.root.querySelector('.secondary'), null, 'leaving is the dialog header, not a Cancel button');
    assert.deepEqual(ui.balances.slice(0, 1), [600], 'the header balance starts at the whole wallet');
    assert.equal(ui.balances.at(-1), 0, 'and follows the draft as a partner is opened');
    assert.match(ui.root.querySelector('.party-entry-cost').textContent, /600 bones/);
    assert.deepEqual(ui.events, []);
    if (finish === 'confirm') ui.confirm();
    ui.dispose();
    assert.deepEqual(ui.previews.at(-1), []);
    assert.deepEqual(profile, original);
    if (finish === 'abandon') assert.deepEqual(ui.events, [], 'abandoning the picker confirms nothing');
    else {
      const [draft] = ui.events;
      assert.equal(draft.points, 0);
      assert.deepEqual(draft.kennel.lineup, ['pip', 'buddy', null]);
    }
  }
});

test('same-name dogs stay distinct through assignment, swaps, and clearing an optional partner', () => {
  const profile = { ...defaultProfile(), highestLevel: 59, points: 7000 };
  for (const pos of [2, 3]) buyKennelSlot(profile, pos);
  const { dog: first } = adoptKennelDog(profile, 'dog-3', 'Fern');
  const { dog: second } = adoptKennelDog(profile, 'dog-3', 'Fern');
  const ui = open(profile);
  ui.position(3).click();
  assert.equal(unavailable(ui.dog('buddy')), true);
  assert.notEqual(ui.dog(first.id).textContent, ui.dog(second.id).textContent);
  assert.match(labelOf(ui.dog(first.id)), /^Fern, dog 1\./);
  assert.match(labelOf(ui.dog(second.id)), /^Fern, dog 2\./);
  ui.dog(first.id).click();
  assert.equal(ui.root.ownerDocument.activeElement, ui.position(3));
  ui.position(1).click();
  assert.equal(ui.root.querySelector('.party-clear'), null);
  ui.dog(first.id).click();
  assert.match(labelOf(ui.position(3)), /Buddy/);
  ui.position(3).click();
  ui.clear();
  ui.confirm();
  assert.deepEqual(ui.events[0].kennel.lineup, [first.id, null, null]);
  assert.deepEqual(profile.kennel.lineup, ['buddy', null, null]);
});

test('partner opening shows the missing balance and sequential purchase gate, and never spends when unavailable', () => {
  const profile = { ...defaultProfile(), highestLevel: 59, points: 599 };
  const ui = open(profile);
  assert.equal(unavailable(ui.position(2)), true);
  assert.equal(ui.position(2).disabled, false, 'aria-disabled, not disabled, so the tooltip can say why');
  assert.equal(ui.position(2).hasAttribute('data-tooltip'), true);
  assert.equal(labelOf(ui.position(2)), 'Open Partner 1 for 600 bones. Need 1 bone more');
  assert.match(labelOf(ui.position(3)), /Open Partner 1 first/);
  for (const number of [2, 3]) {
    ui.position(number).click();
    ui.position(number).dispatchEvent(new ui.root.ownerDocument.defaultView.KeyboardEvent('keydown', { key: 'Enter' }));
    ui.position(number).dispatchEvent(new ui.root.ownerDocument.defaultView.KeyboardEvent('keydown', { key: ' ' }));
  }
  assert.equal(ui.root.querySelector('.party-picker').hidden, true, 'an unavailable position selects nothing');
  assert.deepEqual(ui.balances, [599], 'and spends nothing from the draft');
  ui.confirm();
  assert.deepEqual(ui.events[0], profile);
});

test('locked partner positions show a lock and the meadow badge, and read as locked', () => {
  const profile = { ...defaultProfile(), highestLevel: 5, points: 99999 };
  const ui = open(profile);
  const badge = (number) => ui.position(number).querySelector('.party-lock-badge');
  assert.ok(badge(2).querySelector('svg.party-lock-icon'), 'a lock icon');
  assert.equal(badge(2).textContent, '20');
  assert.equal(badge(3).textContent, '40');
  assert.equal(ui.position(2).querySelector('.party-price'), null, 'a locked position has no price');
  assert.equal(labelOf(ui.position(2)), 'Partner 1, locked until Meadow 20');
  assert.equal(labelOf(ui.position(3)), 'Partner 2, locked until Meadow 40');
  for (const number of [2, 3]) {
    assert.equal(unavailable(ui.position(number)), true);
    assert.equal(ui.position(number).hasAttribute('data-tooltip'), true);
    ui.position(number).click();
  }
  assert.equal(ui.root.querySelector('.party-picker').hidden, true);
  assert.deepEqual(ui.balances, [99999], 'bones are never staged for a locked position');
});

test('every position card has a spaced, readable label, and a first partner without Buddy says it brings him', () => {
  const profile = {
    ...defaultProfile(),
    highestLevel: 59,
    points: 12345,
    kennel: { dogs: [{ id: 'pip', catalogId: 'pip' }], lineup: ['pip'] },
  };
  const ui = open(profile);
  assert.equal(labelOf(ui.position(1)), 'Player: Pip');
  assert.equal(labelOf(ui.position(2)), 'Open Partner 1 for 600 bones. Includes Buddy');
  for (const number of [1, 2, 3]) assert.doesNotMatch(labelOf(ui.position(number)), /Partner \d[A-Z]|PlayerBuddy/);
  assert.equal(ui.balances.at(-1), 12345);
  ui.position(1).click();
  assert.equal(ui.root.querySelectorAll('.party-dog').length, 1, 'one dog: one card');
  assert.equal(ui.root.querySelector('.party-clear'), null, 'the Player cannot be cleared');
  assert.equal(ui.root.querySelector('.party-picker').getAttribute('aria-label'), 'Choose a dog for Player');
});

test('all three positions open: partners start empty, Clear is offered only for a filled partner', () => {
  const profile = { ...defaultProfile(), highestLevel: 59, points: 7000 };
  for (const pos of [2, 3]) buyKennelSlot(profile, pos);
  const { dog } = adoptKennelDog(profile, 'dog-3');
  const ui = open(profile);
  assert.equal(ui.root.querySelectorAll('.party-price').length, 0, 'no prices once everything is open');
  assert.equal(ui.root.querySelector('.party-entry-cost').hidden, true);
  assert.equal(labelOf(ui.position(3)), 'Partner 2: empty');
  ui.position(3).click();
  assert.equal(ui.root.querySelector('.party-clear'), null, 'nothing to clear in an empty position');
  ui.position(2).click();
  ui.dog(dog.id).click();
  ui.position(2).click();
  assert.equal(labelOf(ui.root.querySelector('.party-clear')), 'Clear Partner 1');
});

test('ten dogs with copies and long custom names stay in one sideways strip with a scroll cue', () => {
  const profile = { ...defaultProfile(), highestLevel: 99, points: 99999 };
  for (const entry of KENNEL_CATALOG.filter((candidate) => candidate.cost && !candidate.once))
    adoptKennelDog(profile, entry.id, entry.id === 'dog-3' ? 'Fern' : undefined);
  adoptKennelDog(profile, 'dog-4', 'Fern');
  const long = 'Sir Barksalot of the Northern Meadows 3rd';
  assert.ok(adoptKennelDog(profile, 'dog-5', long).dog.name.length >= 38, 'the longest name the kennel keeps');
  for (const slot of [2, 3]) buyKennelSlot(profile, slot);
  const ui = open(profile, { observer: true });
  ui.position(2).click();
  const strip = ui.root.querySelector('.party-dogs');
  const cards = [...strip.querySelectorAll('.party-dog')];
  assert.equal(cards.length, profile.kennel.dogs.length);
  assert.ok(cards.length >= 10);
  assert.ok(
    cards.some((card) => labelOf(card).startsWith(profile.kennel.dogs.find((dog) => dog.name.startsWith('Sir')).name)),
    'the full name is in the label',
  );
  assert.ok(
    cards.every((card) => card.querySelector('.party-name-text')),
    'the visible name is its own ellipsis span',
  );
  const fern = cards.filter((card) => card.querySelector('.party-name-text').textContent === 'Fern');
  assert.equal(fern.length, 2);
  assert.deepEqual(
    fern.map((card) => card.querySelector('.party-name-copy').textContent),
    ['1', '2'],
  );

  // jsdom has no layout, so give the strip a width and scroll it.
  const size = (scrollWidth, clientWidth) =>
    Object.defineProperties(strip, {
      scrollWidth: { value: scrollWidth, configurable: true },
      clientWidth: { value: clientWidth, configurable: true },
    });
  size(1200, 300);
  strip.dispatchEvent(new strip.ownerDocument.defaultView.Event('scroll'));
  assert.equal(strip.classList.contains('can-scroll-end'), true);
  assert.equal(strip.classList.contains('can-scroll-start'), false);
  strip.scrollLeft = 900;
  strip.dispatchEvent(new strip.ownerDocument.defaultView.Event('scroll'));
  assert.equal(strip.classList.contains('can-scroll-start'), true);
  assert.equal(strip.classList.contains('can-scroll-end'), false);
  size(300, 300);
  strip.scrollLeft = 0;
  strip.dispatchEvent(new strip.ownerDocument.defaultView.Event('scroll'));
  assert.equal(strip.classList.contains('can-scroll-start') || strip.classList.contains('can-scroll-end'), false);

  assert.equal(ui.observers.length, 1);
  assert.deepEqual([...ui.observers[0].watching], [strip], 'the strip is watched for size changes');
  ui.dispose();
  assert.equal(ui.observers[0].watching.size, 0, 'and released when the picker closes');
});

test('a blocked dog is aria-disabled with the reason and cannot be assigned', () => {
  const profile = { ...defaultProfile(), highestLevel: 59, points: 7000 };
  for (const pos of [2, 3]) buyKennelSlot(profile, pos);
  adoptKennelDog(profile, 'dog-3', 'Fern');
  const ui = open(profile);
  ui.position(3).click();
  const buddy = ui.dog('buddy');
  assert.equal(unavailable(buddy), true);
  assert.match(labelOf(buddy), /Choose a new Player first$/);
  buddy.click();
  assert.equal(ui.root.querySelector('.party-picker').hidden, false, 'the picker stays open');
  ui.confirm();
  assert.deepEqual(ui.events[0].kennel.lineup, ['buddy', null, null]);
});

test('the Kennel shortcut hands over without confirming or charging, and warns when it will discard a draft', () => {
  const profile = {
    ...defaultProfile(),
    highestLevel: 19,
    points: 700,
    kennel: { dogs: [{ id: 'pip', catalogId: 'pip' }], lineup: ['pip'] },
  };
  const original = structuredClone(profile);
  const ui = open(profile);
  assert.equal(labelOf(ui.kennelButton()), 'Visit the kennel');
  assert.equal(ui.kennelButton().hasAttribute('data-tooltip'), true);
  ui.position(2).click();
  assert.match(labelOf(ui.kennelButton()), /Unsaved team changes are discarded/);
  ui.kennelButton().click();
  assert.deepEqual(ui.shortcuts, ['kennel']);
  assert.deepEqual(ui.events, [], 'the shortcut never enters the meadow');
  assert.deepEqual(profile, original, 'and never touches the saved profile');
  ui.dispose();
  assert.deepEqual(profile, original);
});

test('without a Kennel handler there is no shortcut, and while loading the shortcut and picker are inert', async () => {
  const bare = open({ ...defaultProfile() }, { kennel: false });
  assert.equal(bare.kennelButton(), null);

  const { window } = new JSDOM('<main></main>');
  const root = window.document.querySelector('main');
  let release;
  const shortcuts = [];
  mountMeadowParty(root, {
    profile: defaultProfile(),
    onConfirm: () => new Promise((resolve) => (release = resolve)),
    onKennel: () => shortcuts.push('kennel'),
    mountPreview: () => ({ show() {}, dispose() {} }),
  });
  root.querySelector('.primary').click();
  assert.equal(root.querySelector('#party-kennel').disabled, true);
  assert.equal(root.querySelector('.party-positions').inert, true);
  root.querySelector('#party-kennel').click();
  assert.deepEqual(shortcuts, []);
  release();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(root.querySelector('#party-kennel').disabled, false);
});

test('the footer is a plain row, not a sticky bar, so it never covers a card', () => {
  const ui = open(defaultProfile());
  const footer = ui.root.querySelector('.party-actions');
  assert.ok(footer.querySelector('.primary'));
  assert.equal(footer.parentElement.classList.contains('party-side'), true);
  assert.equal(footer.closest('.meadow-party').querySelector('.party-crew .dog-preview-crew') !== null, true);
});
