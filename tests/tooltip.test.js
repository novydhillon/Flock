import test, { afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import {
  CLOSE_GRACE_MS,
  HOVER_DELAY_MS,
  LONG_PRESS_MS,
  SCROLL_SETTLE_MS,
  mountTooltips,
  placeTooltip,
} from '../src/ui/tooltip.js';

// jsdom has no layout, so the browser boundary is the rectangles: each control's is set by the test and the
// tooltip box is a fixed size. The viewport is 1024 x 768 and the safe-area padding comes from a real stylesheet.
const TIP_SIZE = { width: 120, height: 36 };
const rect = (left, top, width = 44, height = 44) => ({
  left,
  top,
  width,
  height,
  right: left + width,
  bottom: top + height,
  x: left,
  y: top,
});

function setup({ rects = {}, padding = '8px', extraHtml = '', tipSize = () => TIP_SIZE } = {}) {
  const dom = new JSDOM(
    `<!doctype html><style>.flock-tooltip-layer{padding:${padding}}</style><body>
      <button id="pause" aria-label="Pause game" data-tooltip>II</button>
      <button id="custom" aria-label="Open" data-tooltip="Open the dog kennel" aria-describedby="note">K</button>
      <span id="note">A note</span>
      <button id="locked" aria-label="Need 5 more bones" aria-disabled="true" data-tooltip>Adopt</button>
      <button id="bark" aria-label="Woof">Woof</button>
      <button id="skill" aria-label="Speed, faster running, level 2 of 5" data-tooltip="Faster running" data-tooltip-tap>S</button>
      <div id="elsewhere"></div>${extraHtml}</body>`,
    { pretendToBeVisual: true },
  );
  const { window } = dom;
  const { document } = window;
  const layout = {
    pause: rect(100, 200),
    custom: rect(300, 200),
    locked: rect(500, 200),
    bark: rect(700, 200),
    skill: rect(100, 400),
    ...rects,
  };
  window.HTMLElement.prototype.getBoundingClientRect = function () {
    if (this.id === 'flock-tooltip') {
      const { width, height } = tipSize(this);
      return rect(0, 0, width, height);
    }
    return layout[this.id] ?? rect(0, 0, 0, 0);
  };
  const tooltips = mountTooltips(document, window);
  const el = (id) => document.getElementById(id);
  const tip = () => document.getElementById('flock-tooltip');
  const isOpen = () => tip()?.classList.contains('is-open') ?? false;
  const fire = (target, type, init = {}) => {
    const { pointerType, pointerId = 1, ...rest } = init;
    const event = new window.MouseEvent(type, { bubbles: true, cancelable: true, ...rest });
    Object.defineProperty(event, 'pointerType', { value: pointerType });
    Object.defineProperty(event, 'pointerId', { value: pointerId });
    target.dispatchEvent(event);
    return event;
  };
  const key = (target, k) => {
    const event = new window.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event;
  };
  return { window, document, tooltips, el, tip, isOpen, fire, key, layout };
}

let current;
const launch = (options) => (current = setup(options));
afterEach(() => {
  current?.tooltips.dispose();
  current = undefined;
  mock.timers.reset();
});
const clock = () => mock.timers.enable({ apis: ['setTimeout', 'Date'] });

test('hovering a control opens a tooltip after a short delay, from its aria-label, and leaving closes it', () => {
  clock();
  const { el, tip, isOpen, fire } = launch();
  fire(el('pause'), 'pointerover', { pointerType: 'mouse', relatedTarget: el('elsewhere') });
  assert.equal(isOpen(), false, 'not at once, so a pointer sweeping across the bar stays quiet');
  mock.timers.tick(HOVER_DELAY_MS);
  assert.equal(isOpen(), true);
  assert.equal(tip().getAttribute('role'), 'tooltip');
  assert.equal(tip().textContent, 'Pause game');
  assert.equal(el('pause').getAttribute('aria-describedby'), tip().id);
  fire(el('pause'), 'pointerout', { pointerType: 'mouse', relatedTarget: el('elsewhere') });
  mock.timers.tick(CLOSE_GRACE_MS);
  assert.equal(isOpen(), false);
  assert.equal(el('pause').hasAttribute('aria-describedby'), false);
});

test('explicit data-tooltip text wins, and an existing aria-describedby is kept and restored', () => {
  clock();
  const { el, tip, isOpen, fire } = launch();
  fire(el('custom'), 'pointerover', { pointerType: 'mouse' });
  mock.timers.tick(HOVER_DELAY_MS);
  assert.equal(tip().textContent, 'Open the dog kennel');
  assert.equal(el('custom').getAttribute('aria-describedby'), `note ${tip().id}`);
  fire(el('custom'), 'pointerout', { pointerType: 'mouse' });
  mock.timers.tick(CLOSE_GRACE_MS);
  assert.equal(isOpen(), false);
  assert.equal(el('custom').getAttribute('aria-describedby'), 'note');
});

test('a pointer that moves onto the tooltip keeps it open, so it can be read and hovered', () => {
  clock();
  const { el, tip, isOpen, fire } = launch();
  fire(el('pause'), 'pointerover', { pointerType: 'mouse' });
  mock.timers.tick(HOVER_DELAY_MS);
  fire(el('pause'), 'pointerout', { pointerType: 'mouse', relatedTarget: tip() });
  mock.timers.tick(CLOSE_GRACE_MS * 3);
  assert.equal(isOpen(), true);
  fire(tip(), 'pointerout', { pointerType: 'mouse', relatedTarget: el('elsewhere') });
  mock.timers.tick(CLOSE_GRACE_MS);
  assert.equal(isOpen(), false);
});

test('a hover that leaves before the delay never opens, and a mouse press on the control closes it', () => {
  clock();
  const { el, isOpen, fire } = launch();
  fire(el('pause'), 'pointerover', { pointerType: 'mouse' });
  mock.timers.tick(HOVER_DELAY_MS - 1);
  fire(el('pause'), 'pointerout', { pointerType: 'mouse' });
  mock.timers.tick(HOVER_DELAY_MS * 2);
  assert.equal(isOpen(), false);
  fire(el('pause'), 'pointerover', { pointerType: 'mouse' });
  mock.timers.tick(HOVER_DELAY_MS);
  assert.equal(isOpen(), true);
  fire(el('pause'), 'pointerdown', { pointerType: 'mouse' });
  assert.equal(isOpen(), false, 'the click is about to act, so the explanation steps aside');
});

test('keyboard focus opens the tooltip at once and blur closes it', () => {
  const { el, tip, isOpen } = launch();
  el('pause').focus();
  assert.equal(isOpen(), true);
  assert.equal(tip().textContent, 'Pause game');
  el('pause').blur();
  assert.equal(isOpen(), false);
  el('bark').focus();
  assert.equal(isOpen(), false, 'a control without data-tooltip never gets one');
});

test('Escape closes an open tooltip without reaching the game, and passes through when none is open', () => {
  const { document, el, isOpen, key } = launch();
  const reached = [];
  document.addEventListener('keydown', (event) => reached.push(event.key));
  el('pause').focus();
  assert.equal(isOpen(), true);
  const closing = key(el('pause'), 'Escape');
  assert.equal(isOpen(), false);
  assert.equal(closing.defaultPrevented, true);
  assert.deepEqual(reached, [], 'the pause menu handler never saw this Escape');
  key(el('pause'), 'Escape');
  assert.deepEqual(reached, ['Escape'], 'with no tooltip open, Escape is the game’s again');
});

test('a touch long-press opens the tooltip, swallows the click that follows, and leaves the control unused', () => {
  clock();
  const { document, el, isOpen, fire } = launch();
  const clicks = [];
  el('pause').addEventListener('click', () => clicks.push('pause'));
  document.addEventListener('click', () => clicks.push('document'));
  fire(el('pause'), 'pointerdown', { pointerType: 'touch', clientX: 120, clientY: 220 });
  mock.timers.tick(LONG_PRESS_MS - 1);
  assert.equal(isOpen(), false);
  mock.timers.tick(1);
  assert.equal(isOpen(), true);
  assert.equal(fire(el('pause'), 'contextmenu').defaultPrevented, true, 'the system menu does not cover the tooltip');
  fire(el('pause'), 'pointerup', { pointerType: 'touch' });
  const click = fire(el('pause'), 'click');
  assert.equal(click.defaultPrevented, true);
  assert.deepEqual(clicks, []);
  assert.equal(isOpen(), true, 'it stays open after the finger lifts');
  el('pause').click();
  assert.deepEqual(clicks, ['pause', 'document'], 'a later, ordinary tap works again');
});

test('a quick tap or a drag is not a long-press', () => {
  clock();
  const { el, isOpen, fire } = launch();
  const clicks = [];
  el('pause').addEventListener('click', () => clicks.push('pause'));
  fire(el('pause'), 'pointerdown', { pointerType: 'touch', clientX: 120, clientY: 220 });
  mock.timers.tick(LONG_PRESS_MS - 100);
  fire(el('pause'), 'pointerup', { pointerType: 'touch' });
  mock.timers.tick(LONG_PRESS_MS);
  el('pause').click();
  assert.equal(isOpen(), false);
  assert.deepEqual(clicks, ['pause']);
  fire(el('pause'), 'pointerdown', { pointerType: 'touch', clientX: 120, clientY: 220 });
  fire(el('pause'), 'pointermove', { pointerType: 'touch', clientX: 140, clientY: 220 });
  mock.timers.tick(LONG_PRESS_MS * 2);
  assert.equal(isOpen(), false);
});

test('a tap elsewhere closes a long-press tooltip', () => {
  clock();
  const { el, isOpen, fire } = launch();
  fire(el('pause'), 'pointerdown', { pointerType: 'touch', clientX: 120, clientY: 220 });
  mock.timers.tick(LONG_PRESS_MS);
  fire(el('pause'), 'pointerup', { pointerType: 'touch' });
  fire(el('elsewhere'), 'pointerdown', { pointerType: 'touch' });
  assert.equal(isOpen(), false);
});

test('tooltips only watch: a press on controls held during play is neither tooltipped nor interfered with', () => {
  clock();
  const { document, el, isOpen, fire } = launch();
  const seen = [];
  document.addEventListener('pointerdown', (event) => seen.push(event.defaultPrevented));
  const press = fire(el('bark'), 'pointerdown', { pointerType: 'touch', clientX: 700, clientY: 200 });
  mock.timers.tick(LONG_PRESS_MS * 3);
  fire(el('bark'), 'pointerup', { pointerType: 'touch' });
  const click = fire(el('bark'), 'click');
  assert.equal(isOpen(), false);
  assert.deepEqual(seen, [false], 'the game still receives the pointerdown, unprevented');
  assert.equal(press.defaultPrevented, false);
  assert.equal(click.defaultPrevented, false);
  // Even on a tooltipped control the watchers add no handling to a move that the joystick would own.
  const move = fire(el('pause'), 'pointermove', { pointerType: 'touch', clientX: 500, clientY: 500 });
  assert.equal(move.defaultPrevented, false);
});

test('a tap on an aria-disabled control explains why it is unavailable', () => {
  const { el, tip, isOpen, fire } = launch();
  fire(el('locked'), 'pointerdown', { pointerType: 'touch' });
  fire(el('locked'), 'pointerup', { pointerType: 'touch' });
  fire(el('locked'), 'click');
  assert.equal(isOpen(), true);
  assert.equal(tip().textContent, 'Need 5 more bones');
  assert.equal(el('locked').getAttribute('aria-describedby'), tip().id);
  fire(el('elsewhere'), 'pointerdown', { pointerType: 'touch' });
  assert.equal(isOpen(), false);
});

test('a tap on a control marked data-tooltip-tap explains it, and a tap on one that is not marked does not', () => {
  const { el, tip, isOpen, fire } = launch();
  fire(el('skill'), 'pointerdown', { pointerType: 'touch' });
  fire(el('skill'), 'pointerup', { pointerType: 'touch' });
  fire(el('skill'), 'click');
  assert.equal(isOpen(), true);
  assert.equal(tip().textContent, 'Faster running');
  assert.equal(
    el('skill').hasAttribute('aria-describedby'),
    false,
    'the name already says it, so it is not read twice',
  );
  fire(el('elsewhere'), 'pointerdown', { pointerType: 'touch' });
  assert.equal(isOpen(), false);
  fire(el('pause'), 'click');
  assert.equal(isOpen(), false, 'a plain tooltipped control still needs a long-press');
});

test('scrolling and resizing close the tooltip, except the scroll a focus itself causes', () => {
  clock();
  const { window, el, isOpen } = launch();
  el('pause').focus();
  window.dispatchEvent(new window.Event('scroll'));
  assert.equal(isOpen(), true, 'scrolling the focused control into view does not count');
  mock.timers.tick(SCROLL_SETTLE_MS);
  window.dispatchEvent(new window.Event('scroll'));
  assert.equal(isOpen(), false);
  el('custom').focus();
  assert.equal(isOpen(), true);
  window.dispatchEvent(new window.Event('resize'));
  assert.equal(isOpen(), false);
});

test('a control removed while its tooltip is open takes the tooltip with it when hidden, and never opens when gone', () => {
  const { document, tooltips, el, isOpen } = launch();
  el('pause').focus();
  assert.equal(isOpen(), true);
  el('pause').remove();
  tooltips.hide();
  assert.equal(isOpen(), false);
  const stale = document.createElement('button');
  stale.setAttribute('data-tooltip', 'Detached');
  stale.dispatchEvent(new document.defaultView.FocusEvent('focusin', { bubbles: true }));
  assert.equal(isOpen(), false);
});

test('a control with no text at all gets no tooltip', () => {
  const { document, isOpen } = launch({ extraHtml: '<button id="blank" data-tooltip>?</button>' });
  document.getElementById('blank').focus();
  assert.equal(isOpen(), false);
});

test('placement keeps the tooltip inside the safe area: above by default, below near the top, clamped at both sides', () => {
  const bounds = { left: 47, top: 8, right: 877, bottom: 382 };
  const size = { width: 120, height: 36 };
  const middle = placeTooltip({ anchor: rect(400, 200), size, bounds });
  assert.deepEqual(middle, { left: 400 + 22 - 60, top: 200 - 8 - 36, placement: 'top' });
  const nearTop = placeTooltip({ anchor: rect(400, 10), size, bounds });
  assert.equal(nearTop.placement, 'bottom');
  assert.equal(nearTop.top, 10 + 44 + 8);
  const leftEdge = placeTooltip({ anchor: rect(50, 200), size, bounds });
  assert.equal(leftEdge.left, 47, 'does not slide under the notch');
  const rightEdge = placeTooltip({ anchor: rect(850, 200), size, bounds });
  assert.equal(rightEdge.left + size.width, 877);
  const tall = placeTooltip({ anchor: rect(400, 150, 44, 100), size: { width: 120, height: 300 }, bounds });
  assert.ok(tall.top >= bounds.top && tall.top + 300 <= bounds.bottom, 'taller than either side still fits the box');
  const wide = placeTooltip({ anchor: rect(400, 200), size: { width: 2000, height: 36 }, bounds });
  assert.equal(wide.left, bounds.left, 'a tooltip wider than the screen starts at the safe edge');
});

test('the opened tooltip is placed with the layer padding as its safe area', () => {
  const { window, el, tip } = launch({
    padding: '8px 47px 20px 47px',
    rects: { pause: rect(10, 200), custom: rect(990, 2) },
  });
  window.innerWidth = 1024;
  window.innerHeight = 400;
  el('pause').focus();
  assert.equal(tip().style.left, '47px', 'clamped at the notch inset');
  assert.equal(tip().dataset.placement, 'top');
  el('pause').blur();
  el('custom').focus();
  assert.equal(tip().style.left, `${1024 - 47 - TIP_SIZE.width}px`);
  assert.equal(tip().dataset.placement, 'bottom', 'flips below when there is no room above');
});

test('dispose removes the tooltip and every listener', () => {
  const { document, tooltips, el, isOpen } = launch();
  el('pause').focus();
  assert.equal(isOpen(), true);
  tooltips.dispose();
  assert.equal(document.getElementById('flock-tooltip'), null);
  el('pause').blur();
  el('pause').focus();
  assert.equal(document.getElementById('flock-tooltip'), null, 'nothing reopens it');
});

test('the stylesheet: a token surface at 14px, above the modal, with no motion under reduced motion', () => {
  const css = readFileSync(new URL('../src/ui/tooltip.css', import.meta.url), 'utf8');
  const tokens = readFileSync(new URL('../src/ui/tokens.css', import.meta.url), 'utf8');
  const rule = css.match(/\.flock-tooltip\s*\{([^}]*)\}/)[1];
  assert.match(rule, /background:\s*var\(--cream\)/);
  assert.match(rule, /color:\s*var\(--text\)/);
  assert.match(rule, /font:\s*600 14px\/[\d.]+ var\(--font-body\)/);
  assert.match(rule, /transition:/);
  const reduced = css.match(/@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n\}/)[1];
  assert.match(reduced, /\.flock-tooltip\s*\{[^}]*transition:\s*none/);
  const z = (name) => Number(tokens.match(new RegExp(`${name}:\\s*(\\d+)`))[1]);
  assert.ok(z('--z-tooltip') > z('--z-modal'));
  assert.match(css, /env\(safe-area-inset-left\)/);
});

