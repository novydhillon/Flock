import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { defaultProfile } from '../src/progression/profile.js';
import { adoptKennelDog, buyKennelSlot, grantKennelCatalog, KENNEL_CATALOG } from '../src/progression/kennel.js';
import { DOG_TRAINING_CATALOG, trainingAvailability } from '../src/progression/dog-training.js';
import { mountKennel } from '../src/ui/kennel-ui.js';

function kennelFixture(profile = defaultProfile()) {
  const { window } = new JSDOM('<main></main>');
  const root = window.document.querySelector('main');
  const changes = [];
  const previews = [];
  mountKennel(root, {
    profile,
    onChange: (changed) => changes.push(structuredClone(changed)),
    mountPreview: (stage, options) => ({
      show: (dogs) => previews.push({ stage, options, dogs }),
      dispose() {},
    }),
  });
  return { window, root, changes, previews };
}

test('kennel defaults to Buddy and keyboard browsing exposes unavailable dogs without changing the profile', () => {
  const { root, window, changes, previews } = kennelFixture();
  const cards = Array.from(root.querySelectorAll('[data-kennel-catalog]'));
  assert.equal(cards.length, 10);
  assert.equal(previews.at(-1).dogs[0].id, 'buddy');
  assert.equal(previews.at(-1).options.solo, true);
  assert.equal(cards[0].textContent, 'Buddy');
  assert.equal(root.querySelector('[data-kennel-dog="buddy"]').getAttribute('aria-pressed'), 'true');
  assert.equal(cards.at(-1).textContent, 'Rosie');
  assert.match(cards.at(-1).getAttribute('aria-label'), /locked/);
  assert.equal(cards.at(-1).querySelector('.kennel-portrait').dataset.coat, 'black-auburn-white');
  assert.equal(root.querySelector('select'), null);
  cards[0].focus();
  cards[0].dispatchEvent(new window.KeyboardEvent('keydown', { key: 'End', bubbles: true }));
  assert.equal(root.ownerDocument.activeElement, cards.at(-1));
  assert.deepEqual(previews.at(-1).dogs, [
    { id: 'dog-10', catalogId: 'dog-10', model: 'buddy', coat: 'black-auburn-white' },
  ]);
  assert.equal(cards.at(-1).getAttribute('aria-pressed'), 'true');
  assert.match(root.querySelector('.kennel-adoption-state').textContent, /Meadow 45/);
  assert.equal(root.querySelector('form').hidden, true);
  assert.deepEqual(changes, []);
});

test('Pip shows the meadow-three gate and can be adopted once for bones before buying a slot', () => {
  const locked = kennelFixture({ ...defaultProfile(), highestLevel: 1 }).root;
  locked.querySelector('[data-kennel-offer="pip"]').click();
  assert.match(locked.querySelector('.kennel-adoption-state').textContent, /Meadow 3/);
  assert.equal(locked.querySelector('form').hidden, true);

  const profile = { ...defaultProfile(), highestLevel: 2, points: 100 };
  const { root, changes } = kennelFixture(profile);
  root.querySelector('[data-kennel-offer="pip"]').click();
  assert.equal(root.querySelector('.kennel-adoption-price'), null, 'no second price badge floats in the preview');
  const adopt = root.querySelector('.kennel-adopt');
  assert.equal(adopt.querySelector('.kennel-price').textContent, '100', 'the price is on the Adopt button');
  assert.ok(adopt.querySelector('.kennel-price .currency-bone'));
  assert.equal(adopt.getAttribute('aria-label'), 'Adopt Pip for 100 bones');
  assert.equal(root.querySelector('.kennel-training').hidden, true, 'adoption controls replace the skills');
  assert.equal(root.querySelector('[data-kennel-train]'), null);
  adopt.click();
  assert.equal(profile.points, 0);
  assert.equal(profile.kennel.openedSlots, 1);
  assert.equal(root.querySelector('[data-kennel-offer="pip"]'), null);
  assert.equal(root.querySelector('.kennel-training').hidden, false, 'the new dog shows its skills');
  assert.equal(root.querySelectorAll('.kennel-training-row').length, 4);
  assert.equal(root.querySelectorAll('.kennel-training-row:first-child .is-base').length, 2);
  assert.equal(root.querySelector('[data-kennel-dog="pip"]').getAttribute('aria-pressed'), 'true');
  assert.equal(changes.length, 1);
});

