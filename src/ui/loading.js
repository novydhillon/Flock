// Independent of the renderer, downloaded assets and saved profile.
export function createLoading({
  document: doc = globalThis.document,
  window: win = globalThis.window,
  reload = () => win.location.reload(),
} = {}) {
  const overlay = doc.getElementById('loading'),
    status = doc.getElementById('loading-status'),
    detail = doc.getElementById('loading-detail'),
    headline = doc.getElementById('loading-headline'),
    recovery = doc.getElementById('loading-recovery'),
    retry = doc.getElementById('loading-retry');
  let state = 'loading',
    slowTimer,
    fadeTimer;
  const blocked = [...doc.body.children]
    .filter((node) => node !== overlay && node.id !== 'rotate-device' && node.tagName !== 'SCRIPT')
    .map((node) => [node, node.inert]);
  blocked.forEach(([node]) => {
    node.inert = true;
  });
  const retryNow = () => {
    if (retry.hidden || retry.disabled) return;
    retry.disabled = true;
    status.textContent = 'Trying again...';
    reload();
  };
  const block = (event) => {
    if (state === 'disposed') return;
    // Capture before controller handlers, including its global audio activation.
    event.stopImmediatePropagation();
    // Never forward input to the game, including clicks on the Retry icon.
    if (overlay.contains(event.target) && !['keydown', 'keyup'].includes(event.type)) {
      if (retry.contains(event.target) && event.type === 'click') {
        event.preventDefault();
        retryNow();
      }
      return;
    }
    event.preventDefault();
    if (event.type === 'keydown' && event.key === 'Tab' && !retry.hidden) retry.focus();
    if (
      retry.contains(event.target) &&
      (event.type === 'click' || (event.type === 'keydown' && ['Enter', ' '].includes(event.key)))
    )
      retryNow();
  };
  const events = ['pointerdown', 'pointerup', 'click', 'keydown', 'keyup', 'touchstart', 'touchend'];
  events.forEach((type) => doc.addEventListener(type, block, { capture: true, passive: false }));
  const visibility = () => overlay.classList.toggle('loading-paused', doc.hidden);
  doc.addEventListener('visibilitychange', visibility);
  visibility();
  const clearSlow = () => win.clearTimeout(slowTimer);
  function stage(message) {
    if (state !== 'loading') return;
    if (status.textContent !== message) status.textContent = message;
    detail.textContent = '';
    headline.textContent = '';
    recovery.hidden = true;
    overlay.classList.remove('loading-slow');
    retry.hidden = true;
    clearSlow();
    slowTimer = win.setTimeout(() => {
      if (state === 'loading') {
        overlay.classList.add('loading-slow');
        recovery.hidden = false;
        headline.textContent = 'Taking a little longer…';
        detail.textContent = 'You can wait, or try again.';
        status.textContent = `${headline.textContent} ${detail.textContent}`;
        retry.hidden = false;
        retry.focus({ preventScroll: true });
      }
    }, 12000);
  }
  function dispose() {
    if (state === 'disposed') return;
    state = 'disposed';
    clearSlow();
    win.clearTimeout(fadeTimer);
    doc.removeEventListener('visibilitychange', visibility);
    events.forEach((type) => doc.removeEventListener(type, block, true));
    blocked.forEach(([node, inert]) => {
      node.inert = inert;
    });
    overlay.remove();
  }
  function ready() {
    if (state !== 'loading') return Promise.resolve();
    state = 'revealing';
    clearSlow();
    status.textContent = 'The meadow is ready.';
    overlay.setAttribute('aria-busy', 'false');
    overlay.classList.add('loading-ready');
    return new Promise((resolve) => {
      const finish = () => {
        dispose();
        resolve();
      };
      if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) finish();
      else fadeTimer = win.setTimeout(finish, 320);
    });
  }
  function fail(error) {
    if (state === 'disposed') return;
    state = 'error';
    clearSlow();
    overlay.setAttribute('aria-busy', 'false');
    overlay.classList.add('loading-failed');
    const graphics = error?.code === 'GRAPHICS_UNAVAILABLE';
    recovery.hidden = false;
    headline.textContent = graphics ? 'The meadow can’t open here' : 'Let’s try that again';
    detail.textContent = graphics
      ? 'Graphics acceleration is off. Turn it on in your browser settings, or try another browser.'
      : 'Check your connection, then retry. Your progress is safe.';
    status.textContent = `${headline.textContent}. ${detail.textContent}`;
    retry.hidden = graphics;
    if (!graphics) retry.focus({ preventScroll: true });
  }
  retry.addEventListener('click', retryNow);
  stage('Waking up the meadow…');
  return { stage, ready, fail, dispose };
}

// WebGPURenderer creates its own context on the world canvas, so the WebGL 2 probe uses a scratch
// canvas: a canvas keeps the first context type it opens. `forceWebGL` (QA only) skips WebGPU.
export function requireGraphics(canvas, { forceWebGL = false, navigator = globalThis.navigator } = {}) {
  if (!forceWebGL && navigator?.gpu) return { backend: 'webgpu' };
  const target = canvas.ownerDocument.createElement('canvas');
  let context;
  try {
    context = target.getContext('webgl2', {
      antialias: true,
      powerPreference: 'high-performance',
      alpha: true,
      depth: true,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
    });
  } catch {
    /* Context creation can be refused. */
  }
  if (!context) throw graphicsUnavailable();
  return { backend: 'webgl2', context };
}

/** The error the loading screen reports as unavailable graphics, keeping what caused it. */
export function graphicsUnavailable(cause) {
  const error = new Error('Graphics context unavailable', cause === undefined ? undefined : { cause });
  error.code = 'GRAPHICS_UNAVAILABLE';
  return error;
}
