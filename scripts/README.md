# Reusable Flock workflows and tools

Run commands from the repository root with Node.js 22+ and locked dependencies installed with `npm ci`. Consult this catalog before creating another script. The root [repeatable-work rule](../AGENTS.md#save-repeatable-workflows-and-tools--6-november-2026) requires saving a workflow and tools on the fourth occurrence of a task. Record observed repetition in the tracker rather than inventing counts.

## Existing tools retained after the workflow audit

| Task | Entry point | Inputs and outputs | Side effects and verification |
|---|---|---|---|
| Checked build | `npm run build:checked:dev` or `npm run build:checked:production` | Target selects final artifact mode | Runs docs checks, all tests, release build/guard and (for dev) QA build/guard; replaces `dist/`. No publication |
| 3D asset validation | `npm run assets:check` | glTF exports, asset catalogs and procedural data | Validates provenance, resource dependencies, named mesh and animation bindings, and budgets. Both Vite builds emit runtime GLBs and manifests. See the [asset runbook](../docs/ASSETS.md). |
| Starter dog sculptures | `python scripts/generate-dog-models.py [DOG ...] [--variant gameplay\|preview]` | Python 3.12 with NumPy, SciPy, Pillow, scikit-image 0.26.0, xatlas 0.0.11 and fast-simplification 0.2.0 | Rewrites the selected starter GLBs in `art/models/actors/dogs/`. Omit IDs for all ten. Use the normal Blender export for artist replacements. Run `npm run assets:check` after regeneration. |
| Blender export | `blender --background asset.blend --python-exit-code 1 --python scripts/export-gltf.py -- path/to/asset.gltf` | Active Blender scene | Writes glTF Separate plus sidecars. Supply a `.glb` path and `--no-animations` for dog replacement GLBs. See the [asset runbook](../docs/ASSETS.md). |
| Documentation check | `npm run docs:check` | Markdown pages listed in `scripts/docs/pages.mjs` | Read-only: local links and anchors, Mermaid syntax, tracker lifecycle, and well-formed Confluence conversion of every page |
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


## Archive accepted tracker work

Repeated terrain, water, UI, joystick and tooling closures establish more than three tracker archival occurrences. Use `python3 scripts/close-tracker-items.py F-ID ... --date "6 November 2026" --reason "Explicit acceptance and evidence"` from the repository root for a dry-run; add `--apply` to write ISSUES.md and ISSUES_CLOSED.md together. It moves complete overview rows and detail sections, strikes archived titles/cells, records closure, and rejects missing or already archived IDs. Review linked/shared execution history separately, regenerate docs and run `npm run docs:check`. The tool does not commit, merge, deploy or infer user acceptance; supply only explicitly accepted IDs. Python 3 is required.


## Terrain measurements

Terrain tuning has required height/grade scans in more than three sessions, so `measure-terrain.mjs` is the reusable entry point. Prerequisites: Node.js 22+ and `npm ci` from the repository root. It performs local source-level measurements, writes JSON to stdout and exits nonzero on a sampled range or grade breach. It has no network or publishing side effects.

```sh
node scripts/measure-terrain.mjs --levels 6,20,50,100 --spacing 1
node scripts/measure-terrain.mjs --levels 6-100 --seeds 200-211 --spacing 4 > terrain-measurements.json
```

`--levels` accepts public level numbers/ranges; `--seeds campaign` uses normal campaign seeds or supply integer seeds/ranges. `--spacing` sets the positive bounds-grid step in metres. JSON reports sampled range, maximum ground/deck grades, RMS ground grade, configured limits and per-case status. It samples level bounds and full deck widths; it is not an analytic proof or phone performance/readability test. See [the double-height experiment](../docs/experiments/double-terrain-height.md).


## Terrain and bank measurements — 9 November 2026

`node scripts/measure-terrain.mjs --levels 6-100 --seeds 200-203 --spacing 2` measures deterministic support geometry. Omit `--seeds` for campaign seeds. JSON reports relief, ordinary-pasture and localized-bank grades separately, full-width bridge support grades, elevated-crossing count and maximum setback; exits nonzero for sampled limit violations. Uses configured9m relief,30degree pasture/deck and80degree compact-face limits. `compactBankRegion` identifies the actual analytic compact blend footprint. Read-only, no publication. Finite sampling is neither an analytic proof nor rendered/device evidence. This extends the existing repeated terrain measurement workflow rather than creating task-specific scripts.

## Independent game/tracker delivery and formatting - 10 November 2026

`npm run format` writes JavaScript with pinned Prettier; `npm run format:check -- game` or `-- tracker` checks the scoped source/tests and shared scripts. The default checks all JavaScript. It excludes generated HTML/assets and build outputs. `scripts/format.mjs` and `scripts/test-suite.mjs` enumerate files portably rather than depending on shell globs.

`npm run test:game` excludes tracker tests; `npm run test:tracker` selects them; `npm test` runs both. `npm run build:checked:dev_performance` checks formatting, docs, game regressions and both game artifact modes, leaving readable QA output in `dist/`. `npm run build:checked:tracker` checks tracker formatting/tests and builds only the tracker in `dist-tracker/`. The tracker build has no Three.js/game imports. Both need Node 22+ and locked npm dependencies; no publication occurs.

Deploy Flock supports non-main `dev_performance` at `/dev_performance/` under the explicit task authorization; normal dev and main-only production routing remain. Deploy Tracker separately requires main, target tracker, `deploy-tracker` confirmation and the publication token. It publishes only `tracker/`. Both reuse the shared planner/publisher, serialize Pages publication, preserve unrelated/old files, reject concurrent parents and verify native Pages plus emitted file hashes. Authorizing one application does not authorize the other.

## Source-system layout checks - 10 November 2026

Use `node --test tests/source-layout.test.js` to check all relative static/dynamic imports, re-exports, import.meta.url assets, CSS dependencies and the HTML app entry. The checks recurse through system folders without maintaining a second module list. Existing measurement/icon tools now import the relocated world/rendering modules; commands and outputs are unchanged.
