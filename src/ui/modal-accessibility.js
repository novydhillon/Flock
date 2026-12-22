// Accessibility for the one open dialog: the page behind it is inert and hidden from assistive technology, the
// dialog is named by its own heading, and Tab cannot leave it. The modal shell reuses this rather than doing
// it per screen. It works on elements it is given and touches no game state, so it runs under jsdom.
//
// Dialogs replace each other without closing (pause, kennel, party and back), so open() can be called while
// already open: the background stays inert throughout and the label follows the current dialog. Each container
// remembers its own inert and aria-hidden state when first shielded, and gets exactly that back on close, so
// something that was already inert (the loading overlay owns its own) is never switched on or off by us.

export const FALLBACK_LABEL = 'Game menu';
export const TITLE_ID = 'modal-title';
// The page containers behind the dialog. The controller shields exactly these; a container that holds several
// of the page's controls (the top bar, the HUD status group) is listed once, because inert covers its subtree.
export const PAGE_BACKGROUND = '.topbar, .hud-status, #intro, #controls, #map-box, #tip, #controls-card, #world';

// Controls that take part in the Tab order. aria-disabled controls stay focusable on purpose (the tooltip
// explains them), so only a real disabled control (also inside a disabled fieldset), a hidden input and
// tabindex="-1" leave the list. The bare [tabindex] entry would otherwise let a disabled button or a hidden
// input with a tabindex back in.
const TABBABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  '[tabindex]',
]
  .map((selector) => `${selector}:not([tabindex="-1"])`)
  .join(',');

export function createModalAccessibility({
  document: doc = globalThis.document,
  window: win = doc.defaultView,
  modal,
  card,
  // Selector for the page containers that sit behind the dialog.
  background = PAGE_BACKGROUND,
  fallbackLabel = FALLBACK_LABEL,
}) {
  const shielded = new Map(); // element -> { inert, ariaHidden }
  let isOpen = false;

  // Rendered, not merely present: display:none and visibility:hidden elements are never in the Tab order, and
  // an inert ancestor (the meadow party picker while a game starts) removes everything under it.
  const isReachable = (element) => {
    if (element.matches(':disabled') || element.matches('input[type="hidden"]')) return false;
    for (let node = element; node && node !== card.parentElement; node = node.parentElement) {
      if (node.hidden || node.inert || win.getComputedStyle(node).display === 'none') return false;
    }
    const { visibility } = win.getComputedStyle(element);
    return visibility !== 'hidden' && visibility !== 'collapse';
  };

  const focusable = () => [...card.querySelectorAll(TABBABLE)].filter(isReachable);

  function shield() {
    const containers = [...doc.querySelectorAll(background)];
    const focused = doc.activeElement;
    for (const element of containers) {
      if (!shielded.has(element)) {
        shielded.set(element, { inert: Boolean(element.inert), ariaHidden: element.getAttribute('aria-hidden') });
      }
    }
    // A focused control that is about to go inert would keep focus while hidden from assistive technology.
    if (focused && focused !== doc.body && containers.some((element) => element.contains(focused))) focused.blur();
    for (const element of containers) {
      element.inert = true;
      element.setAttribute('aria-hidden', 'true');
    }
  }

  function unshield() {
    for (const [element, previous] of shielded) {
      element.inert = previous.inert;
      if (previous.ariaHidden === null) element.removeAttribute('aria-hidden');
      else element.setAttribute('aria-hidden', previous.ariaHidden);
    }
    shielded.clear();
  }

  /**
   * Names the dialog. An explicit `label` wins (an icon-only dialog has no heading); otherwise the dialog is
   * labelled by its own heading, and only a dialog with neither falls back to the generic name.
   */
  function label(explicit) {
    const heading = card.querySelector('[data-dialog-title]') ?? card.querySelector('h1, h2');
    modal.removeAttribute('aria-labelledby');
    modal.removeAttribute('aria-label');
    if (explicit) modal.setAttribute('aria-label', explicit);
    else if (heading?.textContent.trim()) {
      if (!heading.id) heading.id = TITLE_ID;
      modal.setAttribute('aria-labelledby', heading.id);
    } else modal.setAttribute('aria-label', fallbackLabel);
  }

  function open({ label: explicit } = {}) {
    isOpen = true;
    card.tabIndex = -1;
    shield();
    label(explicit);
  }

  /** Releases the page. Call after the dialog is hidden and before returning focus to the control that opened it. */
  function close() {
    isOpen = false;
    unshield();
    modal.removeAttribute('aria-labelledby');
    modal.removeAttribute('aria-label');
  }

  /**
   * Keeps Tab inside the dialog. Returns true when it handled the key. Wraps at both ends, copes with no or one
   * focusable control, and pulls focus that has strayed outside (or sits on the dialog itself) back in.
   */
  function trapTab(event) {
    if (!isOpen || event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return false;
    const items = focusable();
    if (!items.length) {
      event.preventDefault();
      card.focus();
      return true;
    }
    const at = items.indexOf(doc.activeElement);
    const last = items.length - 1;
    const target =
      at === -1 || items.length === 1
        ? items[event.shiftKey ? last : 0]
        : event.shiftKey && at === 0
          ? items[last]
          : !event.shiftKey && at === last
            ? items[0]
            : null;
    if (!target) return false;
    event.preventDefault();
    target.focus();
    return true;
  }

  return { open, close, label, focusable, trapTab, isOpen: () => isOpen };
}