test('a tooltip is measured from the origin, not wrapped by where the previous one sat', () => {
  // A real tooltip positioned near the right edge shrinks to fit what is left of the row; at the origin it has the
  // whole row. The stand-in reproduces that: full width only when it is measured from the origin.
  const shrunk = { width: 60, height: 60 };
  const { el, tip } = launch({
    rects: { custom: rect(990, 200) },
    tipSize: (node) => (node.style.left === '0px' ? TIP_SIZE : shrunk),
  });
  el('custom').focus();
  assert.equal(tip().style.left, `${1024 - 8 - TIP_SIZE.width}px`, 'clamped using the full width');
  el('pause').focus();
  assert.equal(tip().style.left, '62px');
  assert.equal(tip().style.top, '156px', 'placed above using the real height, 36');
});

test('only keyboard focus opens a tooltip: a pointer-induced focus does not, and a browser without :focus-visible does', () => {
  const { el, isOpen } = launch();
  // :focus-visible is the browser's heuristic, so the test decides what it answers.
  const stubMatches = (element, answer) => {
    const real = element.matches.bind(element);
    element.matches = (selector) => (selector === ':focus-visible' ? answer() : real(selector));
  };
  stubMatches(el('pause'), () => false);
  el('pause').focus();
  assert.equal(isOpen(), false, 'a mouse or touch focus is not a reason to explain the control');
  el('pause').blur();
  stubMatches(el('custom'), () => true);
  el('custom').focus();
  assert.equal(isOpen(), true);
  el('custom').blur();
  stubMatches(el('locked'), () => {
    throw new SyntaxError(':focus-visible is not supported');
  });
  el('locked').focus();
  assert.equal(isOpen(), true, 'with no support the fallback treats every focus as a keyboard focus');
});

