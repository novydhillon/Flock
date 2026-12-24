# ADR 0001: Static Three.js game with a renderer-independent simulation

- **Status:** Accepted — records the architecture already in place and accepted through earlier user sign-offs (see `docs/ARCHITECTURE.md`)
- **Issue:** none; written retrospectively on 7 December 2026
- **Date:** 2026-12-07

## Context

Flock is a phone-first herding game published as static files on GitHub Pages. It needs deterministic, testable gameplay (seeded levels 1–100, collision, delivery, rewards and a saved profile) and rich presentation (clay-style models, weather, water, wildlife, audio) that must stay fast on mobile GPUs. Agents work on it in sessions that often can't create a WebGL 2 context, so most verification has to run headless.

## Options considered

1. **A game engine with an editor** (Unity, Godot web export): heavy downloads, a binary scene format agents can't review as text, and engine-owned physics that is hard to test headless.
2. **Three.js with gameplay inside the render objects:** simple at first, but every rule would need a WebGL context to test, and visual changes could change outcomes.
3. **Three.js and Vite, with a plain-data simulation that the renderer only reads** (chosen).

## Decision

- The game is plain ES modules bundled by Vite into static files, with Three.js as the only rendering dependency. There is no server.
- `src/simulation/` and `src/world/` own all rules: physics, collision, navigation, delivery, gates, progression and the saved profile. They mutate plain `level` and `dog` objects, return events, and never touch the DOM, Three.js scene objects or audio.
- `src/rendering/`, `src/audio/` and `src/ui/` read that state and consume the events. Visual state never decides collision, delivery or rewards, and presentation randomness never consumes the simulation's seeded stream.
- Shared geometry queries (`targetFootprint`, `targetWorldPoint`, `targetLocalPoint`, `containsTarget` in `world.js`) are the single source for collision, minimap, highlight and admission.
- QA tools are lazily imported behind `__FLOCK_QA__` and excluded from release builds, enforced by `scripts/check-build-mode.mjs`.
- Tests use the built-in Node runner against the real simulation and real Three.js geometry, substituting only browser surfaces.

## Consequences

- Gameplay is deterministic and covered headlessly; the full suite runs in about a minute in CI.
- Every cross-system change (bridges, gates, goal shape, model size) must update the generator, footprint, navigation, render model and tests together; `docs/ARCHITECTURE.md` lists those couplings.
- Rendered appearance, audio, touch feel and phone FPS can't be proven by tests and need device checks.
- Embedded procedural models make art changes code changes; the 3D asset pipeline epic addresses that without changing this split.

## How to reverse it

Moving rules into render objects would mean rewriting most simulation tests to need WebGL and giving up headless verification. Replacing Three.js would keep the simulation intact and replace `src/rendering/` only. Either change needs a new ADR.
