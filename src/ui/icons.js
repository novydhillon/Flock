// The one icon set. Every glyph is drawn on a 24-unit grid with a 2-unit rounded stroke and an optional soft
// "tone" fill, and takes its colour only from currentColor, so a screen colours an icon by colouring its host.
// Icons are decorative (aria-hidden): the host control or label carries the accessible name. The kennel's
// paw, lock and add glyphs at the bottom are a separate filled 32-unit set that predates this one.

const SVG_NS = 'http://www.w3.org/2000/svg';

// A soft duotone fill behind the stroke. Inline attributes keep it working wherever the markup lands.
const tone = (d) => `<path d="${d}" fill="currentColor" fill-opacity=".2" stroke="none"/>`;
const line = (d) => `<path d="${d}"/>`;
const shape = (d) => tone(d) + line(d);
const dot = (cx, cy, r = 1.1) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="currentColor" stroke="none"/>`;
// A rounded square keycap: top-left corner, size, corner radius.
const cap = (x, y, size, r = 1.3) => {
  const side = +(size - 2 * r).toFixed(2);
  return `M${+(x + r).toFixed(2)} ${y}h${side}a${r} ${r} 0 0 1 ${r} ${r}v${side}a${r} ${r} 0 0 1-${r} ${r}h-${side}a${r} ${r} 0 0 1-${r}-${r}v-${side}a${r} ${r} 0 0 1 ${r}-${r}z`;
};

// A cloud that sits in the upper part of the weather icons, leaving room for rain or lightning below.
const CLOUD = 'M7.5 15a4.2 4.2 0 0 1-.4-8.4A5.5 5.5 0 0 1 17.7 8a3.5 3.5 0 0 1-.4 7z';
const SPEAKER = 'M4 10v4h3.2l4.8 4V6l-4.8 4z';

const ICONS = {
  // Navigation.
  home:
    shape('M5.5 10.5V20h13v-9.5') + line('M3.5 11.5 12 4l8.5 7.5') + line('M16 6.5V4h2.5v4.5') + line('M10 20v-5h4v5'),
  'chevron-left': line('M14.5 5.5 8 12l6.5 6.5'),
  'chevron-right': line('M9.5 5.5 16 12l-6.5 6.5'),
  'chevron-up': line('M5.5 14.5 12 8l6.5 6.5'),
  'chevron-down': line('M5.5 9.5 12 16l6.5-6.5'),
  'arrow-right': line('M5 12h14') + line('m13 6 6 6-6 6'),
  close: line('m6.5 6.5 11 11') + line('m17.5 6.5-11 11'),
  // Four chevrons around a centre dot: the joystick's steering cue, lighter than a full arrow cross.
  move:
    line('m9.5 6.5 2.5-2.5 2.5 2.5M9.5 17.5l2.5 2.5 2.5-2.5M6.5 9.5 4 12l2.5 2.5M17.5 9.5 20 12l-2.5 2.5') +
    dot(12, 12, 2),

  // Tips. `drag` is a hand pressing down and sliding sideways, `keys` the arrow-key layout (one cap above three),
  // `herd` an arrow pushing a small flock, `fork` a trail that splits in two and `gate` a barred gate between posts.
  drag:
    shape(
      'M8.5 13V5a1.5 1.5 0 0 1 3 0v5.5a1.4 1.4 0 0 1 2.8 0 1.4 1.4 0 0 1 2.8 0 1.4 1.4 0 0 1 2.8 1V15c0 3.3-2.2 5.5-5.5 5.5H11c-2 0-3.3-1-4.3-2.3L4.3 15.2a1.4 1.4 0 0 1 2.2-1.7L8.5 16z',
    ) +
    line('M4.5 4.5 3 6l1.5 1.5') +
    line('M19.5 3.5 21 5l-1.5 1.5'),
  keys: shape(cap(9.2, 5.1, 5.6)) + shape(cap(1, 13.3, 5.6)) + shape(cap(9.2, 13.3, 5.6)) + shape(cap(17.4, 13.3, 5.6)),
  herd:
    line('M2 12h8.5') + line('M7.5 8.5 11 12l-3.5 3.5') + dot(16, 6.5, 2.3) + dot(20.5, 12, 2.3) + dot(16, 17.5, 2.3),
  fork:
    line('M12 21v-6.5') +
    line('M12 14.5c0-4-6.5-4-6.5-9') +
    line('M12 14.5c0-4 6.5-4 6.5-9') +
    line('M2.8 7.8 5.5 5l2.7 2.8') +
    line('M15.8 7.8 18.5 5l2.7 2.8'),
  gate: line('M4 4v16M20 4v16') + line('M4 8.5h16M4 15.5h16') + line('M4 15.5 20 8.5'),

  // Heads-up display and menus.
  'sound-on': shape(SPEAKER) + line('M15.8 9.2a4 4 0 0 1 0 5.6') + line('M18.6 6.4a8 8 0 0 1 0 11.2'),
  'sound-off': shape(SPEAKER) + line('m16 9.5 5 5') + line('m21 9.5-5 5'),
  pause:
    shape('M7 5.5h2.5a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1z') +
    shape('M14.5 5.5H17a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-2.5a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1z'),
  play: shape('M8 5.8v12.4a.8.8 0 0 0 1.2.7l10-6.2a.8.8 0 0 0 0-1.4l-10-6.2A.8.8 0 0 0 8 5.8z'),
  restart: line('M19.5 12A7.5 7.5 0 1 1 17.3 6.7') + line('M19.5 4.5V9H15'),
  // Erases saved progress, so it is a bin and cannot be mistaken for the circular restart arrow.
  trash:
    shape('M6 7l1 12a1.5 1.5 0 0 0 1.5 1.4h7A1.5 1.5 0 0 0 17 19l1-12z') +
    line('M4 7h16') +
    line('M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2') +
    line('M10 11v5') +
    line('M14 11v5'),
  alert: shape('M12 3 22 21H2Z') + line('M12 9v5') + dot(12, 17.5),
  help:
    tone('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z') +
    line('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z') +
    line('M9.6 9.4a2.5 2.5 0 0 1 4.9.6c0 1.7-2.5 2.2-2.5 3.8') +
    dot(12, 17.2, 1.2),
  // A dog's head in profile, barking: a long muzzle with a nose at its tip, a wide open mouth, one dark floppy ear
  // behind the eye and two sound waves in front. Few bold shapes, so it still reads at 32 px.
  bark:
    shape(
      'M3.04 19.18V11.96A5.72 5.72 0 0 1 8.76 6.24H10.96C11.84 6.24 12.54 6.86 12.98 7.82H15.54A1.41 1.41 0 0 1 15.54 10.64H10.52L15.71 16.01A1.5 1.5 0 0 1 14.66 19.18H3.04z',
    ) +
    '<path d="M5.24 8.44C5.24 7.21 6.21 6.86 7.26 7.03C8.85 7.3 9.55 8.62 9.29 10.64C9.11 12.49 8.32 14.6 6.91 14.6C5.68 14.6 5.24 11.08 5.24 8.44Z" fill="currentColor" stroke-width="1.4"/>' +
    dot(11.31, 9.06, 1.15) +
    dot(15.01, 9.23, 1.5) +
    line('M19.3 10.7a3 3 0 0 1 0 4') +
    line('M21.3 9a6.5 6.5 0 0 1 0 7.5'),
  // The kennel training skills. Each is one bold idea that reads at 24 px: a paw with motion lines, a U-turn arrow, a
  // dog face with a wave on each side and, for bark, a solid barking silhouette with three burst lines (the Woof
  // button's outlined dog with sound waves is drawn for 64 px and blurs at 24).
  woof:
    '<path d="M3 18v-5.25l2.25-3.75-.75-3.75 3.75 2.25 3.75-.75 2.25 3 3.75.75v2.25l-4.5.75 3 2.25-2.25 1.5-3.75-1.5-2.25 4.5H3.75zM11.2 10.9a.9.9 0 1 0 1.8 0 .9.9 0 1 0-1.8 0z" fill="currentColor" fill-rule="evenodd" stroke-width="1.4"/>' +
    line('M18.5 7.5l2.6-2.6M20 11.5h2.5M18.5 15.2l2.6 2'),
  speed:
    shape(
      'M15.5 12.5c2.6 0 4.9 2.7 4.9 4.9 0 1.5-1.2 2.1-2.4 1.9-.8-.2-1.6-.4-2.5-.4s-1.7.2-2.5.4c-1.2.2-2.4-.4-2.4-1.9 0-2.2 2.3-4.9 4.9-4.9z',
    ) +
    dot(11, 10, 1.5) +
    dot(14, 6.8, 1.5) +
    dot(18, 6.8, 1.5) +
    dot(21, 10, 1.5) +
    line('M2.5 10h3.5M2.5 14.5h5M2.5 19h3.5'),
  agility: line('M7 20V10a5 5 0 0 1 10 0v4') + line('m13 11 4 4 4-4'),
  influence:
    '<ellipse cx="7" cy="9.2" rx="1.5" ry="2.6" transform="rotate(28 7 9.2)" fill="currentColor"/>' +
    '<ellipse cx="17" cy="9.2" rx="1.5" ry="2.6" transform="rotate(-28 17 9.2)" fill="currentColor"/>' +
    shape('M12 7.8c3.2 0 5.2 2.2 5.2 5.4S15.2 19 12 19s-5.2-2.6-5.2-5.8S8.8 7.8 12 7.8z') +
    dot(10.1, 12.6, 1) +
    dot(13.9, 12.6, 1) +
    dot(12, 15.8, 1.2) +
    line('M2.7 8.5a7 7 0 0 0 0 9') +
    line('M21.3 8.5a7 7 0 0 1 0 9'),
  // Rolling grass under a small sun: the meadow picker's mark, distinct from the sheep that stands for a team.
  meadow:
    shape('M17 4.8a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4z') +
    shape('M2.5 20C4.8 14 10 12.5 14 17c1.6-1.7 4.8-1.7 7.5 3z') +
    line('M2.5 20h19'),
  // A front-facing sheep: a woolly cap, a solid face with eye holes, and ears out to the sides.
  flock:
    '<path d="M12 9.6c2.7 0 4.8 1.9 4.8 4.3s-2.1 4.7-4.8 4.7-4.8-2.3-4.8-4.7 2.1-4.3 4.8-4.3zM9.2 13.2a1 1 0 1 0 2 0 1 1 0 1 0-2 0zM12.8 13.2a1 1 0 1 0 2 0 1 1 0 1 0-2 0z" fill="currentColor" fill-rule="evenodd" stroke="none"/>' +
    '<ellipse cx="5.4" cy="12.8" rx="2.9" ry="1.4" transform="rotate(22 5.4 12.8)" fill="currentColor"/>' +
    '<ellipse cx="18.6" cy="12.8" rx="2.9" ry="1.4" transform="rotate(-22 18.6 12.8)" fill="currentColor"/>' +
    shape(
      'M7 10.5a2.8 2.8 0 0 1-.9-5.2A3.3 3.3 0 0 1 12 3.2a3.3 3.3 0 0 1 5.9 2.1 2.8 2.8 0 0 1-.9 5.2c-1.4-.9-3-1.3-5-1.3s-3.6.4-5 1.3z',
    ),
  timer:
    shape('M12 6a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15z') +
    line('M9.5 2.5h5') +
    line('M12 2.5V6') +
    line('M12 13.5V9.8') +
    line('m17.8 7.2 1.4-1.4'),
  bone:
    '<g transform="rotate(-45 12 12)">' +
    shape(
      'M8.47 10.4H15.53A2.6 2.6 0 1 1 19 12 2.6 2.6 0 1 1 15.53 13.6H8.47A2.6 2.6 0 1 1 5 12 2.6 2.6 0 1 1 8.47 10.4Z',
    ) +
    '</g>',
  paw:
    tone(
      'M12 11.2c2.8 0 5.8 3.2 5.8 5.8 0 1.7-1.4 2.5-2.8 2.2-.9-.2-1.9-.5-3-.5s-2.1.3-3 .5C7.6 19.5 6.2 18.7 6.2 17c0-2.6 3-5.8 5.8-5.8z',
    ) +
    line(
      'M12 11.2c2.8 0 5.8 3.2 5.8 5.8 0 1.7-1.4 2.5-2.8 2.2-.9-.2-1.9-.5-3-.5s-2.1.3-3 .5C7.6 19.5 6.2 18.7 6.2 17c0-2.6 3-5.8 5.8-5.8z',
    ) +
    '<ellipse cx="5.2" cy="10.6" rx="1.7" ry="2.2" transform="rotate(-20 5.2 10.6)"/><ellipse cx="9.3" cy="6.2" rx="1.7" ry="2.3" transform="rotate(-8 9.3 6.2)"/><ellipse cx="14.7" cy="6.2" rx="1.7" ry="2.3" transform="rotate(8 14.7 6.2)"/><ellipse cx="18.8" cy="10.6" rx="1.7" ry="2.2" transform="rotate(20 18.8 10.6)"/>',
  // A dog house, not a home: one wide gable, a big solid arched doorway and a bone in the gable.
  kennel:
    shape('M4 20.5v-9L12 5l8 6.5v9z') +
    '<path d="M8.5 20.5v-3.5a3.5 3.5 0 0 1 7 0v3.5z" fill="currentColor"/>' +
    line('M10.2 10h3.6') +
    dot(10, 10, 1.1) +
    dot(14, 10, 1.1),
  lock:
    shape('M7.5 11h9A2.5 2.5 0 0 1 19 13.5v5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 18.5v-5A2.5 2.5 0 0 1 7.5 11z') +
    line('M8 11V8a4 4 0 0 1 8 0v3') +
    dot(12, 15.5, 1.2) +
    line('M12 16v1.5'),
  check: line('m5.5 12.8 4.2 4.2L18.5 7.5'),
  // A pencil: the cue that a text field can be edited.
  edit: shape('M4.5 19.5l.9-3.9L16 5a2.1 2.1 0 0 1 3 3L8.4 18.6z') + line('m14 7 3 3'),
  star: shape('M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z'),

  // Weather: five distinct silhouettes (no cloud for sun and breeze, drops count and length for the rains).
  sun:
    tone('M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z') +
    line('M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z') +
    line('M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4'),
  breeze: line('M3 9h10.5a2.8 2.8 0 1 0-2.8-2.8') + line('M3 13.5h15a2.8 2.8 0 1 1-2.8 2.8') + line('M3 18h6.5'),
  'rain-light': shape(CLOUD) + line('m9.5 18-.8 2.2M14.5 18l-.8 2.2'),
  'rain-heavy': shape(CLOUD) + line('m7.5 17.5-1.2 3.5M11 17.5 9.8 21M14.5 17.5 13.3 21M18 17.5 16.8 21'),
  storm: shape(CLOUD) + '<path d="m12.8 14.8-3 3.7h3.4l-1.5 3.2 4.2-4.8h-3.3z" fill="currentColor"/>',
};

export const ICON_NAMES = Object.freeze(Object.keys(ICONS));

const WEATHER_FACE = Object.freeze({
  sun: Object.freeze({ icon: 'sun', label: 'Clear skies' }),
  wind: Object.freeze({ icon: 'breeze', label: 'Breezy' }),
  rain: Object.freeze({ icon: 'rain-light', label: 'Light rain' }),
  'heavy-rain': Object.freeze({ icon: 'rain-heavy', label: 'Heavy rain' }),
  storm: Object.freeze({ icon: 'storm', label: 'Thunderstorm' }),
});

/** The icon name and plain label for a weather state or kind string. */
export function weatherFace(weather) {
  const kind = typeof weather === 'string' ? weather : weather?.kind || weather?.type;
  return WEATHER_FACE[kind] || WEATHER_FACE.sun;
}

const svgAttributes = (className) =>
  `${className ? `class="icon ${className}"` : 'class="icon"'} viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"`;