test('a control re-rendered away while its tooltip is open takes the tooltip down with it', async () => {
  const { document, el, isOpen } = launch();
  el('pause').focus();
  assert.equal(isOpen(), true);
  el('pause').replaceWith(document.createElement('button'));
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(isOpen(), false);
});

test('focus the app moves itself opens no tooltip, so one Escape still belongs to the dialog', () => {
  const { document, tooltips, el, isOpen, key } = launch();
  const reached = [];
  document.addEventListener('keydown', (event) => reached.push(event.key));
  tooltips.focusQuietly(el('pause'));
  assert.equal(document.activeElement, el('pause'), 'focus does move');
  assert.equal(isOpen(), false);
  key(el('pause'), 'Escape');
  assert.deepEqual(reached, ['Escape'], 'the dialog handler gets the Escape');
  tooltips.focusQuietly(null);
  // Tabbing to a control later is keyboard focus again and keeps the current Escape behaviour.
  el('custom').focus();
  assert.equal(isOpen(), true);
  key(el('custom'), 'Escape');
  assert.equal(isOpen(), false);
  assert.deepEqual(reached, ['Escape']);
});

const HOLD = {
  extraHtml: '<button id="hold" aria-label="Woof" data-tooltip="Woof (Space)" data-tooltip-on="hover">Woof</button>',
  rects: { hold: rect(700, 600, 80, 80) },
};

