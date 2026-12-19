# ADR 0003: WebGPU renderer with WebGL 2 fallback and TSL shaders

- **Status:** Accepted — approved by the project owner on 2026-12-18 (FLOCK-98)
- **Issue:** FLOCK-97 (epic FLOCK-88)
- **Date:** 2026-12-18

## Context

Flock renders with `THREE.WebGLRenderer` from `three` 0.180.0 (`src/rendering/render.js`, and a second renderer in `src/rendering/dog-preview.js`). It uses `PCFSoftShadowMap` and ACES filmic tone mapping. Custom shading is written in GLSL: `ShaderMaterial` or `onBeforeCompile` patches in about a dozen rendering modules (terrain, surfaces, static and view shadows, models, the border collie, tree geometry, river details, thruster glow) and in the QA overlay. Vegetation, rain and particles are updated per frame on the CPU.

The human wants as much per-frame work as possible moved from the CPU to the GPU, and the game must run in Chrome and Edge on Windows, on Android and on iOS (in the browser first, then in a native wrapper, proposed in parallel as ADR 0004 on epic FLOCK-89).

What the platforms offer today (checked 18 December 2026):

- **`three`** is at r187 (0.187.0). `WebGPURenderer` (from `three/webgpu`) uses WebGPU when the browser has it and falls back to a WebGL 2 backend on its own. Its materials are node materials, written in TSL (the Three Shading Language, from `three/tsl`), which compiles to WGSL for WebGPU and GLSL for the fallback. `WebGPURenderer` doesn't support `ShaderMaterial`, `RawShaderMaterial` or `onBeforeCompile`. Since r186, `PCFSoftShadowMap` is gone.
- **Chrome and Edge on Windows:** WebGPU is on by default.
- **Android:** Chrome has WebGPU from version 121 on Android 12 and later, on ARM Mali and Qualcomm Adreno GPUs. Android System WebView ships it too. Older devices and other GPUs get WebGL 2.
- **iOS:** Safari 26 (iOS 26) ships WebGPU. Whether `WKWebView` (and so a native wrapper) exposes it is not confirmed, and early iOS 26 WebGPU bugs have been reported. WebGL 2 works on every supported iOS version.

Sources: the three.js WebGPURenderer manual and r186–r187 release notes, the gpuweb implementation-status wiki, Chrome's "New in WebGPU" notes for 157–160 and 121, and the WebKit bug tracker and Apple developer forums for iOS 26.

## Options considered

1. **Stay on `WebGLRenderer` with GLSL.** No migration cost. But no compute shaders, so vegetation, rain and particles stay on the CPU, and every `three` upgrade carries more deprecation risk as WebGL work slows down upstream.
2. **`WebGPURenderer` with its WebGL 2 fallback, and every custom shader in TSL.** One shader source for both backends, compute for presentation work where WebGPU exists, and the same game everywhere else. Costs a `three` upgrade and a port of every GLSL patch.
3. **WebGPU only.** Simplest renderer path, but it drops older Android phones, every iOS version before 26, and possibly the iOS wrapper. Not acceptable for a kids' game meant for a general audience.
4. **Another engine** (Babylon.js, PlayCanvas, a native engine). A rewrite of the whole presentation layer and its tests for no gain over option 2.

## Decision

Option 2.

- **Renderer.** Replace `WebGLRenderer` with `WebGPURenderer` from `three/webgpu`, in `render.js` and in the dog preview. It picks WebGPU when available and WebGL 2 otherwise; Flock doesn't keep its own fallback path.
- **Shaders.** Every custom shader becomes a TSL node material (`three/tsl`). After the migration there is no GLSL, `ShaderMaterial` or `onBeforeCompile` left in `src/`.
- **GPU work, presentation only.** Compute shaders and GPU instancing may take over presentation work: vegetation sway, rain and other particles, and instance transforms for decoration. On the WebGL 2 fallback, each such system has a CPU or vertex-shader path that looks the same at lower cost or lower density.
- **The simulation stays on the CPU** and renderer-independent, as ADR 0001 says. Physics, collision, herding, delivery and the saved profile never run on, or read from, the GPU. Presentation randomness keeps its own streams.
- **QA stays out of release builds.** The QA overlay's shaders are ported to TSL like the rest and stay behind `__FLOCK_QA__`; `scripts/check-build-mode.mjs` keeps checking release artifacts.