function glyph(name) {
  const body = ICONS[name];
  if (!body) throw new Error(`Unknown icon: ${name}`);
  return body;
}

/** The icon as an HTML string, for templates and `innerHTML`. Sized 1em, so the host's font-size sets it. */
export function iconMarkup(name, className = '') {
  return `<svg xmlns="${SVG_NS}" ${svgAttributes(className)}>${glyph(name)}</svg>`;
}

/** The icon as a detached SVG element. */
export function createIcon(doc, name, className = '') {
  const svg = doc.createElementNS(SVG_NS, 'svg');
  for (const [, key, value] of svgAttributes(className).matchAll(/([\w-]+)="([^"]*)"/g)) svg.setAttribute(key, value);
  svg.innerHTML = glyph(name);
  return svg;
}

/** Makes `host` show only the named icon. A no-op when it already does, so a frame loop may call it freely. */
export function setIcon(host, name) {
  if (host.dataset.icon === name && host.dataset.iconReady === 'true') return;
  host.innerHTML = iconMarkup(name);
  host.dataset.icon = name;
  host.dataset.iconReady = 'true';
}

/** Fills every `[data-icon]` host under `root` (the static markup in index.html names its icons this way). */
export function hydrateIcons(root) {
  for (const host of root.querySelectorAll('[data-icon]')) setIcon(host, host.dataset.icon);
}