test('legacy Pip saves show how Buddy joins without a standalone purchase', () => {
  const profile = {
    ...defaultProfile(),
    highestLevel: 19,
    points: 600,
    kennel: { dogs: [{ id: 'pip', catalogId: 'pip' }], lineup: ['pip'] },
  };
  const { root, changes } = kennelFixture(profile);
  root.querySelector('[data-kennel-catalog="buddy"]').click();
  assert.match(root.querySelector('.kennel-adoption-state').textContent, /second crew position.*Meadow 20/);
  assert.equal(root.querySelector('form').hidden, true);
  assert.equal(root.querySelectorAll('.kennel-training-row').length, 4);
  assert.equal(root.querySelector('[data-kennel-train]'), null);
  assert.equal(root.querySelector('[data-kennel-buy-slot], [data-kennel-assign-slot], [data-kennel-apply-slot]'), null);
  assert.deepEqual(changes, []);
});

test('the roster selects individual copies with their own coats and upgrades', () => {
  const profile = { ...defaultProfile(), highestLevel: 59, points: 3000 };
  buyKennelSlot(profile, 2);
  const { root, changes, previews } = kennelFixture(profile);
  const offer = () => root.querySelector('[data-kennel-offer="dog-3"]');
  const form = root.querySelector('form');
  const name = form.querySelector('input');
  const adopt = form.querySelector('[type="submit"]');
  offer().click();
  assert.equal(offer().textContent, 'Daisy');
  name.value = '<em>Fern</em>';
  form.querySelector('[aria-label="Auburn and white"]').click();
  assert.equal(previews.at(-1).dogs[0].coat, 'auburn-white');
  adopt.click();
  assert.equal(offer(), null);
  root.querySelector('.kennel-adopt-another').click();
  assert.equal(previews.at(-1).dogs[0].coat, 'blonde-white');
  name.value = '<em>Fern</em>';
  adopt.click();
  assert.equal(profile.points, 1200);
  assert.equal(root.querySelector('.kennel-catalog em'), null);

  const [first, second] = profile.kennel.dogs.filter((dog) => dog.catalogId === 'dog-3');
  const card = (dog) => root.querySelector(`[data-kennel-dog="${dog.id}"]`);
  assert.equal(card(second).getAttribute('aria-pressed'), 'true');
  assert.equal(card(first).querySelector('.kennel-portrait').dataset.coat, 'auburn-white');
  assert.notEqual(card(first).textContent, card(second).textContent);
  card(first).click();
  assert.equal(form.hidden, true);
  assert.equal(previews.at(-1).dogs[0].coat, 'auburn-white');
  const purchase = root.querySelector('[data-kennel-train="influence"]');
  purchase.click();
  purchase.click();
  assert.equal(profile.points, 1080);
  assert.equal(profile.kennel.dogs.find((dog) => dog.id === first.id).training.influence, 1);
  assert.equal(profile.kennel.dogs.find((dog) => dog.id === second.id).training.influence, 0);
  assert.equal(card(first).getAttribute('aria-pressed'), 'true');
  assert.match(root.querySelector('[role="status"]').textContent, /Influence trained to level 2 of 4/);
  assert.deepEqual(changes.at(-1), profile);
  assert.equal(changes.length, 3);
});

