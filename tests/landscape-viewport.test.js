import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { landscapeViewport, mountLandscapeViewport } from '../src/ui/landscape-viewport.js';

test('landscape, portrait and square use logical landscape dimensions', () => {
  for (const [width, height, expected] of [
    [800, 400, [800, 400, false]],
    [400, 800, [800, 400, true]],
    [400, 400, [400, 400, false]],
  ]) {
    const view = landscapeViewport(width, height);
    assert.deepEqual([view.width, view.height, view.rotated], expected);
  }
});

test('invalid and transient empty viewports are rejected without invalid geometry', () => {
  for (const size of [
    [0, 800],
    [-1, 400],
    [NaN, 1],
    [1, Infinity],
    ['400', 800],
  ])
    assert.throws(() => landscapeViewport(...size), RangeError);
});

test('notch and home-indicator insets rotate clockwise with all four edges', () => {
  const insets = { top: 44, right: 3, bottom: 21, left: 2 };
  assert.deepEqual(landscapeViewport(400, 800).insets(insets), { top: 3, right: 21, bottom: 2, left: 44 });
  assert.deepEqual(landscapeViewport(800, 400).insets(insets), insets);
  assert.deepEqual(landscapeViewport(400, 800).insets({}), { top: 0, right: 0, bottom: 0, left: 0 });
});

test('host keeps one native viewport through both turns, square and zero-size resize', () => {
  const dom = new JSDOM('<body><div id="loading">Loading</div></body>', {
    url: 'https://example.test/Flock/?renderer=webgl#meadow',
  });
  const win = dom.window;
  win.innerWidth = 400;
  win.innerHeight = 800;
  assert.equal(mountLandscapeViewport(win), true);
  const frame = win.document.querySelector('iframe');
  assert.equal(frame.src, win.location.href);
  assert.equal(frame.style.width, '800px');
  assert.equal(frame.style.height, '400px');
  assert.match(frame.style.transform, /rotate\(90deg\)/);
  assert.equal(mountLandscapeViewport(frame.contentWindow), false, 'child boots the game instead of nesting again');
  let resizes = 0;
  frame.contentWindow.addEventListener('resize', () => resizes++);
  for (const [width, height] of [
    [800, 400],
    [400, 800],
    [400, 400],
    [0, 0],
    [800, 400],
  ]) {
    win.innerWidth = width;
    win.innerHeight = height;
    win.dispatchEvent(new win.Event('resize'));
    assert.equal(win.document.querySelector('iframe'), frame, 'session is never reloaded');
  }
  assert.equal(resizes, 4, 'physical turns notify held-input consumers even with unchanged logical dimensions');
  win.dispatchEvent(new win.Event('orientationchange'));
  assert.equal(resizes, 5, 'a half turn refreshes insets and clears held input even without a size change');
  assert.equal(frame.style.transform, 'none');
  assert.equal(frame.style.width, '800px');
  dom.window.close();
});

test('pinch zoom and a visual-only keyboard resize preserve the layout viewport', () => {
  const dom = new JSDOM('<body></body>', { url: 'https://example.test' });
  const win = dom.window;
  win.innerWidth = 400;
  win.innerHeight = 800;
  const visual = new win.EventTarget();
  visual.width = 200;
  visual.height = 400;
  visual.scale = 2;
  Object.defineProperty(win, 'visualViewport', { value: visual });
  mountLandscapeViewport(win);
  const frame = win.document.querySelector('iframe');
  assert.equal(frame.style.width, '800px');
  assert.equal(frame.style.height, '400px');
  visual.width = 400;
  visual.height = 260;
  visual.scale = 1;
  visual.dispatchEvent(new win.Event('resize'));
  win.dispatchEvent(new win.Event('resize'));
  assert.equal(frame.style.width, '800px');
  assert.equal(frame.style.height, '400px');
  assert.match(frame.style.transform, /rotate/);
  dom.window.close();
});

