// One shared tooltip for every screen. Mark a control `data-tooltip` (its text) or bare `data-tooltip` (the text
// then comes from its aria-label, read each time so a changing label stays right) and mountTooltips() does the
// rest, so controls that are rebuilt with innerHTML need no wiring.
//
// It opens on mouse hover, on keyboard focus (:focus-visible), on a touch long-press, and on a tap on an
// aria-disabled control or on one marked data-tooltip-tap (a control that only explains, like a kennel skill's
// info button). It closes on blur, leaving, scroll, resize, Escape and a tap elsewhere. While open the
// control points at the tooltip with aria-describedby, unless its own explicit text is already in the aria-label.
// It never takes part in gameplay input: the listeners only watch, so the joystick, the bark button and canvas
// steering see every event untouched. The one exception is the click that follows a long-press, which is swallowed
// so a long-press explains a control without using it.
// Controls held during play simply carry no data-tooltip, or mark it data-tooltip-on="hover": that control then
// opens its tooltip only for a mouse hover and keyboard focus. A touch on it never starts a long-press, so a held
// press, a repeat or a tap reaches the game exactly as it would without a tooltip.

export const HOVER_DELAY_MS = 350;
export const LONG_PRESS_MS = 500;
export const CLOSE_GRACE_MS = 120;
// A long-press that drifts further than this is a drag, not a press.
export const PRESS_SLOP_PX = 10;
// Focusing a control can scroll it into view; that scroll is not the user leaving it.
export const SCROLL_SETTLE_MS = 150;
const CLICK_SWALLOW_MS = 700;
const GAP_PX = 8;
const TOOLTIP_ID = 'flock-tooltip';
const SELECTOR = '[data-tooltip]';

/**
 * Where to put a tooltip. Prefers above the control, flips below when there is no room above, centres on the
 * control and keeps the whole box inside `bounds` (the viewport minus the safe-area insets).
 * Rects are `{ left, top, right, bottom }`; `size` is `{ width, height }`.
 */
export function placeTooltip({ anchor, size, bounds, gap = GAP_PX }) {
  const anchorWidth = anchor.right - anchor.left;
  const centred = anchor.left + anchorWidth / 2 - size.width / 2;
  const left = Math.max(bounds.left, Math.min(centred, bounds.right - size.width));
  const room = { top: anchor.top - gap - bounds.top, bottom: bounds.bottom - anchor.bottom - gap };
  const placement =
    size.height <= room.top
      ? 'top'
      : size.height <= room.bottom
        ? 'bottom'
        : room.top >= room.bottom
          ? 'top'
          : 'bottom';
  const wanted = placement === 'top' ? anchor.top - gap - size.height : anchor.bottom + gap;
  const top = Math.max(bounds.top, Math.min(wanted, bounds.bottom - size.height));
  return { left, top, placement };
}

const targetOf = (node) => node?.closest?.(SELECTOR) ?? null;
const touchTips = (target) => target.getAttribute('data-tooltip-on') !== 'hover';

