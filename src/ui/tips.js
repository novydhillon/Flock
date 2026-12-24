// What the tips say and show: the cue copy, the controls card markup and which input the player is using. Pure
// strings and tiny helpers, so the controller can swap a cue without rebuilding anything and tests need no browser.
// Each cue is an icon and two to five words; the icon carries the meaning, the words only confirm it.
import { iconMarkup } from './icons.js';

// The input kinds are 'touch' (a finger or a mouse drag steers) and 'keys' (WASD or the arrows steer, Space barks).
// These are the keys that play the game; any other key says nothing about how the player steers.
const KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ']);

/** A device with a mouse (and so a keyboard) starts on keyboard cues; a touch screen starts on touch cues. */
export function initialInputKind(hasMouse) {
  return hasMouse ? 'keys' : 'touch';
}

/** The input an event shows the player is using, or null when it says nothing (a click on a menu, Tab). */
export function inputKindOf(event) {
  if (event.type === 'keydown') return KEYS.has(String(event.key).toLowerCase()) ? 'keys' : null;
  if (event.type === 'pointerdown') return 'touch';
  return null;
}

const name = (dogName) => dogName || 'your dog';

// `icon` and `text` take the input kind; the name only matters to the Move cue.
const CUES = {
  move: {
    icon: (kind) => (kind === 'keys' ? 'keys' : 'drag'),
    text: (kind, dog) => (kind === 'keys' ? `WASD to move ${name(dog)}` : `Drag to move ${name(dog)}`),
  },
  herd: { icon: () => 'herd', text: () => 'Get behind the flock' },
  bark: { icon: () => 'bark', text: (kind) => (kind === 'keys' ? 'Space to woof' : 'Double-tap to woof') },
  trail: { icon: () => 'fork', text: () => 'Choose a trail' },
  gate: { icon: () => 'gate', text: () => 'Touch a gate switch' },
};

/** The icon name and words for a cue (`move`, `herd`, `bark`, `trail`, `gate`). */
export function cueContent(cue, kind, dogName) {
  const content = CUES[cue];
  if (!content) throw new Error(`Unknown tip cue: ${cue}`);
  return { icon: content.icon(kind), text: content.text(kind, dogName) };
}

// The controls card: Move, Herd and Bark side by side, each an icon, a word and how to do it with this input.
const CARD = [
  { cue: 'move', label: 'Move', how: { touch: 'Drag', keys: 'WASD' } },
  { cue: 'herd', label: 'Herd', how: { touch: 'Walk behind', keys: 'Walk behind' } },
  { cue: 'bark', label: 'Bark', how: { touch: 'Double-tap', keys: 'Space' } },
];

/** The sentence a screen reader hears when the card opens: the icons are decoration. */
export function controlsCardAnnouncement(kind) {
  const move = kind === 'keys' ? 'WASD or the arrow keys' : 'drag anywhere';
  const bark = kind === 'keys' ? 'press Space' : 'double-tap or press Woof';
  return `Controls. Move: ${move}. Herd: walk behind the flock to push it along. Bark: ${bark}.`;
}

/** The card's inner markup for an input kind. The icon swaps with the input, the three words stay the same. */
export function controlsCardMarkup(kind) {
  const items = CARD.map(
    ({ cue, label, how }) =>
      `<span class="tip-card-item"><span class="tip-card-icon">${iconMarkup(CUES[cue].icon(kind))}</span><span class="tip-card-label">${label}</span><span class="tip-card-how">${how[kind]}</span></span>`,
  ).join('');
  return `<span class="sr-only">${controlsCardAnnouncement(kind)}</span><span class="tip-card-items" aria-hidden="true">${items}</span>`;
}