test('training fills each paw and shows a calm Max state in place of the price when fully trained', () => {
  const influence = (root) => root.querySelector('[data-kennel-train="influence"]');
  const gated = influence(kennelFixture().root);
  assert.equal(gated.getAttribute('aria-disabled'), 'true');
  assert.match(gated.getAttribute('aria-label'), /Unlocks at Meadow 7/);
  const profile = { ...defaultProfile(), highestLevel: 19, points: 119 };
  const unaffordable = influence(kennelFixture(profile).root);
  assert.equal(unaffordable.getAttribute('aria-disabled'), 'true');
  assert.match(unaffordable.getAttribute('aria-label'), /Need 1 more bone/);
  profile.points = 560;
  const { root } = kennelFixture(profile);
  const row = () => root.querySelector('[aria-label^="Influence,"]').parentElement;
  assert.equal(row().querySelectorAll('.kennel-paw').length, 4);
  assert.equal(row().querySelectorAll('.is-trained').length, 0);
  assert.equal(row().querySelector('.kennel-training-max'), null);
  for (let level = 1; level <= 3; level++) {
    influence(root).click();
    assert.equal(row().querySelectorAll('.is-trained').length, level);
  }
  assert.equal(influence(root), null);
  const max = row().querySelector('.kennel-training-max');
  assert.equal(max.textContent, 'Max', 'a fully trained skill says so in words, not only in paws');
  assert.ok(max.querySelector('svg'), 'with a check icon');
  assert.equal(max.matches('button, [aria-disabled]'), false, 'and is not a button that does nothing');
  assert.equal(profile.points, 0);
  assert.doesNotMatch(root.textContent, /Tier|Owned dog|Individual training|Black and white/);
});

test('same-name and same-coat dogs from different catalog entries have distinct roster cards', () => {
  const profile = { ...defaultProfile(), points: 3000, highestLevel: 59 };
  buyKennelSlot(profile, 2);
  const { dog: first } = adoptKennelDog(profile, 'dog-3', 'Fern', 'auburn-white');
  const { dog: second } = adoptKennelDog(profile, 'dog-5', 'Fern', 'auburn-white');
  const { root } = kennelFixture(profile);
  const card = (dog) => root.querySelector(`[data-kennel-dog="${dog.id}"]`);
  assert.equal(card(first).querySelector('.kennel-card-number').textContent, '1');
  assert.equal(card(second).querySelector('.kennel-card-number').textContent, '2');
  assert.notEqual(card(first).getAttribute('aria-label'), card(second).getAttribute('aria-label'));
});

test('unlocking the whole kennel shows one owned card per catalog entry without locked duplicates', () => {
  for (const highestLevel of [0, 59]) {
    const profile = { ...defaultProfile(), highestLevel, points: 10000 };
    grantKennelCatalog(profile);
    const { root } = kennelFixture(profile);
    assert.equal(root.querySelectorAll('[data-kennel-dog]').length, KENNEL_CATALOG.length);
    assert.equal(root.querySelectorAll('[data-kennel-offer]').length, 0);
    assert.equal(root.querySelectorAll('.kennel-roster-badge').length, 0);
  }
});

test('unavailable adopt and train buttons stay reachable for their tooltip but can never spend or change anything', () => {
  const press = (button, window) => {
    button.click();
    for (const key of ['Enter', ' ']) {
      button.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true }));
      button.dispatchEvent(new window.KeyboardEvent('keyup', { key, bubbles: true }));
    }
  };
  // Gated by meadow: Influence needs meadow 7.
  const gated = kennelFixture();
  const train = gated.root.querySelector('[data-kennel-train="influence"]');
  assert.equal(train.disabled, false, 'aria-disabled, not natively disabled, so touch and keyboard can reach it');
  assert.equal(train.getAttribute('aria-disabled'), 'true');
  assert.ok(train.hasAttribute('data-tooltip'));
  assert.match(train.getAttribute('aria-label'), /Unlocks at Meadow 7/);
  const before = structuredClone(gated.changes);
  press(train, gated.window);
  assert.deepEqual(gated.changes, before);

  // Too poor by one bone.
  const poor = { ...defaultProfile(), highestLevel: 19, points: 119 };
  const broke = kennelFixture(poor);
  const unaffordable = broke.root.querySelector('[data-kennel-train="influence"]');
  const saved = structuredClone(poor);
  press(unaffordable, broke.window);
  assert.deepEqual(poor, saved, 'the profile is untouched');
  assert.equal(broke.changes.length, 0);
  assert.match(unaffordable.getAttribute('aria-label'), /Need 1 more bone/);

  // Adopt: Pip costs 100 bones; with 99 the button says so and Enter in the name field cannot adopt.
  const short = { ...defaultProfile(), highestLevel: 2, points: 99 };
  const adoptFixture = kennelFixture(short);
  adoptFixture.root.querySelector('[data-kennel-offer="pip"]').click();
  const adopt = adoptFixture.root.querySelector('.kennel-adopt');
  assert.equal(adopt.getAttribute('aria-disabled'), 'true');
  assert.equal(adopt.disabled, false);
  assert.match(adopt.getAttribute('data-tooltip'), /Adopt Pip for 100 bones\. Need 1 more bone/);
  const dogsBefore = short.kennel.dogs.length;
  const form = adoptFixture.root.querySelector('form');
  press(adopt, adoptFixture.window);
  form.dispatchEvent(new adoptFixture.window.Event('submit', { bubbles: true, cancelable: true }));
  assert.equal(short.points, 99);
  assert.equal(short.kennel.dogs.length, dogsBefore);
  assert.equal(adoptFixture.changes.length, 0);

  // Once affordable the same button is live again and carries no aria-disabled.
  short.points = 100;
  adoptFixture.root.querySelector('[data-kennel-offer="pip"]').click();
  assert.equal(adopt.hasAttribute('aria-disabled'), false);
  assert.equal(adopt.getAttribute('data-tooltip'), 'Adopt Pip for 100 bones');
  adopt.click();
  assert.equal(short.kennel.dogs.length, dogsBefore + 1);
  assert.equal(short.points, 0);
});