export function mountTooltips(doc, win) {
  let layer = null;
  let tip = null;
  let active = null; // { target, via, openedAt, prior }
  let hoverTimer = null;
  let closeTimer = null;
  let press = null; // { target, pointerId, x, y, timer, fired }
  let swallow = null; // { target, timer }
  let observer = null; // watches for the control being removed while its tooltip is open
  let quietFocus = false;

  const textFor = (target) => (target.getAttribute('data-tooltip') || target.getAttribute('aria-label') || '').trim();

  function ensureTip() {
    if (tip) return;
    layer = doc.createElement('div');
    layer.className = 'flock-tooltip-layer';
    tip = doc.createElement('div');
    tip.className = 'flock-tooltip';
    tip.id = TOOLTIP_ID;
    tip.setAttribute('role', 'tooltip');
    layer.append(tip);
    doc.body.append(layer);
  }

  const padding = (styles, side) => parseFloat(styles.getPropertyValue(`padding-${side}`)) || 0;
  function safeBounds() {
    const styles = win.getComputedStyle(layer);
    return {
      left: padding(styles, 'left'),
      top: padding(styles, 'top'),
      right: win.innerWidth - padding(styles, 'right'),
      bottom: win.innerHeight - padding(styles, 'bottom'),
    };
  }

  function show(target, via) {
    const text = textFor(target);
    if (!text || !target.isConnected) return;
    if (active?.target === target) return;
    hide();
    ensureTip();
    tip.textContent = text;
    // The previous tooltip's position would constrain this one's width at the screen edge, so measure from the origin.
    tip.style.left = '0px';
    tip.style.top = '0px';
    const rect = target.getBoundingClientRect();
    const box = tip.getBoundingClientRect();
    const { left, top, placement } = placeTooltip({
      anchor: rect,
      size: { width: box.width, height: box.height },
      bounds: safeBounds(),
    });
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
    tip.dataset.placement = placement;
    tip.classList.add('is-open');
    const prior = target.getAttribute('aria-describedby');
    // Explicit text that the control's name already contains would be read twice (name, then description).
    const repeatsName =
      Boolean(target.getAttribute('data-tooltip')) &&
      (target.getAttribute('aria-label') ?? '').toLowerCase().includes(text.toLowerCase());
    if (!repeatsName) target.setAttribute('aria-describedby', prior ? `${prior} ${TOOLTIP_ID}` : TOOLTIP_ID);
    active = { target, via, openedAt: Date.now(), prior };
    // A re-render (a train click rebuilds its rows) removes the control without a blur, so watch for that.
    observer ??= new win.MutationObserver(() => {
      if (active && !active.target.isConnected) hide();
    });
    observer.observe(doc.body, { childList: true, subtree: true });
  }

  function hide() {
    clearTimeout(hoverTimer);
    clearTimeout(closeTimer);
    hoverTimer = closeTimer = null;
    observer?.disconnect();
    if (!active) return;
    const { target, prior } = active;
    active = null;
    tip.classList.remove('is-open');
    if (prior) target.setAttribute('aria-describedby', prior);
    else target.removeAttribute('aria-describedby');
  }

  function scheduleHide() {
    clearTimeout(closeTimer);
    closeTimer = setTimeout(hide, CLOSE_GRACE_MS);
  }

  const mouseLike = (event) => event.pointerType !== 'touch';
  const inside = (node, other) => Boolean(node && other && node.contains(other));

  function onPointerOver(event) {
    if (!mouseLike(event)) return;
    if (tip && inside(tip, event.target)) {
      clearTimeout(closeTimer);
      return;
    }
    const target = targetOf(event.target);
    if (!target || inside(target, event.relatedTarget)) return;
    clearTimeout(closeTimer);
    if (active?.target === target) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => show(target, 'hover'), HOVER_DELAY_MS);
  }

  function onPointerOut(event) {
    if (!mouseLike(event)) return;
    const inTip = tip && inside(tip, event.target);
    const target = inTip ? active?.target : targetOf(event.target);
    if (!target || inside(target, event.relatedTarget) || (tip && inside(tip, event.relatedTarget))) return;
    clearTimeout(hoverTimer);
    if (active?.target === target && active.via === 'hover') scheduleHide();
  }

  function stopSwallowing() {
    if (!swallow) return;
    clearTimeout(swallow.timer);
    swallow = null;
    win.removeEventListener('click', swallowClick, true);
  }
  function swallowClick(event) {
    if (!swallow || !inside(swallow.target, event.target)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    stopSwallowing();
  }

  function cancelPress() {
    if (!press) return;
    clearTimeout(press.timer);
    press = null;
  }

  function onPointerDown(event) {
    stopSwallowing();
    cancelPress();
    const target = targetOf(event.target);
    // A press on the control itself keeps a touch tooltip up; anything else is a tap elsewhere.
    if (active && !(event.pointerType === 'touch' && target === active.target)) hide();
    if (event.pointerType !== 'touch' || !target || !touchTips(target)) return;
    press = {
      target,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      fired: false,
      timer: setTimeout(() => {
        if (!textFor(target)) return;
        press.fired = true;
        win.addEventListener('click', swallowClick, true);
        swallow = { target, timer: null };
        show(target, 'press');
      }, LONG_PRESS_MS),
    };
  }

  function onPointerMove(event) {
    if (!press || press.fired || event.pointerId !== press.pointerId) return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > PRESS_SLOP_PX) cancelPress();
  }

  function onPointerEnd(event) {
    if (!press || event.pointerId !== press.pointerId) return;
    if (press.fired && swallow) swallow.timer = setTimeout(stopSwallowing, CLICK_SWALLOW_MS);
    cancelPress();
  }

  // Android shows its own menu on a long-press; ours replaces it on controls that have a tooltip.
  function onContextMenu(event) {
    const target = targetOf(event.target);
    if (target && (press || swallow)) event.preventDefault();
  }

  function onClick(event) {
    const target = targetOf(event.target);
    if (target?.getAttribute('aria-disabled') === 'true' || target?.hasAttribute('data-tooltip-tap'))
      show(target, 'tap');
  }

  function onFocusIn(event) {
    const target = targetOf(event.target);
    if (!target || quietFocus) return;
    let keyboard = true;
    try {
      keyboard = target.matches(':focus-visible');
    } catch {
      // A browser without :focus-visible: treat every focus as a keyboard focus.
    }
    if (keyboard) show(target, 'focus');
  }

  function onFocusOut(event) {
    if (active && targetOf(event.target) === active.target) hide();
  }

  function onKeyDown(event) {
    if (event.key !== 'Escape' || !active) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    hide();
  }

  function onScroll() {
    if (active && Date.now() - active.openedAt >= SCROLL_SETTLE_MS) hide();
  }

  const listeners = [
    ['pointerover', onPointerOver],
    ['pointerout', onPointerOut],
    ['pointerdown', onPointerDown],
    ['pointermove', onPointerMove],
    ['pointerup', onPointerEnd],
    ['pointercancel', onPointerEnd],
    ['contextmenu', onContextMenu],
    ['click', onClick],
    ['focusin', onFocusIn],
    ['focusout', onFocusOut],
    ['keydown', onKeyDown],
    ['scroll', onScroll],
    ['resize', hide],
  ];
  for (const [type, handler] of listeners) win.addEventListener(type, handler, true);
  // The window losing focus, not every element blurring (that is focusout's job).
  win.addEventListener('blur', hide);

  return {
    hide,
    /** Moves focus without opening a tooltip, for focus the app moves itself (a dialog opening or closing). */
    focusQuietly(element, options) {
      quietFocus = true;
      try {
        element?.focus(options);
      } finally {
        quietFocus = false;
      }
    },
    dispose() {
      hide();
      cancelPress();
      stopSwallowing();
      for (const [type, handler] of listeners) win.removeEventListener(type, handler, true);
      win.removeEventListener('blur', hide);
      layer?.remove();
      layer = tip = null;
    },
  };
}
