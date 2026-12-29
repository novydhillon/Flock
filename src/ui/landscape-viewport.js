// The browser owns coordinate conversion inside this persistent, same-origin viewport.
// Keeping native layout here also rotates scrolling, range inputs and viewport CSS.
const FRAME_ID = 'landscape-game';
const SIDES = ['top', 'right', 'bottom', 'left'];

export function landscapeViewport(width, height) {
  if (![width, height].every((value) => Number.isFinite(value) && value > 0))
    throw new RangeError('Viewport dimensions must be finite and positive');
  const rotated = height > width;
  return {
    width: Math.max(width, height),
    height: Math.min(width, height),
    rotated,
    insets: (physical) =>
      Object.fromEntries(SIDES.map((side, i) => [side, physical[SIDES[(i + (rotated ? 1 : 0)) % 4]] ?? 0])),
  };
}

/** Returns true in the host, false in the game. Never recreates the game on resize. */
export function mountLandscapeViewport(win = window, doc = win.document) {
  if (win.frameElement?.id === FRAME_ID) {
    win.frameElement.syncLandscapeInsets?.();
    return false;
  }
  const frame = doc.createElement('iframe');
  frame.id = FRAME_ID;
  frame.title = 'Flock · landscape game';
  frame.allow = 'autoplay; fullscreen';
  frame.style.cssText = 'position:fixed;left:0;top:0;border:0;display:block;transform-origin:0 0;';
  const probe = doc.createElement('div');
  probe.style.cssText = `position:fixed;visibility:hidden;pointer-events:none;${SIDES.map((side) => `padding-${side}:env(safe-area-inset-${side})`).join(';')}`;
  // The iOS home-screen app draws from the top of the screen, but its window height still leaves out the status bar,
  // which showed as a bare strip along the bottom. Only 100vh measures the whole screen there.
  const screenBox = doc.createElement('div');
  screenBox.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;width:0;height:100vh;';
  doc.documentElement.append(probe, screenBox);
  doc.documentElement.style.cssText += ';overflow:hidden;height:100%;';
  doc.documentElement.style.background = 'var(--meadow)';
  doc.body.style.cssText = 'margin:0;overflow:hidden;background:var(--meadow);';
  let viewport;
  frame.syncLandscapeInsets = () => {
    const root = frame.contentDocument?.documentElement;
    if (!root || !viewport) return;
    const style = win.getComputedStyle(probe);
    const physical = Object.fromEntries(
      SIDES.map((side) => [side, parseFloat(style.getPropertyValue(`padding-${side}`)) || 0]),
    );
    for (const [side, value] of Object.entries(viewport.insets(physical)))
      root.style.setProperty(`--safe-${side}`, `${value}px`);
  };
  let previousSize;
  function resize(event) {
    const width = win.innerWidth;
    const height = win.navigator.standalone ? Math.max(win.innerHeight, screenBox.offsetHeight) : win.innerHeight;
    if (!(width > 0 && height > 0)) return;
    viewport = landscapeViewport(width, height);
    // A full-sized frame can still be clipped by iOS's shorter percentage-height host.
    // Match the pre-bootstrap CSS, including older iOS with only navigator.standalone.
    doc.documentElement.style.minHeight = win.navigator.standalone && viewport.rotated ? '100vh' : '';
    frame.style.width = `${viewport.width}px`;
    frame.style.height = `${viewport.height}px`;
    frame.style.transform = viewport.rotated ? `translateX(${width}px) rotate(90deg)` : 'none';
    frame.syncLandscapeInsets();
    const size = `${width}:${height}`;
    const turned = event?.type === 'orientationchange' || event?.type === 'change';
    if (previousSize && (size !== previousSize || turned)) {
      // Even when logical dimensions stay identical, a held physical pointer must end.
      frame.contentWindow?.dispatchEvent(new frame.contentWindow.Event('resize'));
    }
    previousSize = size;
  }
  // The notch insets can settle after the resize that turned the screen.
  // One box per side: a half turn can swap left and right without changing their sum.
  if (win.ResizeObserver) {
    const observer = new win.ResizeObserver(() => frame.syncLandscapeInsets());
    for (const side of SIDES) {
      const edge = doc.createElement('div');
      const inset = `env(safe-area-inset-${side}, 0px)`;
      edge.dataset.inset = side;
      edge.style.cssText = `position:fixed;visibility:hidden;pointer-events:none;width:${inset};height:${inset}`;
      doc.documentElement.append(edge);
      observer.observe(edge);
    }
  }
  frame.addEventListener('load', () => {
    resize();
    frame.focus();
  });
  win.addEventListener('resize', resize);
  win.addEventListener('orientationchange', resize);
  win.screen?.orientation?.addEventListener('change', resize);
  resize();
  // Same URL as the host: browsers allow one level of self-embedding, and only the child boots the game.
  frame.src = win.location.href;
  doc.body.replaceChildren(frame);
  return true;
}
