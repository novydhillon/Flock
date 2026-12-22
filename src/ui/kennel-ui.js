import { createIcon, kennelIcon } from './icons.js';
import { mountDogPreview } from '../rendering/dog-preview.js';
import { watchScrollStrip } from './scroll-strip.js';
import { KENNEL_CATALOG, adoptKennelDog, adoptionAvailability, validateKennel } from '../progression/kennel.js';

import {
  DOG_TRAINING_CATALOG,
  buyDogTraining,
  dogStatRange,
  trainingAvailability,
} from '../progression/dog-training.js';

export const coatNames = new Map([
  ['black-white', 'Black and white'],
  ['buddy-original', 'Original Buddy coat'],
  ['blonde-white', 'Blonde and white'],
  ['brown-white', 'Brown and white'],
  ['auburn-white', 'Auburn and white'],
  ['black-blonde', 'Black and blonde'],
  ['black-brown-white', 'Black, brown and white'],
  ['blonde-auburn', 'Blonde and auburn'],
  ['brown-auburn', 'Brown and auburn'],
  ['black-auburn-white', 'Black, auburn and white'],
]);

const boneLabel = (amount) => (amount === 1 ? 'bone' : 'bones');
const bonePrice = (amount) => `${amount.toLocaleString()} ${boneLabel(amount)}`;
const boneShortfall = (amount) => `Need ${amount.toLocaleString()} more ${boneLabel(amount)}`;

// What each skill does, in words a child knows (the catalog's own descriptions are physics numbers), and its icon.
const SKILL_FACE = {
  speed: { icon: 'speed', hint: 'Faster running' },
  agility: { icon: 'agility', hint: 'Quicker turns' },
  influence: { icon: 'influence', hint: 'Wider herding' },
  bark: { icon: 'woof', hint: 'Stronger woof' },
};

function createNode(doc, tag, className = '', text = '') {
  const element = doc.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}
export function kennelPortrait(doc, entry, className = '') {
  const node = (tag, classes) => createNode(doc, tag, classes);
  const graphic = node('span', `kennel-portrait ${className}`);
  graphic.dataset.coat = entry.coat;
  graphic.dataset.model = entry.model;
  graphic.setAttribute('aria-hidden', 'true');
  const head = node('span', 'kennel-portrait-head');
  head.append(node('i', 'kennel-portrait-ear'), node('i', 'kennel-portrait-ear'), node('i', 'kennel-portrait-muzzle'));
  graphic.append(head);
  return graphic;
}

