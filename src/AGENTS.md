# Runtime source notes

## Current folder map - 10 November 2026

Use `app/` for orchestration, `ui/` for browser UI/styles, `simulation/` for rules (with `companions/` and `navigation/`), `world/` for physical generation, `rendering/` for views (with `animation/`, `environment/`, `water/`, `weather/`), plus `audio/`, `progression/`, `qa/` and existing `config/`. The architecture document has the full map. Import concrete modules directly. Preserve ownership contracts below; the relocation does not authorize new simulation/rendering coupling. QA stays lazy and development-only.

Deployment follows the root guide: deploy only through the Deploy Flock workflow. Work is tracked in Jira (FLOCK) and reviewed with the process in [docs/agents/coordinator.md](../docs/agents/coordinator.md).

These notes add to the root [AGENTS.md](../AGENTS.md) for work in `src/`. [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) holds the full module map and contracts. The system pages in `docs/systems/` hold API detail.

## Reading these files

Many modules use long, dense lines. A file with a few hundred lines can hold tens of kilobytes, so `wc -l` understates its size. Use Grep to find a symbol, then read a narrow range. Match the surrounding style: terse arrow helpers, few comments, ES modules, and no new dependencies without a stated reason.

## Ownership boundaries

| Layer | Modules | Rule |
|---|---|---|
| Controller | `main.js` | Owns UI mode, pause, input, the frame loop, and profile actions. Dispatches events to audio and render. Owns replaceable icon toasts and the delivery counter pop, with the last delivery count in controller state |
| Simulation | `simulation.js`, `world.js`, `buddy.js`, `buddy-navigation.js`, `bridge-crossing.js`, `chokepoints.js`, `wandering.js`, `progression.js`, `gates.js`, `animal-size.js` | Mutates `level` and `dog`, returns events, never touches the DOM or rendering |
| Presentation | `render.js`, `models.js`, `nature.js`, `weather.js`, `water-effects.js`, `rain-view.js`, `gate-view.js`, `goal-view.js`, `vegetation.js`, `tree-geometry.js`, `surfaces.js`, `cutaway.js`, `grazing.js`, `animal-turn.js`, `pip-motion.js`, `dog-ears.js`, `dog-gaze.js`, `thruster-glow.js`, `tail-light.js`, `wildlife*.js` | Reads simulation state. Visual state must never decide collision, delivery or rewards |
| Audio | `audio.js` | Async activation guarded by generation counters |
| Styles | `tokens.css`, `style.css`, `tooltip.css`, `modal-shell.css`, `meadow-select.css`, `scroll-strip.css`, `pause-menu.css`, `results.css`, `tips.css` | Presentation only. `tokens.css` is the one source of colour, radius, spacing, shadow, z-index and the focus ring; screen stylesheets use `var()` only. `style.css` positions toasts below the reserved slot from `tips.css` and applies button feedback; `modal-shell.css` animates dialog opening only, keeping close immediate |
| UI primitives | `ui/landscape-viewport.js`, `ui/icons.js`, `ui/tooltip.js`, `ui/modal-accessibility.js`, `ui/error-dialog.js`, `ui/modal-shell.js`, `ui/pause-menu.js`, `ui/meadow-select.js`, `ui/results.js`, `ui/scroll-strip.js`, `ui/tips.js`, `ui/tip-guide.js` | `landscape-viewport.js` owns the persistent landscape frame, layout dimensions, rotated safe areas and startup focus; it never touches simulation. `icons.js` is the one icon set (SVG, `currentColor` only; no raw symbols or emoji in markup) and exports `weatherFace` (the shared weather-kind to icon and label map). `tooltip.js` is the one tooltip, driven by `data-tooltip`; it only observes input, so never give it to controls held during play, except as `data-tooltip-on="hover"` (hover and focus only, no touch long-press), as the Woof button does. `modal-accessibility.js` makes the page inert, names the open dialog and traps Tab; `error-dialog.js` opens the terminal graphics-loss alert with background shielding, trapped focus and Reload; it installs key handling only when shown. `modal-shell.js` is the one dialog header (icon, title, `[bone] N` balance, one `#close` button) and the backdrop-tap rule, with `modal-shell.css`; every dialog is built with `modalMarkup` and opened through `openModal`'s `onClose`, so the button, Escape and the backdrop share one handler, and a dialog that needs a choice passes none. `meadow-select.js` builds the meadow selector (all 100 meadows in one two-row column-major sideways strip using `watchScrollStrip`, with weather icons and best delivered/total from a controller-supplied facts callback; `meadow-select.css`), centres the initial meadow without animation, handles 2-row arrow navigation and returns a cleanup function. `results.js` builds the end-of-level body (star rating, stat pills, action bar and the newly-affordable kennel check, which reads the kennel's own availability rules) from numbers the controller passes in. `pause-menu.js` builds the pause dialog body (Resume and four icon tiles: Kennel, Restart, Home, Sound) and flips its sound tile in place. `scroll-strip.js` is the one sideways card strip (edge fades from the scroll position, optional aria-disabled paging chevrons that never take focus), used by the team picker, the kennel roster and the meadow selector; callers `update()` it after changing cards and `stop()` it on close. `tips.js` holds the tip cue copy, the controls card markup and the input kind (touch or keys) from real play input, and `tip-guide.js` is the pure cue state machine (it is fed what the player did each playing frame and is stepped only by gameplay time, so it never reads the DOM, the simulation or a clock); `progression/mechanics.js` derives the meadow that introduces each tip mechanic from the generator. None touches simulation or rendering, and the simulation does not know tips exist |
| QA | `qa.js`, `qa.css` | Dynamically imported only when `__FLOCK_QA__` is true |
| Dormant | `atmosphere.js` | Clouds are deferred (F-008). It is not constructed by the renderer |

