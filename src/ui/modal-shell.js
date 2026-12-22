// The one dialog shell. Every dialog (meadows, kennel, party, pause, restart confirmation, results) renders the
// same compact header: an optional icon, a short title, an optional bone balance and one top-right close or back
// button. The shell owns that chrome and the backdrop tap; the controller owns what a dialog does. It touches no
// game state, so it runs under jsdom. modal-accessibility.js still makes the page inert and traps Tab.

import { iconMarkup } from './icons.js';

const boneUnit = (amount) => (amount === 1 ? 'bone' : 'bones');
const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );

/** "1,200": the visible form of a balance, the same everywhere it shows. */
export const formatBones = (amount) => amount.toLocaleString();

/** "1 bone" or "1,200 bones": the spoken form of a balance. */
export const boneCount = (amount) => `${formatBones(amount)} ${boneUnit(amount)}`;

/** The spoken form of a balance that is also a button, e.g. "12 bones. Visit the kennel". */
export const balanceLabel = (amount, action) => (action ? `${boneCount(amount)}. ${action}` : boneCount(amount));

/**
 * The bone balance, `[bone] N` everywhere it shows. The number is the whole visible text; the label carries the
 * unit for assistive technology, so the pill stays small on a phone. The landing wallet in index.html is the same
 * `.balance-pill` as a button (it opens the kennel), so its markup mirrors this and tests/modal-shell.test.js checks it.
 */
export function balancePillMarkup(amount) {
  return `<span class="balance-pill" data-modal-balance role="img" aria-label="${boneCount(amount)}"><span class="currency-bone" aria-hidden="true"></span><span class="balance-amount">${formatBones(amount)}</span></span>`;
}

/** Updates the balance pill in `root` (a shown dialog). Does nothing when the dialog has no balance. */
export function setModalBalance(root, amount) {
  const pill = root.querySelector('[data-modal-balance]');
  if (!pill) return;
  pill.setAttribute('aria-label', boneCount(amount));
  pill.querySelector('.balance-amount').textContent = formatBones(amount);
}

/**
 * The header and body of a dialog, as markup for the dialog card.
 * `close` is `{ label, back }`: `back` draws the left chevron for a dialog that returns to the one before it and
 * leaves the cross for one that closes. Omit `close` for a dialog that needs an explicit choice (results). The
 * button is `#close` with a tooltip from its label, so Escape and the backdrop can reuse its handler.
 * `badge` is trusted markup for a small status chip between the title and the balance (the meadow page range).
 */
export function modalMarkup({ icon, title, balance, badge = '', close, body = '' }) {
  const iconHtml = icon ? `<span class="modal-header-icon" aria-hidden="true">${iconMarkup(icon)}</span>` : '';
  const closeHtml = close
    ? `<button type="button" class="close-modal" id="close" aria-label="${escapeHtml(close.label)}" data-tooltip>${iconMarkup(close.back ? 'chevron-left' : 'close')}</button>`
    : '';
  const balanceHtml = balance === undefined ? '' : balancePillMarkup(balance);
  return `<header class="modal-header">${iconHtml}<h2 class="modal-title" data-dialog-title>${escapeHtml(title)}</h2>${badge}${balanceHtml}${closeHtml}</header><div class="modal-body">${body}</div>`;
}

/**
 * Closes a dialog when the backdrop is tapped. It dismisses only on a whole tap of the backdrop: the press and
 * the release both land on it, so a drag or text selection that starts in the card and ends outside (or the
 * reverse) does nothing, and the tap that opened the dialog never counts because arming forgets any earlier
 * press. It acts on the click that ends the gesture, so the release has already finished before the dialog
 * disappears and nothing under it (the canvas, the joystick, a button) sees a stray tap.
 * `arm(onDismiss)` makes the open dialog dismissible; `arm(null)` and `disarm()` make it blocking.
 */
export function createBackdropDismiss(modal) {
  let onDismiss = null;
  let pressed = false;
  let released = false;
  const forget = () => {
    pressed = released = false;
  };
  const primary = (event) => event.isPrimary !== false && (event.button === undefined || event.button === 0);
  const onBackdrop = (event) => event.target === modal;
  // A touch press is captured by the element it began on, so its release reports that element even when the
  // finger has moved over the card. Where the browser can say what is under the finger, ask it.
  const releasedOnBackdrop = (event) => {
    const doc = modal.ownerDocument;
    if (typeof doc.elementFromPoint !== 'function' || typeof event.clientX !== 'number') return onBackdrop(event);
    return doc.elementFromPoint(event.clientX, event.clientY) === modal;
  };

  modal.addEventListener(
    'pointerdown',
    (event) => {
      forget();
      pressed = Boolean(onDismiss) && primary(event) && onBackdrop(event);
    },
    true,
  );
  modal.addEventListener(
    'pointerup',
    (event) => {
      released = pressed && releasedOnBackdrop(event);
    },
    true,
  );
  modal.addEventListener('pointercancel', forget, true);
  modal.addEventListener('click', (event) => {
    const dismiss = pressed && released && onBackdrop(event) ? onDismiss : null;
    forget();
    if (!dismiss) return;
    event.preventDefault();
    event.stopPropagation();
    dismiss();
  });

  return {
    arm(handler) {
      forget();
      onDismiss = handler ?? null;
    },
    disarm() {
      forget();
      onDismiss = null;
    },
  };
}