export function mountKennel(root, { profile, onChange, mountPreview = mountDogPreview }) {
  const doc = root.ownerDocument;
  const node = (tag, className, text) => createNode(doc, tag, className, text);
  const icon = (id, classes) => kennelIcon(doc, id, classes);
  // An unavailable action stays focusable and tappable (aria-disabled, not disabled) so its tooltip can say why;
  // every handler checks unavailable() first, so it can never spend bones or change the profile.
  const unavailable = (element) => element.getAttribute('aria-disabled') === 'true';
  function setAvailable(element, available) {
    if (available) element.removeAttribute('aria-disabled');
    else element.setAttribute('aria-disabled', 'true');
  }
  function button(className, label) {
    const element = node('button', className);
    element.type = 'button';
    element.setAttribute('aria-label', label);
    return element;
  }

  let kennel = validateKennel(profile.kennel);
  const lead = kennel.dogs.find((dog) => dog.id === kennel.lineup[0]);
  let selection = { entry: KENNEL_CATALOG.find((entry) => entry.id === lead.catalogId), dog: lead };
  let chosenCoat = selection.dog.coat;

  const panel = node('div', 'kennel-management');
  const notice = node('div', 'kennel-sr-only');
  notice.setAttribute('role', 'status');
  const content = node('div', 'kennel-content');
  const detail = node('section', 'kennel-detail');
  const heading = node('div', 'kennel-detail-heading');
  const selectedArt = kennelPortrait(doc, selection.dog, 'kennel-portrait-featured');
  const selectedTitle = node('h3', 'kennel-heading');
  heading.append(selectedArt, selectedTitle);
  const stage = node('div', 'dog-preview dog-preview-solo');
  // An icon-only button: its tooltip is its label, "Adopt another Daisy".
  const adoptAnother = button('kennel-adopt-another', 'Adopt another dog');
  adoptAnother.setAttribute('data-tooltip', '');
  adoptAnother.append(icon('add'));
  adoptAnother.addEventListener('click', () => {
    choose(selection.entry, null);
    // The button hides itself, so keyboard and switch focus would fall to the page. The Adopt button is the next
    // step; the name field is not, because focusing it would open a phone keyboard.
    adopt.focus({ preventScroll: true });
  });
  detail.append(heading, stage, adoptAnother);

  const actions = node('div', 'kennel-actions');
  const adoptionState = node('p', 'kennel-adoption-state');
  const adoption = node('form', 'kennel-adoption');
  const nameField = node('label', 'kennel-name-field');
  const name = node('input');
  name.type = 'text';
  name.name = 'dog-name';
  name.maxLength = 40;
  name.autocomplete = 'off';
  name.setAttribute('aria-label', 'Name (optional)');
  // A pencil says the field can be written in; it is decoration, so the field's own label stays its name.
  nameField.append(createIcon(doc, 'edit', 'kennel-name-icon'), name);
  const coats = node('div', 'kennel-coats');
  coats.setAttribute('role', 'group');
  coats.setAttribute('aria-label', 'Adoption coat');
  const adopt = button('kennel-action kennel-adopt', 'Adopt');
  adopt.type = 'submit';
  const adoptPrice = node('span', 'kennel-price');
  const adoptCost = node('span');
  adoptPrice.append(icon('bone'), adoptCost);
  adopt.append(node('span', '', 'Adopt'), adoptPrice);
  adoption.append(nameField, adopt, coats);
  const training = node('section', 'kennel-training');
  training.setAttribute('aria-label', 'Training');
  actions.append(adoption, adoptionState, training);
  content.append(detail, actions);

  // The roster scrolls sideways, so its edges fade where more dogs are out of view, and a mouse gets two chevrons
  // (scroll-strip.js; the stylesheet shows them only for a fine pointer) that page it.
  const roster = node('div', 'kennel-roster');
  const catalog = node('div', 'kennel-catalog');
  catalog.setAttribute('role', 'group');
  catalog.setAttribute('aria-label', 'Dog roster');
  const pageButton = (direction) => {
    const element = button(`kennel-roster-page is-${direction}`, direction === 'prev' ? 'Earlier dogs' : 'More dogs');
    element.setAttribute('data-tooltip', '');
    element.append(createIcon(doc, direction === 'prev' ? 'chevron-left' : 'chevron-right'));
    return element;
  };
  const pagePrev = pageButton('prev');
  const pageNext = pageButton('next');
  roster.append(pagePrev, catalog, pageNext);
  panel.append(notice, content, roster);
  root.replaceChildren(panel);
  const preview = mountPreview(stage, { solo: true });
  const strip = watchScrollStrip(catalog, { prev: pagePrev, next: pageNext });
  const coatStrip = watchScrollStrip(coats);

  function currentCard() {
    return catalog.querySelector('[aria-pressed="true"]');
  }

  function choose(entry, dog) {
    selection = { entry, dog };
    chosenCoat = dog?.coat ?? entry.coat;
    name.value = '';
    renderSelection();
    for (const card of catalog.children) {
      const selected = dog ? card.dataset.kennelDog === dog.id : card.dataset.kennelOffer === entry.id;
      card.setAttribute('aria-pressed', String(selected));
    }
  }

  function renderCatalog() {
    catalog.replaceChildren();
    const dogsByName = new Map();
    for (const dog of kennel.dogs) {
      if (!dogsByName.has(dog.name)) dogsByName.set(dog.name, []);
      dogsByName.get(dog.name).push(dog.id);
    }
    for (const entry of KENNEL_CATALOG) {
      const copies = kennel.dogs.filter((dog) => dog.catalogId === entry.id);
      const cards = copies.map((dog) => ({ dog, label: dog.name }));
      if (!copies.length) cards.push({ label: entry.name });
      const availability = adoptionAvailability(profile, entry.id);
      for (const { dog, label } of cards) {
        const locked = !dog && (entry.cost === null || availability.reason === 'locked');
        const matches = dogsByName.get(label);
        const copy = dog && matches.length > 1 ? matches.indexOf(dog.id) + 1 : null;
        const ownedLabel = copy === null ? label : `${label}, dog ${copy}`;
        const card = button('kennel-catalog-card', dog ? ownedLabel : locked ? `${label}, locked` : `Adopt ${label}`);
        // The visible name can end in an ellipsis; hover and long-press give the whole of it.
        card.setAttribute('data-tooltip', '');
        card.dataset.kennelCatalog = entry.id;
        if (dog) card.dataset.kennelDog = dog.id;
        else card.dataset.kennelOffer = entry.id;
        const portrait = kennelPortrait(doc, { model: entry.model, coat: dog?.coat ?? entry.coat });
        if (!dog) portrait.append(icon(locked ? 'lock' : 'add', 'kennel-roster-badge'));
        const cardLabel = node('span', 'kennel-card-label');
        cardLabel.append(node('span', 'kennel-card-name', label));
        if (copy !== null) cardLabel.append(node('span', 'kennel-card-number', String(copy)));
        card.append(portrait, cardLabel);
        card.setAttribute(
          'aria-pressed',
          String(dog ? selection.dog?.id === dog.id : !selection.dog && selection.entry === entry),
        );
        card.addEventListener('click', () => choose(entry, dog));
        catalog.append(card);
      }
    }
    strip.update();
  }

  function showDog() {
    const { entry, dog } = selection;
    selectedArt.dataset.coat = chosenCoat;
    selectedArt.dataset.model = entry.model;
    preview.show([{ id: dog?.id ?? entry.id, catalogId: entry.id, model: entry.model, coat: chosenCoat }]);
  }

  function renderSelection() {
    const { entry, dog } = selection;
    selectedTitle.textContent = dog?.name ?? entry.name;
    showDog();
    adoptionState.hidden = true;
    adoptionState.classList.remove('is-locked');
    adoption.hidden = true;
    const canAdoptAnother =
      dog && entry.cost !== null && !entry.once && adoptionAvailability(profile, entry.id).reason !== 'locked';
    adoptAnother.hidden = !canAdoptAnother;
    adoptAnother.setAttribute('aria-label', `Adopt another ${entry.name}`);
    const state = dog ? null : adoptionAvailability(profile, entry.id);
    const adoptable = Boolean(state) && entry.id !== 'buddy' && state.reason !== 'locked';
    // The skills of a dog still to be adopted give way to the adoption controls: the two never fit together on a phone.
    training.hidden = adoptable;
    if (adoptable) training.replaceChildren();
    else renderTraining();
    if (dog) return;
    if (!adoptable) {
      adoptionState.hidden = false;
      adoptionState.classList.toggle('is-locked', entry.id !== 'buddy');
      adoptionState.replaceChildren(
        ...(entry.id === 'buddy'
          ? ['Joins with the second crew position · Meadow 20']
          : [createIcon(doc, 'lock'), `Meadow ${state.meadow}`]),
      );
      return;
    }

    adoption.hidden = false;
    name.placeholder = entry.name;
    adoptCost.textContent = state.cost.toLocaleString();
    setAvailable(adopt, state.available);
    const adoptLabel = `Adopt ${entry.name} for ${bonePrice(state.cost)}`;
    adopt.setAttribute('aria-label', adoptLabel);
    adopt.setAttribute(
      'data-tooltip',
      state.reason === 'points' ? `${adoptLabel}. ${boneShortfall(state.cost - profile.points)}` : adoptLabel,
    );
    if (state.reason === 'points') {
      adoptionState.textContent = boneShortfall(state.cost - profile.points);
      adoptionState.hidden = false;
    }
    coats.replaceChildren();
    for (const candidate of KENNEL_CATALOG.filter((candidate) => candidate.model === entry.model)) {
      const swatch = button('kennel-coat', coatNames.get(candidate.coat));
      swatch.setAttribute('aria-pressed', String(chosenCoat === candidate.coat));
      swatch.append(kennelPortrait(doc, candidate));
      swatch.addEventListener('click', () => {
        chosenCoat = candidate.coat;
        for (const other of coats.children) other.setAttribute('aria-pressed', String(other === swatch));
        showDog();
      });
      coats.append(swatch);
    }
    coatStrip.update();
  }

  // A training button is in one of three states, told apart by its icon and fill as well as its colour: meadow-locked
  // (lock and the meadow number), unaffordable (bone, price, muted) and ready (bone, price, bright green).
  function trainButton(dog, skill, state) {
    const price = bonePrice(state.cost);
    const reason =
      state.reason === 'locked'
        ? `Unlocks at Meadow ${state.meadow}`
        : state.reason === 'points'
          ? boneShortfall(state.cost - profile.points)
          : '';
    const action = button(
      'kennel-action',
      [`Train ${dog.name} in ${skill.name} for ${price}`, reason].filter(Boolean).join('. '),
    );
    action.dataset.kennelTrain = skill.id;
    action.dataset.trainState = state.reason === 'locked' ? 'locked' : state.reason === 'points' ? 'short' : 'ready';
    action.setAttribute('data-tooltip', reason);
    setAvailable(action, state.available);
    if (state.reason === 'locked') action.append(icon('lock'), node('span', '', String(state.meadow)));
    else action.append(icon('bone'), node('span', '', state.cost.toLocaleString()));
    return action;
  }

  function maxedBadge() {
    const badge = node('span', 'kennel-training-max');
    badge.append(createIcon(doc, 'check'), node('span', '', 'Max'));
    return badge;
  }

  function renderTraining() {
    const { dog, entry } = selection;
    training.replaceChildren();
    for (const skill of DOG_TRAINING_CATALOG) {
      const state = dog
        ? trainingAvailability(profile, dog.id, skill.id)
        : { ...dogStatRange(entry.id, skill.id), level: 0, cost: null };
      const row = node('div', 'kennel-training-row');
      row.dataset.kennelSkill = skill.id;
      const info = button(
        'kennel-training-info',
        `${skill.name}, ${SKILL_FACE[skill.id].hint.toLowerCase()}, level ${state.base + state.level} of ${state.base + state.upgrades}`,
      );
      info.setAttribute('data-tooltip', SKILL_FACE[skill.id].hint);
      // A tap on the skill explains it, as a tap on an unavailable button explains that.
      info.setAttribute('data-tooltip-tap', '');
      info.append(createIcon(doc, SKILL_FACE[skill.id].icon, 'kennel-stat-icon'));
      const meter = node('span', 'kennel-paw-meter');
      for (let tier = 0; tier < state.base; tier++) meter.append(icon('paw', 'kennel-paw is-base'));
      for (let tier = 0; tier < state.upgrades; tier++)
        meter.append(icon('paw', tier < state.level ? 'kennel-paw is-trained' : 'kennel-paw'));
      info.append(meter);
      row.append(info);
      if (dog && state.reason === 'max') row.append(maxedBadge());
      else if (dog && state.cost !== null) {
        const action = trainButton(dog, skill, state);
        action.addEventListener('click', () => {
          if (unavailable(action) || !buyDogTraining(profile, dog.id, skill.id, state.level).ok) return;
          save(`${skill.name} trained to level ${state.base + state.level + 1} of ${state.base + state.upgrades}`);
          renderTraining();
          // Stay on the skill just trained, whatever its next price now says; a fully trained skill keeps its row.
          const skillRow = training.querySelector(`[data-kennel-skill="${skill.id}"]`);
          const same = skillRow.querySelector('.kennel-action') ?? skillRow.querySelector('.kennel-training-info');
          (same ?? currentCard())?.focus({ preventScroll: true });
        });
        row.append(action);
      }
      training.append(row);
    }
  }

  function save(message) {
    notice.textContent = message;
    onChange?.(profile);
  }

  adoption.addEventListener('submit', (event) => {
    event.preventDefault();
    if (selection.dog || unavailable(adopt)) return;
    const { entry } = selection;
    const result = adoptKennelDog(profile, entry.id, name.value, chosenCoat);
    if (!result.ok) return;
    kennel = validateKennel(profile.kennel);
    selection = { entry, dog: result.dog };
    chosenCoat = result.dog.coat;
    save(`${result.dog.name} joined your kennel.`);
    renderCatalog();
    renderSelection();
    currentCard()?.focus();
  });
  catalog.addEventListener('keydown', (event) => {
    const cards = [...catalog.children];
    const position = cards.indexOf(event.target);
    if (position < 0) return;
    const next = { ArrowLeft: position - 1, ArrowRight: position + 1, Home: 0, End: cards.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const card = cards[Math.max(0, Math.min(cards.length - 1, next))];
    card.click();
    card.focus();
  });

  renderCatalog();
  renderSelection();
  return () => {
    strip.stop();
    coatStrip.stop();
    preview.dispose();
  };
}
