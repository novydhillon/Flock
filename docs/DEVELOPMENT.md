# Development, QA and release context

## Status bar smoke check - 27 December 2026

FLOCK-216: pending real iPhone observation. Remove the home-screen icon and add it again. Upright and turned, the meadow reaches the screen edge behind the clock and battery, no cream strip shows, every control clears the notch, and no gap or cream strip appears at the bottom edge, on the launch screen or in play.

## Documentation on Confluence — 7 December 2026

FLOCK-57. The generated HTML site (`docs/html/`, `npm run docs:build`) is retired. The Markdown in `docs/` and the root README stays the source; readable copies are published under the _Flock documentation_ page in the [Confluence Flock space](https://novyd.atlassian.net/wiki/spaces/Flock).

- `npm run docs:check` checks the Markdown: local links and heading anchors, Mermaid syntax, and that every page converts to well-formed Confluence storage format.
- `npm run docs:publish` creates or updates one Confluence page per Markdown file listed in `scripts/docs/pages.mjs`, skipping pages whose content hasn't changed. It needs `CONFLUENCE_BASE_URL`, `CONFLUENCE_EMAIL` and `CONFLUENCE_API_TOKEN` (an Atlassian API token) in the environment; `npm run docs:publish -- --dry-run` writes the converted pages to `dist/confluence/` without publishing. Publish from an up-to-date `dev` checkout after a docs change merges.
- Confluence shows Mermaid diagrams as source code blocks. `#anchor` links become Confluence heading anchors; an anchor whose heading text repeats on the page lands on the first match. Edits made in Confluence are overwritten by the next publish.
- A real publish refuses unless the checkout is clean and on the `--ref` branch (default `dev`), so unmerged text never reaches Confluence; `--force` overrides this for a deliberate one-off.

## Dirt and rock cliff device check — 23 December 2026

FLOCK-147. These checks supersede FLOCK-146's crisp dirt lip and unchanged rock-face appearance below. Pending until observed on a phone in WebGPU and WebGL 2 (development URL with `?forceWebGL=1` for WebGL 2). Headless geometry and material checks do not establish appearance, touch feel or phone frame rate.

1. Inspect public levels 1, 7, 21, 26, 28, 33, 44, 48, 54, 63, 77, 98 and 99 from the game camera. On dirt faces, follow a faint layer across slopes and turns: it stays close to horizontal world elevation, especially on level 7, rather than rising with the hill or following the foot or lip.
2. Check dirt hills from several camera positions. The body extends broadly behind the face with a flat or slightly rounded top, grass rolls softly over the lip, and the foot stays darker. No sharp dirt ridge, exposed rocks, folds, flaps, gaps or saw teeth should appear.
3. Inspect rock cliffs: the face itself reads as grey stone, with cracks, fractured blocks and some vertical jointing beneath a sharp top edge. Loose rocks remain secondary rather than covering the wall as a pile.
4. Check trees and bushes stay off faces, the fence verge stays clear, and the field interior is unchanged. Repeat across level switches in both backends, watching for shader errors or missing material attributes.
5. Compare level-load time and phone frame rate, especially levels 7 and 54, and record the backend, device and source version. Source triangle counts before and after bound geometry growth but do not establish device performance.

## Dirt cliff wall shading device check — 22 December 2026

FLOCK-146. Pending until observed on a phone: inspect dirt cliffs on public levels 1 and 7 from the game camera in WebGPU and WebGL 2 (`?forceWebGL=1`). Check the crisp top lip, subtle under-lip shadow, dark foot, medium-dark brown with faint layers, and smooth tapered ends with no dark band extending onto the grass. Compare rock cliffs and plain exterior against FLOCK-67: their backing, layers, grass rims and colour must be unchanged. Check level-load time and phone frame rate in both backends. Headless graph and geometry tests do not establish appearance or device performance.

## Dirt cliffs in the ground device check — 22 December 2026

FLOCK-144. On a phone, look at the dirt cliffs of levels 1, 7, 21 and 54. Each face belongs to the hill, with no gap, flap or saw teeth, in medium-dark brown with faint layers and no rocks in it. No tree outside the field stands on a steep hill. Frame rate and loading time are unchanged. Pending until observed on a device.

## Soft static shadows device check — 22 December 2026

FLOCK-143. On a phone, play meadows 38 and 100. The shadows of trees, fences and barns have soft, even edges with no squares or steps, stay still while the camera moves, and stay joined to the foot of each object. Frame rate is unchanged. Pending until observed on a device.

## Agent process, Jira and git — 7 December 2026

This section supersedes the GitHub-connector-only rule (18 October 2026), the Markdown tracker workflow, the connector-only gh-pages fallback and the `QUALITY.md`/`REVIEW.md` review records described further down. Proposed in [ADR 0002](adr/0002-jira-tracking-and-agent-process.md).

- Active work is in Jira project **FLOCK**, grouped into epics. `ISSUES.md`, `ISSUES_CLOSED.md`, `QUALITY.md` and `REVIEW.md` are frozen history; migrated items carry `legacy-<ID>` labels.
- Agents use shell `git` and `gh`, worktrees under `.worktrees/`, and the issue → epic → `dev` → `main` branch flow in the root `AGENTS.md`.
- The coordinator process, sub-agent roles, review tiers and Definition of Done are in `docs/agents/coordinator.md`; the sub-agents are `.claude/agents/worker.md`, `reviewer.md` and `bookkeeper.md`, replacing `flock-blind-critic`. Review rounds are logged as PR comments with a `SIGN-OFF` verdict instead of a score out of 10.
- Deploy only through the Deploy Flock workflow (`gh workflow run deploy-pages.yml`); workflow details are in `docs/ci.md`.
- `CLAUDE.md` and `GEMINI.md` are now one-line `@AGENTS.md` import stubs instead of symlinks, so Windows checkouts without `core.symlinks` load the rules.

## Hilly meadow transition smoke check — 22 December 2026

FLOCK-141. Pending until observed on an iPhone (WebGPU) and an Android phone.

1. Launch the app, wait for the landing screen, enter Meadow 6 (rolling terrain), then go Home repeatedly (at least 4 returns, hitting both hilly and flat landing meadows) and enter Meadow 38.
2. Confirm returning Home to a hilly landing meadow and entering Meadow 6 / Meadow 38 feel markedly snappier than before, with no visible stall or missing static shadows after rapid level switches.
3. Inspect roads, riverbanks, bridges, pools and ground shading on Meadow 6 and Meadow 38 for seams, z-fighting, or shadow popping; output geometry is unchanged.

## Light-and-airy UI tokens smoke check — 21 December 2026

FLOCK-68. Pending until observed on a landscape phone (and one desktop browser). Headless checks cannot show the look, the blur or the hairline weight.

1. Open the landing page, meadow selector, kennel, party picker, the HUD during play and the pause menu. Surfaces should be frosted warm cream over the meadow with soft sage borders, not opaque slabs or a dark backdrop. The 3D meadow stays the visual focus.
2. Read every label, including the small ones (the Play badge, upgrade captions, kennel stat tips, the `0/5` counter and countdown) in direct sun or at high brightness. Nothing should look faint or washed out.
3. Tab through (or use a keyboard on a tablet) the landing, a modal and the kennel. Every button shows the same two-tone ring (honey inside, dark green outside); the ring is not clipped inside the kennel catalog, the coat row or the party dog row.
4. Check on phones of different shapes and densities (for example 568 x 320, 740 x 360, 844 x 390 and 915 x 412, at device pixel ratios 2, 2.625, 3 and 3.5): borders stay hairline-thin, the blur does not shimmer or cost frames, and no text is clipped or overlapped.
5. Panels that scroll vertically today (meadow selector, kennel, party picker and pause menu on every landscape phone viewport) must be no taller than before; the screen stories remove that scrolling.

## Dog asset smoke check — 5 December 2026

Start with Buddy, then select Pip and late catalog dogs from the kennel. Turn through different headings and wait through standing, play bow, lying down and scratching. Inspect the tail silhouette, iris, fur and paw undersides at head-height framing. Check a saved nondefault adoption coat, rapid selections, reduced motion and closing during a pending preview. Start a meadow with a late-catalog lead and two different helpers, then bark, turn at a gallop, release to idle and replay. Compare startup, frame pacing and resource use to the accepted build on iOS and Android in landscape. The browser can verify asset requests and renders. Native-device comparison and approval remain pending.

## Landscape orientation smoke check — 4 December 2026

For F-UI-019, cold-launch in portrait in Safari, an iOS Home Screen install and Chrome on Android. The splash appears first. When loading completes in portrait, the rotate graphic appears before any game UI. Rotate during loading and confirm the splash stays visible until ready. A loading error should keep its retry controls visible. Rotate in either direction, then check that the landing actions, map, tips, joystick, bark, pause, crew selector and kennel fit within the phone's safe areas. Rotate mid-drag and during the final roundup. Verify that held input releases, the timer stays fixed while in portrait and rotation restores the same meadow. Repeat from a menu and check that it stays open. Compare dog, sheep and cow size to the previous portrait build on the same device and browser. Native orientation, appearance and touch checks are pending.

For camera follow, compare Buddy and Pip at baseline and upgraded speed. Run in each direction, reverse while running, coast down to walking, then stop. Check flat ground, hills and a bridge deck. At rest the dog's body should return to center. At both compact and full landscape sizes, verify the idle joystick rests at the bottom-left, clears the Dev gear and safe-area insets, floats to the first movement touch, and returns to its dock on release or cancellation. The minimap and tip sit above the bark control and clear the center. Physical phone validation remains pending.

## 3D asset validation — 4 December 2026

Run `npm run assets:check` to validate and bake the DCC exports in memory. Both game builds produce content-hashed GLBs and a model manifest. The Blender export script uses the active asset scene. Follow the [asset swap and device comparison runbook](ASSETS.md) for preview, rollback and cutover.

## Kennel exit animation smoke check — 29 November 2026

On a phone, open the kennel in portrait and landscape. Select another portrait during the play bow, sit, lie down and scratch. Check that the outgoing dog straightens in place before turning and running to the right. Tap several portraits during the transition to check that the last selected dog enters from the left. Enable reduced motion and check that selections swap directly to a standing dog. Phone observation is pending.

## Buddy starter follow-up smoke check — 28 November 2026

On a phone, check Buddy starts with two speed paws and feels faster, unlock all kennel dogs and verify each appears once, scroll the full crew roster while keeping the start button reachable, and open QA without the meadow dropdown opening. Repeat in portrait and landscape. Device testing pending.

## Kennel management smoke check — 27 November 2026

Check that the kennel preview follows the selected dog, owned copy and adoption coat. In the meadow picker, swap two dogs, buy an eligible partner position and clear a partner while watching the 3D crew update. Change kennel selections rapidly and close and reopen both screens. With reduced motion enabled, the previews show standing dogs.

On a phone in portrait and landscape, open the kennel from pause and from results. Check the horizontal roster, full-color named portraits and lock badges. Select a locked offer and check its bone price at the lower-right of the dog preview. Compare the brown base, gray remaining and green purchased paws across dogs, including one with five upgrade steps. Confirm that the preview, four meters and Back remain reachable. Buy an upgrade and check that the next paw turns green, gated prices appear grey and the price disappears at full training. Check head-height framing in both previews and return to the originating screen. At meadow entry, check assigning an owned dog, clearing a CPU partner, cancelling a purchase, and confirming the team. At meadow 20 buy the second slot once and verify the opening and bone balance survive reload. In a QA session, choose Unlock all kennel dogs and confirm that the entire roster appears once each in the test kennel. Use an earlier replay to confirm previously opened slots remain visible in the kennel. Device observation is pending.

## Half-resolution rendering smoke check — 25 November 2026

On a phone, open a meadow and compare the canvas drawing buffer against the viewport CSS dimensions multiplied by the device pixel ratio. The buffer should be half that size per dimension in portrait and landscape. Check that the canvas fills the viewport and HUD placement and shadow appearance remain consistent. Physical device check pending.

## F-DOG-001 — 25 November 2026

Check both dogs at normal camera zoom on flat ground, a slope and a bridge. Compare a slow circle with a sprint turn, release the stick, wait through the idle poses, then resume movement mid-pose. Check bark, pause/resume and Buddy pursuit in portrait and landscape.

## Source folder migration - 10 November 2026

F-ARCH-002 is based on the accepted performance branch, not main. Entry: `src/app/bootstrap.js`; controller: `src/app/main.js`; QA lazy entry: `src/qa/qa.js`. Use the current architecture folder map when locating modules. Tests remain under `tests/` to preserve existing runner commands; all source imports, measurement/icon tools, file-reading fixtures and documentation source links follow their modules. `tests/source-layout.test.js` validates recursive module/asset resolution, HTML startup and absence of loose root JavaScript.

Validate with `npm run build:checked:dev` and the release artifact guard. A one-time migration comparison normalizes only module specifiers and AST locations, verifying executable module structure and exact stylesheet bytes against the parent snapshot. It does not establish GPU/pixel or phone FPS results. No deployment is part of this source organization request.

## Independent delivery and performance staging - 10 November 2026

F-PERF-002 adds `npm run test:game` and `npm run build:checked:dev_performance`. `npm test` remains the aggregate suite. Game artifacts use `dist/`. The tracker scripts, `dist-tracker/` output and the Tracker CI and Deploy Tracker workflows were removed in FLOCK-40. Shared publication tools retain parent checks, protected destinations, byte hashes and old assets.

Use `npm run format` before committing JavaScript; `npm run format:check` verifies it. Checked builds apply the game scope. Prettier 3.6.2 is pinned; the precise Node floor is 22.12.0, matching Vite. Generated documentation assets remain owned by their generator. Vite QA/Dev output is readable; release output stays minified and QA-free.

Superseded 9 December 2026 (FLOCK-62): `npm run test:game` and the `game|all` scope arguments of `scripts/test-suite.mjs` and `scripts/format.mjs` are gone; `npm test` and `npm run format:check` always cover everything. Deployment targets no longer carry an `application` field, and every target needs a build mode, so `scripts/publish-pages.cjs` always runs the QA-exclusion check.

Novy explicitly requested `/dev_performance/` for this task. Deploy Flock now supports this named non-main target in addition to normal dev; it uses QA builds and cannot write the production root. Other feature work continues to use `/dev/`. This is a scoped user-authorized exception, not production permission.

Playtest public levels 1/6/20/50/100 in portrait and landscape: Pip/Buddy glow, rain across weather tiers, pause/resume, camera travel, level replacement, crossings and saved progress. Compare the same meadow/weather on a phone before claiming FPS or graphics equivalence; exact rain buffers and headless tests do not establish GPU/frame-time results.

## Baked static shadow smoke checks — 10 November 2026

F-SHADOW-001: compare flat1–5 and rolling6/20/50/100 in portrait/landscape. Inspect bridge rails/planks, fences, barn roofs/walls, pens, stone supports, rocks, trees and bushes. Move the camera across the full field: static silhouettes must stay fixed without rebaking or popping; dynamic actors and moving gate panels retain their shadows. Inspect actor shadows on decks, terrain slopes, grass/reed shadow absence, barn cutaway and weather changes. Restart/jump repeatedly and inspect texture disposal, loading and phone memory/FPS. The shared browser cannot reach this executor localhost (connection refused), so rendered/device checks remain pending.

## Compact bank smoke checks — 9 November 2026

For F-TERRAIN-BANK-001 inspect public6/20/50/100 and rotated seeded maps at normal phone zoom in portrait/landscape. Compare short raised spans, smooth full-width deck/bank joins, varying banks and continuous dirt/grass blends with contours off/on. Cross both ways with Pip, Buddy, sheep and every cow size. Inspect water coverage, shallow pools, road clearance, shadows, pause/restart and flat levels1–5; check FPS and repeated level replacement. Browser launch in this session is blocked by Chromium singleton socket permissions; rendered/device checks remain pending.

## Lower camera smoke checks — 9 November 2026

For F-CAMERA-001 inspect gameplay and landing in portrait and landscape on flat levels 1–5 and rolling levels 6/20/50/100. Confirm a lower viewing angle at the original zoom, Pip visibility, taller hills/trees, bridge approaches, shadows, water/rain coverage, pause/resume, restart and level replacement. World height remains fixed over terrain. Native phone appearance and FPS remain pending until observed.

## Double-height experiment smoke checks — 6 November 2026

For F-TERRAIN-HEIGHT-001 compare the same seeded rolling public levels 6/20/50/100 with the accepted profile. With contours off and on, inspect taller rounded crests, valleys, roads and fence bases; preserve a fixed camera world height, normal zoom and smooth shading. Traverse slopes with Pip, each Buddy and all cow sizes; inspect full-width bridge joins, water coverage, pooling, goals, restart/pause/level jump and first-five flat levels. Check phone portrait/landscape framing and FPS. These device checks remain pending until observed.

Use `node scripts/measure-terrain.mjs --levels 6,20,50,100 --spacing 1` for a normal campaign sample or `--levels 6-100 --seeds 200-211 --spacing 4` for a broader deterministic sweep. See [the experiment record](experiments/double-terrain-height.md) for inputs, JSON output and sampling limits.

## Hill readability smoke checks — 6 November 2026

For F-TERRAIN-002 compare rolling public6/20/50 with contours off at normal phone zoom in portrait/landscape. Crests/valleys should read through shape and light without harsh bands, triangle edges or crushed grass colors. Compare roads and meadow, sunny/cloud/rain/storm, slopes around fences/goals and all bridge landings. Toggle contours on/off, jump to flat public1–5, restart and pause/resume. The camera height must remain fixed; inspect actor feet/hover, water edges and phone FPS. All rendered/device checks remain pending until observed.

## Static-height camera smoke checks — 29 October 2026

At normal phone zoom traverse low/high ground and elevated bridges on public6, then compare public100 and a flat lesson in portrait/landscape. The camera must keep the same world height and viewing angle while terrain and actors change elevation beneath it. Confirm unchanged horizontal following, landing scan pace/FOV, pause/resume/restart and level jumps. Rendered framing and phone performance remain pending until observed.

## Elevated bridge smoke checks — 29 October 2026

Compare selected elevated and ordinary river crossings. On each elevated bridge, inspect the visible gap above the low river, bank/deck height and slope joins at both ends and both edges, and rails/planks/glow/actor support. Cross with Pip, Buddy and every cow size in both directions; inspect nearby road turns, gates and riverbank access for unintended rail collisions or floating surfaces. These rendered/device checks remain pending.

## Raised riverbank smoke checks — 29 October 2026

Inspect tall banks away from crossings at ordinary phone zoom, then walk both directions through every bridge approach. Banks may rise substantially but must blend smoothly; bridge landings must remain crossable without a sudden step or abrupt grade. Inspect water edges and shallow rainy pools, which should appear only where terrain is sufficiently flat. These rendered/device checks remain pending.

## Flat grass regression smoke checks — 29 October 2026

At the dev URL inspect all public levels 1–5, then a later flat angular meadow. Grass must retain its texture/color both inside and outside the boundary, with roads and props unchanged. Jump from rolling public level 6 to each flat example and back; repeat restart, rain/sun and camera travel. Confirm ground glow and wetness remain coherent. These WebGL/phone appearance checks remain pending until observed; scene color-buffer tests do not establish pixel output.

## Terrain correction playtest — 29 October 2026

Start public level 6 (20 animals), then a selected rough later meadow. At normal phone zoom, inspect hills as Pip crosses them and compare fence grades, livestock support and ground shading. Rough growth must have broad bent dimensional leaves and soft uneven cluster edges, not flat colored discs or sparse dark needles. Check large pasture rocks/outcrops against visible geometry: Pip/Buddy/sheep/cows must go around them, while roads, bridge turning areas, gate switches and goals remain clear. Compare rainy pools against actual terrain and verify no new road-ground seams. These are pending visual/user checks until observed; earlier source scores did not validate the screenshot appearance.

## Rolling terrain smoke checks — 29 October 2026

On `feat/rolling-terrain`, inspect selected public levels after 5 in phone portrait/landscape and at normal gameplay zoom. Move the camera over hills and valleys: transitions and shading must remain smooth, with no visible triangle facets, cracks, z-fighting or floating road/goal surfaces. Spawn locations may slope; goals and bridge approaches may have gentle grades. Compare a smooth meadow with a separately selected rough pasture; tufts and patchiness must not obscure animals or crossings.

Walk Pip and each Buddy tier up/down/across grades, guide split sheep/cow herds including all cow sizes through open wood/stone gates and both directions of rotated bridges, and finish at pen, field and barn goals. Check hoof contact, hover/glow clearance, terrain-following posts/rails/stone bases, switches, barn surfaces, vegetation and scenery. Inspect water at bends and crossings for coherent downhill flow, low channels, joined banks and wakes. In rain/storm, large pools must remain in flat low areas with level surfaces rather than running across hillsides. Pause, resume, restart, jump levels and return to landing; preserve saved progress and bounded resource use. These rendered, touch and FPS checks remain pending until observed on a device.

## Minimap, river and shadow smoke checks - 28 October 2026

For F-UI-017, inspect the goal pointer at all bearings, including map corners and near-cardinal angles, at the smallest supported viewport and in phone portrait/landscape. Confirm the pointer stays fully outside the circular map, tracks the goal direction, matches Pip's brown, and is not clipped by the canvas or card. Check resizing and level changes.

For F-WATER-001, compare the same seeded level in clear sun, cloud, rain and storm: sunny river color should retain the accepted baseline, while worsening weather visibly darkens water and strengthens/faster-running ripples. Inspect bends, seeded rocks, each bridge and both bank footings: rocks sit within water and wakes follow the current, clipped to the river surface without spilling across banks/bridge decks. Pause/resume and jump/restart levels to check stable scenery and bounded resources; confirm existing crossing/collision behavior. For F-RENDER-001, inspect rabbits, squirrels, flying and grounded birds, trees, bushes and other reported props in varied sun/weather and at normal phone zoom; shadows should align with lighting/ground and move with wildlife without adding cloud shadows. These rendered, touch and phone-performance checks remain pending; source tests and shader/resource checks are not visual or device evidence.

## Persistent launch regression remains Open — 26 October 2026

F-AUDIO-003 records Novy's current browser and iOS Home Screen observation: music stays silent on launch until audio is turned off and on. The earlier launch-recovery smoke steps below remain unmet device acceptance work; passing mock activation tests must not be described as a physical fix. The soundtrack feature is accepted for main merge independently of this defect. No production deployment is authorized by that merge request.

## Browser and Home Screen launch smoke checks — 26 October 2026

With sound enabled, cold-open the dev URL in Safari/iOS, an iOS Home Screen install and a normal browser. Record whether music begins without interaction (only where autoplay is permitted); otherwise make one ordinary landing touch/click and confirm music starts without toggling Sound. Repeat after a denied/pending autoplay request, background/foreground, screen lock, app switching, and back/forward navigation, including returns without a focus event. Gameplay must remain paused on return, music must use one transport, and saved mute must stay silent through all retries until explicitly enabled. Confirm touch controls/bark and settings still work, and the 50% music mix is retained. Physical-device/browser listening remains pending; lifecycle mocks do not prove iOS policy behavior.

## Continuous soundtrack smoke checks — 25 October 2026

With sound enabled, open the landing page: music should start where autoplay is allowed, or on the first pointer/keyboard interaction where the browser requires it. Confirm saved mute produces no sound and that enabling Sound starts music on landing. Listen through Let's Herd, pause, nested workshop, reset confirmation/cancel, result/reward screens, replay/next meadow, QA and Quit to landing: the same phrase must continue with no restart, beat gap or duplicate scheduler, while gameplay/animal ambience pauses appropriately. Hide the tab or change window focus, then return; music should resume safely while gameplay stays paused. Repeat with pending/rejected activation, mute toggles and quick transitions. Verify on Safari/iOS and Chrome/Android; mock WebAudio tests do not establish actual browser activation or gapless listening.

## Independent soundtrack smoke checks — 25 October 2026

F-MUSIC-001: compare the requested 50% music-gain increase against the earlier dev mix while checking that animal/effect/ambience levels remain unchanged; verify thunder retains its relative duck depth and returns to the louder music level. Listen for at least two 16-bar cycles on headphones and phone speakers. Check the 70 BPM chord changes, relaxed low taps, warm bass and sparse motifs for a calm unobtrusive mix, no sharp clicks, clipping or tiring repetition. Compare Pip/Buddy and sheep/cows with the accepted build; their pitch, cadence and gain must remain unchanged. Trigger storm thunder to check music duck/recovery. Repeatedly mute, pause/background/resume, restart, jump levels and quit/start, including rapid reactivation: no duplicate beat, stale queued attack, catch-up burst or stuck voice. Device listening and performance remain pending until actually observed.

## New flock call listening checks — 25 October 2026

On the new featurebranch, listen long enough to compare rarer sheep calls with unchanged cow pacing,20%lower livestockgain, and gentle per-animal/per-call pitch/lengthvariation. Confirm varied sheep/cowtails end softly rather than sounding clipped. Trigger bolt, mute/pause/background/resume, restart/jump and pending sampledecode; no replaybursts/stalesources. Pip/Buddy bark and mellowmusic should retain their accepted sound. Novy accepted this tuning and requested main merge on 25 October 2026. These remain reusable smoke checks; no new listening measurement is claimed, and automated clocks/gain/envelope checks do not prove preference.

## Sharp click listening check — 24 October 2026

Compare the soundtrack with the supplied recording: confirm regular sharpclicks are gone while mellowkeys/bass/softkick, Pip/Buddy voices and quiet livestock remain. Pause/mute/background/resume and restart/jump repeatedly without duplicate rhythms, catch-upbursts or abrupt noise attacks. Wildlife visuals are unchanged and no movementaudio is disabled because noneexists. Device/listeningapproval remains pending.

## Lo-fi and animal mix smoke checks — 24 October 2026

Listen to F-POLISH-002 on phone: livestock should be25%quieter and call less often than previous dev; pressure retains relative state mix and bolt onset. Trigger Pip and Buddy independently/simultaneously: Pip should sound deeper while Buddy retains the current voice. Listen to the generated lo-fi groove across several phrases for calm tempo, unobtrusive mix and no clipping or sharp note tails. Toggle mute, pause/background/resume, restart/jump and overlap async audio activation: no duplicate scheduler, catch-up burst, unwanted startup or stuck source. These listening/device checks remain pending until observed; automated gains/notes/lifecycle tests are separate evidence.

## Follow-up smoke checks — 24 October 2026

Compare livestock cadence/pitch/mix and dog bark on phone; mute/pause/restart with async samples pending. Observe waves in all weather and river bends. Watch birds fly, land on dry ground, fold wings, hop/peck, take off and hide in storms; pause and jump repeatedly. These listening/rendered/phone checks remain pending.

## P1 batch smoke checks — 24 October 2026

On `p1_gameplay_polish`, test phone portrait/landscape: Quit during motion/held input and during a bark, return to landing with sound stopped and saved bolts/upgrades intact, then start the continuation meadow anew. At public levels 8/13 or later, compare bark tier 1/2 force, workshop +33% wording, two distinct tier-3 taps, compatibility click/key repeat suppression, cooldown progress, pause/background freeze, restart and backward QA jumps. Listen to bark/bleat/moo identity and mix; watch immediate bolting calls, quieter/more frequent wandering and louder/less frequent herding. Mute/pause/restart repeatedly with no replayed call burst.

Observe mixed herds/all cow sizes with Pip/Buddy absent, approaching, holding and moving: bounded spreading, local split independence, barrier clearance, bridge/gate completion, immediate response and gradual relaxation. Look for desynchronized ears/tails/blinks/chewing, head attention and weight shifts without delayed escape. Keep heads up on roads/bridges/barns. Fill rotated destinations, verify arrival space, entrance clearance, containment, quiet spells and unchanged scores. Compare river crests along bends/banks/bridges in all weather and four wildlife paws while idle/moving/sheltering. These device/listening/appearance/FPS checks are pending until observed; automated behavior, matrix, shader-source and resource checks are separate evidence.

## Gate-state batching regression — 23 October 2026

In dev, touch a closed gate switch, walk through the open gap and confirm both visible domes/halos turn green; leave the switch, return to close and confirm red. Repeat from each side for wood/stone and restart the level. Check actual rendered lamps after normal scene initialization, rather than a standalone gate-view fixture. Source integration tests inspect live scene membership after scenery batching and real contact transitions; phone color appearance remains a separate observation.

## Gate visibility and road rounding follow-up — 23 October 2026

Check mounted gate lights at all fence headings from normal gameplay portrait/landscape framing, in sun and rain: a lit red dome when closed and green when open, with the same state on both sides. Check switching by Pip/Buddy, safe refusal and restart. Inspect tight road reversals and multiple starts/endings for rounded outlines and no overlapping/faded junction seam while retaining the accepted terminal fade. Cross the visual field boundary in QA and compare grass color, texture orientation, wetness and glow on both sides; physical crossing still follows world collision. Phone checks remain pending until observed. Barn roof appearance is accepted by Novy on 23 October.

## Visual feedback smoke checks — 23 October 2026

For F-032/F-VIS-001/F-VIS-002, check portrait and landscape on a phone: approach both wood/stone gate faces with Pip and Buddy; confirm a mounted red light becomes green once, held/simultaneous contacts do not chatter, and occupied closing is refused. Enter/leave a rotated barn in rain; check roof coverage across grooves, pause/resume, opaque shadows and restart. Inspect short/curved/shared road starts and terminals for rounded grass fading, grain, depth occlusion and wetness; confirm barn floors, rivers and bridges retain their appearance. Repeat level jumps/restarts for resource stability. These device checks remain pending; geometry, shader-source and GPU-substitute tests are separate evidence.

## Standard build and deployment commands — 19 October 2026

Use these checked-in entry points for future builds and deployments; do not create one-off publishing scripts.

| Task                     | Entry point                                                                                                                                                                 | Result                                                              |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Checked dev build        | `npm run build:checked:dev`                                                                                                                                                 | Docs, full tests, release QA exclusion, then final dev QA inclusion |
| Checked production build | `npm run build:checked:production`                                                                                                                                          | Docs, full tests, release build and QA exclusion                    |
| Deploy dev               | Connector `actions_run_trigger` (`run_workflow`, workflow `deploy-pages.yml`, ref = feature branch, input `environment: dev`), or Actions → **Deploy Flock** → Run workflow | Publishes only build paths under `/Flock/dev/`                      |
| Deploy production        | After user approval and merge: select `main`, environment `production`, confirmation `deploy-production`                                                                    | Publishes production root                                           |

**Superseded 7 December 2026 (FLOCK-55):** the secret is now named `PAGES_DEPLOY_TOKEN`, with the same requirements below; `PAGES_PUBLISH_TOKEN` lacked Contents write and was removed.

One-time maintainer setup: create repository secret `PAGES_PUBLISH_TOKEN`, a fine-grained token restricted to this repository with Contents read/write and Pages read access. Keep the existing Pages configuration serving `gh-pages` root. The default GITHUB_TOKEN cannot trigger the native Pages build when it pushes; the workflow fails early if the publish secret is missing. Never paste a token into chat or source. Protect workflow editing and production execution with repository permissions/environment rules as appropriate. This request creates tooling; it does not authorize a production run or merge.

The existing checks workflow now covers every source branch except `gh-pages` and calls the same checked build script. Artifact upload alone remains distinct from deployment. The deployment workflow is manual only: its checked-build step is source CI for the selected immutable revision and satisfies the source-validation gate; it runs the checks, calls `scripts/publish-pages.cjs` through actions/github-script, writes only built file paths plus the environment manifest and a missing `.nojekyll`, and rejects a changed Pages parent/non-fast-forward update. It keeps old hashed assets for cached clients and preserves all other files, including dev2, legacy flock, tracker and the other environment. Cleanup is separate work.

`scripts/deploy-pages.mjs` now exports a pure deployment planner, using the existing dependency validator extracted to `scripts/validate-build.mjs`. It performs no shell Git, network calls or publication. The old dev2 worktree/redirect helper is retired. `scripts/verify-deployment.mjs deployment.json` compares every emitted file, including icons/fonts, with the live site. The workflow waits for the exact Pages commit's native build success and retries live hash verification for CDN propagation; failure is a failed deployment check, not a verified release. Download the `flock-deployment-evidence` artifact for source/Pages SHA, destination and file hashes, then record the workflow URL and actual device smoke checks in the issue/quality record. A failed verification does not roll back the already-published commit: diagnose and rerun a known approved source.

Agent repository operations remain connector-only. The committed Actions workflow may use its GitHub API client for its own publication; this is the standard automation entry point, not permission for agents to bypass the connector. Agents start **Deploy Flock** with the connector's workflow dispatch (`actions_run_trigger`, method `run_workflow`), as mapped in AGENTS.md. If that capability is missing or explicitly unsupported, use the connector-only gh-pages fallback below. For an ambiguous dispatch response, first inspect runs to avoid duplicate publication. Never use shell git/gh/direct API requests instead. The workflow is on main and dispatchable for any branch through integrations that expose dispatch.

The sections below that describe dev2 staging or the previous allowlisted build workflow are historical. This section supersedes them. Existing approvals and destination/sign-off rules remain in force.

## Connector-only gh-pages fallback — 19 October 2026

This section supersedes earlier instructions requiring an Actions UI handoff when dispatch is unavailable. Prefer **Deploy Flock** whenever the session exposes workflow dispatch. User deployment authorization carries over to this fallback; it does not authorize another source, destination, production merge or release. Use it only when dispatch is absent or explicitly unsupported. A workflow that starts and fails must be diagnosed, not bypassed. If a dispatch request times out or its result is uncertain, inspect recent runs for the selected source before proceeding. Do not race an active deployment.

1. Discover connector capabilities. The fallback requires reading refs/trees, creating blobs (including base64 binary content), creating trees and commits, and updating a ref with an expected head plus non-force/fast-forward protection. If any required capability is absent, preserve prepared work and report the precise limitation. Shell git/gh and direct GitHub HTTP requests remain prohibited.
2. Read the approved source branch head through the connector and pin its full SHA. Materialize that exact revision locally through connector reads, including binary assets; do not mix revisions. Run `npm ci` and the shared checked build (`npm run build:checked:dev` for non-main; `npm run build:checked:production` for approved main). Require all checks to pass and successful source CI for that pinned SHA before publication. The checked build verifies QA inclusion/exclusion; artifact upload alone is not publication.
3. Use the existing `deploymentPlan` export from `scripts/deploy-pages.mjs` to prepare the file list from that checked `dist/`. No replacement publisher is needed. Set `FLOCK_SOURCE_BRANCH` and `FLOCK_SOURCE_SHA` to the connector-read values and `FLOCK_DEPLOY_ENV` to `dev` or `production`, then run locally:

```sh
node --input-type=module <<'NODE'
import { writeFileSync } from 'node:fs';
import { deploymentPlan } from './scripts/deploy-pages.mjs';
const plan = deploymentPlan({
  environment: process.env.FLOCK_DEPLOY_ENV,
  branch: process.env.FLOCK_SOURCE_BRANCH,
  sourceSha: process.env.FLOCK_SOURCE_SHA,
});
writeFileSync('deployment.json', JSON.stringify(plan, null, 2) + '\n');
NODE
```

4. Read current `gh-pages` head and its tree through the connector. Upload plan file contents as blobs using `encoding: base64`, preserving bytes, then create a tree based on that exact existing tree. Include only the plan’s file paths, an environment manifest (`dev/.flock-deployment.json` or root `.flock-deployment.json`), and an empty `.nojekyll` only if missing. The manifest records environment, branch, source SHA, URL and file paths/hashes; omit base64 payloads. Keep every unrelated entry and old hashed asset. Never replace the whole tree or delete old files. Non-main plans must write only under `dev/`; main production plans must preserve dev, dev2, flock, tracker and unrelated root files.
5. Inspect the candidate diff/scope. Create a commit with the captured Pages head as its sole parent. Re-read `gh-pages`; if it changed, rebuild the candidate on the new head and recheck scope. Update the ref with `expected_sha` equal to the captured head and `force: false`. A lease/non-fast-forward rejection requires a fresh read and candidate review, never a forced retry. The single ref update publishes the complete tree atomically. Uploaded unreferenced blobs/commits do not publish anything.
6. Record the returned Pages commit SHA in local `deployment.json` as `pagesSha`. Wait for the native Pages run for that exact SHA to succeed. Run `node scripts/verify-deployment.mjs deployment.json`; retry CDN propagation mismatches for up to ten minutes. A failed native build or hash check is an unverified deployment, not success, and does not roll back the published commit. Diagnose before retrying an approved revision.
7. Record fallback reason, source SHA, Pages parent/SHA, destination, native Pages run URL/result, file hashes and live verification results in the issue/publication record. There is no Deploy Flock run/evidence artifact for this path; preserve the local plan/evidence in the source branch record without claiming one. Report device checks separately. Leave source completion, deployment and user acceptance distinct.

Both routes use the same checked builds, deployment planner, destination guards and live verifier. Production still requires explicit approval and main. This fallback changes the transport through the existing connector, not the release gates.

## Deploy Flock first live run — 19 October 2026

The standard delivery tooling has now run for real (F-OPS-003). Branch `claude/build-deployment-scripts-6p1dnt` was created from main `6edfa57` through the connector, and **Deploy Flock** was dispatched with `environment: dev` through the connector. Run [39327138760](https://github.com/novydhillon/Flock/actions/runs/39327138760) passed every step: the `PAGES_PUBLISH_TOKEN` check, checked build, scoped publication (Pages commit `d9e93aa`, parent `83125c0`), native Pages build and live SHA-256 verification of all 29 files. Only `dev/` changed; root, `dev2/`, `flock/`, `tracker/` and root `assets/` tree SHAs were unchanged.

Findings and fixes from that run:

- Both workflows used actions that target Node.js 20, and the runner warned that it was forcing them onto Node.js 24. They now use `actions/checkout@v5`, `actions/setup-node@v5`, `actions/github-script@v8` and `actions/upload-artifact@v6`.
- The native Pages status turns `built` a few seconds before its deploy job finishes. The live-hash retry already covers that gap, but the wait loop printed nothing, so a timeout could not be diagnosed. Each attempt now logs the native build status and any failed live verification.
- That session’s connector exposed workflow dispatch. Capabilities vary by integration/session; discover them rather than assuming the same action exists everywhere.

The fixed revision `032f03e` redeployed cleanly in run [39328751422](https://github.com/novydhillon/Flock/actions/runs/39328751422) with no deprecation warning. Evidence: [validation/F-OPS-003-dev-publication.json](validation/F-OPS-003-dev-publication.json).

Headless smoke checks are possible in this cloud container: Playwright Chromium with `--use-gl=swiftshader --enable-unsafe-swiftshader` created a WebGL2 context, rendered the dev build served under `/Flock/dev/`, and started level 1 in portrait (390×844) and landscape (844×390) with no page errors or failed requests. SwiftShader is a software renderer. This is not phone, GPU, FPS, touch or listening evidence.

## Agent instruction files — 19 October 2026

Superseded 7 December 2026: the links are now `@AGENTS.md` import stubs (see the top section). [AGENTS.md](../AGENTS.md) is the single instruction file for every coding agent and for people. `CLAUDE.md` (Claude Code) and `GEMINI.md` (Gemini CLI) are symlinks to it at the root and beside the folder guides `src/AGENTS.md`, `tests/AGENTS.md` and `docs/AGENTS.md`. Edit only the `AGENTS.md` files. AGENTS.md also maps the connector rule, the model tiers and the blind review procedure onto each tool. The Claude Code critic definition is `.claude/agents/flock-blind-critic.md` (since replaced by `reviewer.md`). This replaces the separate Claude guide added earlier the same day. A harness default to `git push` does not override the connector-only rule. Shell git needs an explicit user waiver for a named branch and task, recorded in the tracker item.

## Buddy behaviour review — 19 October 2026

Branch `buddy_behaviour` starts from main `1ad55f0`. Review F-COMP-001/002/003/007 at public QA levels 20/24/28. Guide a moving flock, stop/reverse it, split it with groups traveling opposite ways, and compare sheep/all cow sizes. Move Pip through Buddy's rear/flank route: Buddy should keep a stable side where space permits, without steering Pip or waiting forever in narrow gates/rotated bridges. Confirm tier-2 final-animal goal help still requires Pip attending and tier-3 stray retrieval stays physical.

With no valid work, watch Buddy return near Pip, route around a large tree and settle without circling. An impassable barrier should produce a safe wait. Block a work route, then reopen it: recovery should back out only through clear ground, retry calmly and clear stale state on task changes/restarts. An obstructed ideal work point with nearby valid standing ground should settle without repeated escapes. Check pause/background/resume, restart, level jumps, absent Buddy, independent barks and low-speed motion. Source regression/build evidence is separate from phone motion and FPS. Development publication was authorized 19 October 2026; see the Buddy publication record in QUALITY.md. User acceptance remains pending. Non-main deployment uses `/Flock/dev/`.

## Standalone tracker publication

**Retired 8 December 2026 (FLOCK-40).** The `tracker/` source, its tests, build scripts and both workflows were removed from the repository. The already published page at `/Flock/tracker/` on `gh-pages` was not touched, and `scripts/deploy-pages.mjs` still preserves that path. The text below is historical.

The explicit 18 October request authorizes the standalone `tracker/` site at `https://novydhillon.github.io/Flock/tracker/`. This is a scoped tool publication, not a game build destination change. Novy accepted the deployed tracker on 18 October 2026 at 22:45 America/Creston and authorized merging `feature/work-tracker` through PR #11 to main. Copy only the four `tracker/` files to the same paths on the latest `gh-pages` tree through the GitHub connector and update its ref with the expected parent. Preserve all other Pages paths. Run `node --test tests/tracker-*.test.js`, generated-doc checks and independent review; inspect native Pages workflow success. The board always reads public main tracker files, including future updates without redeployment. Use `**Branch:** ` followed by a backtick-quoted branch name in each ticket detail to make ownership explicit; missing historical branches remain unrecorded. Verify source CI and record native/rendered verification limits.

## F-066 grazing smoke checks

On `livestock_grazing`, watch calm sheep/cows settle off-road on grass and among bushes. The whole head should lower close to grass with a small nibbling motion, then lift when walking, pivoting or under dog pressure. Compare all cow sizes, bridge/path edges and saved barn animals: no feeding on hard surfaces. Pause, resume, restart, jump levels and follow animals out of view and back. Source checks do not establish phone likeness, neck appearance or FPS. Keep F-066 Review until user acceptance; production needs separate approval.

## Buddy update workflow - 17 October 2026

`buddy_update` starts from main `8cc4275` and incorporates the current main deployment policy when resumed on 18 October. F-048 movement and F-061 model/pose are developed in isolated worktrees with disjoint owned files, integrated before a fresh blind review. Apply the established least-expensive-suitable model rule: routine work/reviews use `gpt-6-luna` at medium effort; escalate on concrete evidence. Critics receive only requirements and the candidate, not implementation rationale or prior scores; follow the current AGENTS.md gauntlet threshold of 9/10 and report evidence-constrained limits honestly. Run full source regressions, both clean build/artifact modes and generated documentation checks before publication to `/Flock/dev/`. Preserve production root, dev2, other branches' source and unrelated Pages files. Keep source checks, rendered/device evidence, deployment and user sign-off distinct.

Buddy phone checks at public QA 20/24/28: compare the silver rounded puppy and folded ears with the references beside Pip at ordinary zoom; Buddy is smaller but readable. Idle, creep, accelerate, brake, reverse and turn tightly; look for float/head/bank/pitch without stop-start or facing flicker. Herd split flocks and retrieve an escaped bolter around trees, walls and bridges; collision and scoring must stay physical. Ground blue light stays on grass/deck, independent of hover height. Pause/resume and restart/jump repeatedly to verify frozen/fresh pose, trails, lighting and target history. Native phone appearance and FPS require user/device evidence.

[Documentation home](README.md) · [Architecture](ARCHITECTURE.md) · [Issue tracker](ISSUES.md)

## Project-wide agent rules

Read [AGENTS.md](../AGENTS.md) before work. It is the current repository-wide policy for model/effort selection, parallel ownership, independent blind review gauntlets, tracking, validation, publication and explicit user sign-off. The default gauntlet threshold is 9/10 with no material blockers; dated thresholds below describe historical batches. Runtime changes use feature branches and reach development review before any authorized production merge.

## Deployment policy — effective 18 October 2026

All branches other than `main` publish to **https://novydhillon.github.io/Flock/dev/** (`dev/` on `gh-pages`). Only `main` publishes to the production root **https://novydhillon.github.io/Flock/**. New non-main publications must not target `dev2/` or the separate legacy `flock/dev/` game. This instruction supersedes older deployment directions and dated release records; existing published builds are not moved by this documentation change.

Read [AGENTS.md](../AGENTS.md) for the standing project rules, including when starting work on older branches. The previous dev2 staging helper is retired. Use the standard checked build commands and Deploy Flock workflow above. Preserve production, existing dev2, legacy paths and unrelated Pages content. Source/build checks and native Pages/live-hash verification remain required for actual publications.

## GitHub connector and issue archive — 18 October 2026

Use the GitHub connector for all repository operations (read/compare, branches, commits, publication, PRs, merges and Pages). Do not use shell `git`, `gh`, or direct GitHub HTTP calls as substitutes; older shell-git directions in this document are historical and superseded. Shell remains available for local files, dependency installation, builds and tests. Report unsupported connector operations and retain prepared work instead of switching to shell git.

[ISSUES.md](ISSUES.md) contains active work only. When an item becomes Done or Closed, move its entire overview row, detail, closure date/reason or user acceptance, and completed execution evidence into [ISSUES_CLOSED.md](ISSUES_CLOSED.md) in the same connector commit. Preserve evidence links and limitations, strike through closed overview cells and the detail title after the ID, and remove the active copy. Reopening reverses the move with a dated reason. Update moved-heading links and generated HTML, then run `npm run docs:check`. Do not close Review items without user sign-off.

## Local setup

Use Node.js 22.12 or newer and the locked dependencies. Tests also require Python 3 on PATH as `python` or `python3` for the exporter image-boundary check. Run commands from the repository root.

```sh
npm ci
npm run dev -- --host 0.0.0.0
# Production checks and static build:
npm test
npm run build
# Explicit development distribution with isolated QA controls:
npm run build:dev
```

Vite writes `dist/`; `npm run preview -- --host 0.0.0.0` serves that build when a browser-enabled environment is available. Local font assets are included. WebGL 2 is required by the current renderer. Audio requires browser user interaction; initial play or enabling sound initiates activation.

## Agent cost and review policy

Use the least expensive available model and reasoning effort appropriate to the change for implementation and blind review. Escalate only when complexity, failed checks or review findings justify it. Keep blind reviewers independent of implementation reasoning and earlier scores; follow the current AGENTS.md 9/10 gauntlet threshold; older weather-loop thresholds describe historical work only. Before committing, update requirements, system context, tracker, validation records and other affected documents, then run `npm run docs:check`.

## Documentation maintenance

Superseded 7 December 2026: see "Documentation on Confluence — 7 December 2026" at the top of this guide. The generated `docs/html/` site and `npm run docs:build` are retired.

## Test map

| Tests                                    | What they support                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/protected-branch-hook.test.js`    | Protected-branch rules, bypass variable, installer safety and the real hooks in throwaway git repositories                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `tests/saved-roaming.test.js`, `tests/saved-patches.test.js` | Seeded full-pen delivery, confinement, overlap, settled query reduction, doorway clearance and overflow reservations |
| `tests/player-reachability.test.js` | Levels 75/90: continuous collision-body route traversal and real attended admission of all 65 generated animals |
| `tests/simulation.test.js`               | Herd delivery, body collision, reward/profile behavior                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `tests/companions.test.js`               | Drone largest connected herd, holds, attendance, barriers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `tests/flock-flow.test.js`               | Leading movement, weaker cohesion, rear/side pressure flow, split isolation and direct steering                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `tests/bridge-crossing.test.js`          | Committed sheep/cow deck traversal, rotated/reverse crossings, pause and drone far-bank hold                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `tests/buddy.test.js`                    | Buddy tier behavior, rear pressure, split flock, retrieval, bridge traversal and autonomous bark                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `tests/world.test.js`                    | Generation, route/footprint validity, clearance and seeded fixtures                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `tests/map-generation.test.js`           | Seeded gate distribution/alternatives, late-map growth/angular boundaries, largest-body route walks and stone-wall distribution                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `tests/herding-journey.test.js`          | Entire flocks delivered with ordinary simulated dog inputs in selected levels                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `tests/progression.test.js`              | Tier cost/unlock/activation and legacy data validation                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `tests/landscape-viewport.test.js`       | Logical dimensions, inverse coordinates, safe areas, invalid and square sizes, persistent frame through both turns                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `tests/ui.test.js`                       | Production controller navigation, rewards, restart, input and continuous soundtrack using real FarmAudio with WebAudio substitutes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `tests/meadow-party.test.js`             | Select roles and dogs, swap partners, stage purchases, report the staged balance and confirm; locked and unaffordable cards, spoken names, the dog strip and its scroll cue, the Kennel shortcut                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `tests/asset-pipeline.test.js`           | Catalog, source contracts, dependency failures and packaged asset manifest                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `tests/collie-models.test.js`            | The Pip and Buddy exports: standing size, paws on the ground, one closed surface, no spikes in any pose, lips that part, a roll that lays the head, the whole back and the tail on the floor and never hops, from any pose and back, joints centred in the legs, ears and tail, a smooth, black, flat chest on Buddy, a tail that stays above the floor, legs that walk, start and stop without a jolt, a tail tip that trails, ears that grow out of the head, swing with its motion alike at any frame rate, settle, stay out of the skull, fall open on the back with the head by the floor, and never fold over, whip or sink into the floor on the way, models without tip bones, coat weights, and the preview-only clay patch and its shader graph |
| `tests/dog-gaze.test.js`                 | The look at the nearest animal through the real renderer update: the 45 degree head limit, the reluctant shoulders, animals behind, switching and delivered animals, planted paws, poses that take the head over, reduced motion, 30, 60 and 120 Hz, and an unchanged simulation                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `tests/livestock-rig.test.js`            | Skinned herd poses on the real sheep and cow exports: planted hooves in each gait, gait choice, starts, stops and turns, grazing reach, reactions, gestures, 12 Hz stepping, pause and wild input, seeded variants and cow coats                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `tests/livestock-herd.test.js`           | Herd batch on the real sheep and cow exports: size against the recipe animal, horn sets, compacted herd texture, culling radius, disposal, WGSL and GLSL programs and the recipe fallback                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `tests/herd-tools.test.js`               | Herd photograph tool arguments and views                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `tests/dog-tools.test.js`                | Dog photograph tool arguments: defaults, choices and rejected folders, sizes and names                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `tests/dog-preview.test.js`              | 3D rig animation, selection transitions, idle poses without a rollover, reduced motion and preview cleanup with a renderer double                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `tests/meadow-lineup.test.js`            | Four-dog replay, independent training and CPU control                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `tests/kennel-ui.test.js`                | Kennel catalog, adoptions and individual training in a DOM substitute                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `tests/modal-accessibility.test.js`      | Inert page behind a dialog, dialog labels, Tab trap edge cases (empty, single, hidden, aria-disabled, strays) in jsdom                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `tests/modal-shell.test.js`              | Dialog header markup (icon, title, balance pill, close or back button, escaping) and the backdrop-tap rule (whole tap, drags, lone click, cancel, touch capture, blocking, re-arming) in jsdom                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `tests/meadow-select.test.js`            | Meadow selector 100-tile sideways strip, weather icons, best delivered/total, centering, keyboard arrows, mouse-only chevrons and CSS rules in jsdom                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `tests/mechanics.test.js`                | The first meadow each tip mechanic appears on, derived from the generator, and which mechanics a meadow teaches                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `tests/tip-guide.test.js`                | The tip cue state machine: action advance, dwell, skipped and already-done cues, summed pushing, pause-safe time and dismissal                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `tests/tips.test.js`                     | Cue icons and words per input, input detection and the controls card markup and announcement                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `tests/ui-tokens.test.js`                | Design tokens: no raw colours or focus restyling in the screen stylesheets, every `var()` defined, WCAG AA contrast of text, icon, fill and focus-ring pairs over cream, sage, frost and the meadow                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `tests/delivery.test.js`                 | First-arrival timer, partial score, lifetime earned ledger and legacy migration                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `tests/goal-view.test.js`                | Shared target highlight/border/floor and projected minimap corners                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `tests/world-geometry.test.js`           | Perpendicular crossings, deck/path ratio and shared full-body target footprint                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `tests/gates.test.js`                    | Operable gate reachability/state, stone wall geometry and shared collision/map behavior                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `tests/surfaces.test.js`                 | Ribbon union topology and bark surfaces on land/deck transitions                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `tests/tree-geometry.test.js`            | Welded wood topology, taper, fork areas, intersections and width-dependent normals                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `tests/cutaway.test.js`                  | Camera-ray section fading, pause, hysteresis and material restoration                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `tests/chokepoints.test.js`              | Mixed-crowd deck crossing without surging, lanes, open gate and entrance queues, opposing groups, early commit rules, player turn-back inside and outside the commit zone, bounded yielding, state cleanup and large-herd spacing                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `tests/qa.test.js`                       | QA mapping, edit constraints, isolated controller state and build gating                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `tests/frame-profile.test.js`            | Frame aggregation, dropped samples, percentiles and asynchronous GPU queries                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `tests/chrome-slots.test.js`             | Machine-wide browser slot limits, stale records, wait/timeout and launch cleanup without Chrome                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `tests/frame-baseline-script.test.js`    | Capture arguments, Markdown reporting and the in-page renderer probe on both backends; the in-page readiness check that waits out the loading overlay; importing never launches Chrome                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `tests/ui-viewport-check.test.js`        | Viewport matrix and arguments, every layout rule (including the safe-area insets) with deliberate failures, the exit codes, the in-page collector's visibility, clipping, modal, scroller and fixed-element handling through a substitute layout engine, and report grouping                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `tests/renderer-switch.test.js`          | Game renderer creation and initialization, backend naming and the development `?forceWebGL=1` switch                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `tests/webgpu-only.test.js`              | No `WebGLRenderer`, `ShaderMaterial`, `onBeforeCompile`, GLSL string or custom depth material in `src/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `tests/deploy-pages.test.js`             | Validated relative assets, destination guards, byte-preserving plans and concurrent-publication rejection                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `tests/review-packet.test.js`            | Review tier boundaries, `--min-tier` raising only, packet contents, delta rounds and excluded files, against throwaway git repositories                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `tests/deployment-workflow.test.js`      | Preflight authorization inputs, exact Pages commit selection, native errors, bounded polling and CDN verification retries                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `tests/render.test.js`                   | Geometry, camera matrices, culling, batches, fitted sun shadows, animated shadow-depth poses and disposal                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `tests/nature.test.js`                   | Wildlife, weather, resource budgets and cleanup                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `tests/weather.test.js`                  | Seeded weather episodes, shared severity, lightning and atmosphere resources                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `tests/wandering.test.js`                | Seeded straggler cohorts, five-second opportunities and conditional bolts                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `tests/water-effects.test.js`            | Wetness/drying, pause/reset, safe puddles, bounded splashes, weather-driven ripple flow and clipped rock/footing wakes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `tests/current-model-references.test.js` | World-space reference measurement/export, malformed and empty geometry; no Blender                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `tests/audio.test.js`                    | Audio activation races, idempotent soundtrack transport, scene-only pause, scheduling, ambience and disposal; shared WebAudio fixture in `tests/audio-fixture.js`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

```sh
# Targeted examples; not a substitute for relevant integration checks.
node --test tests/ui.test.js tests/audio.test.js
node --test tests/world.test.js tests/herding-journey.test.js
```

No screenshot or human listening claim follows from a mocked Canvas/WebGL/WebAudio test. Record real device/browser, revision, scenario and evidence for native touch, scrolling, visibility, audio and GPU performance. Large headless triangle counts are not phone FPS.

Current P2 source candidates include operable gates/stone walls, weather-driven atmosphere and water, area-scaled wildlife, fence-permeable wildlife movement, vegetation, straggler wandering and bark-state tail lighting. Their focused tests support source-level behavior only; they have independent source reviews recorded in QUALITY.md; rendered/device acceptance remains pending. Keep level-5 human pacing (F-013) and mobile GPU performance (F-015) Open until their respective evidence exists.

## CI and current publishing behavior

Every source branch except `gh-pages` runs [source CI](../.github/workflows/deploy-dev2.yml). Despite its historical filename, this workflow now calls the shared checked build script and uploads `flock-dev-standalone` for feature branches or `flock-production-standalone` for main. Uploading an artifact does not publish Pages.

The manual [Deploy Flock workflow](../.github/workflows/deploy-pages.yml) performs checked builds and scoped publication to `gh-pages`, waits for the native Pages build and verifies live file hashes. Use the standard commands/runbook above. `npm run dev` and development builds enable QA; release builds exclude it through `scripts/check-build-mode.mjs`.

Historical F-025 migration evidence remains in [P0/P1 validation](validation/P0-P1.md). Its worktree/redirect staging procedure is retired; it is not a current command.

The isolated QA panel supports level jumps, test bones, a full kennel roster grant, session reset and scenario export. Animal selection and coordinate positioning are temporarily hidden; the panel can be closed with its × button or Resume.

```mermaid
flowchart TD
  Source["Commit source branch"] --> CI["Tests + build + artifact"]
  CI --> Review["Review scoped Pages tree"]
  Review --> Pages["Commit gh-pages"]
  Pages --> Native["Native Pages deployment"]
  Native --> Verify["Verify canonical URL + all assets"]
```

## Release checklist

1. Read current requirements/tracker and select the approved source branch/revision through the connector. Production requires user authorization and main.
2. Use `npm run build:checked:dev` or `npm run build:checked:production` for local preparation. Do not alter saved profile keys.
3. Start **Deploy Flock** with the matching branch/environment and explicit production confirmation where applicable. If connector dispatch is unavailable, use the connector-only fallback above. A missing workflow secret is a setup failure, not a reason to bypass the workflow.
4. For the workflow route, require its native Pages and live-hash steps to succeed. For fallback, require the native Pages run for the exact Pages SHA plus the local live-hash verifier to succeed. A source artifact upload is insufficient.
5. For the workflow route, download its evidence artifact and record the workflow URL/result. For fallback, retain the local deployment plan/file hashes and native Pages run URL/result instead; do not claim a workflow evidence artifact. Both routes record source SHA, Pages SHA, destination and verification limits. Perform applicable device smoke checks; preserve sign-off separation.

Superseded 7 December 2026: documentation is published to Confluence, not to Pages or `docs/html/`.

## Agent handoff

Use isolated worktrees for parallel owned files; integrate commits only after inspection. Blind reviewers should receive the candidate, task/requirements and scope, not historical scores or desired wording. Record confirmed problems, concrete evidence and checks. A threshold score is not a reason to relabel unverified browser behavior as tested.

See [P0/P1 runbook](validation/P0-P1.md) for concrete manual scenarios. F-014 is Done by Novy’s real-phone acceptance on 14 October 2026. Independent agent/device verification of this new P2 candidate remains unavailable; fresh rendered/device acceptance is pending. The installed Sites instruction says “If `$control-browser` is unavailable, skip browser QA” (`/root/.codex/plugins/cache/openai-curated-remote/sites/1.0.0/skills/sites/SKILL.md`); capability discovery found no browser tools, so this session supplies no browser screenshots or native-device claim.

Before ending a session, update the issue execution record, regenerate HTML, run documentation checks, commit/push the intended branch and state exactly what was deployed. Do not close open features just because their requirements were documented.

### Deployment validator parser

The Pages preparation helper uses Rollup’s JavaScript AST parser to inspect literal static imports, re-exports, dynamic imports and `new URL(..., import.meta.url)` assets. It does not treat words such as “Export scenario” in QA markup or comments as dependencies. Every emitted stylesheet is also checked, including lazy QA styles loaded through Vite dependency tables. Runtime-computed URLs still require final live asset verification. Rollup is an explicit development dependency; install the lockfile before invoking the helper.

## Fixed-weather smoke checks

Use QA public levels **9** (light rain), **16** (heavy rain) and **24** (storm). The level's weather kind must remain unchanged even after several minutes. Check the mission weather label, visible rain streaks and soft clouds immediately; heavy/storm ground should already be wet with puddles. In level 24, observe a brief lightning flash after 8–12 presentation seconds and delayed thunder with sound enabled. Pause, mute/unmute, hide the tab, restart and jump to a sunny level; no stale thunder, accumulated rain burst or dark-material carry-over should remain. Wildlife stays active in light rain and retreats in heavier weather. New queued gate/wall/wander/map changes are not part of this weather implementation.

Clouds are temporarily disabled at Novy’s request on 15 October 2026 (F-008 Deferred), including cloud ground shadows. Rain, fixed-level weather, storm lighting/thunder and wet-ground effects remain active. Test QA 9/16/24 for light/heavy/storm weather; no cloud overlay or cloud shadow should appear.

## QA flock behavior debug - 15 October 2026, 17:37 Vancouver

Open QA and enable the single **Flock debug** checkbox, then resume test play. A numeric countdown with tenths appears immediately above Woof at bottom right: seconds until the soonest check among eligible undelivered animals that are not already wandering/bolting or locally settled. It shows a dash when there is no eligible pending check (including early levels or before schedules initialize). Checks that occur under player/helper pressure can still be suppressed normally.

Chosen wanderers have a clear yellow tint; chosen bolters a clear red tint. Each tint remains until that animal's next scheduled check, including after settling or active herding; delivered animals are untinted. Selection history lives only in the QA renderer, leaving simulation state untouched. The toggle is off by default and survives level jumps for the current page; reloading resets it to off; it is not saved to normal progress. Menu/pause/results hide the countdown, and paused simulation leaves scheduled time frozen. Disabling debug clears all instance tint slots, including currently culled slots; replacing a level rebuilds instance state. No simulation/scheduling/profile state is modified. This feature is included only in the QA development build; release artifacts exclude its toggle, countdown, CSS and code.

## QA workshop level gates - 15 October 2026

In an isolated QA session, workshop unlocks and purchases use the public level currently being tested, including after backward jumps. Each next tier still requires its normal bolt cost and unlock level. Owned upgrades and test bolts carry between jumps; higher tiers stay inactive below their normal activation level. QA purchases never save to the normal campaign. Normal play continues to use earned campaign progress for purchases.

## Buddy smoke checks

On public QA levels 20, 24 and 28, buy the available Buddy tiers using test bolts. At tier 1, move the flock and observe Buddy behind its actual direction of travel; reverse direction and stop. At tier 2 split a group of at least two from a larger flock: Buddy should stay with the smaller group. At tier 3 let a wanderer/bolter separate and settle: Buddy should run around behind it, bring it to the closest flock group, and bark with its own ring/red tail without consuming Woof. Check a bridge, pause/resume, level restart, and simultaneous Pip bark. Drone ownership should preserve its existing main-herd hold behavior. Human gameplay, rendered effects and listening remain pending review.

### Buddy follow-up smoke checks

At QA public 24, buy Buddy tier 2. Split the flock beyond a 6.5m clear gap and verify the groups stay separate. Put a tree between Buddy and its rear position (both on/off a trail): it should walk around the trunk on dry ground. Circle inside a flock and reverse its travel: Buddy should turn progressively and keep a circling side. Approach a bridge from an angle and a goal entrance, including the last sheep after others cross/are delivered; Buddy should help the selected local flock through. Confirm nearby walls and water still block bodies, closed gates require the existing action, and leaving Pip far away prevents scoring. Repeat tier-3 retrieval around a tree and pause/restart during a turn. Rendered/mobile feel remains for user testing.

### Forward-flow and bridge smoke checks

With a moving flock, watch animals ahead of the centroid: they should continue in group travel rather than turn back to its middle. Pressure from Pip/Buddy at the rear or side should carry forward; move Pip ahead to deliberately turn them and check that separate groups remain independent. Cohesion is 30% weaker. On a bridge, move Pip away after sheep/cows start walking: they should finish onto the opposite bank, without returning to a drone's old anchor. Pause mid-crossing and restart/jump levels to check frozen/fresh intent. At QA 24 with Buddy tier 2, observe autonomous bark sound/ring/red tail and press Woof independently; tier 1 should not bark and tier 2 should not retrieve a remote stray. Saved counts still require Pip at the goal.

## Production root publication

`main` is the only production source. After explicit user approval and merge, run **Deploy Flock** on main with environment `production` and confirmation `deploy-production`. The shared checked production build excludes QA. Publication preserves development/legacy/tracker paths and old hashed assets, then waits for native Pages and verifies all emitted live bytes. See the standard delivery runbook above; do not use the retired Pages worktree helper. Main source CI uploads `flock-production-standalone`; non-main CI uploads `flock-dev-standalone`.

## F-051 HUD smoke checks and workflow

Use the least expensive suitable model at medium effort for routine implementation and independent reviews, escalating only with evidence. Keep fresh critics unaware of implementation reasoning and prior scores. Flock changes require at least 9/10 blind review, current requirements/context/tracker/validation records, generated HTML checks, full regressions and both artifact-mode checks before development publication. Publish the checked QA build to `dev/` from the requested non-main feature branch; preserve production root and unrelated Pages files, wait for CI/native Pages success, then verify live hashes. Production main changes require the separate release instruction.

For F-051 on a phone, check mission and minimap beside each other in portrait and landscape; check the narrower mission text does not overlap or clip. Let the first meadow's tips run without delivering an animal: the final tip should disappear after 14 active gameplay seconds and expose ? immediately after pause. Reopen/hide with ?, dismiss with ×, pause midway and restart/jump to reset. Reopened help stays until hidden. Check the round Woof title/symbol/double-tap label and cooldown; rotate Pip in place while confirming the triangle outside its ring keeps facing the goal. Native phone acceptance remains pending.

## Pip candidate workflow (F-053)

Floating-motion smoke check: idle on grass and confirm a slow continuous hover, then accelerate, cruise for two seconds and release input to stop. Look for a brief backward lean on acceleration, forward lean on braking and a return to level. Turn both ways through wide/tight circles and sudden direction changes: the head looks into the turn and body banks inward, no more than 20 degrees; pitch stays within 10 degrees. Cross a bridge, pause/resume, restart and jump levels. Pod rings must follow the animated body; blue illumination must remain on ground/deck, while halo/goal pointer stay stable. Buddy now uses the independent hovering puppy pose from F-061. Record native appearance separately from headless source checks.

Use `pip_update`, based on the current development branch. Its push runs the same source CI, including both build modes. Publish its checked development artifact to `dev/` only, preserving production and unrelated Pages content. Smoke-check silver angular Pip, four hover pods, three blue rings descending/fading per pod, attached top rings and lagging lower rings during turns; pause/resume and restart/jump must not leave old trails. Check Buddy floating, bark tail light, selection halo and goal pointer. Record source-level checks separately from native phone appearance.

## F-033 stone wall acceptance

Use QA public 8 and 24 for stone walls, including perimeter/interior runs, corners and gate endpoints. At normal play zoom check softly sculpted clay shapes, varied warm-grey stones, staggered joints and uneven upright coping; compare horizontal, vertical and oblique walls. Walk Pip and the largest animals beside walls and through opened gates; no visible stone should project into the passage. Restart/jump repeatedly to check stable placement and cleanup. Check phone shadow cost/FPS separately; source triangle and draw-call budgets are not device performance evidence. F-034's 15% distribution remains queued.

F-033 weathering smoke check: compare nearby stones for different worn-corner profiles, warm/cool tones, faint pale mottling and darker green-grey lower staining. The wall should still read as softly sculpted clay rather than rough photographic rock. Check upright/sideways-looking coping variation and mild irregular tilt at normal zoom, with no floating foundations or visually blocked gate ends. Repeat a restart to confirm deterministic weathering.

## F-054 contiguous tree mesh smoke checks

The previous segmented-looking wood mesh failed the phone visual check (IMG8395 and IMG8396). On `pip_update`, inspect trees at public QA 1, 8 and 24 in portrait and landscape, including close and ordinary play zoom. Verify a single continuous, smooth trunk-and-branch surface through welded forks: no detached rings, chunk steps, seams, caps or visibly separate branch pieces. Check a gradually tapered, slightly bent trunk, with the first fork around mid-height and further curved forks staggered upward. Confirm Leonardo exponent 2 at each fork (parent radius² equals the sum of child radii², including the continuing trunk), seeded yaw variation across all trees, varied overlapping foliage in several clusters, and more foliage on larger trees. Check crown mesh size tapering with radial distance, warm-brown bark, exposed roots and handmade detail. Trunk thickness must transition linearly from 30% thinner at the smallest supported rendered tree size to 10% thinner at the largest. Walk Pip/Buddy and cows around trunks and nearby gates; restart and jump repeatedly to check stable placement. Verify shadow cost and FPS on a phone separately from source geometry budgets. Publish new branch builds only to `dev/`; previous publication and source-only reviews are historical and do not establish phone pixels for this request. The user selected `gpt-6-astra` at high effort for implementation and final mesh/visual review. Record implementation, smoke-check, deployment and user sign-off evidence separately; F-054 is now Done by the recorded user acceptance; this is its retained smoke-check procedure. The current cloud Chrome session cannot create a WebGL2 context, so it provides no rendered likeness or FPS evidence.

## F-064 cow candidate and deployment hold

`art_update_cow` starts from main `396121d`. Compare cows with sheep at ordinary play zoom on a mixed-species meadow (public 4 onward): cows should read 1.5× in linear torso size, retain clay shading and show the Holstein coat, pink muzzle, dark ears, small ivory horns and cloven feet. Walk/turn a mixed flock, cross a bridge and opened gate, pause/resume, restart/jump and deliver cows; check leg pose, grounding, culling and cleanup. Source tests are not rendered appearance or FPS evidence.

Novy explicitly held deployment on 18 October while reviewing another change on dev. Commit/push source only. Do not publish the cow branch until a new user deployment instruction; preserve the current dev build.

## Cow integration and deployment authorization — 18 October 2026

Novy requested merging current main into `art_update_cow` and publishing to dev at 16:54 America/Creston; this supersedes the prior deployment hold. Merge main `0e62198` with cow source `e8c3c34`, preserving the accepted minimal HUD/top-center minimap and Buddy updates. Cow tracking is renumbered **F-064** because main already owns F-057 for minimap improvements. F-064 stays Review pending appearance sign-off. Source checks/publication evidence will be recorded separately.

## F-064 cow size smoke checks

On mixed/larger herds check a visibly 25% longer torso and random stable cow sizes spanning the revised base to125% uniformly in height/width/length. Four discrete choices are possible; small herds need not show every choice. Confirm legs remain attached during walking/turning and largest cows cross bridges/open gates and enter the target with full-body clearance. Pause/restart/jump must preserve coherent poses with no new geometry/material batches for size. Collision, admission and QA positioning use selected size; phone appearance/FPS still need user evidence.

F-064 coat smoke check: compare cows of the same size for different cream/black patch placement and coverage. Follow a cow out of view and back, pause/resume, and restart the meadow; its coat should remain stable. Both horns sit slightly farther forward without clipping into the eyes. Check QA tints, all size variants, moving legs and herd performance at ordinary phone zoom; automated source checks do not establish native appearance/FPS.

F-065: `herd_turning_visual` contains the isolated renderer-only turn-rate/pivot-gait candidate. 333 regression checks (332 full plus added matrix check), both build modes and docs pass; independent review 10/10. Publication and user visual acceptance remain pending.

## Buddy containment smoke checks — 19 October 2026

F-COMP-009: with Buddy tiers1/2/3 active on public QA20/24/28, leave his selected group by more than18m, then approach within14m. Try staying nearby on the opposite river bank or behind a closed fence/gate, then return through an opening. Buddy should patrol the group's perimeter and contain its current area while unattended, then resume ordinary support when Pip returns. A tree alone should not trigger barrier separation. Compare mixed sheep/all cow sizes, wider groups, splits/merges, no Buddy, stray retrieval and already committed bridge crossings.

Watch stationary grass/bush livestock lower their heads after roughly seven seconds. Buddy's passing patrol must not repeatedly spook or translate a calm group. Moving/pressured animals raise their heads; continuous drift does not count as staying in place. Paths, bridge decks and barn floors remain excluded. Pause/resume/background, restart and level jumps must preserve frozen or fresh containment/settling state appropriately. Source tests do not establish native phone motion or FPS. Publication and acceptance are recorded separately.

## Natural containment correction smoke checks — 19 October 2026

F-COMP-010: on a large mixed meadow, leave Pip stationary far from Buddy's selected flock. Compare grass and path cases: livestock should settle with varied headings, occasional staggered short steps and extended calm grazing on edible ground. They must remain together locally without becoming a frozen aligned formation or translating continuously. Buddy should alternate deliberate checks and watching pauses rather than circle endlessly; induce a small edge drift and verify useful repositioning. Watch all cow sizes and crowded groups, river/fence edges, already committed crossings, tier-3 retrieval and Pip's return.

Drag/release, cancel and lose touch/pointer capture; Pip must stop promptly without an accidental bark. Unrelated pointer events must not steal the active gesture. Idle Pip must stay put while Buddy moves. Pause, background/resume, restart and QA jumps must freeze or replace transient movement/resting state correctly. Native phone feel/visual diversity remains for Novy's playtest; module metrics are source evidence only. Use the standard checked builds and Deploy Flock workflow above; no custom deployment fallback.

## Buddy branch main integration — 19 October 2026, 17:43 America/Creston

`buddy_behaviour` incorporates main `7d848bc`, retaining the natural containment and input fixes from `753159a`. The standard workflow versions, shared root/folder instructions and accepted delivery evidence above are now available on this feature branch. Runtime files are unchanged by this integration. The successful connector dispatch recorded in F-OPS-003 establishes the workflow on GitHub; this Codex session still lacks an exposed dispatch action and must use the documented Actions UI handoff if deployment is requested. Source integration alone does not publish a new dev game.

## Crossing bottleneck checks (F-HERD-005, F-WORLD-001) — 20 October 2026

`npm run measure:chokepoints` runs `scripts/measure-chokepoints.mjs`: a scripted player herds seeded levels and prints, per bridge, gate and destination entrance, the reversals and stalled seconds per animal. Pass levels and seeds as comma lists, for example `npm run measure:chokepoints -- 16,21 default,1001`. A finished run takes a few seconds to about 30 s; a run that never finishes simulates the full 600 s and takes about a minute, so several levels and seeds can take many minutes. The scripted player herds the rearmost animal, except that an animal far off the trail ahead of the flock does not count as rearmost, and Pip keeps its current target unless another animal is at least 3 m further back. Use it to compare tuning before and after a change; it is not part of `npm test` and is not human or device evidence.

Phone smoke checks on the dev build: on public QA 16, 21 and 31 push the whole flock across both rivers. At each bridge mouth the flock should funnel into two or three lanes and walk on without the front animals bouncing back. Push from an angle so animals land beside the deck end: they should slide along the bank into a lane rather than press into the post. Step Pip between the flock and a bridge before the flock reaches it: the flock should turn back. Repeat at the gate and the pen entrance, with cows of every size, and pause/resume and restart during a crossing. Check that the longer stretch before the gate on large-herd levels reads naturally.

## Buddy/chokepoint integration checks — 20 October 2026

On `buddy_behaviour`, main `75ad6e1` and Buddy `368c452` are combined. With Pip far away, watch Buddy contain a flock beside a narrow bridge mouth and open gate: resting animals must not gain approach pressure, queue, or launch onto a deck. Already committed sheep/cows must finish on dry ground before settling locally; Pip's return resumes ordinary herding. Preserve natural individual headings/browsing, seven-second edible-surface grazing, pointer cancellation, physical collision and attended delivery. Source tests are not phone-fun, touch, native rendering or FPS evidence. Source integration does not publish a build.

## Buddy accepted merge handoff — 22 October 2026

Novy’s “Looks good. Merge to main and close the tickets” accepts F-COMP-001/002/003/007/009/010 for dev runtime `17f648d` / Pages `45110fa`, on `buddy_behaviour`. Full issue details and completion/publication evidence move to [Closed issues](ISSUES_CLOSED.md#buddy-user-acceptance--22-october-2026); these six are Done. Existing smoke-check procedures and older pending statements above are historical and superseded for this accepted batch. Preserve F-COMP-004/005/006/008 and unrelated statuses. This closure changes documentation only and authorizes source merge to main, not production deployment. Runtime and saved progress are unchanged; no new native-device/FPS/audio measurement is claimed.

## Map generation review procedure — 22 October 2026

Follow-up feedback: verify goals in both left/right L arms and U/Z/abstract routes requiring actual corner travel. Walk the largest cows and Buddy around inner corners and every branch, including against normal travel and split-flock recovery. At public 60+, inspect the starter field's denser tree groves from ordinary phone zoom; they must not seal off usable land, obstruct spawns/pads or intrude into route clearance. Compare quiet and more meandering river variants, bridge perpendicularity, dry turning room and the increased gap before interior fences. Move Pip sideways, vertically, diagonally and in reverse with the herd far away in portrait/landscape: Pip should stay near the screen center. Pause, restart, rotate and jump levels. Record visual density, fun, touch feel and phone performance as pending until observed on device.

Branch `map_generation_improvements` covers F-031/F-032/F-034/F-038. Compare early public levels 1–5 with later meadows in every compass direction. Inspect late angular/L-shaped boundaries, fence/ground/minimap agreement and concave corners; verify the local minimap scrolls with Pip, clamps at map edges and clips offscreen roads/markers while the goal-direction arrow remains useful; Pip, all cow sizes and Buddy must remain on playable ground. Follow every bridge/gate branch and the full ungated alternative on a gated map; no panel may appear before public level 20. Restart a meadow to confirm seeded layout and wall choice.

On an operable gate, guide Pip onto each red pad from its own side, confirm both turn green and the opening becomes physically passable. Leave both pads before returning to close it; holding contact must not repeatedly toggle. Try closing while a cow or Buddy occupies the panel and verify safe refusal, then clear the passage and retry. Confirm helpers never activate pads and straight centerline herd traffic does not accidentally toggle them. Repeat with wood/stone, rotated maps, pause/resume/restart and normal touch/keyboard controls. Check the minimap after each successful change.

Assess later pacing with no helper and active Buddy tiers, including split-flock retrieval and attended delivery. Source clearance sweeps and headless journeys do not establish human difficulty, touch feel, appearance or phone FPS. Development publication remains a separate requested action; production merge/root publication requires explicit authorization.

### P1 test map — 24 October 2026

`tests/herd-personality.test.js` covers deterministic traits, unattended spread/barriers/control, relaxation and saved mixed-herd arrival. `tests/herd-pose.test.js` covers gesture timing, threat/grazing priority and owned instance resources. `tests/bark.test.js` covers charges and pause/recovery state; audio/progression/UI/QA integration tests cover actual wiring. `tests/river-contrast.test.js` and `tests/wildlife-legs.test.js` cover flow data and live limb instances.

## Editing area configuration — 27 October 2026

F-ARCH-001 introduces the eight documented area files in `src/config/`. Read the [ownership and resolver contracts](ARCHITECTURE.md#module-ownership-and-validated-area-configuration--27-october-2026) before changing a setting. JSON is imported and validated when its owner initializes; the application does not watch or fetch settings at runtime.

### Change a value

Find the setting in the area owned by the behavior you intend to change. Keep its `_comment` useful: state the unit, meaning and any relevant invariant. Edit `value` within its documented inclusive bounds, preserving the primitive type and array length. For example, `gameplay.json` contains:

```json
{
  "simulation": {
    "dogSpeed": {
      "value": 7.8,
      "_comment": "Base Pip running speed in world units per second before upgrades.",
      "min": 0,
      "max": 30
    }
  }
}
```

This is an excerpt, not a replacement document. Preserve all other keys. JSON does not permit trailing commas or source comments; `_comment` is the setting documentation.

A consuming module uses the same explicit contract every time:

```js
import settings from './config/gameplay.json' with { type: 'json' };
import { resolveConfig } from './config/resolve.js';
import { CONFIG_CONTRACTS } from './config/contracts.js';

const GAMEPLAY = resolveConfig(settings, 'gameplay', CONFIG_CONTRACTS.gameplay);
```

### Change a bound or add a setting

Change `min` or `max` only after checking every calculation that consumes the value and testing the new supported range. Widening a bound is an application change. Do not remove validation to accept a value. Required keys, primitive types and array lengths live in `contracts.js` and stay independent of editable JSON bounds.

To add a setting, give it a documented descriptor in the owning area, add its explicit contract entry, and replace the owner-local literal with the resolved value. Keep defaults identical when extracting a constant. Leave mathematical, hash, epsilon and geometry identities beside their algorithms. A fixed campaign limit of 100 cannot be extended safely by editing JSON alone; coordinate profile migration, level selection and rewards.

### Rebuild and verify

Install dependencies with `npm ci` in a fresh checkout using Node.js 22 or newer. Run focused tests for the changed owner and configuration validation, then `npm run build:checked:dev`. That shared command checks documentation, the full test suite, release QA exclusion and development QA inclusion. After editing this guide or another published page, run `npm run docs:check`, and republish with `npm run docs:publish` once the change is merged into `dev`.

Reload the rebuilt application to use the new immutable values. A startup error names the invalid area and path; repair that descriptor or its intentionally changed contract before proceeding. Preserve pause, resume, restart, persisted progress and seeded behavior when extracting or moving configuration. Record actual browser, phone, rendering and listening checks separately from automated results. F-AUDIO-003 remains Open; this refactor does not establish audio launch recovery.

## P2 UI candidate device smoke checks - 28 October 2026

On a phone, test fresh, returning, completed and reset profiles: Start/Continue destination, 20-level selector paging, locked/completed/current states and preserved browsing page. Verify reset remains in settings and still confirms before clearing. Compare current/next costs, unlock labels, inactive-owned messaging and Buddy/bark illustrative previews; ensure preview motion does not trigger real bark or purchases. Observe initial load, slow-load prompt, retry and WebGL2 failure surface; check safe areas, short landscape, reduced motion, focus and that input cannot pass through loading. Confirm the showcase does not change campaign timer/rewards and Buddy appears only when eligible. During play, test bark ready feedback and minimap state shapes/colors while animals split and deliver. Check numbered tips at top, joystick idle at viewport center/bottom-third and relocation/restore after touch release, cancel, lost capture, resize, pause and background; verify QA control is bottom-left and absent in release. Confirm circular map edge clipping and actor readability. Record rendered appearance, touch feel and FPS only after native observation. Source candidate focused checks passed (loading 5, landing 5, minimap 6, UI/QA 55); local native-browser preview timed out, so these device checks remain pending.

On Windows, invoke the checked build through `npm run build:checked:dev` or `npm run build:checked:production`, which supplies `npm_execpath` for the Node-based npm invocation. The direct `node scripts/build-checked.mjs` form is used by Linux CI; it is not the Windows entry point.

## F-UI-015 landing and presentation smoke checks - 28 October 2026

Compare the follow-up with the supplied screenshots in phone portrait and landscape. Numbered tips must sit immediately below the circular minimap without covering mission status, Pause or movement controls; dismiss/reopen tips and rotate the screen. Check that the previous upper-screen color fade is absent and that the 25% vibrancy increase keeps weather, paths, rivers, actors and HUD readable.

Reload or quit to landing repeatedly: field size and flock presentation should vary, with the complete appropriate flock spread safely over grass. Animals should graze immediately with varied headings rather than line up or face one direction. Watch Pip wander slowly without moving the livestock, crossing barriers or walking through them. Background/pause and return, then Start/Continue, replay and quit; saved progression, bolts, upgrades and delivery timers must remain correct. Confirm reduced-motion handling and no accumulating renderer/audio loops. These are pending observed-device checks, not claims derived from source tests.

## F-UI-016 phone smoke checks - 28 October 2026

Verify original-scale landing framing in both orientations; watch camera move slowly between occupied areas, never zooming to encompass the map. Observe both Pip and decorative Buddy moving and resting while livestock remain calmly grazing across fields. Pause/background and resume without camera jumps, accumulated movement or progress/reward changes. Compare Safari and Home Screen launch status-bar region behind clock/signal/battery. Confirm a flat system-bar presentation, legible icons and safe-area controls; test existing installation and fresh installation only if cached configuration persists. Record device/OS and actual result; metadata tests do not establish native status-bar behavior.

## P2 UI acceptance and main merge — 28 October 2026

Novy explicitly accepted the implemented `feat/p2-ui` batch and requested main merge and sign-off. Eighteen Review items move in full to [Closed issues](ISSUES_CLOSED.md#p2-ui-user-acceptance--28-october-2026). Accepted source `92d75228e8e4835e000af96ae7725811c0fa3ae8` is ahead of main with no divergence; exact source CI 40820686979 succeeded. Runtime is unchanged by closure. Earlier pending acceptance wording is historical; no new physical device or FPS result is claimed. Terrain and unrelated open defects remain active. This merge does not publish production. Closure uses the session model and inherited effort; fresh documentation review and regenerated documentation validation follow.

## In-water vegetation smoke checks — 28 October 2026

F-WATER-002: compare many seeded levels and restart each to confirm stable presence/placement. Most water bodies should have no new in-water plants; eligible bodies show varied standing clumps concentrated toward their edges. Inspect bends, both banks and bridges in sun/rain/storm: entire clumps remain in water and crossing entrances/decks stay clear. Check shadows, legibility and pause/restart/level changes with no accumulation. Check portrait/landscape on a phone and measure performance separately; source tests cannot establish appearance or FPS.

## Grass/reed baked-shadow smoke check — 28 October 2026

Compare the supplied recording with the corrected branch on the same phone. Slowly pan/turn the camera around in-water reeds and bank/field grass in portrait and landscape; static silhouettes must stay fixed without shadow-map shimmer. Inspect both banks, curved water edges and bridges: water shadows stay inside water and off decks. Confirm obstacle wakes continue moving with current/weather, plant placement remains seeded and animal shadows remain dynamic. Restart/jump levels and check resource stability. Automated geometry/flags checks do not establish observed elimination of flicker; native WebGL/device verification remains pending.

## F-WATER-002 grass/reed shadows removed — 28 October 2026

Novy explicitly requested removing grass/reed shadows and deploying to dev, with “No need for blind review.” This is an explicit blind-review waiver for this change. Field grass, bank reeds and in-water clumps neither cast nor receive realtime shadows; all baked vegetation shadow creation and unused helper/configuration are removed. Preserve standing plants, seeded placement, animated obstacle wakes and other scenery/animal shadows. Earlier baked-shadow requirements are superseded by this request. Validate shadow absence through camera travel and level replacement, full regression and both artifact modes; device appearance remains separate. Authorized destination is `/Flock/dev/`, not production or main merge.

## F-WATER-003 natural vegetation and rocks — 28 October 2026

Novy requests slender multi-blade grass/reed clumps everywhere, randomized bank spacing/offsets and randomly placed rocks across more of the water width. This supersedes fixed paired bank reeds and single broad ground cones. Preserve 20% per-water-body plant eligibility, in-water edge bias, no plant shadows, bridge/body-clear geometry, seeded restart and current/weather-responsive obstacle wakes. Validate distribution and actual rendered-scene instance contracts without claiming device appearance/FPS; phone portrait/landscape pan in sun/rain, restart and bridge approaches remain manual smoke checks.

## F-WATER-003 downstream reed curvature — 29 October 2026

Some in-water reeds now have a gentle quadratic bend in the local downstream direction shared with obstacle wakes. Other stems remain upright; brown heads follow the bent tips. Geometry is created once per level and uses one additional bounded instanced batch, with shadows still disabled and no simulation changes. Check varied river headings, bends, restart, water edges and camera movement on device; appearance and FPS remain pending.

## Terrain test ownership — 29 October 2026

`tests/terrain.test.js` checks independent seeded terrain, the first-five-level flat boundary, configured cap rejection, continuous analytic gradients/relief, full-width submerged river beds and downhill surfaces, smooth graded deck landings, all cow-size route/crossing clearance, and lowland/slope pool eligibility. It samples all 100 campaign indexes with default and four compass-oriented custom seeds; it does not prove every possible 32-bit seed or rendered smoothness. `tests/terrain-view.test.js` covers presentation geometry and support when present; rendering integration remains covered by `tests/render.test.js` and weather by `tests/water-effects.test.js`.

## Pasture correction test map — 29 October 2026

`tests/pasture.test.js` owns shared rough-selection, physical rock bounds/blocking, route/spawn/goal/water clearance and dimensional grass/rock geometry budgets. `tests/render.test.js` verifies the public-level-6 scene has overgrowth instances without flat discs, single tint, grounded rock geometry and replacement cleanup. `tests/terrain-view.test.js` verifies the exact rendered-grid height sampler used by shallow pools. Full-world/cow journey tests remain integration gates.

## Dirt and rock cliff test map — 23 December 2026

FLOCK-147. `tests/cliff-contours.test.js` projects actual W-4 mesh contour tangents through the configured camera against lip and foot. `tests/cliff-profile.test.js` covers broad dirt tops, soft dirt and sharp rock lips, rendered rock-rim alignment, loose-rock size, exterior height continuity across all 13 cliff levels (1, 7, 21, 26, 28, 33, 44, 48, 54, 63, 77, 98, 99), and rock flank rounding past the stone taper. `tests/outer-landscape.test.js` covers elevation-based layer coordinates, separate rock masks and fold/clearance coverage across every campaign cliff level. `tests/tsl-node-graphs.test.js` builds both WGSL and GLSL material graphs, checks branched cliff shading, and validates `meadowGeometry` vertex attribute formats and the 8-vertex-buffer limit against Three's `WebGPUBackend.attributeUtils`.

Meadow geometry triangle counts before and after FLOCK-147:

- Level 7: `72,254` → `74,312` (`+2.8%`).
- Level 54: `53,310` → `58,398` (`+9.5%` across 6 rock cliffs, capped at `pieces <= 8` on rock edges).

These are source-level checks, not visual or phone performance evidence.

## Expanded rolling-terrain limits — 29 October 2026

Novy explicitly authorizes up to30-degree slopes and4.5m total height difference in the playable area, superseding the earlier12-degree/1.5-unit limits. This changes the actual generated terrain as well as its supported bounds; it is not approval to claim a larger hill from configuration alone. Retain smooth slope transitions/no visible triangulation, grounded livestock and correct hover clearance, terrain-following fences/gates/structures, safe routes and coherent downhill rivers/level lowland pools. Large standing pools still require grades below3degrees. Keep firstfivelevels flat unless separately requested. Blackflatground vertex-color regression is part of this same candidate. Previous source reviews/builds of the lowerrelief terrain do not validate the expanded scope; rerun focused/full checks and freshmediumreview, with high implementation. New visual/phoneacceptance remains pending.

## F-INPUT-001 phone smoke checks — 29 October 2026

In phone portrait/landscape and the smallest supported viewport, compare the doubled ring and 84-pixel travel with the previous joystick. Slowly drag from center through 85%, then to/beyond the rim: speed should increase logarithmically and stay maximum over the last 15%; thumb remains under the drag until clamped. Check all directions, nearby bark/QA controls, safe areas, floating touch origins near screen edges, pointer release/cancel/lost capture, pause/background, resize, restart and keyboard controls. Device layout and touch feel remain pending; automated controller tests do not establish those results.

## Reusable workflows and tools — 6 November 2026

On the fourth occurrence of a task, save or extend a repeatable workflow and reusable tools before handoff. Count demonstrated repeats across sessions, consult the [tool catalog](../scripts/README.md) first, and preserve useful scratch scripts under `scripts/`. Document prerequisites, commands/APIs, inputs, outputs, side effects, verification and limits. Python, Node.js or another suitable language is acceptable; prefer the existing project toolchain for delivery tooling.

F-OPS-005 audits the existing delivery flow: checked builds, documentation generation/checking, artifact validation, scoped publication, live hashes, icon generation and chokepoint measurements already have tools. Repeated publication records under `docs/validation/` establish the recurrence threshold for deployment. The remaining inline preflight and native Pages polling are now `scripts/check-deploy-target.cjs` and `scripts/wait-for-pages.cjs`, called by Deploy Flock. Checkout with credentials disabled now precedes the extracted preflight so the checked-in file is available; preflight still precedes dependency installation, build and publication. Unknown environments and non-branch refs fail closed.

The wait tool retains exact Pages-commit selection, immediate native-error failure, bounded polling and all-file live hash verification with CDN retries. Focused coverage is `node --test tests/deploy-pages.test.js tests/deployment-workflow.test.js`. All agent repository access stays connector-only; no deployment or merge is authorized by creating these tools. Checks simulate API states and do not establish native Pages, live deployment or device behavior.

## Reusable workflow acceptance — 6 November 2026

Novy accepted F-OPS-005 by requesting main merge. The complete task and evidence move to [Closed issues](ISSUES_CLOSED.md#f-ops-005--repeatable-workflows-and-reusable-tools). Source CI `42313750618` passed for `adf8c8c`; the rule, catalog and extracted helpers are accepted. This authorizes source merge, with no production publication requested.

## Odd vegetation smoke checks — 9 November 2026

F-VEG-001: inspect field/bank/rough pasture and in-water clumps at QA camera close view and normal phone zoom, in portrait/landscape. Count odd3–11 stems and compare mixed heights; no standalone modeled blades. On public6/12/14 compare varied grass bank distances, denser eligible water, full wet footprints, bridge gaps, downstream curved reed heads and shadow absence. Restart/jump/pause and verify resources remain stable. Rendered appearance and phone FPS pending; headless geometry tests are separate evidence.

## Frame-time baseline — 19 December 2026

In a development build, open QA and enable **Frame timing**, then resume play. The fixed readout refreshes at most twice a second and shows the latest 600 frames: mean and p95 milliseconds for simulation, scene update, render submission and their CPU sum, mean draw calls/triangles, and GPU timing where WebGL 2 exposes disjoint timer queries. GPU timing is `n/a` when unavailable. Render submission is subtracted from the scene span. Paused frames still measure rendering; resume before comparing gameplay performance.

For a repeatable capture, run `node scripts/frame-baseline.mjs --url http://localhost:4173 --levels 1,24,38 --seconds 20` against `npm run build:dev` plus `npm run preview`. Omit `--url` to start local development Vite. Level 38 is the largest generated boundary area. See the [capture tool runbook](../scripts/README.md#frame-time-baseline--19-december-2026) for inputs, output locations, workload and limits. QA exposes `window.flockFrameProfile.start()`, `stop()`, `reset()` and `summary()`; start records without showing the overlay. The checkbox also records while visible; stop removes the probe only when the checkbox is off.

Windows Chrome hardware baselines on FLOCK-99 and Android/iOS performance checks are pending. Headless tests establish aggregation and release isolation, not rendered appearance or phone FPS.

## WebGPU default device smoke checks — 21 December 2026

FLOCK-105 makes `WebGPURenderer` the default in every build ([architecture](ARCHITECTURE.md#webgpurenderer-by-default--21-december-2026)). Headless tests only build the node graphs; everything below is pending until someone observes it on the device. Record the device, browser, build SHA, the backend shown in QA (**Renderer** row) and the frame-time numbers on FLOCK-105 or FLOCK-106.

On each platform in ADR 0003's matrix (Chrome and Edge on Windows, Chrome on Android 12+, Safari on iOS 26+, and an older browser without WebGPU), open the `/Flock/dev/` build:

1. **Backend.** Open QA and read the backend: WebGPU where the platform has it, WebGL 2 elsewhere. Switch the QA renderer to **WebGL 2 backend (forced)**; the page reloads with `?forceWebGL=1` and shows WebGL 2. Switch back to **Automatic**.
2. **Look, on both backends.** Play public levels 1, 6, 12, 24 and 38 in portrait and landscape. Compare with the pre-flip build: grass-to-soil on steep banks with its bump, valley and hill shading on rolling levels, road ends fading out, the environment saturation, baked static shadows under trees, fences, bridges and barns with live shadows on animals and gate panels, river wakes moving with the current and weather, tree trunks and branches the right width with matching shadows, sheep and cows moving ears, tails, eyes and jaws (shadows too), and each kennel dog's coat colours, with two different coats in one meadow.
3. **Previews.** Open the kennel and the meadow party picker: dogs appear and animate, switch selections, then leave and return. With reduced motion, poses stay still.
4. **QA contours.** Turn on **Terrain contours** on a rolling level: thin lines every 0.5 m, bold every 2 m, none on flat levels; turning them off restores the meadow.
5. **Frame time.** Enable **Frame timing** or run `node scripts/frame-baseline.mjs` (add `?forceWebGL=1` to `--url` for the WebGL 2 backend) on levels 1, 24 and 38, and compare with the FLOCK-99 baseline on the same machine. ADR 0003 holds the flip if any device is slower or renders wrongly.
6. **Failure screens.** In a browser with neither WebGPU nor WebGL 2, the loading screen reports that graphics are unavailable and offers a retry; no console errors on a normal start.

## Landscape viewport checks — 21 December 2026

Requirements: [landscape phone viewports and no vertical scrolling](REQUIREMENTS.md#landscape-phone-viewports-and-no-vertical-scrolling--21-december-2026). Run `node scripts/ui-viewport-check.mjs` (add `--out <folder>` to keep the screenshots; see the [runbook](../scripts/README.md#ui-viewport-check--21-december-2026)) after any change to a screen's layout or CSS, and read the screenshots as well as the findings. A clean run is required for the UI overhaul stories that own each screen once they land. It runs in Chrome with device emulation, so it neither shows real notch or browser-bar behaviour nor replaces the phone checks below, which are pending until someone observes them.

On at least one small phone (about 568 to 667 px wide), one tall-notch phone and one 21:9 phone, in landscape and with the browser bars showing:

1. **Fit.** Open the landing page, meadow selector, kennel, team picker, an in-game level, the pause menu and the results screen. None needs a vertical swipe to reach any button or text, and nothing is cut off.
2. **Safe areas.** With a notch or cutout on either side, no control or text sits under it; the joystick, Woof button, minimap and pause button stay clear of the rounded corners and the home indicator.
3. **Touch.** Every button can be hit with a thumb without hitting a neighbour; text is readable at arm's length.
4. **Rotation and bars.** Rotate away and back, and show and hide the browser bars: layout settles without overlaps.

## Icon and tooltip device checks — 21 December 2026

FLOCK-69. Headless tests cover the modules in jsdom; touch feel and appearance are pending until someone observes them on a phone. Record the device and result on the Jira issue. After drawing or changing an icon, also run `node scripts/icon-bounds-check.mjs`; exit 0 means no icon's stroke leaves its viewBox.

1. **Long-press.** On a phone in landscape, long-press the sound and kennel buttons on the landing page and the pause button in play: a tooltip appears above (or below at the top edge) after about half a second, is fully inside the screen and clear of any notch or cutout, and the control does not act when the finger lifts. A later normal tap still works. The system text-selection or context menu does not appear.
2. **Play is untouched.** During a level, hold and drag the joystick, double-tap to woof, steer on the canvas and hold the Woof button: no tooltip appears and steering, barking and the cooldown behave as before.
3. **Dismiss.** Tap elsewhere, scroll the kennel and open a menu: the tooltip closes each time. With a hardware keyboard, Tab to a button (tooltip shows), press Escape (tooltip closes and the pause menu does not open), press Escape again (menu opens).
4. **Icons.** Check every screen at arm's length: sound on and off, pause, tips, weather (sun, breeze, light rain, heavy rain, storm on the levels that use them), the Woof dog, the joystick arrows, close buttons, the meadow lock and check marks and the results star each read as what they stand for at 20 to 32 px.
5. **Reduced motion.** With reduced motion on, tooltips appear and disappear without sliding or fading.

## HUD status pill device checks — 21 December 2026

FLOCK-79. Headless tests cover the markup, the CSS rules and the contrast pairs; appearance is pending until someone observes it on a phone. Record the device and result on the Jira issue. Run `node scripts/ui-viewport-check.mjs --screens hud` first and read the screenshots.

1. **Status pills.** In play on a small phone (about 568 px wide) and a tall-notch phone, the top-left weather and flock count pill is readable at arm's length over dark trees and bright grass, clear of the notch, and the count never wraps on a long flock such as 100/100.
2. **Countdown.** Deliver one animal: a small clock pill appears under the count and counts down. At 10 s it turns coral and pulses gently; with reduced motion on it stays coral and does not pulse.
3. **Weather.** On levels with each weather, the icon changes (sun, breeze, light rain, heavy rain, storm). Long-press the icon: its tooltip names the weather. Steering with a finger that starts elsewhere never opens a tooltip.
4. **Minimap and cluster.** The map has a cream ring and the goal arrow shows over it. Pause sits in the top-right corner beside the map and Help stacks under it with 8 px between them. Nothing moves when `?` appears or hides, Help never touches the tip panel or the map, and the corner is clear of any notch.
5. **Level number.** Over dark trees, bright sand and water the level number stays crisp.
6. **Frame time.** The HUD adds no visible hitch on a mid-range phone at 60 FPS.

## Modal accessibility device checks — 21 December 2026

FLOCK-70. Headless tests and a Chrome run over the DevTools protocol cover the behaviour on desktop; screen readers, a hardware keyboard on a tablet and phone feel are pending until someone observes them. Record the device and result on the Jira issue.

1. **Background is unreachable.** Open the pause menu, kennel, meadow list and team picker. With TalkBack or VoiceOver, swipe through the screen: only the dialog is announced, with its own heading as the name ("Paws for a moment", "Dog kennel", "Choose a meadow", "Meadow 1 team"), and none of the wallet, sound, pause, play or choose-meadow buttons behind it.
2. **Keyboard.** With a hardware keyboard, Tab and Shift+Tab cycle through each dialog without leaving it, including the aria-disabled kennel buttons and the meadow strip. Open the restart confirmation from the pause menu: the name changes and the page stays unreachable. Close it and the opener has focus again.
3. **Reduced motion.** Turn on reduce motion in the system settings: the level title, buttons, loading screen, tooltips and the upgrade preview show no movement.
4. **Contrast outdoors.** In bright light, read the counter, tips, labels and Woof button on the HUD, and the joystick against light and dark grass.

## Woof and joystick device checks — 21 December 2026

FLOCK-81. Headless tests cover the markup, CSS rules, contrast and controller wiring; the look and the feel are pending until someone plays on a phone. Record the device and result on the Jira issue. Run `node scripts/ui-viewport-check.mjs --screens hud` first and read the HUD screenshots.

1. **Woof icon.** At arm's length the Woof button reads as a barking dog with sound waves, with no text, at 568 x 320, 844 x 390 and 960 x 412. The cooldown ring fills clockwise and the button greys while it recharges.
2. **Charge pips.** With a bark-tier-3 dog two pips show under the dog. After one bark one is filled; after the second both are empty and the ring recharges; both fill when it is ready. A one-charge dog shows no pips.
3. **Bounce and flash.** Each bark, by button, Space or double tap, gives one short bounce. With reduced motion on there is none. The honey ring flashes when Woof becomes ready.
4. **Held press.** Hold Woof for a second: it barks once (as before), nothing opens, and it repeats only as it always did. On a desktop, hover shows "Woof (Space)" and Tab focus shows it too.
5. **Joystick size and steering.** On a 390 px tall phone the ring is about 150 px across, rests bottom-left clear of the notch, and floats to wherever the thumb lands. Drag it slowly and fully: the speed for a given drag feels the same as before the change, and the thumb never leaves the ring.
6. **Ring visibility.** In bright light the ring is easy to see on light and dark grass.
7. **Two thumbs.** Steer with one thumb and bark with the other: neither interrupts the other.
8. **Status pills.** Touch the weather, count and timer pills: the joystick does not jump there and steering does not start. A long press on the weather icon shows its tooltip.
9. **Desktop.** On a desktop with no touch screen the joystick is a faint ring until you press and drag on the canvas or the ring, then it lights up and follows. A touch laptop or a tablet with a mouse keeps the full ring.

## Modal shell device checks — 21 December 2026

FLOCK-71. Headless tests and a Chrome run over the DevTools protocol cover the layout and the event rules; touch feel and real screens are pending until someone observes them on a phone. Record the device and result on the Jira issue.

1. **Header on a short phone.** In landscape, open Choose meadow, the kennel (the Kennel button on the landing screen), the team picker (Play), the pause menu and the restart confirmation (Pause in a meadow, then the small reset icon in the footer). Each shows one row: icon, short title, bone balance where it applies, and one top-right button at least a thumb wide. Nothing clips under the notch or the bottom edge, and the card nearly fills the screen height with a thin margin.
2. **Close or back.** The kennel and team picker opened from another dialog show a back arrow and return to it; the ones opened from the landing screen show a cross. The Results dialog has no close button.
3. **Backdrop tap.** Tap the dim area beside Pause, Choose meadow, the kennel and the team picker: each closes like its button, and the joystick, Woof button and the HUD behind it do not react. Drag from inside the card to outside, and press the backdrop and slide onto the card: nothing closes. Tap beside the restart confirmation and the Results dialog: nothing happens.
4. **Bones.** The bone count looks the same on the landing screen (tap it: the kennel opens), in the kennel, team picker and results, and as the badge on the pause menu's Kennel tile, also with a five-digit balance, and drops as you train a dog or open a partner position.
5. **Landing screen.** With a hardware keyboard, Escape on the landing screen opens nothing; the FLOCK title is plain text. Escape during play opens Pause, and in a dialog closes it or goes back.

## Team picker device checks — 21 December 2026

FLOCK-78. Tests and a Chrome run at 12 viewports cover the markup, the rules and the fit; the look, touch feel and preview are pending until someone observes them on a phone. Record the device and result on the Jira issue.

1. **Fit.** Open the team picker in landscape on the smallest phone you have, with and without browser bars and on a notched phone. The crew, three position cards, the Kennel icon and Enter meadow are all visible with no vertical swipe, and the bone balance is not clipped. Choose a position: the dog strip appears without pushing Enter meadow off the screen.
2. **Cards.** A locked partner shows a lock and 20 or 40. A partner you can afford shows a bone price; tapping it opens it, selects it and lowers the header balance. With too few bones, the price is quiet and a tap (or long-press) explains why and spends nothing.
3. **Dog strip.** With many dogs, the strip swipes sideways, the faded edge shows where more are, and the focus ring is not cut off. Long names end in an ellipsis; same-name dogs show a number.
4. **Preview.** The dogs on the left are whole, not clipped, with one, two and three on the team, and keep animating after you swap a dog.
5. **Kennel shortcut.** Open a partner in the picker, then tap the Kennel icon (its tooltip says unsaved changes are discarded). Nothing is charged. Adopt or train, then go back: the picker is for the same meadow, shows the new balance and dogs, and the partner you opened is closed again. Try it from the landing page, Meadows, Pause (Restart this meadow) and Results (Replay and Next); the header back button in the picker still goes where it did.
6. **Leaving.** Close with the header button, Escape and the backdrop: nothing is charged and the game does not start.

## Pause menu device checks — 21 December 2026

FLOCK-82. The layout was checked in Chrome at all twelve viewports of `scripts/ui-viewport-check.mjs`; touch feel and real screens are pending until someone observes them on a phone. Record the device and result on the Jira issue.

1. **Fits.** In landscape in a meadow, tap Pause. Resume, five icon tiles (Kennel, Meadows, Restart, Home, Sound) and the small "Reset game" button are all visible with no scrolling and nothing clipped, on the shortest phone you have and on a tablet. Rotate while it is open: it still fits.
2. **Taps.** Each tile is easy to hit with a thumb without touching its neighbour. Resume returns to the meadow; Kennel, Meadows and Restart open their dialogs and come back to Pause; Home goes to the landing screen. A long-press on a tile shows its tooltip without activating it.
3. **Sound.** Tap Sound: the icon, the label ("Sound on" or "Sound off") and the green ring change together, the dialog does not flicker, and no tooltip opens. Music starts and stops.
4. **Reset.** The "Reset game" button (bin icon and label) sits under a line, away from Sound; long-press shows "Start over and erase all progress". Tapping it opens the confirmation; "Keep progress" returns to Pause.
5. **Landing.** The landing screen has no Pause button: Kennel, Choose meadow and the sound switch are its own buttons, and Reset game exists only here, in Pause during play.
6. **Bones.** The Kennel tile's badge shows the balance (try five digits) and sits under the "Kennel" label and covers neither the icon, the label nor the next tile.

## Meadow selector device checks — 21 December 2026

FLOCK-75. Headless tests and a Chrome run over the DevTools protocol (`node scripts/ui-viewport-check.mjs --screens meadows`) cover the markup, the rules and the layout at 12 viewports with zero findings; the look, touch feel and screen-reader output are pending until someone observes them on a phone. Record the device and result on the Jira issue.

1. **Fit.** Open Choose meadow from the landing page and from Pause, in landscape with browser bars showing and on a notched phone. All twenty tiles and the pager are visible with no vertical swipe and nothing is cut off.
2. **Touch.** Every tile, both chevrons, each page dot and the close button are easy to hit with a thumb without touching a neighbour.
3. **States.** On a mixed profile, completed meadows are green with a check, the current meadow has the warm ring, locked meadows are recessed with a lock. Meadow 100 shows all three digits. Long-press a locked tile: its tooltip says which meadow to finish first, and tapping it never opens the team picker.
4. **Paging.** The opening page holds the current meadow. The chevrons and dots change the page and the range badge; the chevrons stop at 1–20 and 81–100. Long-press a dot for "Meadows 21–40".
5. **Screen reader.** With TalkBack or VoiceOver, the dialog is "Meadows"; each tile says its number and state; changing the page announces "Meadows 41 to 60 of 100" and focus stays on the control you used.
6. **Flow.** Choosing a meadow opens team selection, and its back button returns to the same page with that tile focused.

## Results screen device checks — 21 December 2026

FLOCK-83. Headless tests and a Chrome run over the DevTools protocol cover the markup, the rules and the layout at 12 viewports; the look, touch feel and motion are pending until someone observes them on a phone. Record the device and result on the Jira issue.

1. **Fit.** Finish a meadow in landscape (and once with a sheep short, so time runs out). The stars, three pills and the button row are all visible with no vertical swipe, with browser bars showing and on a notched phone.
2. **Stars.** Every animal home shows three filled stars, at least half shows two, fewer shows one, none shows a paw. The stars pop in briefly and the buttons work at once. With reduce motion on, they just appear.
3. **Replay that earns nothing.** Replay a finished meadow and bring fewer animals (or none) home: the bone pill says Best, not +0. A first attempt that delivers nothing shows +0.
4. **Buttons.** Next (or Retry) and the three icon tiles are easy to hit with a thumb. Long-press each tile for its tooltip: Replay, the kennel with your bone balance, Home. Replay and Retry open the team picker; Home goes to the landing screen; the last meadow has Replay, not Next.
5. **Kennel dot.** After a first meadow the kennel tile shows a honey dot. Open the kennel and go back: it is still there. After a replay that earns nothing it is gone, and adopting a dog or training in the kennel never makes it appear; buying the offered item removes it.
6. **Choice.** Escape and a tap beside the card do not close the results.

## Landing screen device checks — 21 December 2026

FLOCK-74. The layout was checked in Chrome at all twelve viewports of `scripts/ui-viewport-check.mjs` for a fresh profile, a profile continuing at meadow 28 with 12,345 bones and a finished game; touch feel, tooltips and real screens are pending until someone observes them on a phone. Record the device and result on the Jira issue.

1. **Open meadow.** In landscape on a small phone (568 to 667 px wide) and a tall-notch phone, the landing screen shows only the FLOCK title, the Kennel and sound buttons at the top, and Play with Choose meadow at the bottom right. The dogs and flock are not covered, and nothing overlaps the title. On a tablet or desktop browser the Play capsule is visibly larger (about 65 px high on a 1024 × 768 tablet, up to 80 px) and still in the bottom-right corner.
2. **Play.** Play shows a solid triangle and "Play", plus a "Meadow N" badge once you have played. Tap it: the team picker opens for that meadow. After Home from Pause or Results, Play shows the next meadow and a keyboard (Tab) starts on it.
3. **Kennel.** The Kennel button shows a kennel icon and the bone pill (try a five-digit balance). Tap it: the kennel opens. Long-press: "Dog kennel · N bones".
4. **Sound.** The speaker icon flips with the setting and a long-press shows "Turn sound on or off". With sound on, the first tap anywhere starts the music if the browser blocked it.
5. **Choose meadow.** The icon-only button opens the meadow selector; a long-press shows "Choose meadow".
6. **No Pause or Reset.** The landing screen has no Pause button. Start a meadow: Pause and Help are in the top-right corner as before, and Pause has "Reset game".
7. **Legibility.** The title chip and both button groups read clearly over bright and dark grass at arm's length.

## Kennel training device checks — 21 December 2026

FLOCK-76. Headless tests and a Chrome run over the DevTools protocol (`node scripts/ui-viewport-check.mjs --screens kennel`, no touch-target findings) cover the markup, the rules and the layout; the look, touch feel and tooltips are pending until someone observes them on a phone. Record the device and result on the Jira issue.

1. **Three states.** On a profile at about meadow 7 with a few hundred bones, open the kennel. A skill you can train is a bright green button with a bone and a price; one you cannot yet afford is grey with a bone and a price; one that needs a later meadow is grey with a dashed outline, a lock and a number. Tell them apart at arm's length, and with the colour turned down.
2. **Tap for the reason.** Tap a locked button: "Unlocks at Meadow N" appears fully on screen and nothing is spent. Tap an unaffordable one: "Need N more bones". Tapping or long-pressing a skill icon says "Faster running", "Quicker turns", "Wider herding" or "Stronger woof". Tap elsewhere and it closes.
3. **Icons.** The four skill icons read as speed, turning, herding reach and barking at their drawn size.
4. **Buying.** Train a skill: the bones drop, a paw fills, and the next price or lock appears in the same place. With a keyboard or switch the focus stays on that skill. A fully trained skill shows a check and "Max".
5. **Fit.** At the smallest phone and with browser bars showing, check every skill button is easy to hit and the tooltip does not stay behind the header or off the edge. The kennel may still need a short scroll until FLOCK-77 lands.

## Toast and motion smoke check — 22 December 2026

Pending coordinator Chrome checks and real-device observation:

- At 568 × 320, 667 × 375, 812 × 375 and taller landscape sizes, DPR 1–3.5 and notch insets, trigger each gate toast and storage failure. Confirm the pill clears status, map, Pause, Help and tips, with no vertical scrolling and text at least 12 px.
- Trigger rapid messages and plain-string reset feedback. Confirm the leading icon, replacement, fresh timer and polite screen-reader guidance.
- Deliver animals separately and rapidly. Confirm the pop restarts without moving neighbours; entry and reset stay still.
- Open and close each dialog, including previews. Confirm gentle opening, immediate close and focus return, no retained preview and no swallowed next tap. Repeat backdrop taps and drags.
- Repeat button presses and dialogs with reduced motion. Confirm instant feedback and no tip-panel changes.

## Kennel fit device checks — 22 December 2026

FLOCK-77. Headless tests and Chrome runs over the DevTools protocol (`node scripts/ui-viewport-check.mjs --screens kennel`, clean at all 12 viewports) cover the markup and the layout rules. The look, touch feel, the on-screen keyboard and the dog's size are pending until someone observes them on a phone. Record the device and result on the Jira issue.

1. **No scrolling.** On the smallest phone you have (568 to 667 px wide) and a tall notch phone, open the kennel from Landing, Pause, Results and the team picker. Header, dog, skills (or adoption controls) and the dog strip are all on screen; nothing needs a swipe up or down. Check an owned dog, a locked dog, an adoptable dog and a dog you own several of.
2. **The dog strip.** It fades at the edge where more dogs wait. Swipe it sideways and Rusty and Rosie come into view. On a laptop with a mouse the two chevrons page it, grey out at the ends and do not stop the arrow keys moving between dogs.
3. **Adopting.** The price is on the Adopt button and nowhere else. A locked dog shows `[lock] Meadow N`. The name field has a pencil. The `+` on a dog you own says "Adopt another Daisy" on a long-press.
4. **Keyboard.** Tap the name field on a phone: the field and Adopt stay in view and typing works; Adopt still adopts.
5. **Spacing.** On a dog with trainable skills, tap the gap between two price buttons: nothing is bought.

## Safe reset and error recovery — 22 December 2026

Pending FLOCK-84 device smoke checks: inspect reset and error dialogs at 568 x 320 and larger landscape sizes, varied DPI and notch insets. Verify no vertical scrolling, readable text, 44 px targets and at least 16 px between reset actions. Press Enter immediately after opening reset; progress must stay. Test backdrop, Escape, header back and a double tap on Reset. Confirm landing Play focus, no badge, zero bones, no dialog and no meadow sounds. Repeat with denied storage and in QA. Trigger main WebGPU device loss and fallback WebGL context loss during play, landing and an open dialog: play and all audio must stop, later frames must stay quiet, and the alert must offer Reload with a screen reader name/description and trapped Tab focus. Repeated loss shows it once; preview loss and intentional disposal do not show it. Block main.js or model loading and verify the separate loading splash offers Retry for a connection failure, while unavailable graphics shows its own headline with no Retry. Lose graphics during play with a cue or the controls card open: both disappear and no cue returns behind the alert. The coordinator runs the full gate and Chrome layout checks; actual phone touch, listening and screen reader checks remain pending.

## Loading splash device smoke checks - 22 December 2026

FLOCK-73 device checks and the coordinator Chrome layout check remain pending. Throttle startup at 568x320 and wider landscape ratios, portrait, high device pixel ratios and notch insets. Check that branding, splash art, dots, slow/error messages and the 48 px Retry fit without scrolling. Enable reduced motion before navigation and delay main.js: dots must stay still. Block main.js to check connection recovery and focused Retry; force GRAPHICS_UNAVAILABLE to check distinct guidance without Retry. Check polite stage announcements with a screen reader. Click both Retry icon and label. Taps during reveal must not start play; after reveal, #loading must be removed. DOM tests do not establish these visual, touch or assistive-technology outcomes.

## Tips and controls card device checks — 22 December 2026

FLOCK-80. Headless tests cover the cue logic, the markup and the controller; a Chrome run over the DevTools protocol covers layout at 12 viewports. Touch feel, how the cue reads in play and screen readers are pending until someone observes them on a device. Run `node scripts/ui-viewport-check.mjs --screens hud,controls` first and read the screenshots. Record the device and result on the Jira issue.

1. **First cue.** On a fresh profile, start meadow 1 on a phone. A hand-and-arrows cue with "Drag to move" sits at the top, level with the weather pill, between it and the map. It does not cover the map, Pause, Help or the trail ahead of the flock, and it stays until you drag (at least 10 seconds).
2. **Follows you.** Drag: the cue becomes "Get behind the flock" (arrows icon), then "Double-tap to woof" once you have pushed the flock for a moment, and goes away when you bark. Wait without acting: each cue lasts about 10 seconds. Bark first: the bark cue never appears.
3. **Keyboard.** With a hardware keyboard (or a desktop browser), the cue says "WASD to move" with key caps, then "Space to woof". Touch the screen and it switches back to "Drag". The cue names the dog you are playing.
4. **Later meadows.** Meadow 6 shows "Choose a trail" once; meadow 7 shows nothing. Meadow 20 shows "Touch a gate switch" once. After completing a meadow, replaying it shows no cue. Play with the game paused or a dialog open: the cue does not run out in the background.
5. **Help card.** Tap `?` below Pause: a small card shows Move, Herd and Bark icons with a word each, in the same place as the cue, and the game keeps running. Pause does not move. Tap `?` again, tap the card, press Escape, or tap the playfield: it closes, and the playfield tap does not steer. Tap Woof while it is open: it closes and does not bark; the next tap barks.
6. **Escape order.** With the card open, Escape closes the card; a second Escape opens Pause. Opening Pause with the card open closes it.
7. **Screen reader.** With TalkBack or VoiceOver, opening the card announces "Controls. Move: ...", and a new cue is announced once.
8. **Every phone.** On the smallest landscape phone, a tall notch phone and a browser-bar phone, the cue and card never touch the weather pill (with a long flock count), the map, Pause and Help, the joystick or Woof, and the text is easy to read at arm's length.

## QA on landing and streamlined pause menu device checks — 22 December 2026

FLOCK-138. Headless tests and Chrome runs over the DevTools protocol (`node scripts/ui-viewport-check.mjs`) cover the controller, QA panel and pause layout; touch feel, real-phone rendering and audio continuity remain pending until observed on a device.

1. **QA on landing.** On a phone or desktop dev build, tap the bottom-left QA gear on the landing screen (and again with Kennel or Meadows open). The panel opens over the landing screen without starting a meadow; Export is hidden. Close with `x`, Resume or Escape: the landing screen returns with no gameplay controls and working buttons.
2. **Lazy test session.** Open QA on landing, add bones or unlock dogs, and close QA: the landing wallet shows the test balance and reloading restores the normal saved game. Jump to a meadow, then pause and tap Home: the normal profile returns.
3. **QA Reset game.** Open QA, tap Reset game once (button arms, nothing erased), close and reopen (disarmed). Tap twice: the normal saved game resets while keeping the sound setting, and the landing wallet, Play badge and meadow list show a fresh game. Repeat while a test session is active and confirm going Home shows the fresh game.
4. **Pause menu.** Start a meadow and open Pause at 568 × 320 and larger landscape viewports. Confirm Resume sits above one balanced row of four tiles (Kennel, Restart, Home, Sound) with no Meadows tile, no Reset game button and no empty footer or vertical scrolling.

## Meadow strip and kennel touch device checks — 22 December 2026

FLOCK-139 and FLOCK-140. Headless tests, Chrome viewport checks across all 12 viewports and WebKit touch/desktop runs cover the layout, centering, score inverse and roster width. Real-device Safari touch feel, swipe inertia and screen-reader announcements remain pending until observed on a phone.

1. **Kennel roster in Safari on iPhone.** Open the kennel on a touch device in landscape. The dog strip spans the full inner width of the dialog with no empty gap on the right or sides, and its right edge fades where more dogs wait. Swiping reaches the end of the roster smoothly.
2. **Meadow strip on phones and desktop.** Open the meadow selector at `568 × 320` and larger landscape phones: all 100 meadows sit in two rows (`1` above `2`, `3` above `4`, ...) with no vertical scrolling, no page numbers, and no chevrons on touch. On desktop with a mouse, left/right chevrons appear and page the strip.
3. **Opening focus and centering.** With progress at a mid-campaign meadow (such as Meadow 28), opening the selector centres that meadow immediately without animation and focuses it. Going into a meadow's team picker and pressing Back returns to the selector with focus on the picked meadow.
4. **Weather and best results.** Every tile (including locked ones) shows a weather icon that matches the weather when entering that meadow. Completed meadows show `delivered/total` (including `65/65` on Meadow 100) with no overlap or clipping, and VoiceOver/TalkBack reads the meadow state, delivered count and weather.
5. **Keyboard focus.** Tab and arrow keys move through the two rows and columns; focused tiles scroll into view with their focus ring uncut.

## Outer landscape phone checks - 22 December 2026

FLOCK-142: check flat and rolling levels, box and concave boundaries, levels 1 and 100. At 568 x 320, desktop and 21:9, walk Pip to every fence edge and corner; inspect landing and showcase scans too. Confirm no foreground tree/hill hides livestock or fences, no near-plane cuts, ground edges, holes or stitching seams. Inspect steep soil, grass lighting, valley roads and water, river reeds and grounded plants. Compare live animal shadow sharpness and mobile frame time with the parent. These checks remain pending until observed on devices.

`tests/outer-landscape.test.js` covers campaign data identity, physical support preservation, boundary joins, route clearance, cap/steep relief, deterministic placement and foreground safety. Renderer lifecycle tests cover level replacement and owned-resource disposal.

## FLOCK-145 river coverage smoke check - 22 December 2026

Public level **7** is `createLevel(6)` (`level.index === 6`, 23 animals). On the west bank near dog position **(x=10, z=0)**, look east at the channel centre **(x=13.76, z=0)**, away from the bridge near z=-15.73. Inspect the middle as well as both bank strips; follow the river through bends and inspect its end caps with QA camera access. Moving broken wave crests should cover every interior strip with only the normal bank fade. Repeat on Automatic/WebGPU and `?forceWebGL=1` (WebGL 2), in landscape and portrait, sun and rain. Pause freezes the current; resume and restart restore it. Check obstacle wakes, rocks and water plants, then rainy pools and actor splashes on public level 24, including level replacement.

The campaign regression in `tests/river-contrast.test.js` intersects every overlapping water/strip triangle pair, including edge crossings between vertices, over all 184 rivers in levels 1–100. The maximum water height above the unlifted strip is 12.667 mm (level 89); a 16 mm total lift on rolling levels leaves 3.000–28.050 mm campaign clearance (3.333 mm at least on rolling levels; flat levels keep the original 3 mm lift). Geometry stays at four triangles per segment (600 maximum per river, 91,296 over the campaign), equal to the original. Ordinary depth testing remains enabled and depth writing disabled; there is no polygon offset. Conservative strips retain the original bank fade and do not extend to rounded source end caps.

On both WebGPU and WebGL 2, inspect grazing views through bends for visibly floating crests, and confirm bridges, rocks and animals occlude the overlay. Compare phone frame time with the original strip. Actual phone appearance, occlusion and FPS checks remain **pending**; geometry tests cannot establish them.

## FLOCK-148 phone smoke checks — 24 December 2026

Pending device observation: on landing, open and close Kennel, Meadows, the party picker and QA repeatedly; verify the background camera does not move or zoom. In meadow 5, open and close QA and verify the same meadow, flock and real profile remain; finish and reload to verify the real reward saved. Check the Resume label and first-change balance message before editing. Reject an out-of-bounds move (no test session), then make a valid move (test session, real save unchanged). On results, open/close QA and add test bones: the earned reward text must survive. Then explicitly jump to meadows 1 and 100. Repeat in both phone orientations.

## Pip and Buddy phone checks - 25 December 2026

FLOCK-159. Pending device observation, on an iPhone and an Android phone in landscape:

1. **Kennel.** Open the kennel on Pip, then Buddy. Compare each with its sheet in `art/references/dogs/`: ears (one folded, one upright), brows, eyes, Pip's white ruff, socks and tail tip. Buddy's chest differs from his sheet on purpose: chest and neck are smooth and black in every coat, with no white patch, and the front of the chest is flat from the throat to between the front legs. It shows no crease when he turns his head, sits, lies down or (in a meadow) rolls over. The coat reads as hand-worked clay with a soft light edge, without shimmer or crawling dots.
2. **Movement.** In the kennel, wait through sit, play bow, lie down and scratch for a minute or two: no dog rolls over there. In a meadow, stand still until the dog rolls over. Look for tears, spikes or flattened joints at the shoulders, hips, jaw and tail. The roll is the slowest moment: it must not stutter.
3. **Coats.** Look at a saved Pip or Buddy with another coat. Fur changes colour; eyes, nose, inner ears and pads don't. No bright lines run round Pip's blaze, brows, eyes or socks.
4. **Meadow.** Play with both dogs on the team. At game distance each is easy to tell apart, the paws touch the ground, and a gallop, sharp turn and bark look right.
5. **Tail and ears.** Standing, the tail tip swishes a moment behind the root. Sitting, lying and scratching, the tail rests on the ground and doesn't sink into it. The ears swing with every start, halt, turn, bark and stride, overshoot a little and settle within about a second. They are still while the dog stands still, never look rubbery and never go into the skull, and their base stays put. On its back the dog lies on the ground with its head, its shoulders, its rump and its whole tail, also while it wags. The neck is not stretched, the folded ear falls partly back and the upright one out to the side. Watch it roll over out of a play bow, a lie and a sit, and get up again: the body turns without a hop, and no ear sinks into the ground, folds over or flicks across the head. With reduced motion on, the kennel dog holds still, ears and tail too.
6. **Legs.** Elbows and knees bend inside the leg in the sit, lie, bow and roll. In a walk and a gallop the shoulders slide without a visible stretch, and the paws don't skate. Walk slowly, start and stop a few times: the knees swing evenly without a hitch, the body stays level, and after a halt the paws step back under the dog. Watch another dog too, because all ten share this motion.
7. **Looking at animals.** In a meadow, walk past, round and away from an animal. The head follows it, at most halfway to the side. The shoulders join in only when the animal stays well to the side, a little and without a crease in the back, and the paws don't move for it. With the animal behind, the dog looks ahead. Between two animals at about the same distance the head doesn't look to and fro. Run at the flock: the turning head must not make the dog look as if it steers elsewhere. Do the same with Buddy and one other dog on the team.
8. **Cost.** Compare the first kennel opening and the frame rate, in the kennel and in a full meadow, with the build before this change.

## Landscape phone smoke checks — 26 December 2026

FLOCK-210: pending real iOS Safari and Android Chrome observation. Start upright and check the landscape splash, loading recovery/Retry, HUD and 3D framing. Play without rotating: drag the floating joystick at every edge, bark by touch and double tap, and confirm continuous music, effects and rendering. Turn left and right mid-drag and mid-play; movement releases without a jump, extra bark, pause or lost progress. Repeat from landing, Pause, kennel, results and meadow selection, including rapid turns and browser toolbar expansion/collapse. Check notch and home-indicator clearance on every edge.

While upright, check dialog touch scrolling, sideways team/kennel/meadow strips, range controls and preview gestures, backdrop taps and tooltip placement at all corners. Repeat in physical landscape, square/resizable windows and installed standalone mode. Test sound after background/foreground and graphics-loss recovery. Observe frame rate; DOM and headless checks cannot establish appearance, audio quality, touch feel or phone performance. DevTools must select `#landscape-game` for game elements and QA globals. The shared Chrome client selects this realm automatically for viewport captures and frame baselines.

## Textured asset runtime smoke checks — 26 December 2026

FLOCK-156: on desktop Chrome and a phone, check the default WebGPU backend and a development build with `?forceWebGL=1`. Throttle a cold load: the splash must remain until models and images finish, and a failed request must leave recovery available. Open a deferred kennel preview, switch selection while loading, close/reopen, then enter/restart several meadows. Check unchanged current art, static scenery shadows, moving dog/livestock shadows and stable geometry/texture counts after warm restarts. When future textured rigid exports arrive, check base color, normal and roughness on both details and confirm draw count follows primitives rather than instances. Record backend, device and observed results; these device checks are pending. The ADR 0005 skinned livestock benchmark also remains pending until the authored assets and animation path exist.

## Splash art phone smoke checks — 27 December 2026

FLOCK-211: pending device observation. Cold-launch at 4:3, 16:9 and 21:9 and upright in the rotated landscape frame, including notch insets and expanded browser bars. PiP must remain fully visible, the smaller short-screen title must sit in the upper-left sky, and the bottom-left cream card must leave his face clear. Throttle or block splash.webp: cream, title and dots must appear promptly and boot must continue. Block the game module and check readable failure text, focused Retry and icon/label taps; graphics-unavailable guidance must remain readable without Retry. Repeat with reduced motion and a screen reader.

## Sheep phone checks — 27 December 2026

FLOCK-162, FLOCK-214 and FLOCK-215. Pending until someone observes them on a phone, on Android Chrome (WebGPU) and iPhone Safari:

1. Open a large meadow with 48 sheep and 17 cows, such as level 66 or 97. Gather the flock into view and note the frame rate and heat over two minutes, against the build before this change.
2. Find all five sheep: chocolate face, black with a white blaze, black face, ram horns, and all cream. Each should read as different at normal play distance, and the cream one should not look like the first.
3. Watch sheep start, walk, trot, run from a bark, turn on the spot and stop. Hooves should not slide or sink, and no wool should tear at the neck, legs or tail.
4. Leave the flock alone. Sheep should lower their heads into the grass, chew, flick their ears, swish their tails and blink.
5. Check that shadows follow the legs and lowered heads, and that sheep stand properly on hills and bridges.
6. Restart, change level and pause. Sheep should keep their looks on a restart, freeze during a pause, and never flash or show another flock's pose.


## Livestock size phone checks — 27 December 2026

FLOCK-217. Pending until someone observes them on a phone. Light horn and wool overlap in a crowd is accepted. Headless evidence is in the [validation runbook](validation/P0-P1.md#flock-217-livestock-size-validation--27-december-2026). On Android Chrome and iPhone Safari:

1. Compare sheep and every cow size/coat beside Pip: sheep are 1.75×, cows 1.5× their previous drawn size, cows remain larger than sheep and the dogs are unchanged. Check normal camera framing and visibility at screen edges.
2. Watch walking, trotting, bolting, starting, stopping, grazing and pivoting. Check planted hooves, muzzle reach, shadows and horns/wool at the new size; pause and resume.
3. Herd through the tutorial bridge and the narrow crossings, 8 m gates and 7 m destination entrances. Check rails, posts, gate panels and animal contact from several headings, including the largest horned cows.
4. Try full delivery in levels 8, 16, 21, 41, 66 and 100 and record the delivered count, remaining animals and crowding. Compare crowd flow and remaining animals with the base build; do not sign off all-level completion from route tests.
5. Reload an existing profile, restart and replace levels. Check retained progress/rewards, fresh safe spawns, barn cutaways and saved-animal roaming; record touch feel, frame rate and heat over two minutes.

## Cow phone checks — 27 December 2026

FLOCK-163. Pending until someone observes them on a phone, on Android Chrome (WebGPU) and iPhone Safari:

1. Open level 66 or 97 (48 sheep and 17 cows). Gather both species into view and note the frame rate and heat over two minutes, against the build before this change.
2. Find all four cows: cream with slate patches and short horns, charcoal with a white blaze and long horns, tan and cream without horns, and cream with a saddle patch and stubs. Each should be easy to tell apart at normal play distance, and the charcoal cow should still show its shape in shade.
3. Watch cows start, walk, trot, run from a bark, turn on the spot and stop. Hooves should not slide or sink, and nothing should tear at the neck, legs, udder or tail.
4. Leave the herd alone. Cows should put their muzzles into the grass, chew, flick their ears, swish their tails and blink with the whole eye covered.
5. Compare cow sizes with fences, gates, bridges and the barn. The largest charcoal cow must not look too big for a gate.
6. Restart, change level and pause. Each cow should keep its coat on a restart and freeze during a pause.

## Individual cow spot phone checks — 27 December 2026

FLOCK-218. Pending device observation on Android Chrome and iPhone Safari, with WebGPU where available and WebGL 2 (`?forceWebGL=1` in a development build):

1. Open level 66 or 97 and gather all 17 cows. Compare cows of the same colour scheme from both sides and above: no two should repeat the same spots. Compare the four schemes against `art/references/cow/` and `art/textures/cow/`; patches should be broad and rounded, with crisp clay edges and no speckling or distant shimmer.
2. Inspect the face, muzzle, eyes and eyelids, udder, hooves and each horn set. Their painted details should survive without body spots bleeding into them. Check the transition from the body pattern to the face and legs for seams or abrupt bands.
3. Watch walking, running, sharp turns, grazing, chewing and blinking. Spots must stay attached to the skin without swimming, flickering or changing at joints. Check both flanks, the back, belly and neck.
4. Photograph identifiable cows, restart the same level and compare their patterns. Pause/resume, move cows out of view and back, then visit another level and return: the original level's cows should regain the same patterns without exchanging them after culling.
5. Compare sheep and the dog with the previous build. Note phone frame time and heat with the full herd visible for two minutes; check stable memory after repeated restarts. Record backend, device and observations. Passing seed/data-path tests and `npm run assets:check` do not establish these visual or performance results.

## Expanded destination phone checks — 28 December 2026

FLOCK-217: pending on Android Chrome and iPhone Safari. On levels 5, 8, 21 and 100 deliver a whole herd; inspect the widened fences/barn, doorway, roof cutaway, terrain joins, goal outline and minimap across rotations. Follow Pip around the larger destination and check camera framing in landscape and portrait. Watch the completed herd for overlap and motion, and record frame time on a device. Headless geometry and Node step timing do not establish rendered appearance or phone performance.

## App icon phone smoke check — 27 December 2026

FLOCK-221: pending device observation on iPhone Safari and Android Chrome. Remove the existing home-screen app, reload the updated site and re-add it to the home screen so the OS refreshes its cached artwork. Check Pip's head and chest, blue sky, hills, fence and red barn on the home-screen icon; check round masks preserve Pip using the zoomed-out maskable variant. Open the site in a normal browser tab and check that its favicon uses the approved artwork and remains readable. Record device, OS/browser, site build and observed results. Automated PNG dimension checks do not establish rendered appearance.

`tests/app-icons.test.js` covers HTML/manifest icon file existence, actual PNG dimensions, maskable registration and missing/wrong-size diagnostics.

## Fixed-front level extension phone checks — 28 December 2026

FLOCK-217, pending device observation: compare levels 8, 21, 39 and 100 with the prior build. The doorway should not advance toward the player; explore behind and beside the destination, checking the continuous terrain, exterior field fence, minimap, free-follow camera and barn cutaway. Field hedge density should match the original 1.4 m spacing. Inspect old approach routes and untouched trees, and the clear enlarged destination apron. Deliver a full herd and leave the result screen open; record framing, overlap, motion and frame rate on the device.

After round-3 rework, watch the full pens on levels 21 and 100 for at least six minutes: arrivals should fill the deeper floor, most animals should browse gently, and a browsing animal should keep its heading on the short return. Check this visually alongside frame rate; the fixed-step tests do not establish animation feel or phone performance.

## Herd behaviour phone smoke check — 28 December 2026 (FLOCK-224)

Pending on a physical phone: restart public levels 1, 10, 21, 50, 65 and 100 with mixed livestock/all cow sizes. Observe varied standing headings and visible gaps at spawn. Approach, circle, stop and release Pip: heads may glance but bodies must only turn while walking a smooth arc, including at a blocked fence. Check no stepping in place or sliding hooves during acceleration/deceleration. Herd at low and maximum Influence, release and time at least ten seconds of continued forward travel with gradual slowing before grazing; reapply pressure midway. Check walls, trees and water stop unsafe travel. Pass rotated narrow bridges and gates in both directions, then confirm animals spread on the far bank. Fill pens, fields and barns, check admission and quiet saved animals, and finish levels with countdown and rewards unchanged. Compare touch control and frame rate, pause/resume, restart and level replacement. Appearance, gait, touch and FPS remain pending; simulation tests and scripted deliveries cannot establish them.


### FLOCK-224 review rework phone checks — 28 December 2026

Pending on a physical phone: hold a mixed flock on a near bank with Pip away while one animal finishes crossing; the remaining animals must keep resting rather than follow that arrival. Herd the tail of a large connected flock at levels 25, 65 and 100 while its flank is outside Pip's direct radius: the attended flank must keep following rather than begin a browse, ordinary wander or bolt. Then disengage completely and time at least ten seconds of decelerating travel, extended by Influence, before grazing. Watch wall slides and abrupt reversals for movement-coupled body/head yaw and matched hoof travel; saved browse returns must not flip the animal. Verify comfortable room behind closed destination walls and beside wide bridges, with compact queues only at real narrow approaches and inside destinations. Check pause/restart, touch control and phone FPS. Automated counts and pose tests do not establish these device observations.

### Moving-herd gaps after review — 28 December 2026

Pending on a physical phone: on levels 5, 10 and 25, sustain herding over clear open ground for 20 seconds with mixed sheep/cows. Look across the middle and rear of the flock for visible body gaps and absence of overlap while walking, then release Pip and inspect the middle of the carry window (3–8 seconds). Repeat with high Influence. Gaps must persist during travel, not appear only after grazing begins. Then pass a narrow gate/bridge and enter a pen/barn: compact queues remain permitted there and should spread again outside. Record delivery time, touch control, gait and FPS; headless gap measurements do not establish these observations.

## Team preview phone smoke check — 28 December 2026

FLOCK-223, pending on iPhone Safari and Android Chrome: clear the browser asset cache while preserving saved progress, reload, and tap Play immediately after the splash clears. Record the splash duration against the prior build on the same device/network and verify the assigned dogs are visible on the very first dialog frame, with no blank stage or pop-in. Repeat with a saved multi-dog team, portrait and landscape, and reduced motion. Close and reopen, swap dogs rapidly, visit the Kennel before Play, and enter a meadow; check framing, animation and input remain normal. Repeat opening/closing twenty times and inspect GPU context/resource counts for growth. Simulate preview asset failure and context loss: the dialog must remain usable and no abandoned canvas or renderer may remain. Record device, browser, build, timing and observations; automated tests do not establish appearance or phone performance.

## Standalone portrait root coverage checks — 28 December 2026

FLOCK-216 reopened: pending physical iPhone observation. DOM tests verify root sizing state, frame persistence and inset mapping; they cannot reproduce WebKit web-view clipping or establish rendered coverage.

1. Cold-launch the installed home-screen app upright with the black-translucent status bar. Inspect the entire bottom edge during the splash (also with slow network), landing, meadow selector, kennel, play, Pause and results. No white or cream strip should appear outside the splash. Block splash.webp and confirm the cream splash fallback and readable recovery controls still work, with meadow behind any uncovered host surface.
2. Check notch/status-bar and home-indicator clearance for splash text, menus, HUD, joystick and Woof. Turn both directions into landscape and back, including while holding the joystick; verify no clipped controls, scrolling host, reload, progress loss or stale inset placement. Background and foreground the app in portrait and repeat.
3. Repeat upright and landscape in ordinary iPhone Safari with browser bars expanded/collapsed, and Android Chrome. Browser viewport sizing and touch behaviour must remain unchanged. Record device, iOS version and observed stages with the result; these checks remain pending until performed on a phone.

## FLOCK-225 phone smoke check — 29 December 2026

Pending device observation: watch a quiet mixed flock through several eating/step/eating cycles. Confirm staggered departures, lowered heads while eating, heads recovering for slow walking, planted gait and no stationary body pivots. Watch unattended walkers at a bridge, gap and open gate: no launch, funnel pull or sudden squeeze. Then herd them with Pip/bark and companions to check the existing crossing response. Remove pressure mid-deck and confirm the committed animal safely finishes before settling. Check open-ground spacing, standing starts and post-pressure carry. Record device/browser and source revision; simulation tests do not establish appearance, touch feel or phone FPS.


## FLOCK-225 one-way destination phone check — 29 December 2026

Pending device observation: drive mixed sheep and all cow sizes into a pen, field and barn. Try reversing them with Pip and bark, withdraw pressure, and let companions hold them. Watch arrivals already inside while sending the rest through the doorway: no exits, position snaps or persistent entrance jam, with comfortable gaps where room permits. Repeat without Pip attending to confirm capture does not itself award delivery. Pip must remain free to leave. Record device/browser and source revision; headless tests do not establish crowd appearance or phone FPS.
