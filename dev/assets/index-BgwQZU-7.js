const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./main-Bbp9d5C_.js","./model-assets-DlnfEfXm.js","./BufferGeometryUtils-DG5Id27o.js","./main-4zUwN2oJ.css"])))=>i.map(i=>d[i]);
(function polyfill() {
  const relList = document.createElement("link").relList;
  if (relList && relList.supports && relList.supports("modulepreload")) return;
  for (const link of document.querySelectorAll('link[rel="modulepreload"]')) processPreload(link);
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type !== "childList") continue;
      for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
    }
  }).observe(document, {
    childList: true,
    subtree: true
  });
  function getFetchOpts(link) {
    const fetchOpts = {};
    if (link.integrity) fetchOpts.integrity = link.integrity;
    if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
    if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
    else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
    else fetchOpts.credentials = "same-origin";
    return fetchOpts;
  }
  function processPreload(link) {
    if (link.ep) return;
    link.ep = true;
    const fetchOpts = getFetchOpts(link);
    fetch(link.href, fetchOpts);
  }
})();
const scriptRel = "modulepreload";
const assetsURL = function(dep, importerUrl) {
  return new URL(dep, importerUrl).href;
};
const seen = {};
const __vitePreload = function preload(baseModule, deps, importerUrl) {
  let promise = Promise.resolve();
  if (deps && deps.length > 0) {
    let allSettled = function(promises$2) {
      return Promise.all(promises$2.map((p) => Promise.resolve(p).then((value$1) => ({
        status: "fulfilled",
        value: value$1
      }), (reason) => ({
        status: "rejected",
        reason
      }))));
    };
    const links = document.getElementsByTagName("link");
    const cspNonceMeta = document.querySelector("meta[property=csp-nonce]");
    const cspNonce = cspNonceMeta?.nonce || cspNonceMeta?.getAttribute("nonce");
    promise = allSettled(deps.map((dep) => {
      dep = assetsURL(dep, importerUrl);
      if (dep in seen) return;
      seen[dep] = true;
      const isCss = dep.endsWith(".css");
      const cssSelector = isCss ? '[rel="stylesheet"]' : "";
      if (!!importerUrl) for (let i$1 = links.length - 1; i$1 >= 0; i$1--) {
        const link$1 = links[i$1];
        if (link$1.href === dep && (!isCss || link$1.rel === "stylesheet")) return;
      }
      else if (document.querySelector(`link[href="${dep}"]${cssSelector}`)) return;
      const link = document.createElement("link");
      link.rel = isCss ? "stylesheet" : scriptRel;
      if (!isCss) link.as = "script";
      link.crossOrigin = "";
      link.href = dep;
      if (cspNonce) link.setAttribute("nonce", cspNonce);
      document.head.appendChild(link);
      if (isCss) return new Promise((res, rej) => {
        link.addEventListener("load", res);
        link.addEventListener("error", () => rej(/* @__PURE__ */ new Error(`Unable to preload CSS for ${dep}`)));
      });
    }));
  }
  function handlePreloadError(err$2) {
    const e$1 = new Event("vite:preloadError", { cancelable: true });
    e$1.payload = err$2;
    window.dispatchEvent(e$1);
    if (!e$1.defaultPrevented) throw err$2;
  }
  return promise.then((res) => {
    for (const item of res || []) {
      if (item.status !== "rejected") continue;
      handlePreloadError(item.reason);
    }
    return baseModule().catch(handlePreloadError);
  });
};
const FRAME_ID = "landscape-game";
const SIDES = ["top", "right", "bottom", "left"];
function landscapeViewport(width, height) {
  if (![width, height].every((value) => Number.isFinite(value) && value > 0))
    throw new RangeError("Viewport dimensions must be finite and positive");
  const rotated = height > width;
  return {
    width: Math.max(width, height),
    height: Math.min(width, height),
    rotated,
    insets: (physical) => Object.fromEntries(SIDES.map((side, i) => [side, physical[SIDES[(i + (rotated ? 1 : 0)) % 4]] ?? 0]))
  };
}
function mountLandscapeViewport(win = window, doc = win.document) {
  if (win.frameElement?.id === FRAME_ID) {
    win.frameElement.syncLandscapeInsets?.();
    return false;
  }
  const frame = doc.createElement("iframe");
  frame.id = FRAME_ID;
  frame.title = "Flock · landscape game";
  frame.allow = "autoplay; fullscreen";
  frame.style.cssText = "position:fixed;left:0;top:0;border:0;display:block;transform-origin:0 0;";
  const probe = doc.createElement("div");
  probe.style.cssText = `position:fixed;visibility:hidden;pointer-events:none;${SIDES.map((side) => `padding-${side}:env(safe-area-inset-${side})`).join(";")}`;
  const screenBox = doc.createElement("div");
  screenBox.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;width:0;height:100vh;";
  doc.documentElement.append(probe, screenBox);
  doc.documentElement.style.cssText += ";overflow:hidden;height:100%;";
  doc.documentElement.style.background = "var(--meadow)";
  doc.body.style.cssText = "margin:0;overflow:hidden;background:var(--meadow);";
  let viewport;
  frame.syncLandscapeInsets = () => {
    const root = frame.contentDocument?.documentElement;
    if (!root || !viewport) return;
    const style = win.getComputedStyle(probe);
    const physical = Object.fromEntries(
      SIDES.map((side) => [side, parseFloat(style.getPropertyValue(`padding-${side}`)) || 0])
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
    doc.documentElement.style.minHeight = win.navigator.standalone && viewport.rotated ? "100vh" : "";
    frame.style.width = `${viewport.width}px`;
    frame.style.height = `${viewport.height}px`;
    frame.style.transform = viewport.rotated ? `translateX(${width}px) rotate(90deg)` : "none";
    frame.syncLandscapeInsets();
    const size = `${width}:${height}`;
    const turned = event?.type === "orientationchange" || event?.type === "change";
    if (previousSize && (size !== previousSize || turned)) {
      frame.contentWindow?.dispatchEvent(new frame.contentWindow.Event("resize"));
    }
    previousSize = size;
  }
  if (win.ResizeObserver) {
    const observer = new win.ResizeObserver(() => frame.syncLandscapeInsets());
    for (const side of SIDES) {
      const edge = doc.createElement("div");
      const inset = `env(safe-area-inset-${side}, 0px)`;
      edge.dataset.inset = side;
      edge.style.cssText = `position:fixed;visibility:hidden;pointer-events:none;width:${inset};height:${inset}`;
      doc.documentElement.append(edge);
      observer.observe(edge);
    }
  }
  frame.addEventListener("load", () => {
    resize();
    frame.focus();
  });
  win.addEventListener("resize", resize);
  win.addEventListener("orientationchange", resize);
  win.screen?.orientation?.addEventListener("change", resize);
  resize();
  frame.src = win.location.href;
  doc.body.replaceChildren(frame);
  return true;
}
function createLoading({
  document: doc = globalThis.document,
  window: win = globalThis.window,
  reload = () => win.location.reload()
} = {}) {
  const overlay = doc.getElementById("loading"), status = doc.getElementById("loading-status"), detail = doc.getElementById("loading-detail"), headline = doc.getElementById("loading-headline"), recovery = doc.getElementById("loading-recovery"), retry = doc.getElementById("loading-retry");
  let state = "loading", slowTimer, fadeTimer;
  const blocked = [...doc.body.children].filter((node) => node !== overlay && node.tagName !== "SCRIPT").map((node) => [node, node.inert]);
  blocked.forEach(([node]) => {
    node.inert = true;
  });
  const retryNow = () => {
    if (retry.hidden || retry.disabled) return;
    retry.disabled = true;
    status.textContent = "Trying again...";
    reload();
  };
  const block = (event) => {
    if (state === "disposed") return;
    event.stopImmediatePropagation();
    if (overlay.contains(event.target) && !["keydown", "keyup"].includes(event.type)) {
      if (retry.contains(event.target) && event.type === "click") {
        event.preventDefault();
        retryNow();
      }
      return;
    }
    event.preventDefault();
    if (event.type === "keydown" && event.key === "Tab" && !retry.hidden) retry.focus();
    if (retry.contains(event.target) && (event.type === "click" || event.type === "keydown" && ["Enter", " "].includes(event.key)))
      retryNow();
  };
  const events = ["pointerdown", "pointerup", "click", "keydown", "keyup", "touchstart", "touchend"];
  events.forEach((type) => doc.addEventListener(type, block, { capture: true, passive: false }));
  const visibility = () => overlay.classList.toggle("loading-paused", doc.hidden);
  doc.addEventListener("visibilitychange", visibility);
  visibility();
  const clearSlow = () => win.clearTimeout(slowTimer);
  function stage(message) {
    if (state !== "loading") return;
    if (status.textContent !== message) status.textContent = message;
    detail.textContent = "";
    headline.textContent = "";
    recovery.hidden = true;
    overlay.classList.remove("loading-slow");
    retry.hidden = true;
    clearSlow();
    slowTimer = win.setTimeout(() => {
      if (state === "loading") {
        overlay.classList.add("loading-slow");
        recovery.hidden = false;
        headline.textContent = "Taking a little longer…";
        detail.textContent = "You can wait, or try again.";
        status.textContent = `${headline.textContent} ${detail.textContent}`;
        retry.hidden = false;
        retry.focus({ preventScroll: true });
      }
    }, 12e3);
  }
  function dispose() {
    if (state === "disposed") return;
    state = "disposed";
    clearSlow();
    win.clearTimeout(fadeTimer);
    doc.removeEventListener("visibilitychange", visibility);
    events.forEach((type) => doc.removeEventListener(type, block, true));
    blocked.forEach(([node, inert]) => {
      node.inert = inert;
    });
    overlay.remove();
  }
  function ready() {
    if (state !== "loading") return Promise.resolve();
    state = "revealing";
    clearSlow();
    status.textContent = "The meadow is ready.";
    overlay.setAttribute("aria-busy", "false");
    overlay.classList.add("loading-ready");
    return new Promise((resolve) => {
      const finish = () => {
        dispose();
        resolve();
      };
      if (win.matchMedia?.("(prefers-reduced-motion: reduce)").matches) finish();
      else fadeTimer = win.setTimeout(finish, 320);
    });
  }
  function fail(error) {
    if (state === "disposed") return;
    state = "error";
    clearSlow();
    overlay.setAttribute("aria-busy", "false");
    overlay.classList.add("loading-failed");
    const graphics = error?.code === "GRAPHICS_UNAVAILABLE";
    recovery.hidden = false;
    headline.textContent = graphics ? "The meadow can’t open here" : "Let’s try that again";
    detail.textContent = graphics ? "Graphics acceleration is off. Turn it on in your browser settings, or try another browser." : "Check your connection, then retry. Your progress is safe.";
    status.textContent = `${headline.textContent}. ${detail.textContent}`;
    retry.hidden = graphics;
    if (!graphics) retry.focus({ preventScroll: true });
  }
  retry.addEventListener("click", retryNow);
  stage("Waking up the meadow…");
  return { stage, ready, fail, dispose };
}
function requireGraphics(canvas, { forceWebGL = false, navigator = globalThis.navigator } = {}) {
  if (!forceWebGL && navigator?.gpu) return { backend: "webgpu" };
  const target = canvas.ownerDocument.createElement("canvas");
  let context;
  try {
    context = target.getContext("webgl2", {
      antialias: true,
      powerPreference: "high-performance",
      alpha: true,
      depth: true,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false
    });
  } catch {
  }
  if (!context) throw graphicsUnavailable();
  return { backend: "webgl2", context };
}
function graphicsUnavailable(cause) {
  const error = new Error("Graphics context unavailable", cause === void 0 ? void 0 : { cause });
  error.code = "GRAPHICS_UNAVAILABLE";
  return error;
}
const hosted = mountLandscapeViewport();
const loading = hosted ? null : createLoading();
async function boot() {
  try {
    loading.stage("Loading meadow essentials…");
    const [{ initializeMeadow }, { default: modelUrls, deferred, slots }, { loadModelAssets }] = await Promise.all([
      __vitePreload(() => import("./main-Bbp9d5C_.js").then((n) => n.j), true ? __vite__mapDeps([0,1,2,3]) : void 0, import.meta.url),
      __vitePreload(() => import("./_virtual_flock-model-assets--6HjBpU5.js"), true ? [] : void 0, import.meta.url),
      __vitePreload(() => import("./model-assets-DlnfEfXm.js").then((n) => n.dK), true ? [] : void 0, import.meta.url)
    ]);
    loading.stage("Loading 3D models…");
    await loadModelAssets(modelUrls, void 0, deferred, slots);
    await initializeMeadow(loading);
  } catch (error) {
    loading.fail(error);
    console.error(error);
  }
}
if (!hosted) void boot();
export {
  __vitePreload as _,
  graphicsUnavailable as g,
  requireGraphics as r
};
