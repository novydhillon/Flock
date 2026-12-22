import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = (name) =>
  readFileSync(new URL(`../src/ui/${name}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const SCREENS = [
  'style.css',
  'landing-ui.css',
  'kennel-ui.css',
  'meadow-party.css',
  'scroll-strip.css',
  'meadow-select.css',
  'loading.css',
  'dog-preview.css',
  'tooltip.css',
  'modal-shell.css',
  'pause-menu.css',
  'results.css',
  'tips.css',
];
const tokensCss = read('tokens.css');
const screens = Object.fromEntries(SCREENS.map((name) => [name, read(name)]));

// The custom properties declared in tokens.css, as written (var() references unresolved).
const declarations = (css) =>
  Object.fromEntries([...css.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const tokens = declarations(tokensCss);

const parseHex = (hex) => {
  const digits = hex.slice(1);
  const full = digits.length <= 4 ? [...digits].map((c) => c + c).join('') : digits;
  const [r, g, b, a = 255] = full.match(/../g).map((pair) => parseInt(pair, 16));
  return { rgb: [r, g, b], alpha: a / 255 };
};
function resolveColour(name, seen = new Set()) {
  assert.ok(name in tokens, `${name} is defined in tokens.css`);
  assert.ok(!seen.has(name), `${name} is not a circular reference`);
  const value = tokens[name];
  const reference = value.match(/^var\((--[\w-]+)\)$/);
  if (reference) return resolveColour(reference[1], new Set(seen).add(name));
  assert.match(value, /^#[0-9a-f]{3,8}$/i, `${name} is a plain colour`);
  return parseHex(value);
}
const composite = (top, bottom) => ({
  rgb: top.rgb.map((channel, i) => channel * top.alpha + bottom.rgb[i] * (1 - top.alpha)),
  alpha: 1,
});
const luminance = ({ rgb }) => {
  const [r, g, b] = rgb.map((value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const opaque = (name) => {
  const colour = resolveColour(name);
  assert.equal(colour.alpha, 1, `${name} is opaque`);
  return colour;
};
// Frosted surfaces are translucent, so judge them over the meadow the canvas clears to and over plain white
// (a bright sky or sand patch behind the blur).
const frostOver = (ground) => composite(resolveColour('--surface-frost'), ground);
const grounds = { meadow: opaque('--meadow'), white: { rgb: [255, 255, 255], alpha: 1 } };

const LIGHT_SURFACES = {
  '--cream': () => opaque('--cream'),
  '--surface-sage-50': () => opaque('--surface-sage-50'),
  '--surface-sage-100': () => opaque('--surface-sage-100'),
  '--surface-sage-200': () => opaque('--surface-sage-200'),
  '--surface-honey': () => opaque('--surface-honey'),
  '--surface-danger': () => opaque('--surface-danger'),
  '--surface-frost over the meadow': () => frostOver(grounds.meadow),
  '--surface-frost over white': () => frostOver(grounds.white),
};

test('contrast helper matches the WCAG reference values', () => {
  const white = { rgb: [255, 255, 255], alpha: 1 };
  const black = { rgb: [0, 0, 0], alpha: 1 };
  assert.ok(Math.abs(contrast(black, white) - 21) < 1e-9);
  assert.ok(Math.abs(contrast(white, white) - 1) < 1e-9);
  // The palette note: Olive Ocher on cream is the documented 1.87:1, which is why it is never text.
  assert.ok(Math.abs(contrast(opaque('--ocher'), opaque('--cream')) - 1.87) < 0.01);
});

test('tokens.css defines every token family and the palette comes from the named Sanzo Wada combination', () => {
  const required = [
    '--text',
    '--surface-frost',
    '--border-sage',
    '--shadow-card',
    '--radius-lg',
    '--space-3',
    '--z-modal',
    '--focus-ring',
  ];
  for (const name of required) assert.ok(name in tokens, `${name} is defined`);
  const comment = readFileSync(new URL('../src/ui/tokens.css', import.meta.url), 'utf8');
  assert.match(comment, /Sanzo Wada/);
  assert.match(comment, /combination 278/i);
  assert.equal(tokens['--wada-dusky-green'], '#004f46');
  assert.equal(tokens['--wada-cossack-green'], '#437742');
  assert.equal(tokens['--wada-cream-yellow'], '#fdbf68');
  assert.equal(tokens['--wada-olive-ocher'], '#d6b43e');
  assert.equal(tokens['--wada-ochre-red'], '#ab544d');
});

test('screen stylesheets hold no raw colours', () => {
  const raw = /#[0-9a-f]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color-mix|color)\(/gi;
  for (const [name, css] of Object.entries(screens)) assert.deepEqual(css.match(raw) ?? [], [], `${name} raw colours`);
});

test('every var() the screens use is defined, and every token reference in tokens.css resolves', () => {
  const defined = new Set(Object.keys(tokens));
  for (const css of Object.values(screens)) for (const name of Object.keys(declarations(css))) defined.add(name);
  for (const [file, css] of Object.entries({ ...screens, 'tokens.css': tokensCss })) {
    for (const [, name] of css.matchAll(/var\((--[\w-]+)\s*\)/g))
      assert.ok(defined.has(name), `${file} uses undefined ${name}`);
  }
});

test('one focus-ring rule lives in tokens.css and no screen stylesheet restyles focus', () => {
  for (const [name, css] of Object.entries(screens))
    assert.doesNotMatch(css, /:focus-visible/, `${name} restyles focus`);
  const rules = [...tokensCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selector]) =>
    selector.includes(':focus-visible'),
  );
  assert.equal(rules.length, 1);
  assert.match(rules[0][2], /box-shadow:\s*var\(--focus-ring\)/);
  assert.match(rules[0][1], /\bbutton\b/);
  assert.match(rules[0][1], /\ba\b/);
});

test('text and icon tokens meet WCAG AA on every light surface, including frost over the meadow', () => {
  const normalText = ['--text', '--text-soft', '--text-honey', '--text-danger', '--text-leaf'];
  for (const [surface, colour] of Object.entries(LIGHT_SURFACES)) {
    for (const name of normalText) {
      // Honey and danger text sit on the lighter surfaces only; the darkest sage is for ink, soft ink and leaf.
      if (surface === '--surface-sage-200' && ['--text-honey', '--text-danger'].includes(name)) continue;
      const ratio = contrast(opaque(name), colour());
      assert.ok(ratio >= 4.5, `${name} on ${surface} is ${ratio.toFixed(2)}:1, needs 4.5`);
    }
  }
  // Graphics and interactive icons need 3:1; the honey icon is only used on the lighter surfaces.
  for (const surface of Object.keys(LIGHT_SURFACES).filter((key) => key !== '--surface-sage-200')) {
    const ratio = contrast(opaque('--icon-honey'), LIGHT_SURFACES[surface]());
    assert.ok(ratio >= 3, `--icon-honey on ${surface} is ${ratio.toFixed(2)}:1, needs 3`);
  }
});

test('label colours on their fills meet AA', () => {
  for (const [text, fill] of [
    ['--on-cta', '--cta'],
    ['--on-cta', '--cta-hover'],
    ['--on-cta', '--done'],
    ['--on-danger', '--danger'],
  ]) {
    const ratio = contrast(opaque(text), opaque(fill));
    assert.ok(ratio >= 4.5, `${text} on ${fill} is ${ratio.toFixed(2)}:1`);
  }
});

test('the two-tone focus ring reaches 3:1 against the surfaces it touches', () => {
  assert.equal(tokens['--focus-ring'], '0 0 0 2px var(--honey), 0 0 0 4px var(--pine)');
  const outer = opaque('--pine');
  const inner = opaque('--honey');
  for (const [surface, colour] of [...Object.entries(LIGHT_SURFACES), ['the bare meadow', () => grounds.meadow]]) {
    const ratio = contrast(outer, colour());
    assert.ok(ratio >= 3, `ring on ${surface} is ${ratio.toFixed(2)}:1`);
  }
  assert.ok(contrast(inner, outer) >= 3, 'inner and outer ring tones differ enough');
  for (const fill of ['--cta', '--cta-hover', '--done', '--danger']) {
    const ratio = contrast(inner, opaque(fill));
    assert.ok(ratio >= 3, `honey ring against ${fill} is ${ratio.toFixed(2)}:1`);
  }
  // Honey alone on cream is the failure this ring exists to avoid.
  assert.ok(contrast(inner, opaque('--cream')) < 3);
});

test('stylesheets set glyph colour only with text, icon and on-fill tokens', () => {
  for (const [name, css] of Object.entries(screens)) {
    for (const [, value] of css.matchAll(/(?<![-\w])color\s*:\s*([^;}]+)/g)) {
      assert.match(
        value.trim(),
        /^(?:inherit|currentColor|var\(--(?:text(?:-[a-z]+)?|on-[a-z]+|icon-[a-z]+)\))$/,
        `${name} sets color: ${value.trim()}`,
      );
    }
  }
});

// Flat list of [selector, declarations] pairs; @keyframes are skipped because their opacity is an animation, not a state.
const rules = (css) =>
  [...css.replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [
    m[1].trim(),
    m[2],
  ]);

test('no text or meaningful icon is faded with opacity; only disabled controls and hidden or shown states may be', () => {
  for (const [name, css] of Object.entries(screens)) {
    for (const [selector, body] of rules(css)) {
      for (const [, value] of body.matchAll(/(?<![-\w])opacity\s*:\s*([^;}]+)/g)) {
        const amount = Number(value);
        // 0 and 1 hide or show a thing (the bark ring, the loading fade). Disabled controls are exempt from WCAG
        // contrast (1.4.3 inactive components), so their dimming is allowed; nothing else may be dimmed.
        if (amount === 0 || amount === 1) continue;
        assert.match(selector, /:disabled/, `${name}: "${selector}" fades with opacity ${amount}`);
      }
    }
  }
});

test('kennel paws: untrained outlined, trained and base filled, and every paw colour clears 3:1 on its surfaces', () => {
  // A selector can appear in several rules (a media query resizes the paw), so merge them.
  const paws = {};
  for (const [selector, body] of rules(screens['kennel-ui.css'])) paws[selector] = (paws[selector] ?? '') + body;
  const untrained = paws['.kennel-paw'];
  const trained = paws['.kennel-paw.is-trained'];
  const base = paws['.kennel-paw.is-base'];
  assert.ok(untrained && trained && base, 'all three paw states are styled');
  assert.match(untrained, /fill:\s*none/);
  assert.match(untrained, /stroke:\s*currentColor/);
  for (const state of [trained, base]) assert.match(state, /fill:\s*currentColor/);
  const colour = (body) => body.match(/(?<![-\w])color:\s*var\((--[\w-]+)\)/)[1];
  // The paw meter sits in the kennel panel (sage-50), on a card (cream) and inside the frosted modal.
  for (const surface of ['--surface-sage-50', '--cream', 'frost']) {
    const ground = surface === 'frost' ? frostOver(grounds.meadow) : opaque(surface);
    for (const body of [untrained, trained, base]) {
      const ratio = contrast(opaque(colour(body)), ground);
      assert.ok(ratio >= 3, `${colour(body)} paw on ${surface} is ${ratio.toFixed(2)}:1`);
    }
  }
});

test('danger tokens are used only for urgent timers and destructive actions', () => {
  const allowed = new Set(['#countdown.urgent', '.secondary.danger', '.reset-actions .danger']);
  for (const [name, css] of Object.entries(screens)) {
    for (const [selector, body] of rules(css)) {
      if (/var\(--(?:text-danger|danger|on-danger|surface-danger)\)/.test(body)) {
        assert.ok(allowed.has(selector), `${name}: "${selector}" uses a danger token`);
      }
    }
  }
});

test('the modal backdrop is a light haze and the card is a frosted surface, not a dark slab', () => {
  const style = screens['style.css'];
  assert.match(style, /\.modal\s*\{[^}]*background:\s*var\(--scrim\)/);
  assert.match(style, /\.modal-card\s*\{[^}]*background:\s*var\(--surface-frost\)/);
  const scrim = resolveColour('--scrim');
  assert.ok(scrim.alpha < 0.5, 'the scrim lets the meadow through');
  assert.ok(luminance(scrim) > 0.8, 'the scrim lightens the meadow rather than darkening it');
  assert.ok(resolveColour('--surface-frost').alpha < 1, 'frost is translucent');
});

test('tokens load before every screen stylesheet, including the loading screen', () => {
  const bootstrap = readFileSync(new URL('../src/app/bootstrap.js', import.meta.url), 'utf8');
  const main = readFileSync(new URL('../src/app/main.js', import.meta.url), 'utf8');
  assert.ok(
    bootstrap.indexOf('ui/tokens.css') >= 0 && bootstrap.indexOf('ui/tokens.css') < bootstrap.indexOf('ui/loading.css'),
  );
  const tokensAt = main.indexOf('ui/tokens.css');
  assert.ok(tokensAt >= 0);
  for (const name of SCREENS.filter((file) => file !== 'loading.css')) {
    assert.ok(tokensAt < main.indexOf(`ui/${name}`), `tokens import precedes ${name}`);
  }
});

test('HUD pill text and icons stay legible even when the frost sits over the darkest tree', () => {
  const darkest = { rgb: [0, 0, 0], alpha: 1 };
  const pill = frostOver(darkest);
  for (const name of ['--text', '--text-soft', '--text-honey']) {
    const ratio = contrast(opaque(name), pill);
    assert.ok(ratio >= 4.5, `${name} on a frosted pill over black is ${ratio.toFixed(2)}:1, needs 4.5`);
  }
  const weather = contrast(opaque('--icon-honey'), pill);
  assert.ok(weather >= 3, `--icon-honey weather icon on a pill over black is ${weather.toFixed(2)}:1, needs 3`);
});

test('every UI transition and animation is switched off under prefers-reduced-motion', () => {
  const style = readFileSync(new URL('../src/ui/style.css', import.meta.url), 'utf8');
  const block = style.match(
    /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{\s*\*,\s*\*::before,\s*\*::after\s*\{([^}]*)\}/,
  );
  assert.ok(block, 'style.css has a universal reduced-motion rule');
  for (const property of [
    'animation-duration',
    'animation-iteration-count',
    'transition-duration',
    'scroll-behavior',
  ]) {
    assert.match(block[1], new RegExp(`${property}:[^;]+!important`), `${property} is overridden with !important`);
  }
  // The universal rule only reaches stylesheets that load with style.css, so any new file that moves must be one of them.
  const moving = readdirSync(new URL('../src/ui/', import.meta.url))
    .filter((name) => name.endsWith('.css') && /(?<![-\w])(?:animation|transition)\b/.test(read(name)))
    .filter((name) => !SCREENS.includes(name));
  assert.deepEqual(moving, [], 'stylesheets with motion that the audit does not know about');
  assert.doesNotMatch(Object.values(screens).join('\n'), /scroll-behavior\s*:\s*smooth/);
});

const ruleBody = (css, selector) => {
  const found = rules(css).filter(([name]) => name === selector);
  assert.ok(found.length, `${selector} is styled`);
  return found.map(([, body]) => body).join('\n');
};

test('the resting joystick ring is two-toned and reaches 3:1 on the mid meadow green', () => {
  const style = screens['style.css'];
  const ring = ruleBody(style, '.joystick-ring');
  assert.match(ring, /border:\s*2px solid var\(--cream\)/);
  assert.match(ring, /box-shadow:\s*0 0 0 1\.5px var\(--pine\)/);
  const meadow = grounds.meadow;
  assert.ok(contrast(opaque('--pine'), meadow) >= 3, 'the outer line is 3:1 on the meadow');
  assert.ok(contrast(opaque('--cream'), opaque('--pine')) >= 3, 'the two lines differ enough to read as one ring');
  // On darker or lighter grass the ring reads through whichever of its two tones is further from the grass.
  for (const grass of [
    [0x5f, 0x8a, 0x3f],
    [0x8f, 0xb3, 0x5f],
    [0x43, 0x77, 0x42],
  ]) {
    const ground = { rgb: grass, alpha: 1 };
    const best = Math.max(contrast(opaque('--pine'), ground), contrast(opaque('--cream'), ground));
    assert.ok(best >= 3, `rgb(${grass}) is ${best.toFixed(2)}:1`);
  }
});

test('the joystick ring and Woof button are sized from the short side of the screen, in one place each', () => {
  const style = screens['style.css'];
  const radii = [...style.matchAll(/--joystick-radius\s*:\s*([^;}]+)/g)].map((m) => m[1].trim());
  assert.deepEqual(radii, ['clamp(64px, 19vmin, 92px)'], 'no media query resizes the ring');
  const sizes = [...style.matchAll(/--bark-size\s*:\s*([^;}]+)/g)].map((m) => m[1].trim());
  assert.deepEqual(sizes, ['clamp(64px, 20vmin, 80px)'], 'the touch target never drops under 64 px');
  assert.doesNotMatch(style, /\.bark\s*\{[^}]*(?:width|height):\s*\d+px/, 'no fixed Woof size is left');
});

test('on a mouse the joystick rests as a faint cue and lights while dragged; the thumb always stays inside the ring', () => {
  const style = screens['style.css'];
  const media = style.match(
    /@media \(hover: hover\) and \(pointer: fine\) and \(not \(any-pointer: coarse\)\) \{([\s\S]*?)\n\}/,
  );
  assert.ok(media, 'the fade applies only when no coarse pointer exists, so a touch laptop keeps the 3:1 ring');
  assert.match(media[1], /#joystick:not\(\.active\) \.joystick-ring \{[^}]*box-shadow:\s*none/);
  assert.match(media[1], /#joystick:not\(\.active\) \.joystick-ring i \{[^}]*opacity:\s*0/);
  const knob = ruleBody(style, '.joystick-ring i');
  assert.match(knob, /var\(--stick-x, 0\) \* var\(--joystick-travel\)/);
  const joystick = ruleBody(style, '#joystick');
  assert.match(joystick, /--joystick-travel:\s*calc\(var\(--joystick-radius\) - var\(--joystick-knob\) \/ 2 - 6px\)/);
});

test('Woof keeps its cooldown ring, shows honey pips for charges, takes the shared honey accent and bounces', () => {
  const style = screens['style.css'];
  assert.match(ruleBody(style, '.bark'), /conic-gradient\(var\(--done\) calc\(var\(--bark-progress\) \* 1turn\)/);
  assert.match(ruleBody(style, '.bark.ready-accent'), /0 0 0 5px var\(--honey\)/);
  assert.match(ruleBody(style, ".bark[data-capacity='2'] .bark-pips"), /display:\s*flex/);
  assert.match(ruleBody(style, '.bark-pips'), /display:\s*none/, 'one charge shows no pips');
  assert.match(ruleBody(style, '.bark-pips i'), /border:\s*2px solid var\(--icon-honey\)/);
  assert.match(
    ruleBody(style, ".bark[data-charges='1'] .bark-pips i:first-child,\n.bark[data-charges='2'] .bark-pips i"),
    /background:\s*var\(--icon-honey\)/,
  );
  assert.match(ruleBody(style, '.bark.bounce'), /animation:\s*bark-bounce/);
  const calm = style.match(/@media \(prefers-reduced-motion: reduce\) \{\s*\.bark\.bounce \{([^}]*)\}/);
  assert.match(calm?.[1] ?? '', /animation:\s*none/, 'the bounce is off under reduced motion');
});