test('a skill row names its level and explains itself in plain words, never in physics numbers', () => {
  const { root } = kennelFixture({ ...defaultProfile(), highestLevel: 6, points: 500 });
  const info = (id) => root.querySelector(`[data-kennel-skill="${id}"] .kennel-training-info`);
  assert.equal(info('speed').getAttribute('aria-label'), 'Speed, faster running, level 2 of 5');
  assert.equal(info('agility').getAttribute('aria-label'), 'Agility, quicker turns, level 1 of 4');
  assert.equal(info('influence').getAttribute('aria-label'), 'Influence, wider herding, level 1 of 4');
  assert.equal(info('bark').getAttribute('aria-label'), 'Bark intensity, stronger woof, level 1 of 4');
  const hints = {
    speed: 'Faster running',
    agility: 'Quicker turns',
    influence: 'Wider herding',
    bark: 'Stronger woof',
  };
  for (const [id, hint] of Object.entries(hints)) {
    assert.equal(info(id).getAttribute('data-tooltip'), hint);
    assert.ok(info(id).hasAttribute('data-tooltip-tap'), 'a tap explains the skill');
    assert.ok(info(id).querySelector('svg.kennel-stat-icon'), id);
  }
  assert.doesNotMatch(root.textContent, /m\/s|×|%|herding range/);
  assert.equal(root.querySelector('.kennel-stat-tip'), null, 'the shared tooltip replaces the custom popover');
  assert.equal(root.querySelector('[aria-controls]'), null);
});

test('a training button is locked, unaffordable or ready, and says which in its icon, number and tooltip', () => {
  // Buddy at meadow 7 with 110 bones: speed is ready (80), influence is 10 short (120), bark's next step is meadow 8.
  const profile = { ...defaultProfile(), highestLevel: 6, points: 110 };
  profile.kennel.dogs[0].training = { speed: 0, agility: 0, influence: 0, bark: 1 };
  const { root } = kennelFixture(profile);
  const train = (id) => root.querySelector(`[data-kennel-train="${id}"]`);

  const ready = train('speed');
  assert.equal(ready.dataset.trainState, 'ready');
  assert.equal(ready.hasAttribute('aria-disabled'), false);
  assert.ok(ready.querySelector('.currency-bone'));
  assert.equal(ready.textContent, '80');
  assert.equal(ready.getAttribute('data-tooltip'), '', 'bare: the tooltip reads the label');

  const short = train('influence');
  assert.equal(short.dataset.trainState, 'short');
  assert.equal(short.getAttribute('aria-disabled'), 'true');
  assert.equal(short.disabled, false, 'still focusable');
  assert.ok(short.querySelector('.currency-bone'));
  assert.equal(short.textContent, '120');
  assert.equal(short.getAttribute('data-tooltip'), 'Need 10 more bones');

  const locked = train('bark');
  assert.equal(locked.dataset.trainState, 'locked');
  assert.equal(locked.getAttribute('aria-disabled'), 'true');
  assert.equal(locked.disabled, false);
  assert.equal(locked.querySelector('.currency-bone'), null);
  assert.ok(locked.querySelector('svg'), 'a lock');
  assert.equal(locked.textContent, '8', 'the meadow number');
  assert.equal(locked.getAttribute('data-tooltip'), 'Unlocks at Meadow 8');
  assert.match(locked.getAttribute('aria-label'), /Train Buddy in Bark intensity for 160 bones\. Unlocks at Meadow 8/);
});

