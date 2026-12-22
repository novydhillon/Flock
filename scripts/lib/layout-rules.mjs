// The viewport matrix, the in-page fact collector and the pure rules behind scripts/ui-viewport-check.mjs.
// Facts are plain data, so every rule is tested headlessly without a browser (tests/ui-viewport-check.test.js).

// Smallest comfortable touch target in CSS pixels, and the smallest text a player can read on a phone.
export const MIN_TOUCH_PX = 44;
export const MIN_TEXT_PX = 12;
// Sub-pixel layout rounding is not a fault.
export const TOLERANCE_PX = 1;

const notch = (left, right, bottom = 21) => ({ top: 0, left, right, bottom });

// Landscape CSS sizes with the device pixel ratio of the phones they stand for. The 340 px height is the
// 390 px phone with browser bars showing. Insets are what iOS and Android report in landscape.
export const VIEWPORTS = [
  { name: 'phone-568x320', width: 568, height: 320, dpr: 2, note: 'smallest supported, 16:9' },
  { name: 'phone-667x375', width: 667, height: 375, dpr: 2, note: '16:9' },
  { name: 'phone-740x360', width: 740, height: 360, dpr: 3, note: '18:9' },
  { name: 'phone-844x390', width: 844, height: 390, dpr: 3, note: '19.5:9' },
  { name: 'phone-844x340-bars', width: 844, height: 340, dpr: 3, note: '844x390 with browser bars' },
  { name: 'phone-915x412', width: 915, height: 412, dpr: 2.625, note: '20:9' },
  { name: 'phone-960x412', width: 960, height: 412, dpr: 3.5, note: '21:9' },
  { name: 'notch-844x390', width: 844, height: 390, dpr: 3, insets: notch(47, 47), note: 'iPhone-style notch' },
  { name: 'notch-932x430', width: 932, height: 430, dpr: 3, insets: notch(59, 59), note: 'large notch phone' },
  { name: 'cutout-915x412', width: 915, height: 412, dpr: 2.625, insets: notch(48, 0, 0), note: 'one-sided cutout' },
  { name: 'tablet-1024x768', width: 1024, height: 768, dpr: 2, note: '4:3 tablet' },
  { name: 'desktop-1440x900', width: 1440, height: 900, dpr: 1, desktop: true, note: 'desktop browser' },
];

export const SCREENS = ['landing', 'kennel', 'meadows', 'party', 'hud', 'controls', 'pause', 'reset', 'results'];

// Anything that is not player-facing layout, each with the reason it is skipped.
// `subtree` entries hide the element and everything inside it; `self` entries hide only the element.
export const IGNORED = [
  { selector: '#world', subtree: true, reason: 'the full-screen game canvas is not interface' },
  { selector: '#loading', subtree: true, reason: 'the loading overlay removes itself before any capture' },
  { selector: '#rotate-device', subtree: true, reason: 'the rotate prompt only exists in portrait' },
  {
    selector: '#error',
    subtree: true,
    reason: 'the graphics-loss dialog appears after startup when the game can no longer render',
  },
  { selector: '#modal', subtree: false, reason: 'the dimming scrim fills the screen on purpose; its card is checked' },
  {
    selector: '.qa-toggle, #qa-panel, #qa-wander-countdown, #qa-frame-timing-output',
    subtree: true,
    reason: 'development-only QA overlay; release builds contain none of it',
  },
];

export function viewportByName(name) {
  return VIEWPORTS.find((viewport) => viewport.name === name);
}

/**
 * Runs in the page (it is serialized with toString), so it must not reference anything outside itself.
 * Returns plain facts about every visible element that can break a layout rule, with the geometry already
 * reduced to what the player sees: ancestors that clip are applied, horizontal strips and scrolled content
 * are allowed, and a modal that is open hides everything behind it.
 */