## Invariants to preserve

- **Coordinates.** The ground plane is `x`/`z` and `y` is elevation. Some input APIs accept `y` as an alias for planar `z`. Headings are radians.
- **Level numbering.** Public levels are 1–100; `level.index` is 0–99. Do not equate index 100 with public level 100.
- **Shared geometry.** Collision, minimap, target highlight and admission all use `targetFootprint`, `targetWorldPoint`, `targetLocalPoint` and `containsTarget` from `world.js`. When bridges, gates, walls or the goal change, update the generator, physical footprint, navigation, render model, minimap and journey tests together.
- **Frame time.** The loop is variable-step, and the per-frame simulation `dt` is capped at 0.05 s. Tests usually step `1/60`. Pausing must freeze simulation and presentation clocks.
- **Determinism.** Levels, weather, wandering cohorts and decoration placement are seeded. Presentation randomness must not consume the simulation's random sequence.
- **Transient vs saved state.** Helper, flock, crossing and wander state lives on `level` and its animals and is rebuilt with each level. Only the profile persists (`loadProfile`/`saveProfile`, key `flock-foundry-v1`, version 2, `bestEarnedBolts` is authoritative). A profile change needs migration and tests.
- **Resources.** Level replacement must dispose owned geometries, materials and nature resources without disposing shared cached character geometry. Do not allocate geometry or materials per frame. Culling bounds must cover limbs, heads and shadows.
- **Audio races.** Start and resume can finish after pause, disposal or a newer activation. Check the generation guard; never follow an awaited start with an unconditional resume.
- **QA isolation.** QA code must not reach release builds. Guard with `typeof __FLOCK_QA__!=='undefined'&&__FLOCK_QA__` and dynamic import, as `main.js` does. QA sessions never write the normal campaign profile. Confirm with `node scripts/check-build-mode.mjs release` after `npm run build`.

## Before you finish a runtime change

- Add or extend tests that use the real simulation or geometry code and check behavior (see [tests/AGENTS.md](../tests/AGENTS.md)).
- Run focused tests, `npm test`, `npm run build:checked:dev` and `npm run build:checked:production`.
- Update `docs/ARCHITECTURE.md` or the matching `docs/systems/*.md` page when a contract changes, then regenerate the HTML.
- Add phone smoke-check steps to `docs/DEVELOPMENT.md` when the change affects appearance, input or performance. Record those checks as pending until someone observes them on a device.


## Repeatable work — 6 November 2026

Follow the root repeatable-work rule: on the fourth occurrence, save or extend a documented workflow and reusable tools under `scripts/`. Consult [the tool catalog](../scripts/README.md) first; preserve the checks and authorization gates for this area.

## Current delivery and formatting - 10 November 2026

Follow the root readable-source policy: pinned Prettier, readable Dev/QA output, minified production output, `npm test` and `npm run format:check` covering everything (no scope arguments) and explicitly authorized `/dev_performance/` staging for F-PERF-002. This supersedes older dense-source guidance. See current DEVELOPMENT.md and scripts/README.md.

## Loading splash - 22 December 2026

`ui/loading.js` and `ui/loading.css` own startup recovery and input blocking before app/main.js loads. Stage text is screen-reader-only; dots are indeterminate. Recovery and Retry icons are inline in index.html so import failure still has usable controls.