test('a skill that is both meadow-locked and unaffordable shows the lock, as the purchase rules check the meadow first', () => {
  const { root } = kennelFixture({ ...defaultProfile(), highestLevel: 0, points: 0 });
  for (const id of ['speed', 'agility', 'influence', 'bark']) {
    const button = root.querySelector(`[data-kennel-train="${id}"]`);
    assert.equal(button.dataset.trainState, 'locked', id);
    assert.match(button.getAttribute('data-tooltip'), /^Unlocks at Meadow \d+$/, id);
  }
});

test('the states come from the training rules: each button agrees with trainingAvailability and a click spends only when ready', () => {
  for (const [highestLevel, points] of [
    [0, 0],
    [6, 110],
    [6, 10000],
    [40, 10000],
  ]) {
    const profile = { ...defaultProfile(), highestLevel, points };
    const { root } = kennelFixture(profile);
    for (const skill of DOG_TRAINING_CATALOG) {
      const status = trainingAvailability(profile, 'buddy', skill.id);
      const button = root.querySelector(`[data-kennel-train="${skill.id}"]`);
      const expected = { locked: 'locked', points: 'short', null: 'ready' }[String(status.reason)];
      assert.equal(
        button.dataset.trainState,
        expected,
        `${skill.id} at meadow ${highestLevel + 1} with ${points} bones`,
      );
      assert.equal(button.hasAttribute('aria-disabled'), !status.available);
    }
  }
});

test('after a purchase focus stays on the trained skill, on its next price or its row when fully trained', () => {
  const profile = { ...defaultProfile(), highestLevel: 6, points: 130 };
  const { root, window } = kennelFixture(profile);
  root.querySelector('[data-kennel-train="agility"]').click();
  assert.equal(profile.points, 50);
  const next = root.querySelector('[data-kennel-train="agility"]');
  assert.equal(next.dataset.trainState, 'short', 'the next step costs more than is left');
  assert.equal(
    window.document.activeElement,
    next,
    'focus stays on the skill, even though its button is now unavailable',
  );

  const finishing = { ...defaultProfile(), highestLevel: 60, points: 5000 };
  finishing.kennel.dogs[0].training = { speed: 2, agility: 0, influence: 0, bark: 0 };
  const done = kennelFixture(finishing);
  done.root.querySelector('[data-kennel-train="speed"]').click();
  assert.equal(done.root.querySelector('[data-kennel-train="speed"]'), null);
  assert.equal(
    done.window.document.activeElement,
    done.root.querySelector('[data-kennel-skill="speed"] .kennel-training-info'),
  );
});

test('a locked dog shows a lock and its meadow as a badge, and Buddy keeps his sentence', () => {
  const { root } = kennelFixture();
  root.querySelector('[data-kennel-offer="dog-10"]').click();
  const badge = root.querySelector('.kennel-adoption-state');
  assert.equal(badge.hidden, false);
  assert.ok(badge.classList.contains('is-locked'));
  assert.ok(badge.querySelector('svg'), 'with a lock icon');
  assert.equal(badge.textContent, 'Meadow 45');
  assert.equal(root.querySelector('.kennel-adoption').hidden, true);
  assert.equal(root.querySelectorAll('.kennel-training-row').length, 4, 'its skills are still shown');
  root.querySelector('[data-kennel-dog="buddy"]').click();
  assert.equal(badge.hidden, true, 'an owned dog has no lock badge');
  assert.equal(badge.classList.contains('is-locked'), false);

  const legacy = {
    ...defaultProfile(),
    highestLevel: 19,
    kennel: { dogs: [{ id: 'pip', catalogId: 'pip' }], lineup: ['pip'] },
  };
  const old = kennelFixture(legacy).root;
  old.querySelector('[data-kennel-catalog="buddy"]').click();
  const sentence = old.querySelector('.kennel-adoption-state');
  assert.equal(sentence.classList.contains('is-locked'), false);
  assert.match(sentence.textContent, /second crew position/);
});

