// The one sideways card strip: a row of cards that scrolls when there are more than fit (the team picker's dogs, the
// kennel roster). It marks which way there is more (`can-scroll-start` and `can-scroll-end`, drawn as a faded edge by
// scroll-strip.css), and can page through the cards with two chevron buttons. It touches nothing else, so it runs
// under jsdom.

const PAGE = 0.8;

/**
 * Watches `strip` for size, content and scroll changes and keeps the edge cues current. `prev` and `next` are
 * optional chevron buttons: each pages the strip, and is `aria-disabled` (not `disabled`) at its end. They are made
 * out of the tab order and never take focus from the card being used, so keyboard browsing stays on the cards.
 * Returns `{ update, stop }`: call `update` after changing the strip's cards, and `stop` when the strip goes away.
 */
export function watchScrollStrip(strip, { prev, next } = {}) {
  const win = strip.ownerDocument.defaultView;
  strip.classList.add('scroll-strip');

  function update() {
    const hidden = strip.scrollWidth - strip.clientWidth;
    const atStart = !(strip.scrollLeft > 1);
    const atEnd = !(strip.scrollLeft < hidden - 1);
    strip.classList.toggle('can-scroll-start', !atStart);
    strip.classList.toggle('can-scroll-end', !atEnd);
    for (const [button, atLimit] of [
      [prev, atStart],
      [next, atEnd],
    ]) {
      if (!button) continue;
      if (atLimit) button.setAttribute('aria-disabled', 'true');
      else button.removeAttribute('aria-disabled');
    }
  }

  function page(direction) {
    const left = direction * strip.clientWidth * PAGE;
    const calm = win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (strip.scrollBy) strip.scrollBy({ left, behavior: calm ? 'auto' : 'smooth' });
    else strip.scrollLeft += left;
  }

  const wired = [];
  for (const [button, direction] of [
    [prev, -1],
    [next, 1],
  ]) {
    if (!button) continue;
    button.tabIndex = -1;
    const keepFocus = (event) => event.preventDefault();
    const press = () => {
      if (button.getAttribute('aria-disabled') !== 'true') page(direction);
    };
    button.addEventListener('mousedown', keepFocus);
    button.addEventListener('click', press);
    wired.push([button, keepFocus, press]);
  }

  strip.addEventListener('scroll', update, { passive: true });
  const resize = win?.ResizeObserver ? new win.ResizeObserver(update) : null;
  resize?.observe(strip);
  update();

  return {
    update,
    stop() {
      strip.removeEventListener('scroll', update);
      resize?.disconnect();
      for (const [button, keepFocus, press] of wired) {
        button.removeEventListener('mousedown', keepFocus);
        button.removeEventListener('click', press);
      }
    },
  };
}