test('a loaded game frame receives desktop keyboard focus without a pointer', () => {
  const dom = new JSDOM('<body></body>', { url: 'https://example.test' });
  const win = dom.window;
  mountLandscapeViewport(win);
  const frame = win.document.querySelector('iframe');
  frame.dispatchEvent(new win.Event('load'));
  assert.equal(win.document.activeElement, frame);
  dom.window.close();
});

test('an inset change with no resize still reaches the game', () => {
  const dom = new JSDOM('<body></body>', { url: 'https://example.test' });
  const win = dom.window;
  win.innerWidth = 400;
  win.innerHeight = 800;
  const observed = [];
  let notify;
  win.ResizeObserver = class {
    constructor(callback) {
      notify = callback;
    }
    observe(target) {
      observed.push(target);
    }
  };
  let top = 0;
  win.getComputedStyle = () => ({ getPropertyValue: (name) => (name === 'padding-top' ? `${top}px` : '0px') });
  mountLandscapeViewport(win);
  const game = new JSDOM('<body></body>').window.document;
  Object.defineProperty(win.document.querySelector('iframe'), 'contentDocument', { value: game });
  const root = game.documentElement;
  notify();
  assert.equal(root.style.getPropertyValue('--safe-left'), '0px');
  top = 44;
  notify();
  assert.equal(root.style.getPropertyValue('--safe-left'), '44px');
  // A left/right swap keeps the total, so every side needs its own observed box.
  assert.deepEqual(
    observed.map((box) => box.dataset.inset),
    ['top', 'right', 'bottom', 'left'],
  );
  for (const box of observed) assert.equal(box.parentElement, win.document.documentElement);
  dom.window.close();
});

test('the iOS home-screen app covers the whole screen although its window stops short of it', () => {
  for (const [standalone, screenHeight, expected] of [
    [true, 852, '852px'],
    [true, 0, '793px'],
    [false, 852, '793px'],
    [undefined, 852, '793px'],
  ]) {
    const dom = new JSDOM('<body></body>', { url: 'https://example.test' });
    const win = dom.window;
    win.innerWidth = 393;
    win.innerHeight = 793;
    Object.defineProperty(win.navigator, 'standalone', { value: standalone });
    Object.defineProperty(win.HTMLElement.prototype, 'offsetHeight', {
      get() {
        return this.isConnected && this.style.height === '100vh' ? screenHeight : 0;
      },
    });
    mountLandscapeViewport(win);
    const frame = win.document.querySelector('iframe');
    assert.equal(frame.style.width, expected, `standalone ${standalone}, screen ${screenHeight}`);
    assert.equal(frame.style.height, '393px');
    dom.window.close();
  }
});

test('standalone portrait expands the host root as well as the frame and clears it on rotation', () => {
  for (const standalone of [true, false, undefined]) {
    const dom = new JSDOM('<body></body>', { url: 'https://example.test' });
    const win = dom.window;
    win.innerWidth = 393;
    win.innerHeight = 793;
    Object.defineProperty(win.navigator, 'standalone', { value: standalone });
    mountLandscapeViewport(win);
    const root = win.document.documentElement;
    assert.equal(root.style.minHeight, standalone ? '100vh' : '', 'short standalone root must reach the full screen');
    assert.equal(win.document.body.style.background, 'var(--meadow)', 'uncovered host must paint meadow');
    assert.equal(root.style.background, 'var(--meadow)', 'root canvas must paint meadow');
    const frame = win.document.querySelector('iframe');
    win.innerWidth = 852;
    win.innerHeight = 393;
    win.dispatchEvent(new win.Event('resize'));
    assert.equal(root.style.minHeight, '', 'landscape retains its original root sizing');
    win.innerWidth = 393;
    win.innerHeight = 793;
    win.dispatchEvent(new win.Event('resize'));
    assert.equal(root.style.minHeight, standalone ? '100vh' : '');
    assert.equal(win.document.querySelector('iframe'), frame, 'rotation preserves play and menus');
    dom.window.close();
  }
});