test('the optional name field has a pencil, and the label and placeholder still say what it is', () => {
  const { root } = kennelFixture({ ...defaultProfile(), highestLevel: 2, points: 500 });
  root.querySelector('[data-kennel-offer="pip"]').click();
  const field = root.querySelector('.kennel-name-field');
  const pencil = field.querySelector('.kennel-name-icon');
  assert.ok(pencil, 'a pencil cue');
  assert.equal(pencil.getAttribute('aria-hidden'), 'true', 'decoration only');
  assert.equal(field.querySelector('input').getAttribute('aria-label'), 'Name (optional)');
  assert.equal(field.querySelector('input').placeholder, 'Pip');
  assert.equal(field.querySelector('input').maxLength, 40);
});

test('adopt another is an icon button named for the dog, and only appears for a dog that can be adopted again', () => {
  const profile = { ...defaultProfile(), highestLevel: 59, points: 3000 };
  buyKennelSlot(profile, 2);
  adoptKennelDog(profile, 'dog-3', 'Fern');
  const { root, previews } = kennelFixture(profile);
  const more = root.querySelector('.kennel-adopt-another');
  assert.equal(more.hidden, true, 'Buddy is the only one of him');
  root.querySelector('[data-kennel-catalog="dog-3"]').click();
  assert.equal(more.hidden, false);
  assert.equal(more.textContent, '', 'icon only');
  assert.ok(more.querySelector('svg'));
  assert.equal(more.getAttribute('aria-label'), 'Adopt another Daisy', 'named for the kind of dog, not the pet name');
  assert.ok(more.hasAttribute('data-tooltip'), 'and the tooltip reads that label');
  assert.equal(more.getAttribute('data-tooltip'), '');
  more.focus();
  more.click();
  assert.equal(root.querySelector('.kennel-adoption').hidden, false);
  assert.equal(previews.at(-1).dogs[0].catalogId, 'dog-3');
  assert.equal(more.hidden, true, 'the button hides itself');
  assert.equal(root.ownerDocument.activeElement, root.querySelector('.kennel-adopt'), 'so focus moves on to Adopt');
  assert.notEqual(
    root.ownerDocument.activeElement,
    root.querySelector('.kennel-name-field input'),
    'never the name field',
  );
  root.querySelector('[data-kennel-dog="buddy"]').click();
  assert.equal(more.hidden, true);
});

test('adopt another keeps keyboard focus even when the next dog is too dear to adopt', () => {
  const profile = { ...defaultProfile(), highestLevel: 59, points: 3000 };
  buyKennelSlot(profile, 2);
  adoptKennelDog(profile, 'dog-3', 'Fern');
  profile.points = 1;
  const { root } = kennelFixture(profile);
  root.querySelector('[data-kennel-catalog="dog-3"]').click();
  root.querySelector('.kennel-adopt-another').click();
  const adopt = root.querySelector('.kennel-adopt');
  assert.equal(adopt.getAttribute('aria-disabled'), 'true');
  assert.equal(
    root.ownerDocument.activeElement,
    adopt,
    'an aria-disabled button still takes focus, so its reason can be read',
  );
});

