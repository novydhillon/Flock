import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { watchScrollStrip } from '../src/ui/scroll-strip.js';

function setup({ observer = true, calm = false } = {}) {
  const { window } = new JSDOM(
    '<main><button id="prev"></button><div id="strip"></div><button id="next"></button></main>',
  );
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
  window.matchMedia = (query) => ({ matches: calm && query.includes('reduce') });
  const { document } = window;
  const strip = document.getElementById('strip');
  const [prev, next] = [document.getElementById('prev'), document.getElementById('next')];
  // jsdom has no layout, so the test says how wide the strip is and how much it holds.
  const lay = (scrollWidth, clientWidth, scrollLeft = 0) => {
    Object.defineProperties(strip, {
      scrollWidth: { value: scrollWidth, configurable: true },
      clientWidth: { value: clientWidth, configurable: true },
    });
    strip.scrollLeft = scrollLeft;
  };
  const scrolled = (left) => {
    strip.scrollLeft = left;
    strip.dispatchEvent(new window.Event('scroll'));
  };
  return { window, strip, prev, next, observers, lay, scrolled };
}
const cues = (strip) => [strip.classList.contains('can-scroll-start'), strip.classList.contains('can-scroll-end')];
const disabled = (button) => button.getAttribute('aria-disabled') === 'true';

test('the strip fades the edge that has more cards, and neither edge when everything fits', () => {
  const { strip, lay, scrolled } = setup();
  lay(1200, 300);
  watchScrollStrip(strip);
  assert.ok(strip.classList.contains('scroll-strip'));
  assert.deepEqual(cues(strip), [false, true], 'at the start, more lies ahead');
  scrolled(450);
  assert.deepEqual(cues(strip), [true, true], 'in the middle, more on both sides');
  scrolled(900);
  assert.deepEqual(cues(strip), [true, false], 'at the end, more lies behind');
  lay(300, 300);
  scrolled(0);
  assert.deepEqual(cues(strip), [false, false]);
});

test('a size change updates the cues, and update() follows a change of cards', () => {
  const { strip, observers, lay } = setup();
  lay(300, 300);
  const watch = watchScrollStrip(strip);
  assert.deepEqual(cues(strip), [false, false]);
  assert.deepEqual([...observers[0].watching], [strip], 'the strip is watched for size changes');
  lay(1200, 300);
  observers[0].callback();
  assert.deepEqual(cues(strip), [false, true]);
  lay(300, 300);
  watch.update();
  assert.deepEqual(cues(strip), [false, false]);
});

test('the chevrons are aria-disabled at the ends, never natively disabled, and out of the tab order', () => {
  const { strip, prev, next, lay, scrolled } = setup();
  lay(1200, 300);
  watchScrollStrip(strip, { prev, next });
  assert.equal(prev.tabIndex, -1);
  assert.equal(next.tabIndex, -1);
  assert.deepEqual([disabled(prev), disabled(next)], [true, false]);
  scrolled(900);
  assert.deepEqual([disabled(prev), disabled(next)], [false, true]);
  assert.equal(prev.disabled || next.disabled, false);
});

test('a chevron pages the strip by most of its width, and does nothing at its end', () => {
  const { strip, prev, next, lay, scrolled } = setup();
  const pages = [];
  strip.scrollBy = (options) => pages.push(options);
  lay(1200, 300);
  watchScrollStrip(strip, { prev, next });
  prev.click();
  assert.deepEqual(pages, [], 'the disabled chevron pages nowhere');
  next.click();
  assert.deepEqual(pages, [{ left: 240, behavior: 'smooth' }]);
  scrolled(900);
  next.click();
  assert.equal(pages.length, 1, 'and at the far end the next chevron pages nowhere either');
  prev.click();
  assert.deepEqual(pages.at(-1), { left: -240, behavior: 'smooth' });
});

test('paging does not animate for a player who asked for less motion, and works without scrollBy', () => {
  const calm = setup({ calm: true });
  const pages = [];
  calm.strip.scrollBy = (options) => pages.push(options);
  calm.lay(1200, 300);
  watchScrollStrip(calm.strip, { next: calm.next });
  calm.next.click();
  assert.equal(pages[0].behavior, 'auto');

  const plain = setup();
  plain.lay(1200, 300);
  watchScrollStrip(plain.strip, { next: plain.next });
  plain.next.click();
  assert.equal(plain.strip.scrollLeft, 240);
});

test('pressing a chevron never takes focus from the card being browsed', () => {
  const { window, strip, prev, next, lay } = setup();
  lay(1200, 300);
  watchScrollStrip(strip, { prev, next });
  for (const button of [prev, next]) {
    const press = new window.MouseEvent('mousedown', { bubbles: true, cancelable: true });
    button.dispatchEvent(press);
    assert.equal(press.defaultPrevented, true, 'the browser is not allowed to move focus to the button');
  }
});

test('stop() releases the observer and every listener, and a strip without ResizeObserver still works', () => {
  const { strip, prev, next, observers, lay, scrolled } = setup();
  lay(1200, 300);
  const watch = watchScrollStrip(strip, { prev, next });
  watch.stop();
  assert.equal(observers[0].watching.size, 0);
  const pages = [];
  strip.scrollBy = (options) => pages.push(options);
  next.click();
  scrolled(900);
  assert.deepEqual(pages, [], 'a stopped strip ignores its chevrons');
  assert.deepEqual(cues(strip), [false, true], 'and no longer follows the scroll');

  const bare = setup({ observer: false });
  bare.lay(1200, 300);
  const plain = watchScrollStrip(bare.strip);
  assert.deepEqual(cues(bare.strip), [false, true]);
  plain.stop();
});