// Kennel glyphs: filled, 32-unit, drawn in the kennel's own colours. `bone` is the masked currency glyph
// that CSS already sizes with the text around it.
const KENNEL_GLYPHS = {
  paw: '<ellipse cx="7" cy="13" rx="3.2" ry="4.2" transform="rotate(-24 7 13)"/><ellipse cx="13" cy="8" rx="3.2" ry="4.4" transform="rotate(-8 13 8)"/><ellipse cx="20" cy="8" rx="3.2" ry="4.4" transform="rotate(8 20 8)"/><ellipse cx="26" cy="13" rx="3.2" ry="4.2" transform="rotate(24 26 13)"/><path d="M8 24c0-3 5-9 8-9s9 6 9 9c0 3-3 5-5 4l-4-1-4 1c-2 1-4-1-4-4z"/>',
  lock: '<path d="M9 14v-4a7 7 0 0 1 14 0v4h2v15H7V14zm3 0h8v-4a4 4 0 0 0-8 0zm3 5v6h2v-6z" fill-rule="evenodd"/>',
  add: '<path d="M14 5h4v9h9v4h-9v9h-4v-9H5v-4h9z"/>',
};

/** A kennel glyph: a filled 32-unit SVG, or for `bone` the masked currency span. */
export function kennelIcon(doc, name, className = '') {
  if (name === 'bone') {
    const bone = doc.createElement('span');
    bone.className = `currency-bone ${className}`.trim();
    bone.setAttribute('aria-hidden', 'true');
    return bone;
  }
  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 32 32');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('fill', 'currentColor');
  svg.innerHTML = KENNEL_GLYPHS[name];
  return svg;
}