test('the roster scrolls sideways: edge cues, chevrons that page it and spare the arrow-key focus, cards named in full', () => {
  const profile = { ...defaultProfile(), highestLevel: 99, points: 99999 };
  grantKennelCatalog(profile);
  const { window, root } = kennelFixture(profile);
  const catalog = root.querySelector('.kennel-catalog');
  const [prev, next] = [
    root.querySelector('.kennel-roster-page.is-prev'),
    root.querySelector('.kennel-roster-page.is-next'),
  ];
  assert.ok(catalog.classList.contains('scroll-strip'), 'the shared strip watches the roster');
  assert.equal(prev.getAttribute('aria-label'), 'Earlier dogs');
  assert.equal(next.getAttribute('aria-label'), 'More dogs');
  assert.equal(
    prev.getAttribute('aria-disabled'),
    'true',
    'nothing earlier at the start (jsdom has no layout, so the strip fits)',
  );
  assert.equal(next.tabIndex, -1);

  const pages = [];
  catalog.scrollBy = (options) => pages.push(options);
  Object.defineProperties(catalog, {
    scrollWidth: { value: 1000, configurable: true },
    clientWidth: { value: 400, configurable: true },
  });
  catalog.dispatchEvent(new window.Event('scroll'));
  assert.ok(catalog.classList.contains('can-scroll-end'));
  assert.equal(next.hasAttribute('aria-disabled'), false);
  const cards = [...catalog.querySelectorAll('.kennel-catalog-card')];
  cards[2].focus();
  next.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, cancelable: true }));
  next.click();
  assert.equal(pages.length, 1);
  assert.ok(pages[0].left > 0);
  assert.equal(root.ownerDocument.activeElement, cards[2], 'the chevron leaves focus on the card');
  cards[2].dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  assert.equal(root.ownerDocument.activeElement, cards[3], 'and arrow keys still walk the cards');
  assert.ok(
    cards.every((card) => card.hasAttribute('data-tooltip')),
    'long names are whole in a tooltip',
  );
});

test('closing the kennel disposes the one preview and stops watching its strips', () => {
  const { window } = new JSDOM('<main></main>');
  const observers = [];
  window.ResizeObserver = class {
    constructor() {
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
  const root = window.document.querySelector('main');
  let disposed = 0;
  const close = mountKennel(root, {
    profile: defaultProfile(),
    mountPreview: () => ({ show() {}, dispose: () => disposed++ }),
  });
  assert.ok(observers.length >= 1);
  assert.ok(observers.some((observer) => observer.watching.size > 0));
  close();
  assert.equal(disposed, 1, 'the one 3D preview is disposed');
  assert.ok(
    observers.every((observer) => observer.watching.size === 0),
    'and no observer is left watching',
  );
});

test('card names are at least 12px, the training rows are 8px apart, and the roster chevrons are hidden from touch', () => {
  const css = readFileSync(new URL('../src/ui/kennel-ui.css', import.meta.url), 'utf8').replace(
    /\/\*[\s\S]*?\*\//g,
    '',
  );
  const body = (selector) =>
    [...css.matchAll(new RegExp('(?:^|\\})\\s*' + selector.replace(/[.]/g, '\\.') + '\\s*\\{([^}]*)\\}', 'g'))]
      .map((m) => m[1])
      .join('\n');
  assert.match(body('.kennel-card-label'), /font-size:\s*(1[2-9]|[2-9]\d)px/);
  assert.match(body('.kennel-training'), /gap:\s*var\(--space-2\)/, 'the space between two price buttons is 8px');
  assert.match(body('.kennel-roster-page'), /display:\s*none/);
  assert.match(css, /@media \(pointer: fine\)\s*\{[\s\S]*?\.kennel-roster-page\s*\{\s*display:\s*grid/);
  // FLOCK-140: on touch, the hidden chevrons must not push .kennel-catalog into an auto column or leave side gaps.
  assert.match(
    body('.kennel-catalog'),
    /grid-column:\s*2/,
    'catalog sits explicitly in the 1fr column so WebKit cannot auto-place it into a collapsed auto track',
  );
  assert.match(
    body('.kennel-roster'),
    /grid-template-columns:\s*0\s+minmax\(0,\s*1fr\)\s+0/,
    'touch roster collapses outer chevron tracks to zero',
  );
  assert.match(body('.kennel-roster'), /gap:\s*0/, 'touch roster leaves no stray gaps beside hidden chevrons');
  assert.match(
    css,
    /@media \(pointer: fine\)\s*\{[\s\S]*?\.kennel-roster\s*\{[^}]*grid-template-columns:\s*auto\s+minmax\(0,\s*1fr\)\s+auto/,
    'fine pointer restores auto tracks for the visible paging chevrons',
  );
});
