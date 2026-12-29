import { r as registerShared, a as addMaterialPatch, b as removeMaterialPatch, c as registerPatchBuilder, d as reference, g as getShared, e as renderGroup, p as positionGeometry, m as max, f as mix, v as vec3, t as tsl, h as grantKennelCatalog, i as animalRadius } from "./main-Bbp9d5C_.js";
import { RENDERER_CHOICES, rendererChoice, parseRendererFlags, searchForChoice } from "./renderer-switch-BvsEjsMQ.js";
import "./index-BgwQZU-7.js";
import "./model-assets-DlnfEfXm.js";
import "./BufferGeometryUtils-DG5Id27o.js";
const valid = (value) => Number.isFinite(value) && value >= 0;
const names = ["simMs", "sceneMs", "renderMs", "cpuMs", "drawCalls", "triangles", "gpuMs"];
function splitFrame({ start, simEnd, updateEnd, renderMs } = {}) {
  if (![start, simEnd, updateEnd, renderMs].every(valid) || simEnd < start || updateEnd < simEnd) return null;
  return { simMs: simEnd - start, sceneMs: Math.max(0, updateEnd - simEnd - renderMs), renderMs };
}
function createFrameProfile({ windowSize = 600 } = {}) {
  if (!Number.isSafeInteger(windowSize) || windowSize < 1)
    throw new RangeError("windowSize must be a positive integer");
  const buffer = new Array(windowSize);
  let count = 0, cursor = 0, dropped = 0;
  return {
    record(sample) {
      if (!sample || !names.filter((name) => name !== "cpuMs" && name !== "gpuMs").every((name) => valid(sample[name])) || !(sample.gpuMs === null || valid(sample.gpuMs)) || !valid(sample.simMs + sample.sceneMs + sample.renderMs)) {
        dropped++;
        return;
      }
      buffer[cursor] = { ...sample, cpuMs: sample.simMs + sample.sceneMs + sample.renderMs };
      cursor = (cursor + 1) % windowSize;
      count = Math.min(count + 1, windowSize);
    },
    summary() {
      const fields = Object.fromEntries(
        names.map((name) => {
          const values = buffer.slice(0, count).map((sample) => sample[name]).filter(valid).sort((a, b) => a - b);
          const n = values.length;
          return [
            name,
            {
              mean: n ? values.reduce((sum, v) => sum + v, 0) / n : null,
              p50: n ? values[Math.ceil(0.5 * n) - 1] : null,
              p95: n ? values[Math.ceil(0.95 * n) - 1] : null,
              max: n ? values[n - 1] : null,
              samples: n
            }
          ];
        })
      );
      return { frames: count, dropped, fields };
    },
    reset() {
      buffer.fill(void 0);
      count = cursor = dropped = 0;
    }
  };
}
function createGpuTimer(gl) {
  const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  if (!ext) return null;
  let open = null;
  const pending = [];
  return {
    begin() {
      if (open || pending.length >= 4) return;
      open = gl.createQuery();
      if (open) gl.beginQuery(ext.TIME_ELAPSED_EXT, open);
    },
    end() {
      if (!open) return;
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      pending.push(open);
      open = null;
    },
    dispose() {
      if (open) gl.endQuery(ext.TIME_ELAPSED_EXT);
      for (const query of [...open ? [open] : [], ...pending]) gl.deleteQuery(query);
      open = null;
      pending.length = 0;
    },
    poll() {
      if (gl.getParameter(ext.GPU_DISJOINT_EXT)) {
        if (open) {
          gl.endQuery(ext.TIME_ELAPSED_EXT);
          pending.push(open);
          open = null;
        }
        for (const query2 of pending) gl.deleteQuery(query2);
        pending.length = 0;
        return null;
      }
      const query = pending[0];
      if (!query || !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return null;
      const ns = gl.getQueryParameter(query, gl.QUERY_RESULT);
      gl.deleteQuery(pending.shift());
      return valid(ns) ? ns / 1e6 : null;
    }
  };
}
const PATCH = "qaContours";
const LINE_COLOR = [0.06, 0.035, 0.015];
function contourLine(height, interval, math) {
  const { add, sub, mul, div, abs, fract, max: max2, smoothstep, fwidth } = math;
  const h = div(height, interval);
  const distanceToLine = abs(sub(fract(add(h, 0.5)), 0.5));
  const footprint = fwidth(h);
  const pixel = max2(footprint, 1e-5);
  return mul(
    smoothstep(1e-6, 1e-5, footprint),
    sub(1, smoothstep(mul(pixel, 0.6), mul(pixel, 1.6), distanceToLine))
  );
}
registerPatchBuilder(PATCH, (chain, material, { enabled }) => {
  const on = reference("value", "float", getShared(enabled)).setGroup(renderGroup);
  const height = positionGeometry.y.add(0.035), minor = contourLine(height, 0.5, tsl), major = contourLine(height, 2, tsl), weight = on.mul(max(minor.mul(0.65), major.mul(0.95)));
  (chain.lit ??= []).push((rgb) => mix(rgb, vec3(...LINE_COLOR), weight));
});
function installQAContours(material) {
  if (!material) return { setEnabled() {
  }, dispose() {
  } };
  const cacheKey = material.customProgramCacheKey;
  const enabled = { value: 0 };
  registerShared("qaContourEnabled", enabled);
  addMaterialPatch(material, { name: PATCH, enabled: "qaContourEnabled" });
  material.customProgramCacheKey = function() {
    return cacheKey.call(this) + ":qa-contours";
  };
  material.needsUpdate = true;
  return {
    setEnabled(value) {
      enabled.value = value ? 1 : 0;
    },
    dispose() {
      enabled.value = 0;
      removeMaterialPatch(material, PATCH);
      material.customProgramCacheKey = cacheKey;
      material.needsUpdate = true;
    }
  };
}
function nextQAWanderCheck(level) {
  if (!level || level.index < 7 || level.completed || !level.wanderCohort) return null;
  let next = Infinity;
  for (const animal of level.animals)
    if (!animal.saved && !animal.wander && !animal.wanderHome && level.wanderCohort.has(animal.id) && Number.isFinite(animal.nextWanderCheck))
      next = Math.min(next, animal.nextWanderCheck);
  return Number.isFinite(next) ? Math.max(0, next - (level.time || 0)) : null;
}
function applyQAWanderTints(renderer, level, enabled) {
  if (!renderer?.animalBatches) return;
  const history = renderer.qaWanderTintHistory ||= /* @__PURE__ */ new WeakMap();
  for (const animal of level.animals) {
    if (animal.saved) {
      history.delete(animal);
      continue;
    }
    if (animal.wander && history.get(animal)?.source !== animal.wander) {
      history.set(animal, { source: animal.wander, bolting: animal.wander.bolting, until: animal.nextWanderCheck });
    }
  }
  for (const batch of renderer.animalBatches)
    for (const mesh of batch.meshes) {
      if (!enabled) {
        if (mesh.instanceColor) {
          mesh.instanceColor.array.fill(1);
          mesh.instanceColor.needsUpdate = true;
        }
        continue;
      }
      const first = !mesh.instanceColor;
      batch.visibleIndices.forEach((index, slot) => {
        const animal = level.animals[index];
        const selection = history.get(animal);
        const rgb = !animal.saved && selection && Number.isFinite(selection.until) && (level.time || 0) < selection.until ? selection.bolting ? [1, 0.1, 0.08] : [1, 0.88, 0.08] : [1, 1, 1];
        mesh.setColorAt(slot, {
          toArray(array, offset) {
            array.set(rgb, offset);
          }
        });
      });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      if (first && mesh.instanceColor)
        for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material])
          material.needsUpdate = true;
    }
}
function qaLevelIndex(value) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0 || number > 100 || String(value).trim() === "")
    throw new Error("Choose QA 0 (tutorial) or a public level from 1 to 100.");
  return number === 0 ? 0 : number - 1;
}
function adjustQABolts(profile, amount, direction = 1) {
  const count = Number(amount);
  if (String(amount).trim() === "" || !Number.isSafeInteger(count) || count < 0 || ![1, -1].includes(direction))
    throw new Error("Enter a finite, nonnegative whole number of bones.");
  const next = profile.points + count * direction;
  if (!Number.isSafeInteger(next)) throw new Error("That bone balance is too large.");
  profile.points = Math.max(0, next);
  return profile.points;
}
function moveQAAnimal(level, id, xValue, zValue, { override = false, canOccupy, paused = false } = {}) {
  if (!paused) throw new Error("Pause QA editing before moving animals.");
  const animal = level.animals.find((a) => String(a.id) === String(id));
  if (!animal) throw new Error("Choose an animal.");
  const x = Number(xValue), z = Number(zValue), b = level.bounds;
  if ([xValue, zValue].some((v) => String(v).trim() === "") || !Number.isFinite(x) || !Number.isFinite(z))
    throw new Error("Coordinates must be finite numbers.");
  if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ)
    throw new Error("Coordinates must stay inside the meadow bounds.");
  if (!override && !canOccupy?.(level, x, z, animalRadius(animal)))
    throw new Error("Placement is blocked. Enable the invalid-placement override to reproduce a stuck animal.");
  animal.x = x;
  animal.z = z;
  animal.vx = 0;
  animal.vz = 0;
  return animal;
}
function exportQAScenario(state) {
  return JSON.stringify(
    {
      format: "flock-qa-scenario-v1",
      publicLevel: state.level.index + 1,
      seed: state.level.seed,
      elapsed: state.elapsed,
      profile: state.profile,
      dog: state.dog,
      bounds: state.level.bounds,
      animals: state.level.animals,
      completed: state.level.completed ?? false,
      level: state.level
    },
    null,
    2
  );
}
function installQA(bridge, doc = document) {
  const button = doc.createElement("button");
  button.id = "qa-toggle";
  button.className = "qa-toggle";
  button.textContent = "⚙";
  button.setAttribute("aria-label", "QA · development test session");
  button.title = "QA · development test session";
  button.setAttribute("aria-controls", "qa-panel");
  button.setAttribute("aria-expanded", "false");
  const panel = doc.createElement("section");
  panel.id = "qa-panel";
  panel.className = "qa-panel";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.tabIndex = -1;
  panel.setAttribute("aria-labelledby", "qa-title");
  panel.innerHTML = `<h2 id="qa-title">Development QA · paused</h2><p id="qa-session"></p>
    <form id="qa-jump"><label>QA level <select id="qa-level"><option value="0">QA 0 · tutorial shortcut</option>${Array.from({ length: 100 }, (_, i) => `<option value="${i + 1}">Level ${i + 1}</option>`).join("")}</select></label><button>Jump · no unlock required</button></form>
    <form id="qa-bolts"><label>Bones to add / remove <input id="qa-amount" type="number" min="0" step="1" value="100"></label><div><button value="add">Add bones</button><button value="remove">Remove bones</button></div><output id="qa-balance"></output></form>
    <label class="qa-check"><input id="qa-wander-debug" type="checkbox"> Flock debug: next check countdown and wander/bolt tints</label>
    <label class="qa-check"><input id="qa-contours" type="checkbox"> Terrain contours · 0.5 m lines, bold every 2 m</label>
    <label class="qa-check"><input id="qa-frame-timing" type="checkbox"> Frame timing</label>
    <label class="qa-check">Renderer <select id="qa-renderer"></select> <output id="qa-renderer-backend"></output></label>
    <button id="qa-close" class="qa-close" aria-label="Close QA">×</button>
    <form id="qa-move" hidden><label>Individual flock animal <select id="qa-animal"></select></label><div class="qa-coordinates"><label>World X <input id="qa-x" type="number" step="any" required></label><label>World Z <input id="qa-z" type="number" step="any" required></label></div><p id="qa-bounds"></p><label class="qa-check"><input id="qa-override" type="checkbox"> Allow invalid placement (water, fences, trees); meadow bounds still apply</label><button>Move selected animal</button></form>
    <div class="qa-actions"><button id="qa-unlock-kennel" type="button">Unlock all kennel dogs</button><button id="qa-reset" type="button">Reset test session</button><button id="qa-export" type="button">Export scenario JSON</button><button id="qa-resume" type="button">Resume test play</button></div>
    <div class="qa-danger-zone"><p class="qa-danger-label">Normal saved game</p><button id="qa-reset-game" class="qa-danger" type="button">Reset game</button></div>
    <p id="qa-status" role="status" aria-live="polite"></p>`;
  doc.body.append(button, panel);
  const countdown = doc.createElement("output");
  countdown.id = "qa-wander-countdown";
  countdown.hidden = true;
  countdown.setAttribute("aria-label", "Seconds until next eligible flock behavior check");
  countdown.title = "Seconds until next eligible flock behavior check";
  const bark = doc.getElementById("bark");
  if (bark?.parentElement) bark.parentElement.insertBefore(countdown, bark);
  else doc.body.append(countdown);
  let debugEnabled = false;
  const renderer = bridge.getRenderer?.(), originalBatches = renderer?.updateAnimalBatches;
  if (originalBatches)
    renderer.updateAnimalBatches = function(level, poseTime) {
      originalBatches.call(this, level, poseTime);
      applyQAWanderTints(this, level, debugEnabled);
    };
  const contours = installQAContours(renderer?.grass);
  const $ = (id) => panel.querySelector(`#${id}`);
  const win = doc.defaultView;
  const rendererSelect = $("qa-renderer");
  for (const { id, label } of RENDERER_CHOICES) rendererSelect.append(new win.Option(label, id));
  rendererSelect.value = rendererChoice(parseRendererFlags(win.location.search));
  $("qa-renderer-backend").textContent = renderer?.backend ?? "unknown";
  rendererSelect.onchange = () => {
    const host = win.top ?? win;
    host.location.search = searchForChoice(win.location.search, rendererSelect.value);
  };
  const frameOutput = doc.createElement("output");
  frameOutput.id = "qa-frame-timing-output";
  frameOutput.hidden = true;
  doc.body.append(frameOutput);
  let frameProfile = createFrameProfile();
  let recording = false, renderStart = 0, renderSample = null, lastReadout = -Infinity;
  let gpuTimer;
  const probe = {
    beforeRender() {
      gpuTimer?.begin();
      renderStart = performance.now();
    },
    afterRender(info) {
      const renderMs = performance.now() - renderStart;
      gpuTimer?.end();
      renderSample = {
        renderMs,
        // WebGPURenderer counts render() calls in `calls`; its per-frame draws are `drawCalls`.
        drawCalls: info.render.drawCalls ?? info.render.calls,
        triangles: info.render.triangles
      };
    }
  };
  const syncProbe = () => {
    const enabled = recording || $("qa-frame-timing").checked;
    if (enabled && gpuTimer === void 0) {
      const gl = renderer?.backend === "WebGL 2" ? renderer.renderer.getContext?.() : null;
      gpuTimer = gl ? createGpuTimer(gl) : null;
    }
    renderer?.setFrameProbe?.(enabled ? probe : null);
    frameOutput.hidden = !$("qa-frame-timing").checked;
  };
  const profileAPI = {
    // A capture passes a window big enough for its whole duration; the overlay keeps the default rolling window.
    start({ windowSize } = {}) {
      if (windowSize) frameProfile = createFrameProfile({ windowSize });
      recording = true;
      syncProbe();
    },
    stop() {
      recording = false;
      syncProbe();
    },
    reset() {
      frameProfile.reset();
      renderSample = null;
    },
    summary: () => frameProfile.summary()
  };
  if (doc.defaultView) doc.defaultView.flockFrameProfile = profileAPI;
  $("qa-frame-timing").onchange = syncProbe;
  $("qa-wander-debug").onchange = () => {
    debugEnabled = $("qa-wander-debug").checked;
  };
  $("qa-contours").onchange = () => contours.setEnabled($("qa-contours").checked && !!bridge.getState().level.terrain?.enabled);
  let open = false, busy = false, resetGameArmed = false;
  const hasMeadow = () => bridge.inMeadow ? bridge.inMeadow() : true;
  const inSession = () => bridge.inSession ? bridge.inSession() : true;
  const syncTitle = () => {
    if (inSession()) doc.title = "FLOCK · QA test session";
  };
  const disarmResetGame = () => {
    resetGameArmed = false;
    const resetButton = $("qa-reset-game");
    resetButton.textContent = "Reset game";
    resetButton.classList.remove("is-armed");
  };
  const inertBefore = /* @__PURE__ */ new Map();
  const freezeBackground = () => {
    for (const child of doc.body.children)
      if (child !== panel && child !== button) {
        if (!inertBefore.has(child)) inertBefore.set(child, child.inert);
        child.inert = true;
      }
  };
  const restoreBackground = () => {
    for (const [child, inert] of inertBefore) child.inert = inert;
    inertBefore.clear();
  };
  const report = (message) => {
    $("qa-status").textContent = message;
  };
  const selected = () => bridge.getState().level.animals.find((a) => String(a.id) === $("qa-animal").value);
  const coordinates = () => {
    const a = selected();
    if (a) {
      $("qa-x").value = a.x.toFixed(4);
      $("qa-z").value = a.z.toFixed(4);
    }
  };
  const refresh = ({ preserveMove = false } = {}) => {
    const animalId = $("qa-animal").value;
    const { level, profile } = bridge.getState(), b = level.bounds, meadow = hasMeadow();
    $("qa-level").value = String(level.index + 1);
    $("qa-animal").replaceChildren(
      ...level.animals.map((a) => {
        const option = doc.createElement("option");
        option.value = a.id;
        option.textContent = `${a.type} #${a.id}${a.saved ? " · delivered" : ""}`;
        return option;
      })
    );
    if (preserveMove) $("qa-animal").value = animalId;
    $("qa-session").textContent = inSession() ? "Isolated test session. Progress and bones never save to your normal game. Reload to leave QA." : "Inspecting your normal game. Resuming continues normal progress and saving. A state-changing QA action starts an isolated test session.";
    $("qa-balance").textContent = inSession() ? `Test balance: ${profile.points} bones` : "Test session starts on first change (0 bones)";
    $("qa-bounds").textContent = `Bounds: X ${b.minX.toFixed(2)}…${b.maxX.toFixed(2)}, Z ${b.minZ.toFixed(2)}…${b.maxZ.toFixed(2)}. Delivered state is preserved when moved.`;
    if (!preserveMove) $("qa-override").checked = false;
    $("qa-export").hidden = !meadow;
    $("qa-export").disabled = !meadow;
    $("qa-resume").textContent = meadow && inSession() ? "Resume test play" : "Resume";
    coordinates();
  };
  const run = async (action) => {
    if (busy) return;
    busy = true;
    try {
      await action();
    } catch (error) {
      report(error.message);
    } finally {
      busy = false;
    }
  };
  button.onclick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (open) return;
    return run(async () => {
      bridge.pause();
      syncTitle();
      disarmResetGame();
      open = true;
      panel.hidden = false;
      button.setAttribute("aria-expanded", "true");
      refresh();
      freezeBackground();
      report(
        hasMeadow() ? "Simulation, delivery countdowns and rewards are frozen while editing." : "Landing screen open; simulation is frozen while editing. Test session starts on your first change."
      );
      panel.focus();
    });
  };
  const closePanel = () => {
    if (!open || busy) return;
    disarmResetGame();
    open = false;
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
    restoreBackground();
    bridge.resume();
    button.focus();
  };
  $("qa-close").onclick = closePanel;
  $("qa-resume").onclick = closePanel;
  $("qa-jump").onsubmit = (event) => {
    event.preventDefault();
    disarmResetGame();
    run(async () => {
      const index = qaLevelIndex($("qa-level").value);
      await bridge.jump(index);
      syncTitle();
      refresh();
      report(`Paused at public level ${index + 1}.`);
    });
  };
  $("qa-bolts").onsubmit = (event) => {
    event.preventDefault();
    disarmResetGame();
    run(() => {
      const direction = event.submitter?.value === "remove" ? -1 : 1;
      const startingPoints = inSession() ? bridge.getState().profile.points : 0;
      adjustQABolts({ points: startingPoints }, $("qa-amount").value, direction);
      bridge.ensureSession?.();
      adjustQABolts(bridge.getState().profile, $("qa-amount").value, direction);
      bridge.updateWallet();
      syncTitle();
      refresh();
      report("Test balance updated.");
    });
  };
  $("qa-unlock-kennel").onclick = () => {
    if (!open || !bridge.isPaused()) return;
    disarmResetGame();
    run(() => {
      bridge.ensureSession?.();
      const added = grantKennelCatalog(bridge.getState().profile);
      bridge.updateWallet?.();
      syncTitle();
      refresh();
      report(
        added ? `Added ${added} ${added === 1 ? "dog" : "dogs"} to the test kennel.` : "All kennel dogs are unlocked."
      );
    });
  };
  $("qa-animal").onchange = coordinates;
  $("qa-move").onsubmit = (event) => {
    event.preventDefault();
    disarmResetGame();
    run(() => {
      if (!hasMeadow()) throw new Error("Start a meadow before moving animals.");
      const animal = moveQAAnimal(bridge.getState().level, $("qa-animal").value, $("qa-x").value, $("qa-z").value, {
        override: $("qa-override").checked,
        paused: open && bridge.isPaused(),
        canOccupy: bridge.canOccupy
      });
      bridge.ensureSession?.();
      bridge.updateWallet?.();
      syncTitle();
      refresh({ preserveMove: true });
      bridge.onAnimalMoved?.(animal);
      report(`Moved ${animal.type} #${animal.id}. Simulation remains paused.`);
    });
  };
  $("qa-reset").onclick = () => {
    disarmResetGame();
    return run(async () => {
      await bridge.resetSession();
      syncTitle();
      refresh();
      report(
        hasMeadow() ? "Fresh test profile and meadow. Normal saved game is unchanged." : "Fresh test profile. Normal saved game is unchanged."
      );
    });
  };
  $("qa-reset-game").onclick = () => {
    if (!open || !bridge.isPaused() || busy) return;
    if (!resetGameArmed) {
      resetGameArmed = true;
      const resetButton = $("qa-reset-game");
      resetButton.textContent = "Press again to reset saved game";
      resetButton.classList.add("is-armed");
      report("Press Reset game again to erase the normal saved game. This cannot be undone.");
      return;
    }
    disarmResetGame();
    return run(() => {
      const result = bridge.resetGame?.() ?? { saved: true, qaSession: false };
      syncTitle();
      refresh();
      $("qa-reset-game").focus();
      if (result.saved)
        report(result.qaSession ? "Normal saved game erased. Test session is active." : "Normal saved game erased.");
      else
        report(
          result.qaSession ? "Normal game reset for now, but browser storage could not be written. Test session is active." : "Normal game reset for now, but browser storage could not be written."
        );
    });
  };
  $("qa-export").onclick = () => {
    disarmResetGame();
    return run(() => {
      if (!hasMeadow()) return;
      const blob = new Blob([exportQAScenario(bridge.getState())], { type: "application/json" }), url = URL.createObjectURL(blob), link = doc.createElement("a");
      link.href = url;
      link.download = `flock-qa-level-${bridge.getState().level.index + 1}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1e3);
      report("Scenario exported with level seed, profile, dog and animal state.");
    });
  };
  const keydown = (event) => {
    if (!open) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      closePanel();
    }
    if (event.key === "Tab") {
      const nodes = [
        ...panel.querySelectorAll("button:not([disabled]),input:not([disabled]),select:not([disabled])")
      ].filter((node) => !node.closest("[hidden]")), first = nodes[0], last = nodes.at(-1);
      if (event.shiftKey && (doc.activeElement === first || doc.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && doc.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };
  doc.addEventListener("keydown", keydown, true);
  return {
    update(marks) {
      const gpuMs = gpuTimer?.poll() ?? null;
      if ((recording || $("qa-frame-timing").checked) && renderSample && marks) {
        const split = splitFrame({ ...marks, renderMs: renderSample.renderMs });
        frameProfile.record(split ? { ...renderSample, ...split, gpuMs } : null);
      }
      renderSample = null;
      const now = performance.now();
      if (!frameOutput.hidden && now - lastReadout >= 500) {
        lastReadout = now;
        const { fields, frames } = frameProfile.summary();
        const number = (n) => n === null ? "n/a" : n.toFixed(2);
        frameOutput.textContent = `Frame timing · ${frames} frames
` + [
          ["Simulation", "simMs"],
          ["Scene update", "sceneMs"],
          ["Render submission", "renderMs"],
          ["CPU total", "cpuMs"],
          ["GPU", "gpuMs"]
        ].map(([label, key]) => `${label}: ${number(fields[key].mean)} / ${number(fields[key].p95)} ms (mean / p95)`).join("\n") + `
Draw calls: ${number(fields.drawCalls.mean)} · Triangles: ${number(fields.triangles.mean)}`;
      }
      const { level } = bridge.getState();
      contours.setEnabled($("qa-contours").checked && !!level.terrain?.enabled);
      countdown.hidden = !debugEnabled || level.completed || (bridge.getMode ? bridge.getMode() !== "playing" : bridge.isPaused());
      const seconds = nextQAWanderCheck(level);
      countdown.textContent = seconds === null ? "—" : seconds.toFixed(1);
    },
    destroy() {
      renderer?.setFrameProbe?.(null);
      gpuTimer?.dispose();
      gpuTimer = void 0;
      frameOutput.remove();
      if (doc.defaultView?.flockFrameProfile === profileAPI) delete doc.defaultView.flockFrameProfile;
      contours.dispose();
      if (originalBatches) {
        applyQAWanderTints(renderer, bridge.getState().level, false);
        renderer.updateAnimalBatches = originalBatches;
      }
      restoreBackground();
      doc.removeEventListener("keydown", keydown, true);
      countdown.remove();
      button.remove();
      panel.remove();
    }
  };
}
export {
  adjustQABolts,
  applyQAWanderTints,
  exportQAScenario,
  installQA,
  moveQAAnimal,
  nextQAWanderCheck,
  qaLevelIndex
};