test('a hover-only control opens for the mouse and for keyboard focus, like any other', () => {
  clock();
  const { el, isOpen, tip, fire } = launch(HOLD);
  fire(el('hold'), 'pointerover', { pointerType: 'mouse', clientX: 720, clientY: 620 });
  mock.timers.tick(HOVER_DELAY_MS);
  assert.equal(isOpen(), true);
  assert.equal(tip().textContent, 'Woof (Space)');
  fire(el('hold'), 'pointerout', { pointerType: 'mouse', relatedTarget: el('elsewhere') });
  mock.timers.tick(CLOSE_GRACE_MS);
  assert.equal(isOpen(), false);
  el('hold').focus();
  fire(el('hold'), 'focusin');
  assert.equal(isOpen(), true, 'keyboard focus shows it at once');
});

test('a held touch on a hover-only control never opens a tooltip, swallows a click or hides the context menu', () => {
  clock();
  const { el, isOpen, fire } = launch(HOLD);
  const clicks = [];
  el('hold').addEventListener('click', () => clicks.push('hold'));
  fire(el('hold'), 'pointerdown', { pointerType: 'touch', clientX: 720, clientY: 620 });
  mock.timers.tick(LONG_PRESS_MS * 3);
  assert.equal(isOpen(), false, 'a long press during play stays a press');
  assert.equal(fire(el('hold'), 'contextmenu').defaultPrevented, false);
  fire(el('hold'), 'pointerup', { pointerType: 'touch' });
  const click = fire(el('hold'), 'click');
  assert.equal(click.defaultPrevented, false);
  assert.deepEqual(clicks, ['hold'], 'the click that follows the press reaches the control');
  // A touch-capable pointer that hovers (a pen) is not touch, so it may still hover.
  fire(el('hold'), 'pointerover', { pointerType: 'pen', clientX: 720, clientY: 620 });
  mock.timers.tick(HOVER_DELAY_MS);
  assert.equal(isOpen(), true);
});
