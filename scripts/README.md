# Reusable Flock workflows and tools

Run commands from the repository root with Node.js 22+ and locked dependencies installed with `npm ci`. Consult this catalog before creating another script. The root [repeatable-work rule](../AGENTS.md#save-repeatable-workflows-and-tools--6-november-2026) requires saving a workflow and tools on the fourth occurrence of a task. Record observed repetition in the tracker rather than inventing counts.

## Existing tools retained after the workflow audit

| Task | Entry point | Inputs and outputs | Side effects and verification |
|---|---|---|---|
| Frame-time baseline | `node scripts/frame-baseline.mjs --help` | Public levels, duration, Chrome path and optional QA URL; JSON and Markdown table | Starts and closes Chrome and optionally local Vite; see below. No publication |
| UI viewport check | `node scripts/ui-viewport-check.mjs --help` | Screens and viewports to test, Chrome path, optional QA URL and screenshot folder; screenshots, `report.json` and a findings report | Starts and closes Chrome and optionally local Vite; exits 1 on findings. See [UI viewport check](#ui-viewport-check--21-december-2026). No publication |
| Icon bounds check | `node scripts/icon-bounds-check.mjs [--chrome PATH]` | Every icon in `src/ui/icons.js`; a one-line report per icon that overflows and a count | Starts and closes Chrome with a temporary profile (downloads denied); exits 1 on overflow, 2 if it could not run. No publication |
| Checked build | `npm run build:checked:dev` or `npm run build:checked:production` | Target selects final artifact mode | Runs docs checks, all tests, release build/guard and (for dev) QA build/guard; replaces `dist/`. No publication |
| 3D asset validation | `npm run assets:check` | glTF exports, asset catalogs and procedural data | Validates provenance, resource dependencies, named mesh and animation bindings, and budgets. Both Vite builds emit runtime GLBs and manifests. See the [asset runbook](../docs/ASSETS.md). |
| Starter dog sculptures | `python scripts/generate-dog-models.py [DOG ...] [--variant gameplay\|preview]` | Python 3.12 with NumPy, SciPy, Pillow, scikit-image 0.26.0, xatlas 0.0.11 and fast-simplification 0.2.0 | Rewrites the selected starter GLBs in `art/models/actors/dogs/`. Omit IDs for all eight. Refuses `pip` and `buddy`, which have their own models (next row). Use the normal Blender export for artist replacements. Run `npm run assets:check` after regeneration. |
| Pip and Buddy models | `blender --background --python-exit-code 1 --python scripts/build-collie-models.py -- [pip] [buddy] [--variant gameplay\|preview] [--step 0.005]` | Blender 5.2 (its bundled Python and NumPy); the sculpts in `scripts/blender/` | Rewrites the chosen GLBs in `art/models/actors/dogs/` and `.blend` files in `art/blender/dogs/`, including any hand edits. See [Pip and Buddy models](#pip-and-buddy-models--25-december-2026) |
| Dog photographs | `node scripts/dog-turnaround.mjs --help` | Dogs, versions, sheet views, frozen poses, coat and an output folder outside the repository; one PNG per picture | Starts and closes Chrome and optionally local Vite. Read-only for the repository. No publication |
| Blender export | `blender --background asset.blend --python-exit-code 1 --python scripts/export-gltf.py -- path/to/asset.gltf` | Active Blender scene | Writes glTF Separate plus sidecars. Supply a `.glb` path and `--no-animations` for dog replacement GLBs, and `--compact` to store UVs, weights and indices in smaller types. See the [asset runbook](../docs/ASSETS.md). |
| Documentation check | `npm run docs:check` | Markdown pages listed in `scripts/docs/pages.mjs` | Read-only: local links and anchors, Mermaid syntax, and well-formed Confluence conversion of every page |
| Git hook installer | `npm run prepare` (runs on `npm ci`) or `node scripts/install-git-hooks.mjs` | A git checkout at the repository root; not run when `CI` is set | Sets the local `core.hooksPath` to `.githooks/` (shared by linked worktrees). Skips with a message outside git, in CI, in a nested project or when another `core.hooksPath` exists; always exits 0 |
| Protected-branch hook | `.githooks/pre-commit`, `pre-merge-commit`, `pre-push` call `node scripts/protected-branch.mjs commit|push` | Current branch, or the remote refs git passes to pre-push; optional `ALLOW_PROTECTED_BRANCH=<branch>` | Exits 1 with a message when committing or pushing to `main`, `dev`, `gh-pages` or an epic branch (`EPIC_KEYS` in the script). The variable permits only the branch it names, for the clean `origin/dev` sync of an epic branch. Local only: `--no-verify` skips it, and it does not replace review. Needs `sh` and `node` on the PATH (Git Bash on Windows) |
| Documentation publish | `npm run docs:publish -- [--only <path>] [--ref <branch>] [--dry-run [dir]] [--force]` | `CONFLUENCE_BASE_URL` (e.g. `https://novyd.atlassian.net/wiki`), `CONFLUENCE_EMAIL`, `CONFLUENCE_API_TOKEN`; optional `CONFLUENCE_SPACE_KEY` (default `Flock`) | Creates or updates the *Flock documentation* parent and one child page per Markdown page; skips unchanged pages by content hash; overwrites edits made in Confluence. Refuses unless the checkout is clean and on `--ref` (default `dev`; `--force` overrides). Links to other repository files point at GitHub on `--ref`. A newly created page is updated once more on the next run. `--dry-run` writes storage XML to `dist/confluence/` and makes no requests |
| Build dependency validation | `validateBuild(directory)` from `scripts/validate-build.mjs` | Artifact directory; throws on invalid dependencies | Read-only shared validation used by the planner |
| QA artifact guard | `node scripts/check-build-mode.mjs release` or `development` | Existing `dist/` | Read-only check of QA exclusion/inclusion |
| Deployment planning | `deploymentPlan({ environment, branch, sourceSha, directory })` from `scripts/deploy-pages.mjs` | `dev`/`production`, branch, full source SHA, artifact directory (default `dist`) | Returns canonical URL/prefix, base64 file bytes and SHA-256 hashes. No network or mutation; direct CLI intentionally refuses publication |
| Scoped Pages publication | `scripts/publish-pages.cjs` via Deploy Flock | Actions `github`, `context`, `core`; `DEPLOY_ENV` | Writes scoped files, manifest and missing `.nojekyll` to gh-pages, retains unrelated paths/old assets, rejects changed parent; emits `pages_sha` and local `deployment.json`. Requires publication authorization |
| Live artifact verification | `node scripts/verify-deployment.mjs [manifest]` | Manifest defaults to `deployment.json` | GETs all emitted files and compares hashes; fails on HTTP/hash mismatch. Does not establish rendered/device behavior |
| Chokepoint measurement | `npm run measure:chokepoints -- 16,21 default,1001` | Optional comma-separated levels and seeds | Prints simulated reversal/stall metrics. Can take several minutes; no human difficulty, rendering or phone FPS claim |
| Pip icons | `node scripts/generate-pip-icons.mjs` | Existing project icon generator | Rewrites public icon SVG/PNGs; requires Inkscape and Python 3 with Pillow in addition to npm dependencies. Inspect generated icons before committing |

The two Actions workflows already share `scripts/build-checked.mjs`. Preserve that reuse. `.github/workflows/deploy-dev2.yml` is the historical filename for source checks and standalone artifact upload; it does not deploy dev2.

## Review packets and tier selection

`node scripts/review-packet.mjs --base <ref> --head <ref> --ac-file <file> --out <file> [--min-tier T0|T1|T2|T3] [--tier-base <ref>] [--findings-file <file>] [--repo <dir>]`, from any directory inside the checkout (git runs from the top level). Requires Node.js 22+ and `git`; no npm dependencies.

- **Inputs:** `--base` and `--head` are any refs or SHAs (use the last reviewed SHA as `--base` for a delta round). `--ac-file` holds the acceptance criteria, copied into the packet verbatim. `--findings-file` adds an *Open findings* section. `--tier-base` is the original base of the change: for a delta round, pass it so the tier comes from the full change (`tier-base...head`) while the packet's diff stays the delta; without it the tier is computed from the packet's own diff, and the packet says so. `--repo` selects another checkout (default: the current directory).
- **Output:** the packet file holds the base, head and merge-base SHAs, the tier with its reasons, the criteria, the open findings if any, the changed-file list with line counts, and the three-dot diff `base...head`. The command prints the packet path, the tier, the reviewer model and effort, and the reasons that decided the tier.
- **Tier rules** are the path lists and thresholds in [`docs/agents/coordinator.md`](../docs/agents/coordinator.md#model-and-effort-by-tier). Changed lines are additions plus deletions. `docs/html` and `package-lock.json` are left out of the file list, counts and diff; binary files add no lines. A file that is neither Markdown/plain config (`.md`, `.json`, `.yml`, `.yaml`, `.toml`, `.txt`) nor in a listed path counts as T1, and so does a T0 change over 150 lines. `AGENTS.md` matches at the root and in every folder (`**/AGENTS.md`), since folder guides hold agent rules too. The diff uses fixed options (`--no-color --no-ext-diff --src-prefix=a/ --dst-prefix=b/`), so it does not depend on git config. More than 20 code files means files outside Markdown and plain config. Navigation means `src/simulation/navigation/**`.
- **`--min-tier`** raises the tier and never lowers it; the packet records when it did.
- **Side effects and limits:** read-only git commands plus writing `--out`. It does not spawn reviewers, add the requirement and architecture sections (put them in the criteria file), or replace the reviewer's own judgement of subtle risk. Focused check: `node --test tests/review-packet.test.js`.

## Extracted from Deploy Flock — 6 November 2026

Repeated deployment records in `docs/validation/` and the standard delivery runbook establish more than three uses of the publication workflow. The audit retained the tools above and extracted these remaining inline operations:

| Tool | Invocation and inputs | Behavior and limits |
|---|---|---|
| Destination/authorization preflight | `node scripts/check-deploy-target.cjs`, with `TARGET`, `GITHUB_REF`, `CONFIRM`, `PUBLISH_TOKEN` supplied by Actions | Validates branch-only ref, known target, main/production pairing, production confirmation and token presence. No mutation; never logs tokens. Token presence/confirmation strings do not establish human sign-off |
| Native Pages wait and live verification | `require('./scripts/wait-for-pages.cjs').waitForPages({ github, context, core })` in actions/github-script; `PAGES_SHA` is the published full commit SHA | Polls only that Pages commit, fails on native build errors, retries CDN hash mismatches and times out after 60 attempts with 10-second intervals. Reuses `verify-deployment.mjs`; no publication. Injectable polling/verification dependencies support offline tests |

Preferred authorized publication remains **Deploy Flock**, with connector-only fallback only when dispatch is unavailable, as described in [the development runbook](../docs/DEVELOPMENT.md#standard-build-and-deployment-commands--19-october-2026). Do not add direct GitHub HTTP, shell git/gh or token handling scripts for agents. Source CI is distinct from publication and user acceptance.

Focused tool checks: `node --test tests/deploy-pages.test.js tests/deployment-workflow.test.js`. These simulate API/build states; actual native Pages success and live file hashes must still be observed for each authorized deployment.

## Workflow for future repeated tasks

1. Find an existing entry point here or under `scripts/` and `.github/workflows/`; inspect current task evidence and requirements.
2. On the fourth occurrence at the latest, move reusable scratch/inline logic into a parameterized tool; extend an existing tool where it already owns the task.
3. Document the command or module API, prerequisites, inputs, outputs, side effects and failure/verification steps here. Keep user decisions and acceptance outside automation.
4. Run meaningful focused checks, update the tracker and relevant runbook, regenerate affected documentation, and commit the tools with the task branch. Add actual execution evidence without claiming unobserved deployment/device results.




## Terrain measurements

Terrain tuning has required height/grade scans in more than three sessions, so `measure-terrain.mjs` is the reusable entry point. Prerequisites: Node.js 22+ and `npm ci` from the repository root. It performs local source-level measurements, writes JSON to stdout and exits nonzero on a sampled range or grade breach. It has no network or publishing side effects.

```sh
node scripts/measure-terrain.mjs --levels 6,20,50,100 --spacing 1
node scripts/measure-terrain.mjs --levels 6-100 --seeds 200-211 --spacing 4 > terrain-measurements.json
```

`--levels` accepts public level numbers/ranges; `--seeds campaign` uses normal campaign seeds or supply integer seeds/ranges. `--spacing` sets the positive bounds-grid step in metres. JSON reports sampled range, maximum ground/deck grades, RMS ground grade, configured limits and per-case status. It samples level bounds and full deck widths; it is not an analytic proof or phone performance/readability test. See [the double-height experiment](../docs/experiments/double-terrain-height.md).


## Terrain and bank measurements — 9 November 2026

`node scripts/measure-terrain.mjs --levels 6-100 --seeds 200-203 --spacing 2` measures deterministic support geometry. Omit `--seeds` for campaign seeds. JSON reports relief, ordinary-pasture and localized-bank grades separately, full-width bridge support grades, elevated-crossing count and maximum setback; exits nonzero for sampled limit violations. Uses configured9m relief,30degree pasture/deck and80degree compact-face limits. `compactBankRegion` identifies the actual analytic compact blend footprint. Read-only, no publication. Finite sampling is neither an analytic proof nor rendered/device evidence. This extends the existing repeated terrain measurement workflow rather than creating task-specific scripts.

## Delivery and formatting - 10 November 2026

The standalone tracker, its npm scripts, `scripts/close-tracker-items.py` and its workflows were retired in FLOCK-40 (8 December 2026); only the game remains.

`npm run format` writes JavaScript with pinned Prettier; `npm run format:check` checks the source, tests and scripts. It excludes generated HTML/assets and build outputs. `scripts/format.mjs` and `scripts/test-suite.mjs` enumerate files portably rather than depending on shell globs.

`npm test` runs every test file; neither it nor the format script takes a scope argument. `npm run build:checked:dev_performance` checks formatting, docs, game regressions and both game artifact modes, leaving readable QA output in `dist/`. It needs Node 22+ and locked npm dependencies; no publication occurs.

Deploy Flock supports non-main `dev_performance` at `/dev_performance/` under the explicit task authorization; normal dev and main-only production routing remain. The shared planner/publisher serializes Pages publication, preserves unrelated/old files (including the published `tracker/` page), rejects concurrent parents and verifies native Pages plus emitted file hashes.

## Source-system layout checks - 10 November 2026

Use `node --test tests/source-layout.test.js` to check all relative static/dynamic imports, re-exports, import.meta.url assets, CSS dependencies and the HTML app entry. The checks recurse through system folders without maintaining a second module list. Existing measurement/icon tools now import the relocated world/rendering modules; commands and outputs are unchanged.

## Frame-time baseline — 19 December 2026

Requires Node 22+ (repository minimum 22.12), installed Chrome and installed repository dependencies. Use a development/QA build: `npm run build:dev` then `npm run preview`, or `npm run dev`. Capture with:

```sh
node scripts/frame-baseline.mjs --url http://localhost:4173 --levels 1,24,38 --seconds 20
```

Without `--url`, the script starts local Vite in development mode and closes it afterward. `--chrome PATH` overrides Chrome discovery in the usual Windows, Mac or Linux installation locations. `--out FILE` selects a JSON file outside the repository; by default it is timestamped in the OS temp directory. `--help` lists inputs. No packages are installed.

Defaults are public levels 1, 24 (storm) and 38. Level 38 has the largest play area (79,503.28 square world units): compare the polygon areas of `createLevel(i).boundary` for indexes 0–99 with default seeds. Bounding boxes alone overcount the later angular meadows.

Each level reloads the page, waits until the loading overlay has removed itself (it swallows every click while it reveals the game, including on the QA toggle), enters the isolated QA session, jumps and resumes, warms up for 3 seconds, then records for 20 seconds. The viewport is 1440 × 900 at device scale 1. The normal following camera tracks repeating right, down, left, up key holds of 2 seconds each. Keep Chrome foreground and avoid other workload. Compare captures with the same duration, viewport, machine, browser and settings. CDP event delivery and variable simulation steps can introduce timing variation; this is a repeatable workload, not a deterministic simulation replay.

The JSON contains capture settings, renderer strings, hardware validity and rolling summaries. The stdout Markdown table reports mean/p95 CPU splits, draw calls, triangles and GPU time (`n/a` if unsupported). The capture sizes the profile's window to its duration (`seconds * 400` frames, recorded as `windowSize` in the JSON), so the summaries cover the whole capture; only the interactive overlay keeps a rolling 600-frame window. GPU samples arrive asynchronously and their count can be smaller than the CPU frame count. CPU total covers the measured simulation/controller span plus scene update and render submission, excluding later HUD, map, audio work and browser scheduling.

Side effects: launches and closes a dedicated Chrome instance and, without `--url`, local Vite. Chrome writes an isolated temporary browser profile which is removed afterward; the only retained output file is `--out`. No campaign progress is written and nothing is published. The script does not create the output parent directory.

Windows Chrome is the baseline target; Mac/Linux discovery is provided but unverified. Android and iOS remain pending. Headless or software GPU numbers are invalid: SwiftShader/llvmpipe renderer strings produce a loud warning and `validHardware: false`. Never use those numbers as hardware evidence. Real Windows Chrome baseline numbers for levels 1, 24 and 38 must be recorded on FLOCK-99 by the coordinator; this tool alone supplies no device evidence.

### Renderer probe after the WebGPU flip — 21 December 2026

Since FLOCK-105 the game canvas holds a WebGPU context wherever the browser has WebGPU, so the probe no longer assumes WebGL 2. The `renderer` string is now `<backend>: <GPU>`, where the backend is the QA **Renderer** readout. On the WebGL 2 backend the GPU name comes from `WEBGL_debug_renderer_info` as before; on WebGPU it comes from a high-performance adapter's `info` (vendor, architecture, device, description), which can be less specific than the WebGL string. SwiftShader, llvmpipe and fallback adapters still mark the capture invalid. To measure the WebGL 2 backend, add `?forceWebGL=1` to `--url` (development builds only). Compare captures only with the same backend, machine and settings.

## Icon bounds check — 21 December 2026

`node scripts/icon-bounds-check.mjs` renders every icon from `src/ui/icons.js` at 240 px in Chrome, takes `getBBox()` of its artwork and adds the half stroke (1 unit) on each side. Anything that then leaves the 24-unit viewBox would be clipped, which is what happened to the outer sound wave of `bark` before FLOCK-69. Requires installed Chrome and dependencies; it reuses `scripts/lib/chrome-session.mjs`. The pass/fail rule (`overflows`) is unit-tested in `tests/icon-bounds-check.test.js`; the Chrome measurement is not part of `npm test`, so run it after drawing or changing an icon. Limits: it checks the clip only, not whether the icon reads well; look at the sheet too.

## UI viewport check — 21 December 2026

Checks the landscape layout requirements in [REQUIREMENTS](../docs/REQUIREMENTS.md#landscape-phone-viewports-and-no-vertical-scrolling--21-december-2026): every main screen must fit the supported phone, tablet and desktop viewports without vertical scrolling. Requires Node 22+, installed Chrome (observed working on 159; a Chrome without safe-area emulation is reported, see Limits) and installed dependencies; no packages are added.

```sh
node scripts/ui-viewport-check.mjs                      # every screen at every viewport
node scripts/ui-viewport-check.mjs --list               # the matrix and what is skipped, and why
node scripts/ui-viewport-check.mjs --screens kennel,results --viewports phone-568x320,notch-844x390 --out ~/shots
```

- **Inputs.** `--screens` (comma list of `landing, kennel, meadows, party, hud, controls, pause, results`), `--viewports` (names from `--list`), `--url` (a development or QA server; the results screen needs the QA panel, so a release build cannot be used), `--chrome PATH`, `--out DIR` (a folder outside the repository; default a timestamped folder in the OS temp directory) and `--help`. Unknown names and options are refused with the valid names.
- **Matrix.** 12 viewports: 568 × 320 @2, 667 × 375 @2, 740 × 360 @3, 844 × 390 @3, 844 × 340 @3 (browser bars showing), 915 × 412 @2.625, 960 × 412 @3.5 (21:9), three with simulated safe-area insets (iPhone-style notch 47 px left and right, a larger notch phone, a one-sided Android cutout), a 1024 × 768 tablet and a 1440 × 900 desktop. Phones and the tablet use CDP mobile device-metric and touch emulation in landscape. Edit `VIEWPORTS` in `scripts/lib/layout-rules.mjs` to change the matrix for every run.
- **How it works.** One page load. The tool reaches each screen once through the real UI, then resizes through the matrix and captures each size, so everything takes about a minute. The `hud` screen is the first tip cue of meadow 1 (cues time out after about 10 s of play, so later viewports may show the next cue) and `controls` is the controls card that Help opens. The results screen has no button: it opens the QA panel, always jumps to QA 0 for a fresh tutorial meadow, moves that meadow's animals into the pen from the exported scenario and walks Pip there with the arrow key. Nothing in `src/` is touched. The QA export is a file download, so the tool sends `Browser.setDownloadBehavior` with `deny` first and nothing is written to the Downloads folder (checked with a real run). Chrome uses a temporary profile, so saved progress is never read or changed (the QA session also keeps its own in-memory profile).
- **Outputs.** `<out>/<screen>-<viewport>.png` screenshots at CSS-pixel size, `<out>/report.json` with every finding, and a report on stdout: a count per rule and screen, then one entry per screen, rule and element, naming the viewports. Exit code 0: no findings; 1: findings; 2: the tool could not run (Chrome missing, a screen could not be reached, a bad argument).
- **Rules** (`analyzeLayout`): `offscreen` and `clipped` for controls and text outside the screen or cut off by a clipping ancestor; `safe-area` for controls and text that reach into the notch or cutout insets (the page reads `env(safe-area-inset-*)`, so it needs the inset emulation described under Limits); `overlap` between controls and text that do not nest; `touch-target` under 44 px; `small-text` under 12 px; `vertical-overflow` for every visible element whose content is taller than its box (scrollable or cut off) and for the page itself. Horizontal strips (`overflow-x: auto`) may scroll sideways, content scrolled out of a scroller is reported once on the scroller, and sticky bars may float over scrolled content. Hidden, `inert` and `aria-hidden` elements, elements behind an open modal and the allow-list printed by `--list` (canvas, loading overlay, rotate prompt, modal scrim, QA overlay) are skipped; each allow-list entry carries its reason in `IGNORED`.
- **Tests.** `node --test tests/ui-viewport-check.test.js` drives the rules with synthetic facts and the in-page collector through a substitute layout engine, with deliberate failures for each rule.
- **Shared code.** Chrome discovery, local Vite, the DevTools client and cleanup live in `scripts/lib/chrome-session.mjs`, shared with `frame-baseline.mjs`.
- **Limits.** Emulation does not replace a real phone: real notch geometry, browser-bar behaviour, text rendering, touch feel and frame rate stay pending. Safe-area insets use `Emulation.setSafeAreaInsetsOverride`; where Chrome lacks it the report says so and the notch runs only change size. The tool is headful and uses the machine's GPU like `frame-baseline.mjs`; the game needs WebGPU or WebGL 2. It finds layout faults, not design quality: read the screenshots too. Findings in existing screens are fixed by the stories that own those screens, not here.

## Outer landscape comparison - 22 December 2026

`node scripts/measure-outer-landscape.mjs --base HEAD --levels 1,20,50,100` requires Node 22+, locked dependencies and shell git. It compares all 100 campaign descriptors (excluding the removed decorative field) and 12,100 physical support pairs against the given git ref, then reports median warm mesh construction times over three fresh levels, triangles and independently seeded outer placement times. JSON lines go to stdout; assertions fail on changed physical output. It reads previous modules through data URLs, creates no temporary source files and has no network, publishing or git configuration effects. The baseline uses its original 90 m apron and 2.4 m exterior spacing. Run without competing CPU work. Flat baseline ground was only two triangles; its percentage is not a useful budget for the new mesh. Timing excludes GPU uploads, model construction, shadow bakes and real-device frame time.

## Pip and Buddy models — 25 December 2026

FLOCK-159. `scripts/build-collie-models.py` runs in Blender and makes both versions of each dog from one sculpt. The modules in `scripts/blender/` can be reused for another character; [Making a character model](../docs/agents/model-creation.md) has the workflow around them.

| Module | What it does |
|---|---|
| `sdf.py` | Signed-distance shapes (ellipsoids, tubes, smooth unions, carving, dents), meshing, projection and ray casting in NumPy |
| `dog_rig.py` | The dog skeleton from a sculpt's own joints, the runtime standing pose, skin weights fitted to the folded leg poses, and un-posing the sculpt to the bind pose |
| `dog_bake.py` | Splits UV islands that fold over themselves and rasterizes the atlas; tangent normals, contact shade, edge padding and palette PNGs |
| `collies.py` | Pip and Buddy: their shapes in turnaround-sheet pixels, bone regions and paint |
| `crew.py` | Spreads the slow sculpt evaluation over helper processes |

- **Order.** Sculpt, reduce to the triangle count, unwrap, skin, bake, un-pose, save the `.blend`, export. A default run takes several minutes per dog and most of the processor. `--step` is the meshing grid in metres; a coarser one such as `0.007` is quicker for trials.
- **Don't edit `collies.py` while a build runs.** The helpers load it separately and would paint a different sculpt from the one that was meshed.
- **Checks.** Run `npm run assets:check` and `node --test tests/collie-models.test.js`, then photograph the result:

  ```sh
  node scripts/dog-turnaround.mjs --out ../dog-pictures
  node scripts/dog-turnaround.mjs --out ../dog-pictures --views isometric --poses gallop,sit,lie,bow,scratch,roll,bark
  ```

- **Limits.** The photographs use the game's renderer, materials and pose code with the kennel's lights on this computer's GPU. They don't show phone colour or frame rate.

## Non-dog exports and reference dimensions — 26 December 2026

Use Blender 5.2 and its bundled Python/NumPy from the repository root:

```sh
blender --background source.blend --python-exit-code 1 \
  --python scripts/export-gltf.py -- output/gameplay.glb \
  --bake-textures output/textures --texture-size 512 --no-animations
node scripts/measure-livestock.mjs
npm run assets:check
```

The exporter reads the visible/renderable active-scene meshes and uses `scripts/blender/material_bake.py` (separate from the dog SDF baker). It bakes base color, normal and roughness PNGs, and embeds maps in the GLB. `--texture-size 1024` controls bake resolution. Optional `--preview output/preview.glb --gameplay-ratio 0.5 --gameplay-texture-size 512` (with `--texture-size 1024`) exports full detail then decimates gameplay from the same source. Without preview, only gameplay is written at source detail. Output directories are created; existing outputs are overwritten. The `.blend` is never saved. Use a temporary output directory to verify without replacing art. See [source layout and shader limitations](../docs/ASSETS.md#non-dog-blender-pipeline--26-december-2026).

`measure-livestock.mjs` needs Node 22.12+ and installed repository dependencies. It reads the runtime livestock recipe and writes `art/reference-dimensions.json` (metres, height Y and length Z, neutral pose including species scale, 10% tolerance). It exports `measureRig` for tiny-rig verification. Review regenerated measurements before replacing the baseline. Catalog assets opt into the check with `reference`; assets without it are unaffected. No rendering or Blender is needed for the reference measurement or check.

## Current model references — 26 December 2026

Prerequisites: Node 22+, locked dependencies installed (`npm ci`), and Blender 5.2.
Run from the repository root:

```powershell
node scripts/capture-current-models.mjs --blender "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe"
```

Alternatively set `BLENDER` to the executable path and omit `--blender`. No executable path is built into the tool. No npm packages are added.

Outputs: `art/references/current/<id>.png` (900 × 340 contact images with front (+Z), side (+X), three-quarter, and a true 1 m mark) and `measurements.json` (world-space vertex bounds: height Y, length Z, width X, metres). All views are orthographic and use the same plain background. Each sheet fits its model independently; use the metre mark when comparing sheets. The tool rejects PNGs at or above 300,000 bytes and checks sheep/cow height and length against `art/reference-dimensions.json` within 0.00001 m. Catalog dogs include gameplay and preview exports, both at their gameplay placement scale; procedural livestock already include their recipe scale. Measurements use the exact triangles handed to Blender, including neutral skinning and all nested transforms.

The [inventory](current-model-inventory.md) lists code sources, variable-size representatives and exclusions. Each measurement also records its source and assumptions. A model family with continuous level-dependent dimensions uses a documented representative rather than every possible placement. No animation or level terrain pose is applied.

Side effects: validates and bakes catalog exports in memory; starts background Blender; creates temporary geometry files under the OS temporary directory and removes them on completion/failure; creates/overwrites the reference PNGs and JSON. Existing unrelated files are retained. Nothing is published, and no source assets are modified. Failed runs can leave some replaced PNGs; measurements are written only after all renders succeed.

Limits: procedural canvas textures are replaced by material base colour in Node; vertex colours and embedded catalog albedo images/UVs are retained. Catalog normal, roughness and emissive maps are omitted. Blender lighting approximates the game's materials but does not execute Three.js shader patches, wind, animation, cutaways, shadows or emissive effects. These references establish neutral geometry comparisons, not observed game appearance or device performance. The inventory adapter must be updated when builders or placement rules change. Run `node --test tests/current-model-references.test.js` to test the measurement/export boundary without Blender.

## Authored model budgets — 26 December 2026

`npm run assets:check` now prints per-export geometry, PNG/JPEG texture, material, draw and GPU estimates plus whole-set totals. Requires Node 22.12+ and locked dependencies; reads art/catalog.json, exports and procedural sources; writes nothing. Families without exports are inert. Both Vite builds enforce the same caps. See [asset budgets](../docs/ASSETS.md#asset-budgets--26-december-2026) for accounting and limits.

After a fresh matching build, `npm run assets:check -- --transfer release` or `--transfer development` also reads dist and reports the gzip size of HTML/CSS/JS/GLB against the recipe baseline. Includes deferred downloads; excludes fonts/audio/images/manifests. It never fails on size (the 20% ceiling was waived on 26 December 2026); a mismatch between the requested mode and dist still fails.

`node scripts/measure-asset-instances.mjs` requires Node 22.12+ and locked dependencies. It reads all 100 default-seeded campaign levels and real placement functions, prints per-family maxima with public level numbers and procedural tree triangle counts, and writes nothing. It exports `maxima` and `measuredInstanceCounts` (including the three-dog runtime allowance) for catalog regression tests; importing it measures without printing. Scenery assemblies and vegetation clumps use labelled upper bounds where the renderer rejects candidates using local random streams. No device, network or publishing effects; custom seeds and future replacement units need separate measurement. See [placement accounting](../docs/ASSETS.md#placement-measurements-and-triangle-ceiling).

The exporter downsamples shared baked images once after the preview is written; gameplay PNGs go under `textures/gameplay/`, leaving the preview maps intact. `--gameplay-texture-size` requires baking and preview, and a positive size no greater than the bake size. Run `node --test tests/asset-pipeline.test.js` (Python 3 on PATH for the exporter image-boundary test); this checks resizing and file preservation without Blender or GPU rendering. Transfer checks expect `production` for release and `qa` for development.

## Machine-wide Chrome slots (FLOCK-212)

All agent browser starts use `launchChrome` in `scripts/lib/chrome-session.mjs`; call `closeChrome` in cleanup. Requires Node 22.12+ and installed Chrome for actual launches. No new dependency. The helper claims exclusive PID records under `os.tmpdir()/flock-chrome-slots`, shared by worktrees and processes, before spawning. `FLOCK_MAX_CHROME` accepts a positive integer (default 1; invalid values fall back to 1); agents need human approval to raise it. It polls every 100 ms for up to 15 minutes, then reports holder PIDs and the limit. Browser exit, close and failed launches release the slot. Dead owners are reclaimed only when their browser PID is also dead; incomplete records get a five-second grace period. PID reuse can conservatively keep a slot occupied. Different OS temp directories do not share slots. Tests use temporary directories and injected liveness/clock boundaries: `node --test tests/chrome-slots.test.js`. No publishing effects.