### Migration path

Each step is its own FLOCK issue in epic FLOCK-88, merged only after review:

1. **Baseline** (FLOCK-99): record frame-time and CPU numbers on the current renderer, on a desktop and on an Android device, so the migration can be measured.
2. **Upgrade and flag** (FLOCK-100): upgrade `three` from 0.180.0 to the current release, and add `WebGPURenderer` behind a development-only flag (`?renderer=webgpu`, plus a way to force its WebGL 2 backend). Release builds keep `WebGLRenderer` and contain no flag code. The upgrade handles the breaking changes between the two versions, including replacing `PCFSoftShadowMap` with a supported shadow type.
3. **Port by area** (FLOCK-101 to FLOCK-104): terrain, ground and shadows; characters and models; water, nature and gates; then GPU compute for rain, particles and instancing. During the port each area keeps its GLSL path for `WebGLRenderer` and gains a TSL path for `WebGPURenderer`, checked side by side under the flag.
4. **Flip** (FLOCK-105): make `WebGPURenderer` the default in every build, then delete `WebGLRenderer`, the GLSL paths and the flag. The flip is gated: before it merges, the human plays the flagged build, deployed to `/Flock/dev/`, on each platform in the matrix below (iOS included) and records the backend seen and frame time on FLOCK-105. If any device is slower than the baseline or renders wrongly, the flip waits.
5. **Final device checks** (FLOCK-106, human): after the flip, play the deployed default build on each platform once more and record what was seen, to confirm nothing changed between the flagged and the default build.

### Platform matrix

| Platform | Backend expected |
| --- | --- |
| Chrome and Edge on Windows | WebGPU |
| Chrome on Android 12+ (Mali, Adreno) | WebGPU |
| Android System WebView (native wrapper, proposed ADR 0004) | WebGPU where the device has it, else WebGL 2 |
| Safari on iOS 26+ | WebGPU |
| `WKWebView` on iOS (native wrapper) | WebGL 2 until WebGPU there is confirmed on a device |
| Anything older | WebGL 2 |

A browser with neither WebGPU nor WebGL 2 gets the existing "WebGL 2 required" error screen, with its text updated to match.

## Consequences

- **Upgrade cost.** Seven `three` releases of breaking changes to work through in one issue, before any shader moves. The shadow type changes, so shadows will look slightly different and need a device check.
- **Port cost.** Every GLSL patch is rewritten, not wrapped. During steps 2 and 3 there are two shader paths per ported area; step 4 removes the old one, so this is temporary.
- **Testing.** Headless Node tests and cloud sessions can't create a GPU context, so they can't show that either backend renders correctly. Tests cover what doesn't need a GPU: TSL graphs build without errors, the flag selects the right renderer, release builds contain no flag or QA code, and the simulation's results don't change. Rendered appearance, frame time and the fallback on real devices are device checks, recorded as pending until someone sees them on the device (the pre-flip gate in FLOCK-105, then FLOCK-106).
- **Startup.** `WebGPURenderer` initializes asynchronously (`await renderer.init()`), so the loading flow waits for it before the first frame.
- **Bundle size** grows with the node-material system; measured in FLOCK-100 against the baseline.
- **Performance target.** The migration should lower CPU frame time on Android and keep frame rate at least as good as the baseline; FLOCK-105 doesn't flip the default if a device in the matrix gets slower.

## Risks

- iOS 26 WebGPU bugs, or `WKWebView` not exposing WebGPU. Mitigation: the automatic WebGL 2 fallback, and a device check on iOS before the flip.
- Visual differences between the WebGPU and WebGL 2 backends of the same TSL material. Mitigation: side-by-side checks under the flag, on both backends.
- Lower-end Android GPUs that report WebGPU but run it slowly. Mitigation: the baseline numbers and the flip condition above.

## How to reverse it

Before FLOCK-105, turn off or remove the flag: release builds never left `WebGLRenderer`. After it, revert the flip commit to restore `WebGLRenderer` and the GLSL paths from history. The simulation and the saved profile don't change in either direction.