export function collectLayoutFacts({ document, window, ignored, tolerance }) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const html = document.documentElement;
  const styles = new Map();
  const style = (element) => {
    if (!styles.has(element)) styles.set(element, window.getComputedStyle(element));
    return styles.get(element);
  };
  const isScroller = (value) => value === 'auto' || value === 'scroll';
  const CONTROL =
    'button, a[href], select, textarea, summary, [role=button], [role=slider], [role=application], [tabindex]';
  const isControl = (element) => {
    if (element.matches('input')) return element.type !== 'hidden' && !element.closest('label');
    if (element.matches('label')) return !!element.control;
    return element.matches(CONTROL) && element.getAttribute('tabindex') !== '-1';
  };
  const shown = (rect) => rect.width > 0 && rect.height > 0 && !(rect.width <= 1 && rect.height <= 1);
  const name = (element) => {
    if (element.id) return `#${element.id}`;
    const siblings = [...element.parentElement.children].filter((other) => other.tagName === element.tagName);
    const classes = [...element.classList].slice(0, 2).map((value) => `.${value}`);
    let anchor = element.parentElement;
    while (anchor && !anchor.id) anchor = anchor.parentElement;
    const text = (element.textContent || element.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');
    const index = siblings.length > 1 ? `:nth-of-type(${siblings.indexOf(element) + 1})` : '';
    return `${anchor ? `#${anchor.id} ` : ''}${element.tagName.toLowerCase()}${classes.join('')}${index}${text ? ` "${text.slice(0, 28)}"` : ''}`;
  };
  const hiddenFor = (element) => {
    if (element.closest('[hidden], [inert], [aria-hidden="true"]')) return true;
    if (style(element).visibility !== 'visible') return true;
    for (let node = element; node && node !== html; node = node.parentElement)
      if (Number(style(node).opacity) === 0) return true;
    return false;
  };

  // Where the glyphs of an element's own text are: a block's box spans its whole row even when the words are short.
  const textBox = (element) => {
    if (typeof document.createRange !== 'function') return null;
    const range = document.createRange();
    let box = null;
    for (const node of element.childNodes) {
      if (node.nodeType !== 3 || !node.textContent.trim()) continue;
      range.selectNodeContents(node);
      for (const rect of range.getClientRects?.() ?? [])
        box = box
          ? {
              left: Math.min(box.left, rect.left),
              top: Math.min(box.top, rect.top),
              right: Math.max(box.right, rect.right),
              bottom: Math.max(box.bottom, rect.bottom),
            }
          : { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
    }
    return box;
  };
  // Only the part of the text that is not scrolled or clipped away counts.
  const visibleTextBox = (text, x, y) =>
    text && {
      left: Math.min(Math.max(text.left, x.low), x.high),
      right: Math.max(Math.min(text.right, x.high), x.low),
      top: Math.min(Math.max(text.top, y.low), y.high),
      bottom: Math.max(Math.min(text.bottom, y.high), y.low),
    };
  // Sticky bars (and everything in them) float over scrolled content on purpose.
  const stuck = (element) => {
    for (let node = element; node && node !== html; node = node.parentElement)
      if (style(node).position === 'sticky') return true;
    return false;
  };

  // The safe-area insets the browser reports (a notch or cutout), read through env() in a throwaway element.
  const readInsets = () => {
    const probe = document.createElement('div');
    probe.id = 'flock-safe-area-probe';
    probe.style.cssText =
      'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.append(probe);
    const computed = window.getComputedStyle(probe);
    const read = (value) => parseFloat(value) || 0;
    const insets = {
      top: read(computed.paddingTop),
      right: read(computed.paddingRight),
      bottom: read(computed.paddingBottom),
      left: read(computed.paddingLeft),
    };
    probe.remove();
    return insets;
  };
  const insets = readInsets();

  const modal = document.getElementById('modal');
  const modalOpen = !!modal && shown(modal.getBoundingClientRect()) && !modal.closest('[hidden]');
  const subtreeIgnored = ignored.filter((entry) => entry.subtree).map((entry) => entry.selector);
  const selfIgnored = ignored.filter((entry) => !entry.subtree).map((entry) => entry.selector);

  // The nearest ancestors whose overflow clips this element, following the containing-block chain so that a
  // fixed element ignores them and an absolute one is clipped only by positioned ancestors.
  const clippers = (element) => {
    const chain = [];
    let position = style(element).position;
    for (let node = element.parentElement; node && node !== html && node !== document.body; node = node.parentElement) {
      if (position === 'fixed') break;
      const computed = style(node);
      if (position === 'absolute' && computed.position === 'static') continue;
      position = computed.position;
      if (computed.display === 'inline' || (computed.overflowX === 'visible' && computed.overflowY === 'visible'))
        continue;
      chain.push({ node, computed });
    }
    return chain;
  };
  // Clamp one axis to a box; returns the new span and how much of the old span was lost.
  const clamp = (low, high, boxLow, boxHigh) => {
    const newLow = Math.max(low, boxLow);
    const newHigh = Math.max(newLow, Math.min(high, boxHigh));
    return { low: newLow, high: newHigh, lost: high - low - (newHigh - newLow) };
  };

  const elements = [];
  const idOf = new Map();
  for (const element of document.body.querySelectorAll('*')) {
    if (element.closest('svg') && element.tagName.toLowerCase() !== 'svg') continue;
    if (/^(script|style|link|meta|template|noscript|svg)$/i.test(element.tagName)) continue;
    if (subtreeIgnored.some((selector) => element.closest(selector))) continue;
    if (selfIgnored.some((selector) => element.matches(selector))) continue;
    if (modalOpen !== !!(modal && modal.contains(element))) continue;
    const rect = element.getBoundingClientRect();
    if (!shown(rect) || hiddenFor(element)) continue;

    let x = { low: rect.left, high: rect.right };
    let y = { low: rect.top, high: rect.bottom };
    let clippedX = 0;
    let clippedY = 0;
    let clippedBy = '';
    let scrolledOut = false;
    for (const { node, computed } of clippers(element)) {
      const box = node.getBoundingClientRect();
      const left = box.left + node.clientLeft;
      const top = box.top + node.clientTop;
      for (const axis of ['x', 'y']) {
        const overflow = axis === 'x' ? computed.overflowX : computed.overflowY;
        if (overflow === 'visible') continue;
        const span = axis === 'x' ? x : y;
        const result =
          axis === 'x'
            ? clamp(span.low, span.high, left, left + node.clientWidth)
            : clamp(span.low, span.high, top, top + node.clientHeight);
        if (axis === 'x') x = result;
        else y = result;
        if (isScroller(overflow)) {
          // Content that scrolls away is the scroller's business (a horizontal strip is allowed; a vertical one is
          // reported on the scroller itself), so it is neither clipped nor off-screen.
          if (result.lost > 0 && result.high === result.low) scrolledOut = true;
        } else if (result.lost > tolerance) {
          if (axis === 'x') clippedX += result.lost;
          else clippedY += result.lost;
          clippedBy ||= name(node);
        }
      }
    }

    const ownText = [...element.childNodes]
      .filter((node) => node.nodeType === 3)
      .map((node) => node.textContent)
      .join('')
      .trim();
    const control = isControl(element);
    const fact = {
      id: elements.length,
      name: name(element),
      control,
      text: ownText.replace(/\s+/g, ' ').slice(0, 40),
      fontSize: ownText ? parseFloat(style(element).fontSize) : null,
      rect: { width: rect.width, height: rect.height },
      box: { left: x.low, top: y.low, right: x.high, bottom: y.high },
      textBox: control || !ownText ? null : visibleTextBox(textBox(element), x, y),
      clipped: { x: clippedX, y: clippedY, by: clippedBy },
      outside: {
        left: Math.max(0, -x.low),
        right: Math.max(0, x.high - width),
        top: Math.max(0, -y.low),
        bottom: Math.max(0, y.high - height),
      },
      scrolledOut,
      sticky: stuck(element),
      overflowY: null,
      parent: null,
    };
    const computed = style(element);
    if (computed.overflowY !== 'visible' && element.scrollHeight - element.clientHeight > tolerance)
      fact.overflowY = {
        mode: isScroller(computed.overflowY) ? 'scrollable' : 'cut off',
        scrollHeight: element.scrollHeight,
        clientHeight: element.clientHeight,
      };
    for (let node = element.parentElement; node && fact.parent === null; node = node.parentElement)
      if (idOf.has(node)) fact.parent = idOf.get(node);
    idOf.set(element, fact.id);
    elements.push(fact);
  }

  const scrolling = document.scrollingElement || html;
  const rootOverflow = style(html).overflowY !== 'visible' ? style(html).overflowY : style(document.body).overflowY;
  return {
    viewport: { width, height },
    insets,
    page:
      scrolling.scrollHeight - scrolling.clientHeight > tolerance
        ? {
            mode: isScroller(rootOverflow) || rootOverflow === 'visible' ? 'scrollable' : 'cut off',
            scrollHeight: scrolling.scrollHeight,
            clientHeight: scrolling.clientHeight,
          }
        : null,
    modalOpen,
    elements,
  };
}

const px = (value) => `${Math.round(value * 10) / 10}px`;

function isInside(facts, child, ancestorId) {
  for (let id = child.parent; id !== null && id !== undefined; id = facts.elements[id].parent)
    if (id === ancestorId) return true;
  return false;
}

/** Pure rules over collected facts. Returns [{ rule, element, detail }]. */
export function analyzeLayout(facts) {
  const findings = [];
  const add = (rule, element, detail) => findings.push({ rule, element, detail });
  const content = facts.elements.filter((fact) => fact.control || fact.fontSize !== null);

  for (const fact of facts.elements) {
    const isContent = fact.control || fact.fontSize !== null;
    if (isContent && !fact.scrolledOut) {
      // Controls and text must clear a notch or cutout, not just the screen edge.
      const { width, height } = facts.viewport;
      const inset = facts.insets ?? { top: 0, right: 0, bottom: 0, left: 0 };
      const shown = fact.textBox ?? fact.box;
      for (const [side, overlap] of [
        ['left', inset.left - shown.left],
        ['right', shown.right - (width - inset.right)],
        ['top', inset.top - shown.top],
        ['bottom', shown.bottom - (height - inset.bottom)],
      ])
        if (inset[side] > 0 && overlap > TOLERANCE_PX)
          add('safe-area', fact.name, `reaches ${px(overlap)} into the ${side} safe-area inset (${px(inset[side])})`);
      for (const side of ['left', 'right', 'top', 'bottom'])
        if (fact.outside[side] > TOLERANCE_PX)
          add('offscreen', fact.name, `extends ${px(fact.outside[side])} past the ${side} edge of the screen`);
      if (fact.clipped.x > TOLERANCE_PX || fact.clipped.y > TOLERANCE_PX)
        add(
          'clipped',
          fact.name,
          `${px(Math.max(fact.clipped.x, fact.clipped.y))} hidden by ${fact.clipped.by || 'a clipping ancestor'}`,
        );
    }
    if (fact.control && Math.min(fact.rect.width, fact.rect.height) < MIN_TOUCH_PX - 0.5)
      add(
        'touch-target',
        fact.name,
        `${px(fact.rect.width)} x ${px(fact.rect.height)}; needs at least ${MIN_TOUCH_PX} x ${MIN_TOUCH_PX}`,
      );
    if (fact.fontSize !== null && fact.fontSize < MIN_TEXT_PX)
      add('small-text', fact.name, `${px(fact.fontSize)} text "${fact.text}"; needs at least ${MIN_TEXT_PX}px`);
    if (fact.overflowY)
      add(
        'vertical-overflow',
        fact.name,
        `content is ${px(fact.overflowY.scrollHeight)} tall in ${px(fact.overflowY.clientHeight)} (${fact.overflowY.mode})`,
      );
  }
  if (facts.page)
    add(
      'vertical-overflow',
      'page (html)',
      `content is ${px(facts.page.scrollHeight)} tall in ${px(facts.page.clientHeight)} (${facts.page.mode})`,
    );

  // Controls and text may not overlap each other, unless one sits inside the other (a label in its button).
  for (let i = 0; i < content.length; i++)
    for (let j = i + 1; j < content.length; j++) {
      const a = content[i];
      const b = content[j];
      // A sticky bar floats over scrolled content by design; the scroller is reported as vertical-overflow instead.
      if (a.scrolledOut || b.scrolledOut || a.sticky || b.sticky) continue;
      if (isInside(facts, a, b.id) || isInside(facts, b, a.id)) continue;
      const [boxA, boxB] = [a.textBox ?? a.box, b.textBox ?? b.box];
      const width = Math.min(boxA.right, boxB.right) - Math.max(boxA.left, boxB.left);
      const height = Math.min(boxA.bottom, boxB.bottom) - Math.max(boxA.top, boxB.top);
      if (width > 2 * TOLERANCE_PX && height > 2 * TOLERANCE_PX)
        add('overlap', a.name, `overlaps ${b.name} by ${px(width)} x ${px(height)}`);
    }
  return findings;
}

export const RULES = [
  'offscreen',
  'safe-area',
  'clipped',
  'overlap',
  'touch-target',
  'small-text',
  'vertical-overflow',
];

/** One entry per screen, rule and element, listing every viewport where it happens. */
export function groupFindings(results) {
  const groups = new Map();
  for (const result of results)
    for (const finding of result.findings) {
      const key = `${result.screen}\u0000${finding.rule}\u0000${finding.element}`;
      if (!groups.has(key))
        groups.set(key, { screen: result.screen, rule: finding.rule, element: finding.element, viewports: [] });
      const { viewports } = groups.get(key);
      // Two elements can share a name; list each viewport once.
      if (!viewports.some((entry) => entry.viewport === result.viewport))
        viewports.push({ viewport: result.viewport, detail: finding.detail });
    }
  return [...groups.values()];
}

export function formatReport(results, { insetsSupported = true } = {}) {
  const findings = results.reduce((sum, result) => sum + result.findings.length, 0);
  const lines = [`Captured ${results.length} screen/viewport pairs; ${findings} findings.`];
  if (!insetsSupported)
    lines.push('WARNING: this Chrome cannot emulate safe-area insets, so notch and cutout runs only changed the size.');
  const screens = [...new Set(results.map((result) => result.screen))];
  lines.push('', `| Rule | ${screens.join(' | ')} |`, `| --- | ${screens.map(() => '---').join(' | ')} |`);
  for (const rule of RULES)
    lines.push(
      `| ${rule} | ${screens
        .map(
          (screen) =>
            results
              .filter((result) => result.screen === screen)
              .reduce((sum, result) => sum + result.findings.filter((finding) => finding.rule === rule).length, 0) ||
            '-',
        )
        .join(' | ')} |`,
    );
  const tested = new Set(results.map((result) => result.viewport));
  for (const group of groupFindings(results)) {
    const names = group.viewports.map((entry) => entry.viewport);
    lines.push(
      '',
      `${group.screen} · ${group.rule} · ${group.element}`,
      `  ${group.viewports[0].detail}`,
      `  at ${names.length === tested.size ? `all ${tested.size} viewports` : names.join(', ')}`,
    );
  }
  return lines.join('\n');
}
