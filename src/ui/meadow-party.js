import { mountDogPreview } from '../rendering/dog-preview.js';
import {
  KENNEL_CATALOG,
  assignKennelDog,
  buyKennelSlot,
  slotAvailability,
  validateKennel,
} from '../progression/kennel.js';
import { createIcon, kennelIcon } from './icons.js';
import { coatNames, kennelPortrait } from './kennel-ui.js';
import { boneCount, formatBones } from './modal-shell.js';

const roleName = (position) => (position === 1 ? 'Player' : `Partner ${position - 1}`);

// Leaving the picker is the dialog header's close or back button, so this component has no Cancel of its own.
// `onBalance` receives the bones the draft would leave the player with, for the header's balance pill.
// `onKennel` is the Kennel shortcut: the controller opens the kennel and, coming back, mounts a fresh picker from
// the saved profile, so the unfinished draft (and the bones it staged) is discarded exactly as closing discards it.
export function mountMeadowParty(root, { profile, onConfirm, onBalance, onKennel, mountPreview = mountDogPreview }) {
  const draft = structuredClone(profile);
  draft.kennel = validateKennel(draft.kennel);
  const startingKennel = JSON.stringify(draft.kennel);
  const doc = root.ownerDocument;
  const element = (tag, className, text = '') => {
    const item = doc.createElement(tag);
    item.className = className;
    item.textContent = text;
    return item;
  };
  const action = (className, label, handler) => {
    const button = element('button', className, label);
    button.type = 'button';
    button.addEventListener('click', handler);
    return button;
  };
  // A card that cannot be used right now stays focusable and tappable (aria-disabled, not disabled) so its tooltip can
  // say why. Every handler checks it first, so it can never spend bones or change the draft.
  const unavailable = (button) => button.getAttribute('aria-disabled') === 'true';
  const setAvailable = (button, available) => {
    if (available) button.removeAttribute('aria-disabled');
    else button.setAttribute('aria-disabled', 'true');
  };
  const describe = (button, label) => {
    button.setAttribute('aria-label', label);
    button.setAttribute('data-tooltip', '');
  };

  const panel = element('section', 'meadow-party');
  const crew = element('div', 'party-crew');
  const stage = element('div', 'dog-preview dog-preview-crew');
  const entryCost = element('div', 'party-entry-cost');
  const notice = element('div', 'party-notice');
  notice.setAttribute('role', 'status');
  crew.append(stage, entryCost, notice);
  const side = element('div', 'party-side');
  const positions = element('div', 'party-positions');
  positions.setAttribute('role', 'group');
  positions.setAttribute('aria-label', 'Party positions');
  const picker = element('section', 'party-picker');
  const actions = element('div', 'party-actions');
  const kennelButton = onKennel && action('party-kennel', '', () => !kennelButton.disabled && onKennel());
  if (kennelButton) {
    kennelButton.id = 'party-kennel';
    kennelButton.append(createIcon(doc, 'kennel'));
    actions.append(kennelButton);
  }
  const start = action('primary party-enter', 'Enter meadow', async () => {
    busy(true);
    notice.textContent = 'Loading your dogs…';
    try {
      await onConfirm(structuredClone(draft));
      notice.textContent = '';
    } catch {
      notice.textContent = 'Could not load your team. Try entering the meadow again.';
    } finally {
      busy(false);
    }
  });
  start.append(createIcon(doc, 'arrow-right'));
  actions.append(start);
  side.append(positions, picker, actions);
  panel.append(crew, side);
  root.replaceChildren(panel);
  const preview = mountPreview(stage);
  let selected = null;

  function busy(on) {
    start.disabled = positions.inert = picker.inert = on;
    if (kennelButton) kennelButton.disabled = on;
  }

  // The dog strip scrolls sideways when it has more dogs than fit; the faded edge says which way there is more.
  const win = doc.defaultView;
  let strip = null;
  const showScrollCue = () => {
    if (!strip) return;
    const hidden = strip.scrollWidth - strip.clientWidth;
    strip.classList.toggle('can-scroll-start', strip.scrollLeft > 1);
    strip.classList.toggle('can-scroll-end', strip.scrollLeft < hidden - 1);
  };
  const resize = win?.ResizeObserver ? new win.ResizeObserver(showScrollCue) : null;

  function dogParts(dog) {
    // The same numbering as the kennel roster: "Fern, dog 2" is the second dog called Fern.
    const sameName = draft.kennel.dogs.filter((other) => other.name === dog.name);
    return { name: dog.name, copy: sameName.length > 1 ? sameName.indexOf(dog) + 1 : null };
  }
  const spokenName = (dog) => {
    const { name, copy } = dogParts(dog);
    return copy === null ? name : `${name}, dog ${copy}`;
  };

  // The dog's name, with its number beside it when another dog shares the name. A long name ends in an ellipsis; the
  // full name is in the card's label and tooltip.
  function nameNode(dog, className) {
    const { name, copy } = dogParts(dog);
    const label = element('span', className);
    label.append(element('span', 'party-name-text', name));
    if (copy !== null) label.append(element('span', 'party-name-copy', String(copy)));
    return label;
  }

  function portrait(dog) {
    const type = KENNEL_CATALOG.find((entry) => entry.id === dog.catalogId);
    return kennelPortrait(doc, { model: type.model, coat: dog.coat });
  }

  function pickPosition(position) {
    selected = position;
    notice.textContent = '';
    render();
    const current = picker.querySelector('[aria-pressed="true"]');
    (current ?? picker.querySelector('button:not([aria-disabled="true"])'))?.focus();
  }

  function assignDog(id) {
    if (!assignKennelDog(draft, selected, id).ok) return;
    const position = selected;
    selected = null;
    render();
    positions.children[position - 1].focus();
    notice.textContent = id === null ? `${roleName(position)} cleared.` : `${roleName(position)} updated.`;
  }

  function positionCard(id, index) {
    const position = index + 1;
    const role = roleName(position);
    const open = position <= draft.kennel.openedSlots;
    const card = action('party-position', '', () => {
      if (unavailable(card)) return;
      if (open) return pickPosition(position);
      const result = buyKennelSlot(draft, position);
      if (!result.ok) return;
      pickPosition(position);
      notice.textContent = result.grantedBuddy ? 'Buddy joined your party.' : `${role} opened.`;
    });
    card.dataset.partyPosition = String(position);
    const body = element('span', 'party-slot');
    card.append(element('span', 'party-role', role), body);
    if (open) {
      const dog = draft.kennel.dogs.find((other) => other.id === id);
      card.setAttribute('aria-pressed', String(selected === position));
      if (dog) body.append(portrait(dog), nameNode(dog, 'party-slot-name'));
      else body.append(kennelIcon(doc, 'add', 'party-empty-icon'), element('span', 'party-slot-name', 'Empty'));
      describe(card, `${role}: ${dog ? spokenName(dog) : 'empty'}`);
      return card;
    }
    const state = slotAvailability(draft, position);
    setAvailable(card, state.available);
    if (state.reason === 'locked') {
      card.classList.add('is-locked');
      const badge = element('span', 'party-lock-badge');
      badge.append(kennelIcon(doc, 'lock', 'party-lock-icon'), element('span', '', String(state.meadow)));
      body.append(badge);
      describe(card, `${role}, locked until Meadow ${state.meadow}`);
      return card;
    }
    const reason = {
      'previous-slot': `Open ${roleName(position - 1)} first`,
      points: `Need ${boneCount(Math.max(0, state.cost - draft.points))} more`,
    }[state.reason];
    const price = element('span', 'party-price');
    price.append(kennelIcon(doc, 'bone'), element('span', '', formatBones(state.cost)));
    body.append(price);
    describe(
      card,
      [`Open ${role} for ${boneCount(state.cost)}`, reason, state.grantsBuddy && 'Includes Buddy']
        .filter(Boolean)
        .join('. '),
    );
    return card;
  }

  function dogCard(dog) {
    const current = draft.kennel.lineup.indexOf(dog.id) + 1;
    const button = action('party-dog', '', () => {
      if (!unavailable(button)) assignDog(dog.id);
    });
    button.dataset.partyDog = dog.id;
    // The Player cannot move into an empty partner position, which would leave the team with no Player.
    const blocked = current === 1 && selected > 1 && !draft.kennel.lineup[selected - 1];
    setAvailable(button, !blocked);
    button.setAttribute('aria-pressed', String(current === selected));
    const status = current ? roleName(current) : 'Free';
    button.append(portrait(dog), nameNode(dog, 'party-dog-name'), element('span', 'party-dog-status', status));
    describe(
      button,
      [spokenName(dog), coatNames.get(dog.coat), status, blocked && 'Choose a new Player first']
        .filter(Boolean)
        .join('. '),
    );
    return button;
  }

  function dirty() {
    return JSON.stringify(draft.kennel) !== startingKennel || draft.points !== profile.points;
  }

  function render() {
    const kennel = draft.kennel;
    const assigned = kennel.lineup.filter(Boolean).map((id) => {
      const dog = kennel.dogs.find((item) => item.id === id);
      const { model } = KENNEL_CATALOG.find((entry) => entry.id === dog.catalogId);
      return { id, catalogId: dog.catalogId, model, coat: dog.coat };
    });
    preview.show(assigned);
    positions.replaceChildren(...kennel.lineup.map(positionCard));
    const cost = profile.points - draft.points;
    entryCost.textContent = cost > 0 ? `Opening positions costs ${boneCount(cost)}` : '';
    entryCost.hidden = cost <= 0;
    onBalance?.(draft.points);
    if (kennelButton)
      describe(kennelButton, dirty() ? 'Visit the kennel. Unsaved team changes are discarded' : 'Visit the kennel');
    resize?.disconnect();
    strip = null;
    picker.replaceChildren();
    picker.hidden = selected === null;
    if (selected === null) return;
    const role = roleName(selected);
    picker.setAttribute('aria-label', `Choose a dog for ${role}`);
    const dogs = element('div', 'party-dogs');
    dogs.append(...kennel.dogs.map(dogCard));
    if (selected > 1 && kennel.lineup[selected - 1]) {
      const clear = action('party-clear', '', () => assignDog(null));
      clear.append(createIcon(doc, 'close', 'party-clear-icon'), element('span', '', 'Clear'));
      describe(clear, `Clear ${role}`);
      dogs.append(clear);
    }
    picker.append(element('h3', '', `Choose a dog for ${role}`), dogs);
    strip = dogs;
    dogs.addEventListener('scroll', showScrollCue, { passive: true });
    resize?.observe(dogs);
    showScrollCue();
  }

  render();
  return () => {
    resize?.disconnect();
    preview.dispose();
  };
}
