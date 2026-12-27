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
    // These inverse transforms describe the frame's native event/rectangle mapping.
    toLogical: ({ x, y }) => (rotated ? { x: y, y: width - x } : { x, y }),
    toPhysical: ({ x, y }) => (rotated ? { x: width - y, y: x } : { x, y }),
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
  doc.documentElement.append(probe);
  doc.documentElement.style.cssText += ';overflow:hidden;height:100%;';
  doc.body.style.cssText = 'margin:0;overflow:hidden;background:var(--cream);';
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
    const width = win.visualViewport?.width || win.innerWidth;
    const height = win.visualViewport?.height || win.innerHeight;
    if (!(width > 0 && height > 0)) return;
    viewport = landscapeViewport(width, height);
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
  frame.addEventListener('load', () => {
    resize();
  });
  win.addEventListener('resize', resize);
  win.addEventListener('orientationchange', resize);
  win.screen?.orientation?.addEventListener('change', resize);
  win.visualViewport?.addEventListener('resize', resize);
  resize();
  frame.src = win.location.href;
  doc.body.replaceChildren(frame);
  return true;
}
