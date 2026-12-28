# Presentation: renderer, nature and audio

## Terrain surface building and queued shadow bakes — 22 December 2026

FLOCK-141 keeps terrain mesh output bit-for-bit identical while removing per-vertex/per-edge allocations in `conformSurface`, `meadowGeometry` (`src/rendering/terrain-view.js`) and `groundHeight` (`src/world/terrain.js`): flat typed vertex/triangle pools, open-addressed quantized `(x, z)` and vertex-deduplication tables, early-exit cell error checks, single `groundSample` reads per meadow vertex, and a height-only `groundHeight` path. Golden buffer digests in `tests/terrain-view.test.js` guard the exact output.

`bakeStaticDepth` (`src/rendering/tsl/depth-bake.js`) now skips queued depth bakes whose level has already been replaced or disposed (via `isCurrent` from `StaticShadows` and a latest-request ticket), disposing their snapshots without compiling or rendering while keeping the newest bake and error recovery intact.

## Dog preview and meadow sculptures — 5 December 2026

Every dog has a single connected skinned mesh in each of two replaceable models. The meadow uses the lighter shape and coat atlas, and the kennel and crew preview use an independent sculpt with shaped tail feathers, a higher-resolution painted coat and a fur normal map. The albedo encodes the coat markings, iris and pupil, nose, mouth line and paw pads. The default color is baked into the export. Saved adoption colors use optional paint-region weights to recolor the coat while preserving those smaller details.

Both models carry matching joint names and inherit the current movement, poses, preview choreography and reduced-motion behavior. Multiple copies of a dog use independent skeletons and share geometry and textures.

**Pip and Buddy, 25 December 2026 (FLOCK-159).** Their models follow approved turnaround sheets. In the kennel and crew previews a `clay` TSL patch adds fine relief from noise over the bind pose, uneven roughness and a soft edge light on top of the baked maps. The meadow models use baked textures only, and the other eight dogs are unchanged. The roll pose finds its lowest point by skinning heights only, because the previews have about 20,000 vertices. See [Pip and Buddy](../ASSETS.md#pip-and-buddy--25-december-2026).

**Tail and ear tips, 25 December 2026 (FLOCK-159).** Pip and Buddy have a second bone in the tail and in each ear. `applyDogPose` moves them in code from `tips` in [dog-motion.json](../../src/assets/actors/dog-motion.json):

- The tail tip repeats the root's wag 0.14 seconds later and a quarter wider, and trails a turn. The delay is a time, not a number of frames. In a sit, scratch or lie the root lifts (`tailLift`) and the tip curls up (`tailTipPitch`), so the tail rests just above the floor. Both start early on the way down and end late on the way up, or the brush would dip between poses.
- The ears are springs that the head drags along (`swingEars` in [dog-ears.js](../../src/rendering/animation/dog-ears.js), values in `ears`). Each has two hinged, damped bones, the tip slower and looser than the root and carried by it. They feel how the head turns, how the root of the ear speeds up in any direction (a sprint, a halt, a corner, the bounce of the gait) and which way is down for the head. They swing past their rest and settle about a second after a jolt. Nothing else moves them, so the ears of a dog that stands still are still.
  - The springs run in steps of at most 1/240 s with the head's speed interpolated and softened inside a frame, so they swing alike at 30, 60 and 120 frames a second. They allocate nothing per frame. A frame longer than 0.1 s counts as a stall and gives no push. A jump to a new place gives none either, because the ears only know the dog's speed and turn.
  - A slight tilt hardly bends the ears. A dog on its side or back rests on its body and head, never on an ear, or an ear that hangs lowest for a moment would hoist the whole dog.
  - In a rollover the ground leaves the ears no room to hang, so `rollover` gives each a fixed place there, clear of the skull and the floor. A rollover always goes over the left side, where that ear lies along the head (`leftSide`). On the back both ears fall open beside the head, the upright one flat on the ground (`leftBack`, `rightBack`). `root` and `tip` are the bends as rotation vectors in radians, within the limits of the springs, and `from` and `by` say how far over the dog is when the ear starts to go there and when it arrives. The same values bring the ears back when the dog gets up. No part of an ear dips more than 2 cm below the floor on the way.
  - `skull` limits, about each axis of the head, how far the folded ear may swing towards the skull.
  - With reduced motion the ears only follow gravity, slowly and without a swing.
  - The other eight dogs have one bone per ear and keep their earlier ear motion.
- Pausing holds them, and the reduced-motion kennel keeps them at rest, as with the other joints.
- A model without these bones keeps its earlier tail and ear motion. The gait is shared, so changes to it reach all ten dogs.

**On the back, 26 December 2026 (FLOCK-159).** In a rollover Pip and Buddy lie on the floor with the head, the shoulders, the loins, the rump and the tail to its tip. The standing back is not level and the tail droops, so turning them over alone left the rump and the tail in the air. `clips.roll.back` in [dog-motion.json](../../src/assets/actors/dog-motion.json) levels the pose for each build (`adult` is Pip, `puppy` is Buddy):

- `pitch` tips the whole dog, `chestPitch` bends the back at the `Chest` bone and carries the head and the fore shoulders with it, and `headDrop` moves the head towards or away from the floor. The head keeps its angle to the floor.
- `tailPitch` and `tailTipPitch` stretch the tail out. They bend each bone before it wags, so the wag stays level on the floor.
- The dog flattens only from `flatFrom` of the way over. Earlier, its hind paw would push it up faster on the way back.
- The values are fitted to the two models: each of those parts touches within 2 cm. Fit them again when a model's back, head or tail changes shape; `tests/collie-models.test.js` fails until then.
- The other eight dogs have no `Chest` bone and keep their earlier roll.

**Looking at the nearest animal, 25 December 2026 (FLOCK-159).** In the meadow every dog that `updateDog` draws, the player's dog and the canine helpers, turns its head towards the nearest animal that is not delivered yet and is within 5 m (`gaze.range`); with none that close it looks ahead. [dog-gaze.js](../../src/rendering/animation/dog-gaze.js) only reads the level; steering, herding and the heading of the simulated dog know nothing of it. The values are in `gaze`:

- **Head.** At most 45 degrees (`headLimit`) from the upper body, either way.
- **Shoulders.** Dogs with the optional `Chest` bone (Pip and Buddy) also turn the front of the body, by the part above 45 degrees and at most 25 (`chestLimit`), so the whole look ends at 70 degrees, inside the 90 allowed. They start only when the animal has stayed more than 65 degrees to the side for 0.35 s, and let go below 55. The fore shoulders move with the chest and the paws stay planted. The faster a dog runs the less its chest turns; at a full gallop it hardly does. The other eight dogs turn only their heads.
- **Behind.** Past 140 degrees the dog gives up and looks ahead, and looks again once the animal is within 120. An animal straight behind therefore can't swing the head from side to side.
- **Changing animal.** The dog keeps to one animal until another is 20% nearer. Head and chest are critically damped, with the exact solution per frame, so neither jumps nor depends on the frame rate.
- **Poses.** A bow, a scratch and a rollover take the head over. A sit or a lie leaves it free but holds the shoulders still. A bark tilts the head and keeps its direction. Without an animal to watch the head leads into turns as before. Reduced motion keeps the shoulders still. The kennel's own previews are unchanged.

Their leg links are shorter than the shared 0.385 m, because their elbows and knees sit inside nearly straight legs. `applyDogPose` makes up the missing reach by sliding each shoulder or hip towards its paw while the dog moves, and a play bow raises the rump by as much less as the legs are shorter. Two rules keep the legs smooth for every dog, because the knee of a two-link leg turns infinitely fast at full length:

- **Level body.** `gaitCrouch` works out from the speed, turn and stride how low the body must ride for each paw to stay within `reach.stance` (98.5%) of its leg at touchdown and lift-off, and holds that height for the whole stride. Pip and Buddy walk about 5 cm lower than they stand; the dogs with 0.385 m links don't crouch at a walk. Never lower the body frame by frame for the leg that happens to run out: that jerks every knee. Only a planted paw that a sudden start, stop or turn leaves behind may still do so.
- **Soft full length.** A swinging paw that is out of reach eases towards `reach.straight` from `reach.straighten` (`easeReach`) instead of stopping dead, and falls short of its target.

At a walk the paw also leaves and meets the ground at the speed of the ground. The dog's speed changes in one simulation step, so the gait opens up over a moment (`stand.gather`) while the planted paws hold their place, or every paw would jump. A planted paw that the body leaves more than `contactRecovery.trailAllowance` behind its place in the gait takes a quick step. When a dog halts, a paw left out of place steps back under the body, the fore paws first (`contactRecovery.settleFore`, `settleHind`), instead of snapping there.

## Landscape orientation and camera scale — 4 December 2026

F-UI-019 supersedes the portrait play layouts and prior fixed landscape view heights below. The installed-app manifest requests landscape in both directions. The loading splash is visible in either orientation. In portrait, the splash fades into the rotate cue when the meadow is ready, and all game surfaces stay hidden, including QA. A startup error stays on the splash so the player can retry. The controller clears held input, pauses audio and leaves meadow and menu state in place while frame updates are suspended.

The orthographic camera divides its former portrait view height by the landscape aspect ratio. On the same handset with the viewport dimensions swapped, viewport height and camera view height decrease by the same factor. Dogs and livestock therefore keep the same projected scale in CSS pixels. Landing uses the same rule with its own reference view height. Camera tilt, elevation and meadow navigation remain independent of viewport orientation.

Gameplay framing tracks the active dog's actual position with exponential follow and a radial lag limit of two body lengths at that dog's model scale. On a reversal, the camera drops any lead along the dog's current direction. The orthographic framing corrects for elevation and body height while retaining the fixed camera tilt, elevation, and zoom. Landing retains its showcase camera. Landscape places the resting joystick at bottom-left, beside the gear in Dev. The joystick still moves to the active movement touch. The minimap and tip sit at upper right, keeping the driving and center lanes clear.

## Preview idle poses — 25 December 2026

FLOCK-159. No dog rolls over in the kennel or crew preview. `preview.rollsOver` in [dog-motion.json](../../src/assets/actors/dog-motion.json) is false, and `dog-preview.js` passes it with each frame's sample, so `nextIdlePose` leaves the roll out of its choices. The other poses, their timing and what follows what are unchanged. The meadow doesn't pass `rollsOver`, so dogs still roll over there.

## Kennel preview exits — 29 November 2026

The single-dog kennel preview suppresses idle poses while a dog is leaving. During the standing blend, it holds the dog's position and heading. Once the idle pose weights reach zero, the existing run to the right begins. If reduced motion is enabled, the preview swaps directly to the requested standing dog.

## F-DOG-001 — 25 November 2026

The dogs share an articulated clay rig. Rendering reads movement and bark state from gameplay to pose the legs, body, head, jaw, ears and tail. Each dog owns its animation clock. Buddy uses puppy proportions, a shorter stride and shorter idle intervals.

## Allocation cleanup without visual changes - 10 November 2026

F-PERF-002 updates glow once after current Pip/Buddy transforms instead of twice. Rain reuses five vectors while retaining expression order, random draws, wrap logic and all drop counts. Goal-pointer rotation reuses renderer-owned quaternion/axis. No geometry density, shader quality, graphics settings or simulation step is reduced. Rain regression checks compare exact Float32 buffers/random state against the previous algorithm across 400 frames.

## Lower fixed camera viewpoint — 9 November 2026

F-CAMERA-001 changes only the shared presentation camera defaults: world Y 36 → 27 and center-relative Z 29 → 37.089640571384126. The ground target remains `(center.x, 0, center.z - 2)` and the orbit radius remains sqrt(36² + 31²). Orthographic view heights and planar follow behavior are unchanged. Terrain never lifts the camera or target. The shared pose applies to landing and gameplay.


## Double-height experiment presentation — 6 November 2026

`feat/double-terrain-height` keeps the accepted static camera and shared support normals while raising actual ground relief. Crest/valley shading already derives its scale from the terrain configuration, so grass and road materials adapt to the 9 m ceiling without separate surface offsets. Terrain bounds continue setting the view-shadow maximum caster height dynamically. A small sun vertical adjustment from 32 to 33 m retains the existing 45,000 nearby-scenery triangle budget on the higher field; horizontal sun offset and accepted ambient/directional gains are unchanged. Flat introductory levels retain neutral relief shading. Phone framing, readability and FPS remain playtest checks.

## Terrain relief cues — 6 November 2026

A chained material hook applies configurable0.88–1.08height brightness to grass, road and shoulder surfaces. One rolling-enabled uniform resets on each level replacement; flat levels are neutral. The same hook preserves prior shader/glow/weather hooks and adds no geometry. Lower sun angle and reduced hemisphere fill strengthen sided lighting. Shadow culling now uses per-plane support of the original sphere and its projected ellipse, retaining visible casters with less conservative overdraw than uniform radius inflation. Road conformance spacing is1.9m rather than2m to retain25mm interpolation accuracy on the stronger profile; ground density is unchanged. Device appearance and FPS require observation.

## Static world-height camera — 29 October 2026

The current camera contract uses a zero-height look-target plane and the configured fixed camera positionY above that plane. Terrain and deck support heights do not contribute to initialization, following, showcase scanning, light-target height or level replacement. Keep horizontal following, orthographic projection/view angle, slow landing scans and pause behavior. Actor roots and hover illumination remain terrain/deck-following. This supersedes the expanded-terrain elevation-following camera sections below.

## Expanded terrain presentation — 29 October 2026

Rolling ground uses exact analytic normals and a relief-normalized continuous tint. Terrain elevation contributes to camera height while preserving the existing orthographic scale and viewing angle; showcase travel limits include the vertical component and paused updates retain camera height. Sliding gates resample their contour at the current open position and rails preserve projected endpoints on slopes. Triangle-interior clearance and resource-budget checks are required for the expanded bank field; vertex samples alone do not establish surface agreement. Phone appearance and frame rate remain separate pending checks.

## Shared grass vertex input — 29 October 2026

The shared grass material enables vertex colors for rolling height tint. Every receiving geometry binds an RGB color attribute with one entry per position: flat meadow planes and angular playable overlays use neutral white; rolling meadow grids retain their smooth height tint. This explicit shader input survives level changes without depending on generic WebGL vertex attribute state. Geometry remains owned and disposed by the level. Scene tests cover first-five flat meadows, a later angular flat meadow and repeated rolling-to-flat replacement; they do not validate rendered phone appearance.

## Exterior minimap pointer and river presentation - 28 October 2026

F-UI-017 places the goal arrow outside the circular minimap at the projected goal bearing. It is drawn after restoring the canvas clip, uses the shared `GOAL_POINTER_COLOR` (`#be8652`) from Pip's brown marker, and remains outside the circle across bearings. The circle radius leaves a 16 px canvas gutter; the arrow extends 3-11 px beyond that radius. The canvas remains transparent and square so its CSS drop shadow follows the circle. Canvas expansion preserves the original map diameter; a 10 px orbit allowance below the safe-area anchor protects the north-pointing arrow and shifts tips equally. Source tests cover projection and perimeter geometry; rendered clipping and phone appearance remain unverified.

F-WATER-001 keeps sunny river color at its existing baseline. A bounded weather activity value darkens the existing water material and lowers its roughness while strengthening and speeding the separate running-ripple layer as cloud, rain, severity and wind increase. The overlay is presentation-only and does not replace the physical river material. Per-level seeded rocks are instanced inside validated river geometry; animated current-aligned wakes are clipped to that geometry, including at rocks and where bridge footings meet the river banks. River collision/navigation remains owned by the existing world geometry. Level reset/disposal owns overlay textures, geometries, materials and river details. Automated source/resource checks do not establish rendered quality or phone performance.

F-RENDER-001 enables cast shadows for the reported wildlife and environment props using the renderer's existing lighting/shadow path. Scenery batching preserves casting/receiving flags, wildlife instances and trunks cast shadows, and a view-fitted sun frustum retains upstream offscreen casters within one fixed-size shadow map. Tree-width and animal-gesture depth shaders match their visible deformations and are disposed per level. Visual visibility, shadow height/alignment, clay style and mobile performance require renderer/device observation. Intentionally disabled cloud shadows stay disabled.

## Browser and iOS launch recovery — 26 October 2026

Enabled landing autoplay remains the first attempt. Normal touchend/click/pointer/key handlers retry activation synchronously, with a silent one-sample WebAudio source before resume when the context is suspended or interrupted. New resume attempts do not wait for earlier pending promises; generation guards keep late startup from overriding pause/disposal/newer activation. Only one unlock source may remain pending: superseding gestures, denied activation, pause and disposal stop/disconnect it, and normal completion removes it from the shared active set. A visible interaction or foreground/page restoration recovers stale focus bookkeeping, while hidden pages stay silent and gameplay stays paused. Music/effect/ambience gains and thunder ducking are unchanged. These paths are tested with substitutes; actual browser and Home Screen listening remain pending.

## Music across landing, gameplay and overlays — 25 October 2026

Landing, gameplay, menus, workshop, reset confirmation, completion, QA and level/landing transitions share one music context, score position and scheduler. `FarmAudio.start()` returns without changing an already-running transport. `setGameplayPaused()` independently gates weather/birds and livestock clocks/voices, allowing music to continue while simulation is paused. Only page background/focus suspension uses full `pause()`; return activates music while leaving gameplay safely paused in its menu. Explicit mute remains global and retains the existing 0.63 music mix and proportional 0.24 thunder duck when re-enabled. Landing playback is attempted when ready; a browser that blocks autoplay waits for a normal user gesture, which retries safely without requiring a separate screen.


## Music mix follow-up — 25 October 2026

The requested 50% music-volume increase changes the music bus from 0.42 to 0.63 at initialization, activation and restoration. Thunder ducks it to 0.24 instead of 0.16, preserving the same relative duck depth before returning to 0.63. Pause still fades to near silence; master, effects, ambience and animal gains remain unchanged. The score and instrument envelopes are unchanged.


## Chill lo-fi soundtrack — 25 October 2026

The current `music.js` score is a 70 BPM, 16-bar cycle with extended Am/F/C/G/Dm voicings, soft electric-piano partials, restrained bass and sparse diatonic call/answer motifs. Alternate eighths lean late; rounded sine kick/taps avoid noise percussion and crackle. Voices use gradual attacks, filtered timbres and envelopes that reach zero before source stop. Quiet, slow pitch drift varies sustained keys without consuming any shared random sequence.

FarmAudio retains transport and the existing music bus, including thunder ducking, master mute and activation race guards. `LoFiMusic.scheduleStep(step, time, eighth)` renders one future score step; `stop()` releases running notes and cancels future attacks; `dispose()` synchronously disconnects all owned nodes. Ended voices remove themselves from both the module and FarmAudio's bounded source set. The module creates neither context nor scheduler. Accepted animal recordings, gain, cadence, pitch and UI effects are unchanged. Source checks do not establish headphone/phone listening quality.


## Current sheep and cow call tuning — 25 October 2026

F-AUDIO-001 on feature/flock-call-tuning doubles sheep-only initial/calm/herded schedules to16–80/52–100/120–240seconds. Cow schedules remain8–40/26–50/60–120seconds. Livestock gain .0462 is exactly80%of.05775, with1.25herdedratio/attenuation and immediatebolt retained. A separatehashdomain supplies stableindividualpitch plus tinypercalljitter (sheep.937–.968,cow1.096–1.144) and independentdurationScale.93–1. Recorded tails shorten by0–7%, with≤80mssoftfade and20msattack to avoid abruptcuts; actual sampleduration/pitch/scale owns stop timing. Cachedsamples/fallback and bark/music routes remain unchanged. Novy accepted the tuning and requested main merge on 25 October 2026; no new listening measurement is claimed.

## Sharp click follow-up — 24 October 2026

F-POLISH-003 removes short noise-buffer hats and snares from the music cycle, preserving extended chords, bass, swing and soft sinekick. Music-only attacks now ramp from .0001 gain over35ms for keys,25ms for bass and20ms for kick; game rewardeffects and recordedanimals retain their separate paths. Supplied2.825srecording has four dominant high-frequency impulses separated by.833333seconds, matching the72BPM even-eighth clock. This strongly supports musical timing rather than movement audio, but its impulse amplitude exceeds the current nominalhatgain, so the exact original source mechanism is inferred, not proven. No listeningclaim.

## Lo-fi music and current animal mix — 24 October 2026

F-POLISH-002 supersedes prior mix: livestock gain .05775 is exactly .75 of .077; initial calls8–40seconds, calm/wander26–50seconds and herded/bolt60–120seconds. Existing immediate bolt onset,1.25herdedgain and realrecording/fallback contracts remain. Procedural music runs at72BPM with extended Am9/Dm9/Gmaj9/Cmaj9 harmony, low-pass keys, soft bass, restrained kick/snare/hat,14%odd-eighth swing and sparse answers. Bounded scheduling skips missed beats, caps voices and disposes source/filter nodes. Audio events explicitly identify Pip(.78playbackrate) and Buddy(1.0); legacy unspecified bark retains1.0. The same cached recorded buffer is used, with pitch-adjusted duration. Listening remains pending.

## Clay bird follow-up — 24 October 2026

Birds now use seeded forage/takeoff/flight/landing states. Forage gestures alternate bounded dry-ground hops and head/body pecks while feet retain support. Rounded head, beak, eye, breast, tail, leg and foot parts share one instanced body batch; a shoulder-local custom wing mesh uses mirrored bounded hinges, folded rearward and static on ground. Takeoff and landing blend altitude and wing extension, and threats interrupt ground/landing. Population remains capped at six; existing eight nature batches and resource ownership are preserved. No extra per-frame geometry/material construction. Elevated perches, nests and bird audio remain future scope.

## Animal audio and softer waves follow-up — 24 October 2026

F-POLISH-001 supersedes the earlier animal mix: recorded CC0 dog/sheep/cow MP3 assets are bundled under `public/audio/`; provenance and exact license/source links are in `public/audio/CREDITS.md`. FarmAudio asynchronously fetches/decode-caches them once after permitted audio activation, relative to the current document directory for dev/root hosting. Loading never blocks game start or replays a missed call. Decode failure retains an explicit synthesis fallback; disposal/generation guards reject stale completion. Livestock gain is .077 (45% below .14), initial calls stagger 4–20 seconds, calm/wandering calls recur 13–25 seconds and herded/bolting calls 30–60 seconds. Herded/bolt calls retain a 1.25 gain ratio; bolt onset remains immediate. Sheep playback rate is narrowly bounded .94–.965, cows modestly raised to 1.10–1.14. Recorded duration determines source stop time. Audible realism/mix still requires listening approval.

River flow retains the accepted centerline strip/collision footprint with a 128-square tile combining broken, modulated primary crests and finer secondary ripples. Softer blue-gray crests and lower weather-bounded opacity replace bright uniform bands; integer-period modulation preserves wrapping seams, transparent troughs/banks and pause. No new draw or per-frame geometry cost.

## Herd gestures, vocal calls, wildlife and waves — 24 October 2026

`herd-pose.js` owns per-animal presentation clocks, anticipation, attention, ear/tail/blink/chew gestures, with quiet gaps and immediate threat priority. Relaxation comes from simulation; head-down grazing still requires eligible grass/bush surfaces. Cached anatomy carries gesture tags/pivots; cached gesture materials accompany the anatomy and each level owns its small instance gesture buffer, with no per-frame geometry allocation or added animal draw batches. Dispose level wrappers without disposing shared anatomy buffers. Animation does not control collision, delivery or rewards.

`FarmAudio.updateLivestock` uses individual seeded transient schedules: ordinary wandering/calm calls every 5–10 seconds after staggered startup, herded/bolting calls every 12–24 seconds at 1.25 times baseline per-voice gain before distance attenuation. A new bolt triggers immediately; six active voices bound overlap, with ordinary starts limited per frame. Cached synthesized dog/sheep/cow PCM buffers replace the electronic bark sweep. Calls stop on pause/mute/replacement/disposal; missed calls are not replayed on resume. Recognizable timbre and phone mix need listening acceptance.

Squirrels and rabbits now define four visible paws and use four-instance indexing for pose, shelter and hide operations. Existing species batches are reused. River flow crests use pale color and transparent troughs with weather-bounded opacity, preserving physical river geometry and local flow direction. An owned strip uses three shared vertices per centerline station with explicit bank/center U and cumulative V; conservative average-normal joins keep the overlay inside the source river without long union-triangle interpolation or refinement budget starvation. Phone readability, visual seams and GPU cost remain separate from matrix/source checks.

## Stateful scenery batching — F-032, 23 October 2026

Gate lamp domes set `userData.dynamicScenery=true`. `batchScenery` excludes these meshes so `gateView.update` swaps the materials of the actual visible scene objects. The prior optimizer detached opaque red domes into immutable scenery instances while the gate view updated only detached originals; sprites already escaped that mesh-only batch. State transitions now retain original ownership and material disposal. Static housing/highlight meshes can still batch. Validate this through `MeadowRenderer.setLevel` and contact-driven `update`, including both lamp sides and restart; isolated gate-view tests do not cover this boundary.

## Grass continuity and visible lamps — 23 October 2026 follow-up

The outer ground no longer clones grass with a .72 color multiplier. Ground and angular playable turf share `this.grass`, its wetness snapshots and receiving-glow uniforms. Polygon U matches the surrounding plane; V uses `.5 - (z-centerZ)/depth` to match the plane after its X rotation. Fences and the minimap continue to identify playable boundaries. This supersedes the darker-countryside requirement below.

Gate lamps now use curved luminous domes so the elevated camera sees colored surface even when a fence is edge-on. Bright untone-mapped basic red/green materials, a small hotspot and a restrained radial sprite halo convey illumination independently of sun/shadow exposure. The halo depth-tests against scenery; no per-lamp point light or bloom pass is added. Domes and halos follow actual gate state together; fixed mounts and simulation contacts are unchanged. Geometry, materials and a shared 32×32 halo texture belong to the gate view and dispose on replacement.

Novy accepted the continuous barn roof and existing road terminal fade on dev runtime `d739fa2`; F-VIS-001 is archived. Gate illumination and road reversal/junction rounding remain follow-up work rather than changes to the accepted roof.

`roadNetwork(roads,{widthExtra,ragged,y,seed,fadeLength})` now creates one unioned road geometry per core/shoulder layer. Road-only outer arcs and rounded reversal caps replace squared bevel nubs. Shared endpoint nodes keep opaque junction centers and a soft exposed circular rim; continuing-road coverage prevents faded seams. Standalone terminals retain their accepted fade. Visual centerline sampling stays within .025 units and bounds spans to 2.5 units before sweeping, without altering physical routes. Original sampled routes still determine coverage. `roadRibbon` remains a single-road wrapper; ordinary river `ribbon` behavior is preserved. Union sweep performance uses active X ranges and sorted edge candidates instead of allocating/sorting every slab's hits. Both road layers retain the existing material shader, weather/glow registration and owned disposal.

## Mounted lights and continuous surfaces — 23 October 2026

Gate switches are fixed vertical housings on both barrier faces beside the opening, with a bezel and emissive lamp: red closed, green open. They stay fixed while the leaf slides. The barn roof is one continuous indexed sheet with shallow grooves and clay UVs; the existing cutaway still fades it and facing walls to .7, freezes when paused, restores opaque shadows and disposes clones on replacement.

`roadRibbon` adds rounded caps and subdivides terminal neighborhoods for interpolated coverage. `createRoadMaterial` composes existing shader hooks with alpha-hashed coverage, retaining depth writes; both core and shoulder fade. Each level owns two shared road material clones, separate from barn floors and water. Weather restores source baselines before replacement, and road cores join explicit wetness tracking. Hashed coverage needs device review for visible grain; source checks do not establish rendered blending.

## Centered gameplay camera — F-UI-013, 22 October 2026

Gameplay camera follows Pip independently of flock centroid or goal position. The desired camera center is Pip's X and Z + 2, canceling the existing ground look-at offset. Both axes interpolate at the same rate, with lag limited to 12% of their respective half-view dimensions; level jumps cannot leave Pip near an edge. Intro framing remains unchanged. Projection tests cover portrait/landscape and sideways, vertical, diagonal and reversing travel, including distant livestock. These are real Three.js camera calculations with a substituted GPU, not device feel or rendered-pixel evidence.

## Current minimap placement — F-057

The minimap is anchored at `left:50%` with a negative half-width translation and `top:var(--hud-top)`, including short landscape. Existing 166px desktop/132px mobile and short-landscape sizes are retained. Below 384px, the map uses `top:calc(var(--hud-top) + 76px)` to clear the top-left weather/count/timer and top-right pause/help. This supersedes historical right-aligned placement below.

## Current minimal HUD and level introduction — 18 October 2026

This supersedes the full-title presentation below. The transparent top-left `#mission` has one weather/count row and a separate active-only countdown below; reward score/objective/progress/title nodes are removed. Results and reward simulation are unchanged. The center overlay contains only `#level-number`, a 36px “Level #” heading. Active elapsed time drives fade-in (0–0.65s), expansion (0.72–1.2 scale over 3s) and fade-out (1.8–3s). It stays centered, accepts no pointer input, freezes/hides in menus and resets per level/restart. `prefers-reduced-motion` disables the scale transform while retaining centering and fade. No white background/panel is used.

## Centered level-title introduction — F-063

`#level-introduction` sits at the viewport center with at least 20px safe side margins. The text appears directly over the game with no background panel or box shadow, as clarified on 18 October. Its small level number and 28px Outfit title are centered; long names wrap naturally, including an unbroken word, without changing the title font size. Pointer events pass through and modal dialogs sit above it. The controller uses active elapsed gameplay time: 2.5 seconds fully visible, 1.25 seconds fading, then hidden. Menus hide it and freeze the timer; restart/new level replay it and completion hides it. The top-left panel retains mission stats, weather and delivery countdown, with the full level identity also retained in its accessible name.

## Pip floating-motion follow-up

**Accepted:** Novy signed off the current Pip presentation and movement on 17 October 2026 at 20:56 America/Creston, runtime `f0cb0c2` / Pages `c4e275b` on dev2. F-053 is Done; earlier native-acceptance wording below is historical. No independent FPS measurement is implied.

F-053 motion uses a visual body rig with an independently articulated head. The root retains simulation position and heading so collision and ground guidance remain unchanged. Presentation samples velocity/heading history to derive hover, head yaw, turn roll (maximum 20 degrees), and acceleration/braking pitch (maximum 10 degrees each way). Constant speed should settle pitch to level in about two seconds. Transform pod anchors through the visual rig before updating hover rings and surface-glow footprints; ground illumination stays on receiving surfaces. Pause, reset, heading wrap, teleports and frame-rate independence require source checks. Native feel remains for user acceptance.

## Pip size and ground glow follow-up

Current glow strength is 0.595 (0.85 multiplied by 0.7), following the additional 30% brightness reduction. Pod-scaled radius remains 0.54 and the diffuse falloff/color are unchanged; only emitted brightness changes.

Glow tuning halves peak emissive strength from 1.7 to 0.85, widens the pod-scaled radius from 0.36 to 0.54, and uses squared smoothstep radial falloff. This makes the light subtler and softer without making the ground transparent. Program cache suffix is `pip-ground-glow-v2`; receiving surfaces and world-space tracking are unchanged.

The latest F-053 size target is 1.0125 (75% of the published 1.35), superseding the unfinished 33% edit. Pale silver steel/trim retain a lighter finish. Pods and rings scale with Pip; inverse-scaled halo/pointer retain world dimensions. `ThrusterGroundGlow` colors the actual grass, path and bridge receiving surfaces in their material shaders. Four world-space pod centers drive soft blue emissive footprints; the upward-normal and height masks restrict illumination to the ground/deck. Body bob and ring trails do not affect the surface height. There are no separate glow planes, scene lights or shadow passes. Bridge materials are cloned and owned by the level to preserve shared fence materials; ground materials retain the same uniform owner across levels. Native appearance/performance require device review.

## User sign-off - 15 October 2026, 16:34 Vancouver

Novy explicitly signed off all pending Review items: **F-022, F-023, F-024 and F-040 are Done**. Acceptance applies to the live development build at Pages `bf26e67732434e902fdbaef10cac72d6814c33b0`, runtime source `1909c87bc1f70c4e53f4b38d64beaa2d4bb6d3aa`, including full-view/angled rain, no storm wildlife, accumulating puddles, deeper variable 3-5 second reverberant thunder after lightning, the 50% master volume increase and brighter lightning. This is user acceptance; historical headless checks and device-performance evidence retain their original limits. **At that weather sign-off checkpoint no items remained in Review.** The later flock-behavior batch F-035/F-037/F-039/F-041 is now Review. Open queued items remain Open; F-008 clouds remain Deferred. Older Review/pending wording below describes earlier checkpoints and is superseded by this sign-off. Documentation only; game bytes are unchanged.


Current weather repairs: [requirements](../REQUIREMENTS.md#weather-follow-up---15-october-2026-1222-vancouver). Weather is Done by user acceptance on 15 October 2026 at 16:34 Vancouver; clouds remain Deferred.



This describes the implementation at the documentation baseline, not a promise that the open art requests are complete. The application uses Three.js 0.180.0 and generated geometry/textures; there is no ThreeRust runtime, downloaded model pipeline or recorded soundtrack. Source behavior and headless tests are inspectable; real browser rendering, phone performance and perceived sound balance remain unverified here. See [quality scope](../QUALITY.md) and the [open issue tracker](../ISSUES.md).

## Boundaries and frame data flow

[main.js](../../src/app/main.js) owns the animation loop, application mode and the `FarmAudio` instance. Simulation owns dog and livestock positions and gameplay decisions. [render.js](../../src/rendering/render.js) reads the level and separate player-dog state to build scene transforms, then renders; [nature.js](../../src/rendering/environment/nature.js) advances shared weather and maintains ambient fauna. Wildlife never pushes the herd or awards progress. In the current source candidate, nature advances weather once; atmosphere, water, renderer lighting and audio read that same mutable state.

```mermaid
flowchart TD
  Main["main.js frame and mode"] --> Sim["stepSimulation: gameplay state"]
  Sim --> State["level, dog, saved events"]
  State --> Renderer["MeadowRenderer.update"]
  Renderer --> Nature["MeadowNature.update + weather step"]
  Nature --> Surfaces["WaterEffects"]
  Surfaces --> Scene["Three.js scene"]
  Renderer --> Scene
  Scene --> GPU["WebGLRenderer.render"]
  Nature --> Audio["FarmAudio effects and ambience"]
```

The frame interval is capped at `.05` seconds. Simulation and event sounds run only in `playing`. The renderer receives positive `dt` in `playing`, `intro` and `complete`; other modes pass zero. Ambience updates only in `playing`. Thus completion/intro can animate visual scenery without advancing gameplay; a modal freezes renderer time but the frame loop still redraws. Backgrounding during play opens the menu, which pauses audio and resets input. There is no main-loop call to `FarmAudio.dispose()` on page teardown.

The integration has this shape (abridged from `main.js`; mode handling is essential):

```js
const dt = Math.min((now - last) / 1000, .05);
if (mode === 'playing') {
  const result = stepSimulation(level, dog, input, dt, profile.upgrades);
  for (const event of result.events)
    if (event.type === 'animalSaved') audio.play('saved');
}
renderer.update(level, dog,
  ['playing', 'intro', 'complete'].includes(mode) ? dt : 0,
  mode === 'intro');
if (mode === 'playing')
  audio.updateAmbience(dt, { weather: renderer.nature.weather });

// Inside MeadowRenderer.setLevel/update, abridged:
this.nature.setLevel(level);                 // creates the one shared weather state
this.atmosphere.setLevel(level, this.nature.weather);
this.waterEffects.setLevel(level, {
  grassMaterials: [this.grass], pathMaterials: [this.path], waterMaterial: this.water,
  rivers: riverViews // { mesh, points, width, heading } per rendered river
});
this.nature.update(dt, { dog, animals, paused: dt <= 0 }); // advances weather exactly once
const weather = this.nature.weather;
this.atmosphere.update(dt, { weather, camera, paused: dt <= 0 });
this.waterEffects.update(dt, { weather, movers, paused: dt <= 0 });
```

| Interface | Consumer / responsibility |
| --- | --- |
| `new MeadowRenderer(canvas)` | Creates WebGL renderer, camera, shared materials, scene groups and nature root. Requires browser Canvas/WebGL globals. |
| `setLevel(level)` | Replaces level-owned presentation resources; builds terrain, structures, scenery and species batches. |
| `update(level, dog, dt, preview=false)` | Camera follow, poses, nature, particles, per-instance culling, final draw. Animal array order must match the last `setLevel`. |
| `resize()` | Reads viewport size and aspect; projection changes on the next update. |
| `bark()` / `celebrate(x,z)` | Presentation effects triggered by application actions/events. |
| `drawMap(canvas, level, dog)` | Separate Canvas 2D map derived from world coordinates, not a scene render. Main updates it at roughly 10 Hz. |
| `MeadowNature.setLevel/update/dispose` | Owns cosmetic weather/fauna state and all its per-level GPU resources. |
| `Atmosphere.setLevel/update/dispose` | Dormant cloud module retained for future work; the game renderer does not instantiate or update it after the 15 October cloud-removal request. |
| `WaterEffects.setLevel/update/dispose` | Owns local-arc-length river overlays, wetness material snapshots, up to eight puddles and 12 reusable splashes. |
| `createGateView` / `createStoneWallView` | Gate and wall render groups whose state/geometry matches world collision. |
| `FarmAudio.start/resume/pause/setMuted/play/updateAmbience/dispose` | Owns Web Audio lifecycle, music timer, procedural sources and cleanup. |

## Scene construction and materials

`MeadowRenderer` configures antialiasing, a drawing buffer scaled to 50% of the native viewport width and height, sRGB output, ACES filmic tone mapping and exposure `1.05`. A hemisphere light and moving directional sun light the scene. The sun has a 1024-square PCF soft shadow map and an orthographic shadow volume of ±30 units. Background and fog share a pale blue color; fog spans 95–195 world units. These are configuration values, not measured quality/performance guarantees.

`setLevel` builds a plane larger than the bounds, decorative hills, road/river ribbons, bridge meshes, target marker, fences, structures, obstacle trees and bounded decorative details. Roads and rivers use sampled centerlines supplied by the world. Road shoulders may wander cosmetically; river width follows the physical half-width. Fence/gate/target segments come from world collision geometry. Selected fence segments render as stone masonry; level-20+ closed gate panels render and slide open from the contextual action. Seeded bush clusters sit outside routes, water, obstacles, fence lines, spawn and target. `WaterEffects` clones each river ribbon geometry and projects its vertices to local centerline arc-length UVs; the generated streak texture advances along local V, so flow follows bends independently of map compass heading. Each cloned texture uses repeat `1×1`; the overlay owns its geometry, texture and material while preserving the source river mesh/material. `surfaces.js` builds ribbons by unioning convex stroke pieces into disjoint trapezoids, then upward triangles with world-coordinate UVs. Bevel center fans bound sharp joins. The union removes stacked coplanar pieces at turns, reversals and self-crossings. Headless topology checks support the repair; Novy accepted the path repair on 14 October 2026.

[models.js](../../src/rendering/models.js) supplies Pip, flock species, helpers, vegetation and structures. Its primitive geometry cache is keyed by constructor/arguments, and its material cache persists across levels. `bakeModel` clones transformed component geometry, merges it by material, disposes temporary clones and returns fewer meshes. Model clones share the baked geometry/materials. `createAnimal` bakes the body separately from four articulated legs: each leg retains `limbIndex` and a hip `pivot`, with shared material meshes in hip coordinates.

Material textures are generated locally. Models use deterministic 128-square clay/wood Canvas textures. The renderer creates deterministic 512-square grass/path color and bump maps; color textures are sRGB and repeat over the ground. Rain uses line segments; `WaterEffects` builds procedural flow textures. The dormant `Atmosphere` module can build cloud textures in standalone tests, but the game does not create them. `WaterEffects` snapshots only the explicitly passed grass/path/water materials, gradually darkens the base colors and adjusts roughness, then restores original values on level replacement/disposal without disposing shared source maps. Candidate wetness rates remain +0.012 x rainIntensity/s and sunny drying -0.004/s. Puddle area grows independently over the estimated level duration from the seeded empty/small baseline; visibility begins above depth .008 and opacity increases with area. These are visual tuning choices awaiting device acceptance.

## Batching, poses and visibility

Static scenery and flock animals have separate submission paths:

| Path | Construction | Per-frame submission |
| --- | --- | --- |
| Static scenery | `batchScenery()` groups eligible terrain pieces by **geometry identity + material identity**. It skips world-owned geometry and transparent materials; groups smaller than two remain meshes. Tufts/reeds are explicitly instanced. | `trackScenery()` retains immutable source matrices and transformed bounding spheres. `cullScenery()` compacts visible matrices into the front of each instance buffer and updates `count` and upload range. |
| Sheep/cows | One logical `Object3D` pose per animal; separate `InstancedMesh` for every baked body/limb material piece of each species. Original animal indices are stored in the species batch. | A conservative species radius includes limb pivot envelopes. The same compacted `visibleIndices` order feeds every body/leg mesh; gait uses original indices, so disappearing/reappearing animals retain their phase and pose. |
| Pip/helpers | Normal articulated scene groups; helper meshes are keyed by helper type. | Pip and ground helper legs/tails animate; drone propellers rotate and it bobs above ground. The map is designed for one helper per type. |
| Nature / rain | Batched wildlife body/wing/paw instances and optional `RainView` line segments; no cloud/shadow batch. | Updates wildlife matrices and bounded rain streaks, with pause handling and owned resource cleanup. |

The renderer creates its own camera frustum before both scenery and animal culling. Automatic aggregate `InstancedMesh` frustum culling is disabled for these batches. Scenery spheres receive two extra world units; flock bounds receive three, retaining edge silhouettes and nearby sun shadows. Only the compacted prefix is uploaded. This reduces submitted instances, while CPU work still scans the stored instances/animals each frame. Only batched fence parts cast shadows in the static batching path; other eligible batched scenery does not inherit arbitrary original shadow flags.

Flock locomotion uses a stop-motion pose clock, `Math.floor(time * 12) / 12`. Root bob/roll and leg swings depend on speed. The limb matrix order is important:

```js
// Same transform contract used by createAnimal and updateAnimalBatches.
const limbWorld = animalWorld.clone()
  .multiply(new THREE.Matrix4().makeTranslation(...pivot))
  .multiply(new THREE.Matrix4().makeRotationX(gait));
```

World-height samples place Pip, flock and ground helpers on bridges/terrain. Saved animals remain rendered with their simulated heading and gait. The rectangular goal marker pulses; `goal-view.js` derives its surface/outline and barn floor from `targetFootprint` world vertices. The map projects those same corners rather than drawing a circular goal dot. Celebration allocates 36 short-lived confetti meshes, updated and disposed in the main renderer update.

Bark uses `barkSurface(level,origin,scale,geometry)`: it splits expanding ring pieces at deck and individual plank boundaries before assigning surface heights, keeping triangles above land and raised planks even across deck edges. Depth testing remains enabled and depth writes disabled so fences/rails retain normal occlusion. `updateBarks(dt)` freezes at zero `dt`, finishes after .6 seconds, reuses dynamic geometry buffers, and disposes expired effects; a hard cap of four and level replacement bound resources.

## Covered structure visibility

`StructureCutaway` in `cutaway.js` clones each section material so fades cannot affect shared scenery. Whenever Pip, a helper dog, or any flock animal (including saved animals) is covered by the barn footprint, it fades the complete roof and the camera-facing wall; a diagonal view fades both adjacent walls. Target-local side selection uses orthographic camera direction and supports rotated barns, with a .18-unit membership hysteresis and exponential blend. The faded opacity is .70 (30% transparent). Faded panels disable depth writes and shadow casting; opacity/transparency/shadow settings restore when clear. A zero-time update freezes membership/fades. Collision and admission never read this visual state. Tests inspect camera-side selection/material state and disposal; they do not prove real transparent draw ordering.

## Camera and map

The camera is orthographic and tilted from `(center.x,36,center.z+29)` toward `(center.x,0,center.z-2)`. Normal view height is 39 in portrait aspect below `.8`, otherwise 36; preview height is 50 or 44. Preview follows the spawn. Gameplay follows a weighted dog/unsaved-flock center (or goal when all are saved), with leading space, smoothing, and clamps that retain Pip when a helper moves the flock far away. The sun follows the same center. These clamps are covered by projected-position tests, not physical-device readability checks.

The map draws roads, continuous rivers/bridges, world fence segments (stone uses a distinct line), closed gates, goal, every flock animal, Pip and helpers. It scales x and z independently into the map rectangle, so it is a navigation overview rather than a camera projection or a guaranteed equal-scale plan.

## Resource ownership and level changes

Before replacement, `setLevel` traverses terrain and actors, disposes `InstancedMesh` instance resources, and disposes geometries/materials explicitly tagged `ownedGeometry`/`ownedMaterial`. Label textures are disposed via `ownedLabel`. It clears groups and batch/helper/particle state, then builds the next world. Cached model geometry/materials and shared fence geometry deliberately survive. Distinct resources are deduplicated with sets before disposal.

Nature has an independent `resources` set. `clear()` disposes instance resources, removes children, disposes owned geometry/materials/textures, and resets state; `setLevel()` calls it first. `Atmosphere` is currently dormant: no cloud/shadow resources are created by the game renderer. Its standalone unit tests still exercise ownership for future reference. `WaterEffects` reuses a bounded splash mesh/material pool, caps puddle sites, owns per-river cloned flow maps and per-effect materials, and restores only the explicit surface material snapshots. Source river geometry/maps are shared and never disposed by the overlay; the overlay owns its cloned UV geometry and disposes it on level replacement. `dispose()` removes each system root. The renderer has no comprehensive public `dispose()` method for its shared renderer/material/model resources. Bark effects are updated within renderer time and cleared/disposed on level replacement. Structure cutaway restores original materials and shadow flags and disposes its per-panel clones before terrain replacement.

## Nature: implemented behavior and requested work

`weather.js` chooses one seeded weather kind when a level is created. Its `type` is `sun`, `wind` or `rain`; `kind` additionally distinguishes `heavy-rain` and `storm`. Environmental fields are fixed for the entire level. There are no 90-second episodes, ramps or snow; `snowIntensity` is retained as zero for old callers. Levels 1–5 are sunny, 6–8 are dry/sometimes breezy, light rain unlocks at public level 9, heavy rain at 16 and storms at 24. The unlock levels are guaranteed QA fixtures for every seed; other levels use seeded weighted selection among unlocked weather. Heavy/storm thresholds are tuning choices, not explicit user-specified numbers.

`MeadowNature.update` remains the sole weather-time owner. `stepWeather` advances only elapsed time and storm lightning events, never kind/rain/wind/severity/daylight. Presentation time runs during visible playing/intro/results; menus, QA, pause and hidden tabs freeze effects. Lightning begins 8–12 seconds into a storm, repeats at 24-second intervals, peaks at .90 and fades over .22 seconds; thunder uses the same event ID with .8–1.6-second delay. Weather labels in the mission panel identify the fixed condition without a waiting period.

| Source candidate | Behavior and limits |
| --- | --- |
| `Atmosphere` | Disabled at Novy’s 11:22 Vancouver request on 15 October 2026. Neither cloud puffs nor cloud ground shadows are created or updated in the game. The source and standalone tests remain dormant for future work. |
| Wildlife | Seeded area-scaled populations: squirrels 1–7, rabbits 1–8, birds 2–6, butterflies 0–8. Spawn search tries up to 240 deterministic candidates per animal and hides unavailable slots. Each squirrel/rabbit uses a merged vertex-colored anatomical body batch and a separate animated paw batch; rabbits advance in push/air phases and crouch on landing. Ground fauna can cross fences and travel at most `.45` units beyond the field boundary; trees, water, barn walls and stone walls remain obstacles. |
| Shelter response | Candidate severity thresholds are butterfly `.54`, squirrel `.58`, bird `.64`, rabbit `.76`; shelter motion builds toward nearby trees at severity and retreats with `.12` hysteresis when severity drops. Light-rain severity `.28` remains below these thresholds. Heavy-rain severity `.6` shelters smaller fauna; fixed storms spawn no ambient wildlife at all. Rendered shelter and return readability still need review. |
| Precipitation | `RainView` in `rain-view.js` renders bounded downward line streaks rather than pollen-like points: 96 light, 176 heavy and 256 storm drops, with .8/1.3/1.8-unit streaks and 16/23/30-unit-per-second fall speeds. Rain is a camera-local foreground curtain with depth testing disabled, overscanning +/-1.25 screen coordinates, initialized across the view and recycled beyond its top/side edges. Storm wind visibly slants streaks. It advances only while unpaused. No snow texture/particle path remains. |
| Lightning/audio | Only fixed storm levels produce deterministic events, first after 8–12 seconds and then once per 24 seconds; flash peaks at `.38` and fades over `.22s`. Audio schedules low-pass synthesized thunder from the same event ID after `.8`–`1.6s`, if audio is active in time. |
| Water and wetness | `WaterEffects` supplies one locally oriented, procedural flow overlay per river ribbon; it snapshots only explicit grass/path/water materials. A fixed rainy meadow starts with a small existing wetness (.03 light, .35 heavy, .60 storm); all rainy tiers start with a seeded choice of no puddles or 1-3 puddles at area fraction .10-.20. Area and opacity grow over longest-route length / 2 plus the delivery countdown, clamped to 45-240 seconds. Up to eight safe-land puddles become visible above area fraction .008. Restart restores the same baseline; dry levels have no accumulation. Actor splashes require movement through the actual grown ellipse; at most 12 ring splashes are reused. The full puddle perimeter is sampled against collision/bounds so puddles do not overlap rivers, decks, barriers, trees or leave the playable field. |
| Gates/walls and vegetation | Gates are operable at public level 20+; contextual opening requires Pip within 3.2 units and a clear approach. The panel slides along its barrier and there is no close action. Stone barrier segments appear on selected levels from public level 8; collision remains world-owned. `vegetation.js` generates seeded, non-colliding bush groups away from roads, water, obstacles, fences, spawn and goal. |

Novy approved the original squirrel/rabbit/vegetation/gate/wall/tail/wander and fence-crossing implementations on 15 October 2026. The weather visibility repair remains a P1 candidate pending fresh visual acceptance. New gate/wall/progression enhancements are queued separately in F-030–F-039. Focused source tests cover determinism, shared-state time advancement, pause/resource cleanup, collisions and bounded pools, including seeded rainy growth and a bent river's UV flow; puddle footprint safety samples the perimeter against collision and bounds. The tests do not verify rendered pixel quality, transparency ordering, real touch reachability, perceived storm intensity, frame rate or human pacing. Independent source reviews are recorded in QUALITY.md; physical/device acceptance remains pending. F-013 and F-015 remain Open.

## Synthesized audio lifecycle

[audio.js](../../src/audio/audio.js) has no fetched samples. `start()` is intended for a user gesture; it lazily creates one AudioContext and three gain buses (music `.42`, effects `.6`, ambience `.38`) into a master gain (`.975`, or zero when muted). It awaits `context.resume()` and returns a success boolean; unsupported/restricted audio fails silently so gameplay can continue.

Each activation increments `activationGeneration`. After asynchronous resume, activation succeeds only if its generation and context remain current and the instance is not disposed. `pause()`, a later start/resume, or `dispose()` invalidates pending completions. Main also rechecks mode after awaiting audio start, preserving a modal opened while activation was pending.

```mermaid
stateDiagram-v2
  [*] --> Dormant
  Dormant --> Activating: start from gesture
  Activating --> Running: current generation resumes
  Activating --> Paused: pause invalidates generation
  Running --> Paused: pause
  Paused --> Activating: resume / start
  Running --> Activating: start again
  Dormant --> Disposed: dispose
  Activating --> Disposed: dispose
  Running --> Disposed: dispose
  Paused --> Disposed: dispose
  Disposed --> [*]
```

Mute is independent of this state diagram: it changes master gain, stops ambience immediately, and prevents `play()`/ambience source creation. It does **not** stop the music scheduler; music can continue advancing behind zero master gain. Pause stops the scheduler, stops/disconnects ambience, and fades the music bus toward `.0001`; it leaves the AudioContext running and permits UI effects. Already scheduled music sources are not individually canceled by pause. Resume restarts scheduling at the current sequence step with a fresh initial delay.

Music runs at tempo 106 over 128 eighth-note steps: eight bars with C/F/C/G/Am/F/G/C roots and generated bass, pluck and melody voices. `_note` creates an oscillator/envelope, schedules its stop, and disconnects both on end; marimba adds a quieter upper partial. Effects select short note phrases or the two synthesized bark sweeps.

Scheduling is bounded in two ways: there is at most one 100 ms interval, and each callback schedules at most eight steps within a `.25` second lookahead. If late, it advances the modulo-128 sequence mathematically past overdue steps instead of creating old oscillators. Invalid tempos return without scheduling. Per-frame ambience creates no interval and never creates an AudioContext.

Birds use two or three short sine sweeps with variation; each lasts `.17` seconds. Their countdown subtracts at most `.25` seconds per ambience update, so a large frame gap cannot replay a backlog. Normal gaps are 4–10 seconds; rain uses 10–20 seconds and suppresses chirps at intensity ≥`.7`. Bird chirps are independent of visual bird instances/positions but explicitly suppressed for storm kind. Thunder uses a 400-to-85 Hz nonresonant falling lowpass, a soft-onset rumble with independently randomized 3-5 second fades and five irregular diminishing reflections whose delays scale with that duration on the effects bus, and temporarily ducks music from .42 to .16 with scheduled recovery. Pause/mute/weather replacement/disposal cancel the event and restore the mix. Weather loops one shared two-second generated noise buffer through a low-pass filter; gains scale by clamped intensity (rain `.032`, wind `.024` before bus/master gain). Weather changes stop/disconnect the previous chain.

Main passes the shared `renderer.nature.weather` object to ambience while playing. Audio reads its current `type`, `intensity`, and lightning event identity/timing; it does not advance weather. Nature remains the single advancing owner, while atmosphere, water and renderer lighting consume the same fields.

`dispose()` is idempotent and final: it invalidates activation, clears the interval, releases ambience synchronously, stops/disconnects tracked sources, closes the context and drops node/buffer references. Subsequent `start()` returns false.

## Verification and known defects

These targeted checks run without a browser from the repository root:

```sh
node --test tests/render.test.js tests/nature.test.js tests/audio.test.js
```

[render.test.js](../../tests/render.test.js) constructs actual Three.js geometry/matrices with Canvas and WebGL substitutes. It checks finite poses/cameras, portrait Pip retention, world-resource disposal without disposing shared animal/fence geometry, bounded scenery submissions, conservative instance/shadow retention, bounded route-adjacent detail, animal compaction and articulated pose restoration. Counts are geometry/submission evidence; they do not establish FPS, correct pixels or artifact-free transparency.

[nature.test.js](../../tests/nature.test.js) checks deterministic fixed weather and removal of snow, safe spawning, fleeing from saved animals/helpers, squirrel occupancy, matching cloud-shadow positions, pause freezing and one-time resource disposal. [audio.test.js](../../tests/audio.test.js) uses fake contexts/parameters/timers to check competing pending activation, pause/dispose races, bounded overdue scheduling, one reusable context/timer/noise buffer, chirp limits, mute/pause effects and cleanup. Those substitutes do not verify browser autoplay behavior, audible timbre or listening balance.

F-001/F-002/F-010/F-016 are Done by Novy’s user acceptance on 14 October 2026. Eleven original P2 items including F-003 were accepted by Novy; the reopened fixed-weather P1 candidate has independent source reviews in QUALITY.md and awaits fresh visual acceptance; F-013 and F-015 remain Open. The runbook retains regression scenarios for levels 4/8 path bends, bridge bark, rotated targets, covered structures, transparent overlap, pause/restart and phone audio. See [P0/P1 runbook](../validation/P0-P1.md); headless geometry/ray tests do not close temporal flicker or transparency acceptance.

### Decorative grass and bark composition

Decorative instanced grass blades are an opacity-one transparent pass with depth testing enabled and depth writes disabled. They render over the opaque meadow normally. Bark renders afterward (`renderOrder=1`) while keeping depth testing; opaque fences and bridge rails still supply depth and hide the lower ring. This specifically prevents blade tips from cutting holes in the bark without raising it above rails or disabling scene depth globally. A real Three.js blade/ring/fence ray-and-queue regression supports the policy; actual transparent-pass appearance still requires device rendering.


### Delivered-animal roaming (F-028)

Delivered animals use their simulated velocity and heading for the same body/leg gait as the active flock; the renderer must not replace saved headings with a fixed decorative angle. Their motion is confined by simulation to the shared goal footprint. Barn cutaways continue to treat delivered animals as covered actors. Result-screen movement is saved-only and cannot change results or rewards; menus, QA editing and hidden-page state freeze it.

Latest rendering policy: visible clouds and their shadows are temporarily removed (F-008 Deferred). `cloudCoverage` is retained as weather metadata for sky/fog/daylight and river color; it creates no cloud meshes. `RainView`, wildlife, wetness and paired storm audio continue normally. This overrides prior cloud visibility/opacity descriptions in historical records.

### Rain-volume tuning - 15 October 2026, 16:42 Vancouver

The rain loop still scales with intensity, with an additional tier multiplier: gentle/light rain .50, heavy rain .85, thunderstorm 1.00. Gentle rain is 50% quieter than its previous mix; level 16 heavy rain is exactly 15% quieter; storm rain retains its accepted volume. The overall master gain, thunder and music are unchanged. Tier changes reuse the loop and mute/unmute restores the correct tier mix.

### Compact HUD follow-up

Mission and minimap align horizontally. Tip lifetime uses active gameplay time and resets on each displayed message; automatic dismissal exposes the help toggle. Manual help remains open until hidden. The renderer owns a disposable triangle outside Pip’s halo, cancels dog rotation and aims directly at the goal; the old route/distance chip is removed. Phone visual acceptance remains pending.


F-051 evidence: implementation commit `1e000ce` on `flock_3D_chatgpt-work`; controller/markup/styles are in `src/app/main.js`, `index.html`, `src/ui/style.css`; the goal triangle is in `src/rendering/render.js`. `tests/ui.test.js` exercises tip expiry, reopening, hiding and meadow reset. `npm test` passes 275 tests; `npm run build` plus the release mode check passes with zero QA assets, and `npm run build:dev` plus the development mode check passes with two QA assets. Generated documentation checks pass. These are source/DOM/build checks; there is no dedicated pointer render regression or native phone evidence for halo placement or portrait usability.


F-051 follow-up: every tutorial tip must remain visible for its full display interval. Early animal delivery must not skip tip 02 or shorten its interval. The automatic sequence advances at most once per frame; reopening/dismissing help and final-tip expiry retain their existing behavior. Source regression includes delivery before the second tip.


F-051 reopened-help refinement: pressing ? to unhide help resets the applicable tip list to 01 and starts a repeating 14-second cycle. After the final tip it returns to 01 until toggled/dismissed; pause freezes this timer. The initial automatic sequence still finishes and hides, exposing ?. New meadows reset help state.


F-052: `src/qa/qa.js` owns the gear launcher and accessible QA/test-session identity; `src/qa/qa.css` anchors it at bottom center with safe-area spacing. Existing QA lifecycle and release exclusion remain unchanged.


## Pip hover presentation (F-053)

Player Pip uses a reference-inspired angular silver body, plate ears, expressive eyes and four fixed hover pods. Buddy now uses a separate rounded silver puppy shell with a proportionally larger face, short muzzle and mismatched folded ears. Its .82 relative renderer scale is a legibility choice, not a collider change. Both use independent floating/body/head pose histories and blue ring pools without flame meshes. Each has four receiving-surface blue glows at terrain/bridge height. Rendering owns the motion trail and does not change simulation position, collision or herding. Pause freezes both poses and trails; level recreation clears their histories and owned materials.


## Tree appearance request (F-054)

Current acceptance: Novy approved the welded-tree appearance in dev2 on 17 October 2026 (America/Creston). F-054 is Done; Pages `6dddee1` is the accepted build. Earlier pending-review statements below describe the implementation history and are superseded by this visual sign-off. Mobile FPS remains unmeasured.

The latest F-054 request follows the phone visual failures in IMG8395 and IMG8396: the earlier segmented-looking wood mesh must become one genuinely contiguous, smooth trunk-and-branch surface. Forks must be welded into the same continuous surface, with no detached rings, chunk steps, seams, caps or separate-looking branch pieces. Retain the slightly bent, gradually tapered trunk and curved limbs; the first fork sits around mid-height, with additional forks staggered upward. Fork radii follow Leonardo branching exponent 2: parent radius² equals the sum of child radii², including the continuing trunk. Apply seeded yaw variation across trees. Use varied overlapping foliage in several clusters around the center, with more foliage on larger trees. Reduce trunk thickness by 30% at the smallest and 10% at the largest supported rendered size, interpolating linearly. Crown mesh sizes grow near the trunk axis and shrink farther away. The fork rule is described in [PLOS ONE](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0093535). These visual requirements do not change tree placement or gameplay collision contracts in [WORLD.md](WORLD.md). Prior publications and source-only reviews, including the earlier `bf5bb48` and organic branching candidate, are historical; they did not establish phone pixels for this new contiguous-surface request. Status remains Review pending fresh visual sign-off on `pip_update` / `dev2`. The user selected `gpt-6-astra` at high effort for implementation and final mesh/visual review.


Historical organic-branching source candidate (`5399dcc`): nine bounded palette/maturity models have 7/9/11 overlapping crowns, including three central clusters. Skeleton limbs share an open tapered frustum geometry and joint-cover geometry; curved centerlines use short connected segments. Four staggered forks solve continuing radius as `sqrt(parentRadius² - sideRadius²)`. This source description and its review do not demonstrate that the rendered tree is a truly contiguous smooth surface; the phone references IMG8395 and IMG8396 expose a segmented appearance that the new implementation must fix. Prior source reviews did not establish phone pixels. Do not treat these historical implementation details or validation as completion of the latest request. Native appearance remains pending.


Current contiguous implementation: `src/rendering/environment/tree-geometry.js` builds three cached wood variants, each a single indexed, closed surface (274 vertices / 544 triangles). Side patches of the trunk are replaced by branch surfaces that reuse their boundary vertices. Smooth normals follow the continuous width deformation; a dedicated tree material uses subtle vertex-color grain instead of the former cylindrical bark texture. The first fork is at 1.56m of a 3.15m trunk, with three further forks staggered upward. A continuous bent centerline, tapered radii and curved limbs preserve the handmade silhouette. Instanced width attributes compact with instance matrices during culling; batch-owned geometry is disposed on level recreation. Ordinary bush bark remains independent. Nine bounded palette/maturity prototypes retain 7/9/11 overlapping foliage meshes, including multiple central clusters.


## F-064 cow art — 18 October 2026

On `art_update_cow` from main, replace the cow appearance with a rounded clay Holstein following IMG_8387: irregular black/cream coat, expressive eyes, broad pink muzzle with nostrils, dark ears, small curved ivory horns, cloven hooves and tail. Use 1.5× sheep linear body size; preserve sheep and existing instanced gait/rendering contracts. Publish only to `/Flock/dev/`; user visual acceptance is a separate Review milestone.

## UI refinement candidate — F-055–F-059

The candidate on `UI_refinement` uses a compact top status panel and adjacent minimap, with Pause/help at upper right. Branding, wallet and sound stay out of active gameplay; Pause owns sound and workshop access. Delivered count and score are separate readable values; the running timer has a large active-only display and static final-ten-second emphasis. A small labelled weather icon replaces the full weather row. Objective and destination billboard introductions last four active seconds; the billboard then fades over 1.2 seconds. Tips retain automatic finite sequencing and manually reopened looping, using shorter instructions and a visible numbered badge, restored at the user's request on 18 October. Joystick decoration/instruction captions are simplified; Woof remains circular with a cooldown progress ring. UI layout and hit targets require phone acceptance; source/DOM/scene tests only establish behavior. Production publication is separate from this development candidate.

F-060 governs this candidate’s implementation/review/publication workflow through [AGENTS.md](../../AGENTS.md); product criteria remain F-055–F-059. The billboard width changes from 6 to 4.5 world units (25% reduction), and height from 1.5 to 1.125.

F-055–F-059 development publication is verified at source `d47ae6c` / Pages `ce24bf3`; 17 live files match and production is unchanged. Native visual/touch sign-off is pending. See [publication manifest](../validation/UI-refinement-publication.json).

18 October F-056/F-057 follow-up: the map frame grows from 92 to 132 CSS pixels on phones, 126 to 166 on desktop, and 108 to 132 in short landscape. Its canvas retains a 3:2 aspect ratio. A deep forest background separates the map from the meadow; routes, rivers, boundaries and outlined actor markers have stronger contrast. Mission headings show only Level N, with destination retained in the accessible mission label and brief objective. Inline Delivered/Score rows reduce panel width; the active countdown occupies reserved heading space rather than squeezing the numeric rows. Font-metric diagnostics support maximum numeric fit; native appearance requires new user acceptance. This follow-up is live on dev2 at source `e2f55d2` / Pages `dbdf3c1`, with all 17 files verified and production unchanged. [Evidence](../validation/UI-minimap-followup-publication.json).


## F-064 cow proportions and herd size variation — 18 October 2026

Requested follow-up on `art_update_cow`: lengthen the cow torso 25% along its forward/back axis, moving attached anatomy to suit. Then assign each cow one of four uniform sizes: 100%, 108⅓%, 116⅔%, 125% of that revised base cow. These are linear scale factors, not volume percentages. Assign using a separate seeded random stream at herd creation; preserve layout, sheep and stable sizes during animation/pause/restart. Each choice has equal probability; small herds need not contain all four. Share the same baked mesh/materials, scaling both body and articulated hip transforms per instance and conservative culling bounds. Physical clearance/separation, bridge traversal, delivery and QA placement must honor the selected cow size. Status: In progress; final appearance sign-off remains Review.

Approach: adjust the procedural cow anatomy and scale existing instanced poses; avoid four duplicate geometry sets. Geometry/rendering and generation/physical sizing use disjoint agent ownership. Follow established independent source review and full build/check process before dev publication.


## F-064 varied cow coats and horn placement — 18 October 2026

On `art_update_cow`, vary the black/cream patch layout between herd cows while retaining the organic Holstein clay appearance. Patterns must remain stable for each animal across animation, camera culling, pause and level restart, and vary independently from the four existing body sizes. Move both horns slightly toward the front of the head (+0.05 local forward Z); preserve body proportions, size range, sheep and physical gameplay. Keep geometry/material resource use bounded and avoid duplicating every cow body/limb batch just for coat variation. Source implementation and fresh blind review precede development publication; user rendered acceptance remains Review.


## F-064 production acceptance — 18 October 2026

Novy approved the current cow update at 17:30 America/Creston and authorized merging `art_update_cow` into main and production-root deployment. F-064 is Done by user acceptance, superseding prior Review/hold wording for this cow work. Accepted dev runtime `b3fb4f5` / Pages `90ee1f5`; current source docs `e05bf79`. Production source must preserve accepted UI/Buddy behavior and exclude QA. Runtime identity and publication verification follow separately; user acceptance adds no independent device FPS measurement.


## Pip favicon and Home Screen artwork

`public/icons/` contains a closeup on grass-green `#779c4d` of the actual `createPip()` head mesh. `index.html` links browser SVG/PNG and Apple touch PNG variants. `public/site.webmanifest` keeps start URL, scope and identity relative so production and dev installations stay separate. No service worker or offline cache is introduced. `scripts/generate-pip-icons.mjs` uses Three SVGRenderer and jsdom to project the existing geometry with simplified material lighting (no texture sampling). Run `node scripts/generate-pip-icons.mjs` at repository root with Inkscape and Python/Pillow installed; it regenerates SVG and every PNG in one command. PNG backgrounds are fully opaque grass green, matching the base field texture colour. iOS final appearance requires device review.


## P2 loading, landing and HUD presentation - 28 October 2026

The pre-renderer loading card uses a standalone CSS clay vignette. It announces initialization stages without fabricated percentages, exposes retry after 12 seconds, distinguishes WebGL2 unavailability from other initialization failures, and fades for 300 ms, with cleanup at 320 ms once ready (no transition under reduced motion). The landing showcase is a separate decorative level with eight animals; eligible Buddy is determined from active upgrades. Upgrade previews are illustrative CSS motion and do not invoke gameplay actions. Minimap livestock use circles for the main flock, diamonds for separated animals and squares for delivered animals with contrasting colors and a shared dark outline. The map clip is circular and borderless with a drop shadow; numbered tips are top-positioned, while the idle joystick is centered at 50vw/83.333dvh and relocates with the initiating touch. These contracts have focused source tests; device rendering and touch acceptance remain pending.

## F-UI-015 presentation follow-up - 28 October 2026

For the new candidate, numbered tips sit beneath the circular minimap; the HUD no longer shifts down to make an uppermost guidance row. The renderer removes its distance fog, the identified source of the upper-screen color fade. This changes the former fog contract; weather lighting and scene background remain active.

Environment-owned material clones apply a 1.25 saturation multiplier in their shader output. Original shared materials, actor materials and DOM HUD are excluded, avoiding an accidental color change to Pip, livestock or menus. Color appearance still requires comparison on a real display.

The landing showcase now selects a randomized generated field and retains its complete generated flock instead of truncating it to eight animals. It uses independent decorative randomness to distribute livestock across grass with varied headings, and the renderer initializes their grazing pose immediately. Only the decorative Pip moves: slow safe wandering and rest periods do not call gameplay simulation or apply livestock pressure. The preview camera frames the field rather than following Pip. Exact generation bounds, focused checks and independent review evidence remain with integration; no device result is implied by this source description.

The follow-up landing range is generated indexes 2-4 (public field designs 3-5), with each design's full 11, 14 or 17 animals. An independent seed varies layout and rotation. Placement chooses each heading first, then checks the exact shared muzzle-and-hoof grazing footprint, actor spacing and body collision, reserving six metres around Pip's initial position; a bounded grid fallback uses the same safety checks and fails rather than silently placing an invalid actor. The smaller range keeps actors legible in portrait framing. Source-focused renderer and configuration checks passed 53 tests, covering fog removal, the 1.25 shader multiplier, retained material hooks, actor exclusions and non-stacking color changes on level replacement; final integrated checks and user visual acceptance remain separate.


The follow-up placement and animation now share `grazingFootprint` from `src/rendering/animation/grazing.js`, so validation uses the actual muzzle and hoof contact positions at the chosen heading rather than an approximate ring. `renderer.environmentSaturation` in presentation configuration controls the 1.25 gain, with supported bounds 0-2 and an explicit contract. Environment clones preserve original compilation hooks/cache identity and are owned and disposed per level; shared actor originals remain unchanged. Marker presence, rather than truthiness, guards shader installation so zero saturation is a valid non-stacking setting. Earlier focused counts describe interim checkpoints; current focused evidence is 64 landing/controller/grazing and 53 renderer/configuration tests.

## F-UI-016 landing camera and system chrome - 28 October 2026

Landing restores configured view heights50portrait/44landscape and scans occupied Pip/Buddy/flock waypoints slowly (0.65m/s, short rests), without fitting map bounds. Field designs may contain multiple fields and all generated livestock stay spread on safe grazing ground. Both dogs use independent decorative rest/wander state; guest Buddy is visible on landing without granting campaign ownership. No herding simulation or delivery/progression step runs there.

The reported remaining fade is specifically the iOS clock/signal/battery area, not renderer fog. Entry HTML now explicitly requests web-app capability and default (non-translucent) status-bar style; theme/manifest/page backgrounds match flat grass. Safe-area HUD spacing remains. This changes supported presentation configuration, not the iOS system compositor; actual iPhone appearance and installed-app configuration caching remain pending device verification. Relaunch, and only if configuration demonstrably remains stale, re-add the Home Screen app for a fresh-install comparison. No native fix is claimed from metadata tests.


## In-water vegetation ownership — 28 October 2026

`water-vegetation.js` samples the triangulated water surface with presentation-only seeded randomness. One independent 20% eligibility roll gates each body. Area sampling with distance-to-boundary rejection favors edges, while a complete wet footprint, bridge clearance and bounded spacing constrain placement. Standing grass, reed stems and brown heads use up to three owned instanced batches per body. `WaterEffects` creates/disposes each body owner; `RiverDetails` adds one current-aligned clipped obstacle wake per clump alongside existing rock/footing wakes. Plants never affect navigation or simulation. Tunable presence, density, clump cap, edge falloff and heights live in presentation JSON with validated contracts. Current water generation supplies rivers, and the surface sampler also accepts pond geometry; no new pond generation is added.


## Static grass/reed shadow correction — 28 October 2026

Grass/reed shadows are baked into fixed projected geometry when each level is built, using the configured sun direction. Thin plant meshes opt out of casting and receiving realtime shadow maps; moving actors and other scenery retain existing shadow behavior. Static water silhouettes are clipped to the water surface and exclude bridge decks. Owned unlit shadow materials use depth testing and coplanar offset; no per-frame baking or camera-dependent shadow updates are permitted. Plant wakes retain existing current/weather-driven animation. Device checks must confirm the reported camera-motion flicker is gone; source geometry and flag assertions are separate evidence.


## F-WATER-002 grass/reed shadows removed — 28 October 2026

Novy explicitly requested removing grass/reed shadows and deploying to dev, with “No need for blind review.” This is an explicit blind-review waiver for this change. Field grass, bank reeds and in-water clumps neither cast nor receive realtime shadows; all baked vegetation shadow creation and unused helper/configuration are removed. Preserve standing plants, seeded placement, animated obstacle wakes and other scenery/animal shadows. Earlier baked-shadow requirements are superseded by this request. Validate shadow absence through camera travel and level replacement, full regression and both artifact modes; device appearance remains separate. Authorized destination is `/Flock/dev/`, not production or main merge.


## F-WATER-003 natural vegetation and rocks — 28 October 2026

Novy requests slender multi-blade grass/reed clumps everywhere, randomized bank spacing/offsets and randomly placed rocks across more of the water width. This supersedes fixed paired bank reeds and single broad ground cones. Preserve 20% per-water-body plant eligibility, in-water edge bias, no plant shadows, bridge/body-clear geometry, seeded restart and current/weather-responsive obstacle wakes. Validate distribution and actual rendered-scene instance contracts without claiming device appearance/FPS; phone portrait/landscape pan in sun/rain, restart and bridge approaches remain manual smoke checks.


## F-WATER-003 downstream reed curvature — 29 October 2026

Some in-water reeds now have a gentle quadratic bend in the local downstream direction shared with obstacle wakes. Other stems remain upright; brown heads follow the bent tips. Geometry is created once per level and uses one additional bounded instanced batch, with shadows still disabled and no simulation changes. Check varied river headings, bends, restart, water edges and camera movement on device; appearance and FPS remain pending.

## Rolling terrain presentation — 29 October 2026

`terrain-view.js` builds a dense indexed ground grid and assigns smooth support-gradient normals; `conformSurface` clips roads/goals to shared world-grid lines while interpolating UV and road-fade attributes. This avoids triangle-face lighting and the excessive geometry of recursive subdivision on thin road-union triangles. River water retains its existing lightweight centerline tessellation because its separate downhill height varies smoothly without pasture hills. These construction choices do not establish visible smoothness until rendered playtest.

The renderer samples shared bare/support heights for roads, vegetation, props, goals and actors. Livestock use a support plane sampled across actual scaled hoof spans, retaining authoritative yaw/scale. Pip/Buddy retain hover/pose ownership and shared support for glow anchors; wildlife height follows terrain. Fence rails, stone courses, gate posts/panels and switch mounts follow grades. Graded bridge construction places planks against support and uses short graded rail spans/posts rather than lifting an unchanged flat model. No new collision blockers or progression effects come from decoration.

Rough pasture uses a separate seeded selection after the first five lessons, with bounded short clumps and muted irregular patches in the existing clay style. The provisional frequency, clump and patch budgets live in `presentation.json`; they are implementation settings, not user-approved cadence. Grass/reeds remain shadow-free. Water rocks and wakes use the same river height callback as their base surface, preserving seeded placement and current direction.

Rolling rain pools use `pool-geometry.js` horizontal geometry clipped against the rendered ground surface. Their fixed buffers and quantized growth bound updates; visible footprint checks also control splashes. `GROUND_SURFACE_OFFSET` is the shared existing mesh clearance below bare support, preventing a second hard-coded ground-height contract. Flat-level water retains legacy geometry. Per-level geometry/material ownership and replacement cleanup remain mandatory.

## Overgrown pasture visual revision — 29 October 2026

The first terrain candidate was rejected on device: solid color polygons and sparse dark blades did not establish rough overgrowth. The correction uses dense three-dimensional tuft structure with soft spatial edges, avoids multiplying two dark green tints, and makes actual terrain contours more apparent at ordinary camera scale. Hills remain shared physical elevations with smooth support; color/lighting cues complement that geometry. User appearance acceptance remains pending.

## Expanded rolling-terrain limits — 29 October 2026

Novy explicitly authorizes up to30-degree slopes and4.5m total height difference in the playable area, superseding the earlier12-degree/1.5-unit limits. This changes the actual generated terrain as well as its supported bounds; it is not approval to claim a larger hill from configuration alone. Retain smooth slope transitions/no visible triangulation, grounded livestock and correct hover clearance, terrain-following fences/gates/structures, safe routes and coherent downhill rivers/level lowland pools. Large standing pools still require grades below3degrees. Keep firstfivelevels flat unless separately requested. Blackflatground vertex-color regression is part of this same candidate. Previous source reviews/builds of the lowerrelief terrain do not validate the expanded scope; rerun focused/full checks and freshmediumreview, with high implementation. New visual/phoneacceptance remains pending.


## Elevated bridge presentation — 29 October 2026

Terrain-following bridge boards deform vertically while retaining their authored horizontal footprint, avoiding the width loss of tilting a rigid box across a slope. Bounded cross-width subdivisions and analytic support-gradient normals retain the complete visible deck; temporary construction geometry is disposed after baking. Planks, rails, nails, posts, actor roots and hover illumination use the shared elevated support. Actual merged-model/scene ray tests cover both landing ends, lateral deck edges, rotated normals and rail clearance. These source/geometry checks do not establish rendered phone appearance.



## Joystick response — 29 October 2026

F-INPUT-001: main.js maps radial pointer travel to speed using log1p(k * min(1, distance / (radius * fullSpeedFraction))) / log1p(k), with controls.json defaults radius 84 CSS pixels, fraction 0.85 and strength 9. Direction stays normalized separately; the thumb tracks physical travel clamped to the radius, independent of speed shaping. Visible rings double to 220/212/192 pixels diameter for desktop/phone/short landscape. Idle ring placement keeps the bottom-third preference but clamps above the bottom safe area for short screens. Keyboard input and pointer lifecycle are unchanged.




## Odd vegetation clump contract — 9 November 2026

F-VEG-001 uses shared oddBladeCount and plantBladeHeight helpers for3/5/7/9/11-stem, mixed-height plants. Land renderers use one seeded odd-count geometry per category/level, varying across seeds; larger clumps retain an evenly spaced subset of sites to preserve the existing stem budget; water plants retain four instanced batches and per-clump groups. Water decoration RNG is separate from body eligibility and simulation RNG. Water grass has a25% interior acceptance floor, reeds6%, with1.2m bank falloff; target22m²/clump capped at30. Land bank offsets are widened. No per-frame geometry or plant shadows.


## Wider grass blade spread — 9 November 2026

F-VEG-001 readability follow-up: land blade centers use5× blade radius instead of2×; water grass spread is .11–.15m, reeds retain .06–.09m and downstream bends. Existing clump centers, odd counts, widths/heights and conservative footprint remain unchanged.

## Static environment shadow cache — 10 November 2026

F-SHADOW-001 separates immutable environment capture from moving shadows. `static-shadows.js` fits a light-space camera to the complete level and renders a packed depth map once, with only static terrain casters. Standard-lit receivers sample the retained map in world space; their existing material hooks, ambient illumination and dynamic sun shadows remain intact. The ordinary sun shadow pass retains actors and moving gate panels. Static gate supports, bridges, fences, pens, barns, trees, bushes, rocks and scenery hills stop participating in recurring shadow passes. Grass/reeds remain shadow-free. The physical barn exterior remains baked even while its visual cutaway fades; cutaway state cannot restore live static casters.

Each level owns one bounded static map and releases it on replacement. Shared material uniforms retarget the new map. The configured texture size trades full-world thin-object detail against fixed memory; world-space depth tolerance is converted after fitting, preserving low fence shadows on large maps. Device visual detail and memory/performance remain separate checks.

## Frame probe contract — 19 December 2026

FLOCK-99 adds `MeadowRenderer.setFrameProbe(probe)`. A non-null observer receives `beforeRender()` immediately before the main render submission and `afterRender(renderer.info)` immediately afterward. The null path performs one probe check and renders as before. Simulation never reads this observer. The lazy development QA module owns CPU marks, bounded aggregation, asynchronous WebGL GPU queries and the optional readout. Production retains only the neutral renderer hook; QA marks, profiler module and browser API are removed by the build guard.

## TSL node-material layer for terrain, ground and shadows — 19 December 2026

FLOCK-101 ports the terrain, road, vibrancy and static-shadow shaders to TSL for the experimental `WebGPURenderer` (ADR 0003). The GLSL `onBeforeCompile` hooks stay for `WebGLRenderer`. Each one also records a plain-data patch on the material through `tsl/patch-registry.js` (`slopeSoil`, `terrainRelief`, `roadFade`, `environmentVibrancy`, `staticShadow`); patches live in `material.userData` so `Material.clone` keeps them, and shared textures or uniform holders are looked up by name. After `renderer.init()`, `installFlockNodeMaterials` maps `MeshStandardMaterial` to `FlockStandardNodeMaterial`, which turns the recorded patches into node graphs on every program build.

The static shadow bake cannot reuse the GLSL light-camera pass. `tsl/depth-bake.js` draws the static casters from a private proxy scene into a float colour target holding light-space depth, then copies it to the published target that receivers sample with texel loads and a 3×3 comparison, weighted by a quadratic B-spline (`smoothVisibility`, FLOCK-143) so large meadows show soft edges, not the map's texels. Bakes run one at a time. Receivers apply the result through the shadow `contextNode`, so the live sun shadow still multiplies on top. Water, river, tree deformation and cast-shadow positions, characters and GPU effects remain GLSL-only until FLOCK-102, 103 and 104; their materials log `Material "ShaderMaterial" is not compatible` under the flag. Rendered correctness on phones and the WebGL 2 fallback on real devices are pending device checks.

## TSL node patches for animals, dog coats and thruster glow — 19 December 2026

FLOCK-102 adds three builders to `src/rendering/tsl/flock-node-materials.js`. Each GLSL `onBeforeCompile` hook still runs under `WebGLRenderer` and records a plain-data patch beside it, so both renderers draw from the same description.

- `animalGesture` (`models.js`): ear, tail, blink and chew offsets from the per-instance `animalGesture` vec4. `positionNode` runs after three applies the instance matrix, so the offset is worked out in object space and carried through the matrix's linear part. The lighting normal is turned the same way by assigning `normalLocal` inside that node. Setting `normalNode` instead lit the wool too dark, because it runs before instancing.
- `dogCoat` (`border-collie.js`): recolours the baked coat atlas from the `uv1`/`uv2` mask. With `paintedBorders` (Pip and Buddy), `paintedCoat` reads the texel as well, so that a colour edge never comes out brighter than both coats and the nose, eyes and inner ears keep their colour. It takes its operators as an argument, so the tests run the same formula on numbers.
- `thrusterGlow` (`thruster-glow.js`): ground glow under the robot dogs, with live uniforms shared by name. Nothing in `src/` constructs `ThrusterGroundGlow` today, so this path has no visible effect yet.

Known limits under `WebGPURenderer`: the kennel dog coat and thruster glow are unchecked on screen. Device checks stay pending.

## TSL node patches for the river wake and trees — 19 December 2026

FLOCK-103 moves the last two `ShaderMaterial` and `onBeforeCompile` users in these areas to TSL, and fixes the black river triangles.

- **River wake** (`water/river-details.js`): the wake material is a `WakeMaterial` with type `FlockWakeMaterial`. `WebGLRenderer` treats it as any `ShaderMaterial`. `installFlockNodeMaterials` maps that type to `FlockWakeNodeMaterial`, which reads the same uniforms. The wake colour is decoded to linear so the output matches the GLSL's raw colour write.
- **Tree width** (`environment/tree-geometry.js`): the `treeWidth` patch scales trunk and branches about each tree's centre, using the per-instance width when batched.
- **Vertex deformers** (`tsl/vertex-deformers.js`): `animalGesture` and `treeWidth` now live here. three applies the instance matrix before `positionNode`, so each deformer computes an object-space offset and carries it through the instance matrix. The matrix is bound the way three binds it, and falls back to a uniform buffer or interleaved columns when a mesh has more than 8 vertex attributes (trees do).  Normals are replaced by the deformed object normal and transformed with the instance matrix's normal transform, so they hold under any instance scale.
- **Shadows**: shadow passes read `castShadowPositionNode` from the original material, so `installShadowDeformers` adds that accessor to `Material.prototype`. Tree and animal shadows now follow the deformation, in the live shadow pass and in the static shadow bake (`depth-bake.js` gives deforming casters their own override material). `treeDepthMaterial` in `view-shadows.js` stays GLSL-only: `WebGPURenderer` ignores custom depth materials.

Not changed: the CPU work that remains each frame is wildlife matrices in `nature.js` and scalar updates (river UV offsets, bounded puddles and splashes) in `water-effects.js`; vegetation and water vegetation are static after the level loads. Whether any of it should move into vertex code is FLOCK-117. Device checks stay pending.

## Wildlife update CPU cost — 20 December 2026

The wildlife update (`MeadowNature.update`, `stepWildlife`) now allocates nothing per frame in steady state and skips redundant work, with identical behaviour for the same seed:

- The threat list is one reused buffer (`collectThreats`), not a spread and filter every frame.
- Paw lists and the instanced-batch list are computed once, and each creature's ground height is sampled once per frame.
- Threat tests reject far threats on the per-axis distance before taking the square root, so the result is unchanged.
- A foraging bird caches its landing-safety check while it stands still. The cache is keyed on its position, the level's rivers, obstacles (including their count), fence segments and goal type, so a changed level is rechecked.
- Ground movement probes reuse one scratch point instead of building closures and objects.

Desktop Node benchmark (24 creatures, level 100): 205 µs to 107 µs per frame, worst level 233 µs to 109 µs. `tests/nature.test.js` pins the seeded fingerprint (positions every half second plus the final instance matrices) for levels 1, 25 and 100. Phone frame cost is a separate pending device check.

## Tree-base bushes and ground seating — 20 December 2026

Root bushes (the hedge that marks a tree's collision disk) now go to about one tree in three. `hasRootHedge` hashes the tree's position and the level seed, so the choice never consumes the decoration random stream and the rest of the scenery keeps its placement. Trees and every bush are seated with `footprintGround`: the lowest of the centre and eight points on the prop's footprint, so a base on a slope or dip never hangs above the surface. The trunk mesh gains a skirt ring half a unit below its old base, so uneven ground cannot expose its underside. Each bush is also sunk by 30% of its scale (`BUSH_SINK`), because the mound is rounded and otherwise its rim hovers above the ground and shows the trunk beneath. Checked headless in WebGL 2 and WebGPU; the look on a phone is a pending device check.

## WebGPURenderer is the default — 21 December 2026

FLOCK-105 makes `WebGPURenderer` the only renderer and removes the GLSL paths that FLOCK-101 to FLOCK-103 kept beside their TSL ports. This supersedes the statements in those three sections that the GLSL hooks, `WakeMaterial` and `treeDepthMaterial` remain for `WebGLRenderer`. The architecture contract is in [Architecture](../ARCHITECTURE.md#webgpurenderer-by-default--21-december-2026).

- **Patches only.** `installSlopeSoil`, `installTerrainRelief`, `createRoadMaterial`, `boostEnvironmentVibrancy`, `StaticShadows.install`, `applyCoatVariation`, `ThrusterGroundGlow.install`, `configureTreeMaterial` and the animal gesture materials now only record their patch (`tsl/patch-registry.js`) and extend the material's program cache key. The key matters on WebGPU: `WebGPURenderer` reuses a compiled program for materials with the same key, and patch data in `userData` is not part of it. Dog coats bake their colours into the graph, so their key now names the coat pair.
- **Lit-colour stages.** A patch builder may push functions onto `chain.lit`; `FlockStandardNodeMaterial` applies them to the lit colour in patch order, before the environment vibrancy gain, fog and tone mapping. `registerPatchBuilder` lets modules outside the release set add a builder; the development QA contours (`src/qa/terrain-contours.js`, `qaContours`) are the one user. They darken the meadow along 0.5 m lines, bold every 2 m, through one `{ value }` switch, so toggling them never rebuilds the program. A flat surface on a contour height stays unshaded, as before.
- **River wake.** `RiverDetails` builds a `FlockWakeNodeMaterial` directly; the `FlockWakeMaterial` type mapping is gone.
- **Shadows.** Trees and animals cast their deformed shape through `castShadowPositionNode`, so the custom depth materials (`treeDepthMaterial`, `createAnimalGestureDepthMaterial`) are deleted. The static shadow cache bakes only through the renderer's depth-bake hook (`tsl/depth-bake.js`, 2048 × 2048); without that hook the static casters stay on the live sun shadow. The bake size has been fixed at 2048 since FLOCK-101; FLOCK-120 removed the `presentation.renderer.staticShadowMapSize` setting, which no longer had any effect.
- **Frame timing.** The QA readout's GPU time uses WebGL 2 timer queries, so it shows a value only on the WebGL 2 backend (`?forceWebGL=1`); on WebGPU it reads `n/a`. CPU splits, draw calls and triangles work on both. `scripts/frame-baseline.mjs` names the GPU from the WebGPU adapter when the canvas has no WebGL 2 context, and prefixes the backend.

Headless tests build the node graphs with three's WGSL and GLSL node builders; they do not compile them on a GPU or show the picture. Rendered appearance on both backends, phone frame time and the preview on real devices are pending device checks ([smoke checks](../DEVELOPMENT.md#webgpu-default-device-smoke-checks--21-december-2026)).

## Shared light-and-airy UI tokens — 21 December 2026

FLOCK-68 (UI-01, epic FLOCK-67) gives every screen one token layer, `src/ui/tokens.css`. It is imported first by `bootstrap.js` (so the loading screen and its Retry button have it before the game code loads) and first among the stylesheets in `main.js`.

- **Palette.** Sanzo Wada combination 278 through the espectro MCP: Dusky Green `#004f46` (ink), Cossack Green `#437742` (primary actions, completed states), Cream Yellow `#fdbf68` (bones, highlights, the inner focus ring), Olive Ocher `#d6b43e` (decorative only; 1.87:1 on cream, never text or icons) and Ochre Red `#ab544d` (urgent timers and destructive confirmations). The surface cream `#fbf7e7` is a 60% white tint of Sulpher Yellow `#f5ecc2` (combination 294, which shares Cream Yellow and Cossack Green). Every other shade is a tint, shade or alpha of these; the comment beside each token names the recipe.
- **Surfaces.** `--surface-frost` is cream at 94% with a light backdrop blur (`--surface-frost-blur`), used for modal cards, the HUD chips, the landing title and controls, tips and toasts. The modal backdrop is a light cream haze (`--scrim`), not a dark overlay. Nested panels use the `--surface-sage-*` tints and `--border-sage`; the modal card's hairline is a shadow ring, so it adds no height.
- **Inert behind dialogs.** `PAGE_BACKGROUND` lists `.hud-status`, so an open dialog makes the mission pill and the countdown inert and `aria-hidden` together and restores them on close.
- **Contrast.** Glyph colours are `--text` (8.4 to 8.9:1), `--text-soft`, `--text-honey`, `--text-danger`, `--text-leaf` (all 4.5:1 or better on cream, every sage tint and frost over the meadow green) and `--icon-honey` (3:1 or better for icons); `--on-cta` and `--on-danger` are for their own fills only. The old muted greens (`#75856a`, `#7b8c70`, `#849073`) are gone. Floating HUD text (mission counter and timer, level title, brand, scene tag) now sits on a frost chip, since Dusky Green on the bare meadow is only 3.0:1.
- **Focus.** One rule in `tokens.css` styles `:focus-visible` for buttons, links and inputs: a two-tone ring (`--focus-ring`: 2 px honey inside, 2 px Dusky Green outside) over a transparent outline for forced-colours mode. Honey separates the ring from dark fills, Dusky Green from cream, frost and the meadow. No screen stylesheet may restyle focus; horizontally scrolling rows pad by `--focus-reach` (cancelled by a negative margin) so the ring is not clipped.
- **Shape and rhythm.** `--radius-xs/sm/md/lg/round`, `--space-1` to `--space-6`, `--z-*`, `--shadow-*` and `--font-display` (Outfit) / `--font-body` (DM Sans). Short viewports (height 480 px or less) tighten the modal padding; no panel is taller than before.
- **No faded glyphs, no borrowed danger.** Only disabled controls and show/hide states may use `opacity`; text and meaningful icons never do. The kennel paw meter shows untrained paws outlined and trained or base paws filled, so state does not rest on colour alone. The Ochre Red family (`--text-danger`, `--danger`, `--on-danger`, `--surface-danger`) is used only for the urgent countdown and the destructive secondary button; the landing headline accent is `--text-honey`.
- **Illustration colours** (dog coats, the upgrade preview and its sheep) are `--art-*` tokens, so the screen stylesheets hold no raw colour at all.

`tests/ui-tokens.test.js` reads the real CSS: no raw colours in the six screen stylesheets, every `var()` is defined, one focus rule, glyph colours only from text, icon and on-fill tokens, and the contrast of every text, icon, fill and focus-ring pair, including frost over the meadow green and over white. Headless tests do not show the look. The look on phones and the DPR 2 to 3.5 hairline and blur rendering are pending device checks ([smoke check](../DEVELOPMENT.md#light-and-airy-ui-tokens-smoke-check--21-december-2026)). The dead Workshop helpers are outside this change (UI-18, FLOCK-64).

## Icon set and shared tooltip — 21 December 2026

FLOCK-69 (UI-02, epic FLOCK-67) replaces the hand-typed Unicode and emoji symbols (♫, Ⅱ, ↝, ϟ, ⌁, 🔒, ✥, ✦, ☀, ☂, ➜, ✓, ×) and the native `title` attributes with two modules in `src/ui/`.

- **`icons.js`.** One factory for the whole set: `iconMarkup(name)` (an HTML string for templates), `createIcon(doc, name)` (an SVG element), `setIcon(host, name)` (swap a host's glyph; a no-op when unchanged, so a frame loop may call it) and `hydrateIcons(root)` (fills every `[data-icon]` host, which is how `index.html` names its icons). Every icon is drawn on a 24-unit grid with a 2-unit round-cap stroke and a soft duotone fill (`fill-opacity .2`), is 1em square so the host's `font-size` sets it (20 to 32 px reads cleanly), is `aria-hidden`, and takes its colour only from `currentColor`, so a screen colours an icon with a `--text-*` or `--icon-*` token on its host. The set: navigation (`home`, four `chevron-*`, `arrow-right`, `close`, `move`), HUD and menus (`sound-on`, `sound-off`, `pause`, `play`, `restart`, `reset`, `help`, `bark`, `flock`, `timer`, `bone`, `paw`, `kennel`, `lock`, `check`, `star`) and weather (`sun`, `breeze`, `rain-light`, `rain-heavy`, `storm`). The icon is decoration: the host control keeps its `aria-label`. The kennel's filled 32-unit glyphs (`paw`, `lock`, `add` and the masked `bone` currency span) moved here from `kennel-icons.js` as `kennelIcon`; its four skill icons (`speed`, `agility`, `influence`, `woof`) are now part of the stroke set (FLOCK-76, below).
- **`tooltip.js` and `tooltip.css`.** `mountTooltips(document, window)` is called once by `main.js` and works by delegation: any element with `data-tooltip` (its text) or a bare `data-tooltip` (the text is its `aria-label`, read each time it opens) gets a tooltip, so markup rebuilt with `innerHTML` needs no wiring. One `role="tooltip"` element (`#flock-tooltip`) is shared; the control points at it with `aria-describedby` only while it is open (any earlier value is kept and restored). It opens on mouse hover after 350 ms, on keyboard `:focus-visible` at once, on a touch long-press of 500 ms, and on a tap on an `aria-disabled` control. It closes on blur, leaving, scroll (a scroll within 150 ms of opening is ignored, because focusing can scroll the control into view), resize, window blur, Escape and a tap elsewhere. The pointer may move onto the tooltip without closing it. Escape that closes a tooltip is stopped at the window, so the pause menu handler never sees it; with no tooltip open Escape is the game's. Focus the controller moves itself (a dialog taking focus on open, the opener getting it back on close, the buttons it focuses after a step) goes through `focusQuietly`, which opens no tooltip, so one Escape still closes a dialog for a keyboard user; tabbing to a control later opens its tooltip as usual. An open tooltip also closes when its control is removed by a re-render (a mutation observer, active only while one is open), and the box is measured from the origin each time so a tooltip opened after one at the screen edge is not wrapped.
- **Placement.** `placeTooltip` prefers above the control, flips below when there is no room, centres on the control and clamps the box into the safe area. The safe area is the padding of `.flock-tooltip-layer` (a fixed layer over the viewport with `max(8px, env(safe-area-inset-*))`), read from the computed style, so notches and cutouts are respected without a numeric inset in script.
- **Touch and play.** Tooltips only watch: no listener prevents or stops a pointer or touch event, so the joystick, canvas steering and the Woof button see every event. The one event it consumes is the click after a long-press (and the context menu), so explaining a control does not use it. Controls held during play carry no `data-tooltip` at all (the joystick), or mark it `data-tooltip-on="hover"` (the Woof button, FLOCK-81): that control opens its tooltip for a mouse hover and keyboard focus only, and a touch on it never starts a long-press, so no press is swallowed. A control that opens on a long-press must never be one that the player holds.
- **Style.** `tooltip.css` is a screen stylesheet under the token rules: `--cream` surface, `--text` (8.86:1), 1 px `--border-sage`, `--radius-sm`, `--shadow-float`, DM Sans 600 at 14 px, `--z-tooltip` (above the modal). Opacity and transform transitions are 120 ms and are removed under `prefers-reduced-motion: reduce`. Tooltipped controls also set `user-select: none` and `-webkit-touch-callout: none` so a long-press does not start a text selection.
- **Unavailable actions.** The kennel's adopt and train buttons that cannot be used yet are `aria-disabled="true"` rather than natively `disabled`, so touch and keyboard users can reach them and the tooltip gives the reason. Their handlers check that state first, so they can never spend bones or change the profile. FLOCK-76 redesigned how the states look and the wording of the reasons (below).
- **Where it is used.** The wallet, sound, pause, tips and tip-dismiss buttons, the weather chip, every modal close button, and the kennel's adopt, train and stat buttons. Weather now shows five distinct icons (the controller maps `sun`, `wind`, `rain`, `heavy-rain` and `storm`).

`node scripts/icon-bounds-check.mjs` renders every icon in Chrome and fails if any stroke would be clipped by the 24-unit viewBox ([tool notes](../../scripts/README.md#icon-bounds-check--21-december-2026)). `tests/icons.test.js` and `tests/tooltip.test.js` run the real modules against jsdom; the only substitutes are layout rectangles and timers. Touch long-press feel on a phone is pending a device check ([DEVELOPMENT](../DEVELOPMENT.md#icon-and-tooltip-device-checks--21-december-2026)).

## HUD status pills, minimap ring and Pause and Help cluster — 21 December 2026

FLOCK-79 (UI-12, epic FLOCK-67) finishes the in-game HUD on top of the token surfaces (FLOCK-68) and the icon set (FLOCK-69). `index.html` now holds one `.hud-status` group at the top-left safe-area corner (it ignores pointer events itself; its children take them) with two pills stacked 8 px apart.

- **`#mission`.** A `--surface-frost` pill with a 1 px `--border-sage` border, `--shadow-chip` and `--radius-lg`. It holds the weather icon (`#weather-status`, `role="img"`, a tooltip and an `aria-label` the controller sets from the five weathers: sun, breeze, light rain, heavy rain, storm), then the livestock count: a `flock` icon and `<span id="saved">/<span id="total">` at 24 px with tabular numerals. The count group keeps `role="group"` and its label. The pill is the only blurred layer in the status group.
- **`#countdown`.** The timer element is the pill (still `role="timer"`). It holds a `timer` icon and `#countdown-text`, which is what `updateCountdown` writes, so the icon survives updates. It has the same border, shadow and tabular numerals but no `backdrop-filter`: it comes and goes, and a 94 % opaque cream pill gains nothing from blurring. At 10 s or less (`CONTROLS.feedback.urgentCountdownSeconds`) `#countdown.urgent` turns coral (`--surface-danger` ground, `--danger` border, `--text-danger` text and icon) and pulses (`countdown-pulse`, a 1 s scale to 1.06); the shared reduced-motion rule (FLOCK-70) ends the pulse after 0.01 ms, so the colour stays and nothing moves; there is no per-rule override. The danger tokens appear only in that selector, as `tests/ui-tokens.test.js` requires.
- **Contrast.** `--text`, `--text-soft` and `--text-honey` clear 4.5:1 and `--icon-honey` clears 3:1 on the frost even over black (`tests/ui-tokens.test.js`).
- **Minimap ring.** `.map-box::before` draws a 4 px `--cream` ring with `--shadow-chip` just outside the dark map circle. It sits under the canvas, so the goal arrow in the marker gutter still orbits over it. The map's own dark fill is drawn by the renderer and is unchanged.
- **Pause and Help.** In play `.top-actions` is a column: Pause sits in the top-right corner at the safe-area edge and Help stacks directly under it (44 px, 8 px gap, 44 px: 96 px tall, 44 px wide, `--hud-cluster-width`). Hiding Help leaves nothing to move and no hole. In landscape the map sits `--hud-cluster-width` plus 12 px from the edge, so the map ring is 8 px from the column; the tip panel under the map starts at least 12 px below Help at every viewport in the matrix (measured at all 12 viewports with Help and the tip shown together). `tests/ui-layout.test.js` checks the column CSS and that the smallest landscape map keeps Help clear of the tip.
- **Level number.** `.level-introduction h1` keeps its cream pill and adds a light halo (a 8 px `--overlay-line` ring and a soft glow) and a light text shadow, and no longer blurs the canvas, which removes a layer during the level start.

The controller change is the one line that writes the timer text; the renderer is untouched and nothing new reads simulation state. A touch on the status group no longer starts steering (FLOCK-81, below). `tests/ui-layout.test.js` and `tests/ui-tokens.test.js` read the real markup and CSS. The look on phones is pending ([DEVELOPMENT](../DEVELOPMENT.md#hud-status-pill-device-checks--21-december-2026)).

## One modal shell, close pattern and bone balance — 21 December 2026

FLOCK-71 (UI-04, epic FLOCK-67). `src/ui/modal-shell.js` renders the chrome every dialog shares, so Meadows, Kennel, Party, Pause, the restart confirmation and Results no longer carry their own. It builds on `modal-accessibility.js` (inert page, dialog name, Tab trap) and touches no game state.

- **Header.** `modalMarkup({ icon, title, balance, close, body })` returns one compact row and a body: an optional icon, a short title with no final punctuation (the `h2[data-dialog-title]` that names the dialog), an optional `[bone] N` balance pill, and one top-right 44 px `#close` icon button with a tooltip taken from its label. The `close` option is `{ label, back }`: `back` draws the left chevron where the button returns to the dialog that opened this one (kennel from Pause or Results, party from Meadows, Pause or Results, restart confirmation from Pause) and the cross where it closes. Results passes no `close`: it has no button, because the player must choose what happens next. The old eyebrow lines are gone. The header is sticky at the top of the card, so a body that still scrolls never carries the close button away.
- **No bottom Back or Cancel.** The bottom Back (kennel, meadow selector) and Cancel (team picker) buttons are removed; `mountMeadowParty` takes no `onCancel`. The reset confirmation keeps "Keep progress" and "Reset" as its two choices; Keep progress is primary and receives initial focus.
- **One handler.** `openModal(html, mode, { onClose, backdropDismiss })` wires `onClose` to `#close`, and Escape calls `#close`'s handler, so the button, Escape and the backdrop can never disagree. Escape in play still opens Pause, in a dialog it closes or goes back, in Results it does nothing and in the restart confirmation it keeps progress. **On the landing screen Escape and the FLOCK logo no longer open the pause menu** (the logo link only suppresses navigation).
- **Backdrop.** `createBackdropDismiss(modal)` closes Pause, Meadows, Kennel and Party when a whole tap lands on the backdrop: the press and the release are both on it (a touch release is checked with `elementFromPoint`, because a touch is captured by the element it began on), it is the primary button, and a click follows. It acts on that click, so the release has finished before the dialog goes and nothing behind it (canvas, joystick, a button) sees a stray tap; the click is also stopped. A drag or selection that starts in the card and ends outside (or the reverse), the tap that opened the dialog (arming forgets any earlier press) and a lone click do nothing. Results and the restart confirmation are armed with no handler, so they always need an explicit choice. Closing Pause by the backdrop runs the same `closeModal()` as its button; a kennel opened from Pause goes back to Pause.
- **Balance.** `balancePillMarkup` is the one `[bone] N` (the number is the visible text, the label says "N bones"; tabular numerals), and `setModalBalance` updates it in place. The kennel's own wallet row and the team picker's balance line are removed: the pill shows the kennel balance (updated from `onChange`) and the picker's staged balance (`onBalance`, so opening a partner shows what is left). The picker keeps a short "Opening positions costs N bones" line only while the draft spends something. Pause no longer repeats the balance in its kennel button. The landing kennel button in the top bar holds the same `.balance-pill` beside a kennel icon (FLOCK-74; the button is 48 px high with the top bar's focus ring and a tooltip), with the spoken name "N bones. Visit the kennel" from `balanceLabel`; the " bones" suffix and `#currency-label` are gone, and `tests/modal-shell.test.js` checks that the button's pill and every dialog header share the pill's parts. Large balances (12,345) keep each header title on one line beside the pill and the close button at every phone width.
- **Size.** `.modal` keeps a gutter (24 px, 8 px under 480 px tall) outside the safe-area insets, and `.modal-card` is a flex column up to `100dvh` minus those gutters, so a short landscape dialog uses almost the whole height; below 480 px tall it is up to 720 px wide (kennel 740, team picker 660 elsewhere, set through `--modal-width`) and its padding is 12 px. The body is a flex area (`.modal-body`) that the later screen stories fill. The shell adds no scroll area: a body that is still too tall falls back to the card's own scrolling until its story lands (FLOCK-75 meadows, 76 and 77 kennel, 78 party, 82 pause, 83 results, 84 restart confirmation).
- **Measured (Chrome, `scripts/ui-viewport-check.mjs`, new `reset` screen included).** Five dialogs at ten phone viewports overflowed in all 50 cases (369 findings overall); 43 still do (314 findings overall): the kennel now fits at seven of ten phones and the restart confirmation at all ten. Content against available height in CSS px at 568 × 320 and 844 × 390: kennel 359/304 and 359/374 (fits); meadows 464/304 and 464/374; team picker 408/304 and 408/374; pause 509/304 and 490/374; results 448/304 and 448/374; restart confirmation 249/304 and 249/374 (fits). Before, the same dialogs needed 422-525 px in 280-300 px at 568 × 320. The rest is body content that its own story redesigns.

`tests/modal-shell.test.js` runs the markup and the backdrop rules in jsdom (whole tap, drag in or out, lone click, cancel, secondary button, touch capture, blocking and re-arming). `tests/ui.test.js` drives the real controller: the shared header on every dialog, the pill following the kennel and picker, Escape on the landing screen, backdrop dismissal of each non-blocking dialog and not of Results or the restart confirmation. Phone feel is pending a device check ([DEVELOPMENT](../DEVELOPMENT.md#modal-shell-device-checks--21-december-2026)).

## Modal accessibility and reduced motion — 21 December 2026

FLOCK-70 (UI-03, epic FLOCK-67). One module, `src/ui/modal-accessibility.js`, owns the accessibility of the open dialog, so the shared modal shell (FLOCK-71) reuses it instead of repeating it per screen. `main.js` creates it once with the `#modal` element, `#modal-card` and the selector of the containers behind the dialog (`PAGE_BACKGROUND`: `.topbar, .hud-status, #intro, #controls, #map-box, #tip, #world`).

- **Inert page.** `open()` sets `inert` and `aria-hidden="true"` on those containers; `close()` gives each back exactly the state it had when first shielded (an element that was already inert or hidden stays so). Calling `open()` again while open, as pause, kennel, party and restart-confirm replace each other, records nothing new, so the page stays shielded throughout and one `close()` releases it. A focused background control is blurred first, so it cannot keep focus while hidden from assistive technology. `closeModal` hides the dialog, calls `close()`, and only then returns focus to the opener, because an inert opener cannot take focus. The loading overlay (it makes the whole page inert until the first reveal) and the rotate-device prompt are not touched. The tooltip layer is a sibling of the page, not inside it, so tooltips on the dialog's buttons still work.
- **Dialog name.** `#modal` is labelled by the dialog's own heading (`aria-labelledby`, using `[data-dialog-title]` if present, otherwise the first `h1` or `h2`; the heading gets the id `modal-title` unless it has one). An icon-only dialog passes `open({ label })` for an `aria-label`. Only a dialog with neither gets the generic "Game menu". The name is refreshed on every `open()`, so it follows the current dialog, and removed on `close()`.
- **Tab trap.** `trapTab(event)` is called from the `keydown` handler. It reads the focusable controls fresh each press: links with `href`, enabled buttons, inputs, selects, textareas, `summary` and `[tabindex]` other than `-1`, skipping anything under `display: none`, `visibility: hidden`, `hidden` or an inert ancestor. `aria-disabled` controls stay in (they are focusable; the tooltip explains them) and a horizontal strip counts every item whether or not it is scrolled into view. It wraps at both ends, keeps focus on a single control, parks focus on `#modal-card` (`tabindex="-1"`) when there is nothing to focus, and pulls focus that has strayed outside the dialog back to its first (or last, for Shift+Tab) control. Ctrl, Alt and Meta chords are left alone. Positive `tabindex` values are not reordered.
- **Contrast audit.** Text and icons on the HUD, landing, kennel, meadow, party and pause screens were measured in Chrome at 844 × 390 against the computed backgrounds (cream, sage, frost over meadow, light and dark grass and white): none is below 4.5:1 for text or 3:1 for icons and large text. Nothing draws text straight over the 3D scene; the joystick glyph sits on its 92% cream knob and the Woof label and icon on a cream disc. The joystick ring is a 1.5 px cream hairline at 64% over the grass (about 2.1:1 on the middle meadow green); it only shows the thumb zone, the knob carries the control, and it is not text or an icon, so it is left as designed.
- **Reduced motion.** A single universal rule at the end of `style.css` shortens every animation and transition to nothing, forces one iteration and turns off smooth scrolling under `prefers-reduced-motion: reduce`, for every screen stylesheet. The earlier per-rule overrides (loading, landing preview, level title, Woof accent, tooltip, dog preview) stay for the cases that need a particular end state. `tests/ui-tokens.test.js` checks the rule and that no stylesheet with motion falls outside the audited set.

`tests/modal-accessibility.test.js` runs the real module against jsdom (inert toggling and restore, repeated opens, labels, trap edge cases) and `tests/ui.test.js` drives it through the controller's pause, restart-confirm and resume flow. Verified in Chrome over the DevTools protocol: Tab and Shift+Tab cycle inside each dialog, background controls cannot take focus, and the accessibility tree names each dialog and lists no background buttons. Screen readers and keyboard use on real phones are pending a device check ([DEVELOPMENT](../DEVELOPMENT.md#modal-accessibility-device-checks--21-december-2026)).

## Pause menu icon grid — 21 December 2026

FLOCK-82 (UI-15, epic FLOCK-67). `src/ui/pause-menu.js` builds the Pause body for `main.js`'s `menu()`: `pauseMenuMarkup({ points, music })` returns `#resume`, a `.pause-tiles` row and a `.pause-footer`; `syncPauseSound(button, music)` is what `updateWallet` calls to flip the sound tile in place. The ids (`resume`, `kennel-menu`, `choose-meadow-menu`, `restart`, `quit`, `menu-sound`, `restart-game-menu`) and the handlers wired to them are unchanged.

- **Tiles.** `.icon-tile` (modal-shell.css, generic so another dialog can reuse it): an icon over a 13 px label, at least 60 px tall, sage ground, a leaf ring and ink when `aria-pressed="true"`, content starting at the top so icons line up across the row, and an optional `.icon-tile-badge` that follows the label in the flow (so it can never cover the icon; the Kennel tile, and with it the row, is about 26 px taller for it). Tooltips come from `data-tooltip`; the sound tile's text is "Turn sound on or off" in both states so an open tooltip never goes stale. The Kennel tile's accessible name is "Kennel, N bones". The Pause-only rules are in `pause-menu.css`.
- **Grid.** `grid-template-columns: repeat(auto-fit, minmax(72px, 1fr))`: empty tracks collapse, so the five tiles share one row with no hole, in the 450 px card on tall screens and the 720 px one on short ones.
- **Footer.** The whole-game reset is a bin icon (`trash`, drawn for this, so it is not mistaken for the circular Restart arrow) with the visible label "Reset game", at least 44 px tall, tooltip "Start over and erase all progress", under a hairline and centred, so it is neither beside Sound nor under it. Its accessible name is its visible label. It stays subtle: no danger colour (danger tokens are for the confirmation).
- **Balance.** The header pill is dropped for Pause and the badge is the one place the balance shows. A dialog may therefore omit `balance`; Kennel, Party and Results still pass it.
- **Measured (Chrome, `scripts/ui-viewport-check.mjs --screens pause`).** Pause has 0 findings at all 12 viewports (568 × 320 uses about 260 of its 304 px). Also checked with sound off and 12,345 bones at 568 × 320, 844 × 340, 844 × 390 and 1440 × 900. The landing variant has since been removed (FLOCK-74).

`tests/pause-menu.test.js` runs the markup in jsdom (tiles, badge and names, the in-place sound flip); `tests/ui.test.js` drives it through the controller (focus, persistence, delayed audio).

## Results screen: stars, stat pills and action bar — 21 December 2026

FLOCK-83 (epic FLOCK-67). `complete()` in `src/app/main.js` still opens the dialog and wires the buttons; `src/ui/results.js` (pure, no DOM) builds the body, with `src/ui/results.css` (scoped to `.results`, tokens only). It sits under the shared modal header from `modal-shell.js` (a star icon, the title and the `[bone] N` balance, no close button).

- **Stars.** `starRating(saved, total)`: 0 when nothing (or no livestock) was delivered, 3 when `saved >= total`, 2 when `saved * 2 >= total`, otherwise 1. The stars are a `role="img"` group labelled "N of 3 stars" (the star icons are decorative, so there is one label, not three). Zero stars draws the `paw` icon with a gentle label instead. The score and the reward are never read from it.
- **Pills.** Delivered (`flock` icon, `5/5`), time (`timer`, `formatDuration`: `m:ss`) and bones (the balance pill's `.currency-bone`, `+120`, or `Best` when the reward is 0 and `hadBest` says the meadow already had a best, i.e. `bestEarnedBolts[index] > 0` before the reward; a first attempt that earns nothing keeps `+0`). Each is `role="img"` with a spoken label ("5 of 5 animals delivered", "Time 42 seconds", "120 bones earned", "No new bones: your best for this meadow still stands"). Numerals are tabular.
- **Actions.** `#next` is the lead button (Next, or Retry when nothing was delivered); on the last meadow (`level.index === 99`) the lead is `#replay` instead. Otherwise `#replay`, `#reward-kennel` and `#reward-home` are 52–56 px icon tiles with `data-tooltip`. `#reward-home` calls `quitToLanding`.
- **Kennel dot.** Before the reward is applied `complete()` snapshots the kennel wallet (`kennelProfile(level.index)`, so QA sessions keep their own gating). `newlyAffordable(before, after)` returns keys for what the kennel offers in `after` and not in `before` (the profile just before this result paid out), using the kennel's own checks (`adoptionAvailability`, `slotAvailability`, `trainingAvailability`); a key names the offer as it stands (the next training step, the next copy of a dog). `complete()` keeps the keys in `resultContext` with `hadBest`, and `stillAffordable(keys, profile)` decides the dot on every render, so a purchase in the kennel can remove the dot but never add one. Nothing is saved and no profile code changed. The dot is `aria-hidden`; the tile's label adds "Something new is now affordable".
- **Motion.** The filled stars pop in over 360 ms with a 120 ms stagger, only under `prefers-reduced-motion: no-preference`. The buttons are live from the first frame.
- **Layout.** The card is 440 px wide. The body stacks hero, pills and action bar; the whole dialog is 242 px tall in the narrowest phone viewport (568 × 320 leaves 304 px), so nothing scrolls.

`tests/results.test.js` covers the thresholds, the labels, every end state's markup and the affordability rule; `tests/ui.test.js` drives the real controller (Home, Escape, Retry, Replay, the last meadow, the dot).

## Team picker layout and Kennel shortcut — 21 December 2026

FLOCK-78 (UI-11, epic FLOCK-67). `src/ui/meadow-party.js` and `meadow-party.css` only, plus a small change to `kennel()` and `chooseParty()` in `main.js`. Simulation and progression are untouched; the draft, `buyKennelSlot` and `assignKennelDog` work as before.

- **Structure.** `.meadow-party` holds `.party-crew` (the `dog-preview-crew` stage, the "Opening positions costs N bones" line and the status line) and `.party-side` (`.party-positions`, the `.party-picker` strip and the `.party-actions` footer row: `#party-kennel` and `.primary.party-enter`). Under `max-height: 480px` it is a two-column grid (5fr / 7fr); above it, one column. There is no `position: sticky`.
- **Cards.** `.party-position` is a role label over a body: portrait and name, `[add] Empty`, `[lock] 20` (`.party-lock-badge`, the kennel's filled lock) or the `.party-price` chip (`kennelIcon('bone')` and the price). Unavailable cards use `aria-disabled` and a bare `data-tooltip` (the tooltip reads the spoken name), never `disabled`, and every handler checks it first, as `kennel-ui.js` does. The names come from `describe()`, which sets `aria-label` and `data-tooltip` together.
- **Strip.** `.party-dogs` is a one-row grid of 104 px cards with `scroll-snap` and `scroll-padding` for the focus ring. `meadow-party.js` watches it with the shared `watchScrollStrip` (`src/ui/scroll-strip.js`, see [Kennel fit and the shared sideways strip](#kennel-fit-and-the-shared-sideways-strip--22-december-2026)), which sets `can-scroll-start` and `can-scroll-end` and widens a mask fade on that edge; the watcher is stopped on every render and on dispose. The Clear action is the last card of the strip.
- **Preview.** At two columns the stage is `aspect-ratio: 8 / 5` and the preview's own `layout()` reads the new size every frame. Its camera span is at least `minimumCrewSpan`, so three dogs stay unclipped at any column width. Still one preview per picker: opening the picker adds one canvas, the Kennel shortcut replaces it with the kennel's, and closing removes it (checked in Chrome over three open, Kennel and back cycles).
- **Kennel shortcut.** `mountMeadowParty({ onKennel })`; the controller passes `() => kennel({ party: { index, onCancel, close } })`. `kennel()` then reads the wallet for that meadow (`kennelProfile(index)`, so QA gating holds), labels its header button "Back to team" and on back calls `chooseParty(index, onCancel, close)` again and focuses `#party-kennel`. The draft is not kept: it may hold a staged purchase, and the Kennel spends from the saved wallet, so keeping it could spend bones twice. The shortcut's tooltip reads "Unsaved team changes are discarded" when `dirty()`.
- **Measured (Chrome, `scripts/ui-viewport-check.mjs`).** Before: the picker needed 408 px in 304 px at 568 × 320 and overflowed at ten of twelve viewports. Now it has no findings at any of the twelve, in these profile states at all twelve viewports: one dog, one dog with the picker open, a locked partner, a purchasable partner (with and without it staged), an unaffordable partner, all three positions open with nine dogs (copies, a 40-character name, a 12,345 balance), and the picker open on each of the three positions.

`tests/meadow-party.test.js` covers the cards, labels, locked and unaffordable guards, the strip, the cue and the shortcut in jsdom; `tests/ui.test.js` drives the shortcut from the landing page, Meadows, Pause (Restart) and Results (Replay and Next). Rendering and touch feel are pending a device check ([DEVELOPMENT](../DEVELOPMENT.md#team-picker-device-checks--21-december-2026)).

## Meadow selector — 21 December 2026

FLOCK-75 (epic FLOCK-67). `chooseMeadow()` in `src/app/main.js` opens the dialog and wires the party step; `src/ui/meadow-select.js` builds the markup and the controls, with `src/ui/meadow-select.css` (tokens only). The module replaced `meadowSelectorHTML` and `meadowPage` in `landing-ui.js`.

- **Header.** `modalMarkup` gained an optional `badge` (trusted markup between the title and the balance); the selector passes `meadowRangeMarkup(page)`: a `role="status"` `aria-live="polite"` chip with the visible `21–40` (`aria-hidden`) and a screen-reader sentence ("Meadows 21 to 40 of 100"). The dialog is still named by the "Meadows" heading. The icon is the new `meadow` icon (sun over grass).
- **Page data.** `meadowPage(profile, page)` gives twenty entries (`index` 0–99, `number` 1–100, `locked`, `completed`, `current`, `label`); locked is `index > continuation(profile).index`. `pageOfMeadow(index)` picks the opening page. Nothing here reads or writes the saved profile.
- **Tiles.** A `button.meadow-tile` with `data-level`, a bare `data-tooltip` (the tooltip reads the `aria-label`) and a glyph (`lock` or `check`) above the number; the current meadow's ring is a pseudo-element, so it survives a completed fill. A locked tile is `aria-disabled="true"`, not `disabled`, so it stays focusable and a tap opens its tooltip; its click handler ignores it, which also covers Enter and Space. Tile height is `clamp(44px, 13dvh, 56px)`; ten columns of at least 44 px plus nine 8 px gaps need 512 px, which the 720 px card gives even at 568 px wide.
- **Pager.** `#meadows-prev`, `#meadows-next` (chevron icons, `aria-disabled` at the ends) and five `button.meadow-dot[data-page]` (44 px wide, the mark inside is 10 px; the current one is a 24 px filled pill with `aria-current="page"`). `mountMeadowSelect` redraws only the tile grid, the badge text and the pager attributes on a page change, so focus stays where it was; it reports the page through `onPage`, and the controller keeps it in `meadowBrowsePage` so Back from team selection returns to it.

`tests/meadow-select.test.js` covers the page data, labels, states, locked tiles, paging, focus and live region; `tests/ui.test.js` drives the real controller (opening page, locked tile, Back from the party picker).

## Woof button and joystick — 21 December 2026

FLOCK-81 (UI-14, epic FLOCK-67) redoes the two held controls on the token surfaces and the icon set. Simulation and the input mapping are untouched.

- **`#bark`.** The label is gone. The button is a `--bark-size` circle, `clamp(64px, 20vmin, 80px)`, one size for every viewport (the old width overrides at 360 px and in the short-landscape and 700 px queries are removed), so the target never drops under 64 px. It holds `.bark-icon` (the `bark` icon, a dog's head in profile with a long muzzle and nose, a wide open mouth, one dark floppy ear and two sound waves, redrawn for this change from a comparison of five drawings at 20 to 72 px; `--icon-honey`, `--text-soft` while cooling down) and `.bark-pips`, two spans that show only when `data-capacity="2"`. `updateBark` writes `data-charges` and `data-capacity` from `barkState`; CSS fills the first pip at one charge and both at two. The conic cooldown ring, `--bark-progress`, the live `aria-label` and the `.ready-accent` ring (`--honey`) are as before. `bark()` calls `bounceBark`, which restarts the `bark-bounce` animation (240 ms scale 1, .88, 1.07, 1) by toggling `.bounce`; the animation is `none` under `prefers-reduced-motion` and `resetInput` clears it.
- **Tooltip.** `data-tooltip-on="hover"` is a new option of `tooltip.js`: the control gets the hover and keyboard-focus tooltip but no touch long-press, and a held press, a repeat and the click after it reach the game untouched. `main.js` sets the text from `(hover: hover) and (pointer: fine)`, "Woof (Space)" or "Woof", and follows changes.
- **`#joystick`.** `--joystick-radius` is declared once, `clamp(64px, 19vmin, 92px)`; the three media-query overrides are gone. The glyph is the `move` icon redrawn as four chevrons around a dot. The thumb is drawn from `--stick-x` and `--stick-z`, fractions of `joystickRangePixels` from -1 to 1 that `moveStick` writes, times `--joystick-travel` (the ring radius less the thumb radius and 6 px), so the thumb always stays inside the ring. The controller still computes speed from the raw drag distance and `joystickRangePixels`, so a given drag gives the same speed whatever the ring size (`tests/ui.test.js`). The earlier thumb moved 1:1 with the finger up to 84 px; it now moves the same fraction of a ring that may be smaller than that.
- **Ring contrast.** The ring is a 2 px `--cream` border plus a 1.5 px `--pine` outer line. Pine alone is 3.01:1 and cream 2.94:1 on `--meadow`; on lighter or darker grass whichever tone is further away still clears 3:1 (`tests/ui-tokens.test.js`). The old `--overlay-line` ring was about 2.1:1.
- **Mouse rest state.** Under `(hover: hover) and (pointer: fine) and (not (any-pointer: coarse))`, that is a mouse with no touch screen at all, a joystick that is not `.active` shows a faint `--overlay-line` ring with no outer line and no thumb (`opacity: 0`, the permitted hide or show); `pointerStart` and every end path toggle `.active`. No text or icon is faded with a partial opacity.
- **Steering capture.** `pointerStart` ignores `.hud-status` as well as buttons, the map and tips. Pills have `pointer-events` on, so a touch on them is not the canvas; the weather icon's long-press tooltip still works.
- **Blur.** No blurred layer was added over the canvas.

Checked in Chrome with touch emulation at 844 x 390: a drag from the resting ring, a float to a touch elsewhere, a touch on the weather icon, two fingers (steer while barking), a long press on Woof, Woof during the cooldown and the two-charge dog. The appearance and feel on a phone are pending ([DEVELOPMENT](../DEVELOPMENT.md#woof-and-joystick-device-checks--21-december-2026)).

## Icon-led landing screen — 21 December 2026

FLOCK-74 (UI-07, epic FLOCK-67). The landing markup is in `index.html`, its styles are in `style.css` (tokens only) and `updateWallet()` in `src/app/main.js` keeps it in step with the profile. Simulation, camera and the landing showcase are untouched.

- **Markup.** `header.topbar` holds `h1.brand` ("FLOCK", no subtitle: the loading card keeps its own `.brand` with one), then `.top-actions`: `#wallet` (`.landing-chip.kennel-button`: a `kennel` icon and the shared `.balance-pill` with `#points`), `#sound` (`.icon-button.landing-chip`) and the in-play `#pause` and `#toggle-tip`. `section#intro` (labelled "Start playing") holds `.intro-actions`: `#play` (`.play-icon`, `.play-label`, `#play-badge`) and `#choose-meadow` (the `meadow` icon, `aria-label` and tooltip "Choose meadow"). No new icons were needed.
- **Updating.** `updateWallet()` never rewrites `#play`'s content (the old `textContent` assignment erased the icon): it sets `data-tooltip` and the badge text from `continuation(profile)`, which returns `{ index, label, badge }` (`label` is the tooltip, `badge` is "Meadow N" or empty; both now say Meadow, not Level). It also sets `#wallet`'s spoken name and tooltip ("Dog kennel · N bones") and `#sound`'s icon and `aria-pressed`; the sound button's name is the constant "Sound", so the state is not read twice, and the old opacity dimming is gone.
- **Layout.** The top bar uses the shared `--hud-top`, `--hud-left` and `--hud-right` (so the safe-area insets and the short-phone margins apply). `.intro` is anchored bottom right by `--hud-right` and `--control-bottom`, away from the dogs near the middle of the scene and from the dev-only QA toggle at the bottom left. Both groups sit on `--surface-frost`. Touch targets: chips 48 px; Play and Choose meadow are `--play-size` high (56 px, with the 20 px label, 30 px icon and 13 px badge, when the viewport is 480 px high or less). Above that, `@media (min-height: 481px) and (min-width: 560px)` (a narrow window keeps the phone sizes, so the capsule cannot reach the left edge) sets `--play-size: clamp(56px, 8.5vh, 80px)` (about 65 px at 768, 76 px at 900, 80 px at 1080) and derives the icon (0.54×), label (0.36×) and badge (0.2×, never under 13 px) from it, with a roomier capsule. Placement stays bottom right at every size: bottom centre was compared on 1024 × 768, 1440 × 900 and 1920 × 1080 and rejected, because livestock and the fence scatter across the lower middle of a wide scene and the capsule sat on them, while the corner keeps one thumb position from phone to tablet and clear of the dogs. `body:not(.in-game) #pause` is hidden, so Pause shows only in play and the in-play cluster is unchanged.
- **Removed.** `#scene-tag`, `.eyebrow` in `#intro` (the error dialog still has its own), the headline, paragraph, `.intro-meta`, `.intro-note`, the `#home` link and their CSS (`.scene-tag`, `.live-dot`, `.desktop-label`, `.intro-copy`, `.note-icon`). The pause menu's landing variant and its tests are gone, and `confirmRestart` only returns to Pause. `menu()` ignores the landing screen. The unused Workshop helpers in `landing-ui.js` stay for FLOCK-64.
- **Measured (Chrome, `scripts/ui-viewport-check.mjs --screens landing`).** 0 findings at all 12 viewports (the baseline had 57). The landing screen was also checked at every viewport for a fresh profile, a profile continuing at meadow 28 with 12,345 bones and a finished game with sound off.

`tests/ui-layout.test.js` checks the markup and the CSS rules, `tests/landing-ui.test.js` the continuation, and `tests/ui.test.js` drives the real controller (Play label and badge, the sound toggle, focus after Home, no Pause or Reset on the landing screen).

## Kennel training states — 21 December 2026

FLOCK-76 (UI-09, epic FLOCK-67). `renderTraining` in `src/ui/kennel-ui.js` (with `kennel-ui.css`) draws one row per skill: `.kennel-training-info` (the skill icon and the paw meter), then a train button or the Max badge. Nothing in `src/progression/` changed; each state is read from `trainingAvailability` (`reason` `locked`, `points`, `max` or none), so the rules live in one place.

- **States.** `trainButton` sets `data-train-state` to `locked`, `short` or `ready`. Locked shows the `lock` glyph and `state.meadow` (a dashed `--text-soft` outline on the muted fill); short shows the bone in `--text-soft` (no opacity, which the token tests forbid for icons) on the muted fill with a `--border-sage` outline; ready is the `--cta` fill with the bone. All three keep a 1 px border so the button never changes size between states. The lock wins when a skill is both locked and unaffordable, as `trainingAvailability` checks the meadow first. At max the row shows `.kennel-training-max`: a `check` icon and the word "Max" in `--text-leaf`, not a button, so there is nothing to tap that does nothing.
- **Tooltips.** An unavailable button's `data-tooltip` is the reason alone ("Unlocks at Meadow N", "Need N more bones", from the same `boneShortfall` the adopt button uses); a ready button's is bare and reads its label. The label is "Train Buddy in Speed for 80 bones" plus the reason. The custom `.kennel-stat-tip` popover and the `aria-expanded` toggle are gone: the info button carries `data-tooltip` and the new `data-tooltip-tap`, which `tooltip.js` treats like an `aria-disabled` control (a tap opens it) for a control that only explains. The shared tooltip is clamped to the safe area, so it never clips; over the first row it can sit over the balance pill, which is a pill, not a control that is in use.
- **Skill icons.** `speed` (a paw with motion lines), `agility` (a U-turn arrow), `influence` (a dog's face with a wave on each side) and `woof` (a solid barking silhouette with three burst lines) join the stroke set in `icons.js`; the four filled 32-unit glyphs they replace are removed. `woof` is not `bark`: the Woof button's outlined dog is drawn for 64 px and blurs at 24, so it stays as FLOCK-81 left it. Each skill icon was chosen from at least two other drawings at 24 and 32 px (a running dog, fast-forward arrows, a zigzag arrow, ripples, broadcast arcs, a paw in a ring, a speech bubble, three outlined dog heads); `node scripts/icon-bounds-check.mjs` passes.
- **Names and focus.** The info button's name is "Speed, faster running, level 2 of 5" (the plain meaning, then base paws plus trained out of base plus upgrades), so a screen reader hears what the skill does without opening the tooltip; `tooltip.js` leaves `aria-describedby` off a control whose explicit tooltip text its `aria-label` already contains, so the meaning is not announced twice. The purchase notice says "Speed trained to level 3 of 5". After a purchase the focus goes to the same skill's button, even when its next price is now unaffordable or locked, or to its info button when it is fully trained.
- **Height.** The info buttons are 44 px (they were 42) and the row's extra 1 px padding is gone: the kennel dialog needs 351 px where it needed 359 at the three phones that still scroll. Paws stay on one line at short landscape sizes (16 px under 460 px tall). The kennel still scrolls at 568 × 320, 740 × 360 and 844 × 340, which FLOCK-77 resolves with the roster and adoption controls.

`tests/kennel-ui.test.js` covers the three states, the lock-first rule, agreement with `trainingAvailability` over four profiles, the Max badge, the names, the tooltip text and focus after a purchase; `tests/tooltip.test.js` covers `data-tooltip-tap`; `tests/icons.test.js` the new icons. Appearance and touch feel are pending ([DEVELOPMENT](../DEVELOPMENT.md#kennel-training-device-checks--21-december-2026)).

## Toasts and calm feedback — 22 December 2026

One top-centre frosted pill shows an icon and a short label: “Gate open”, “Gate closed”, “Gate blocked” or “Session save only”. Its polite, atomic live region includes longer guidance for screen readers when needed. Each message replaces the previous one and restarts its timer. Plain strings keep a default help icon.

Delivery increases restart a 180 ms scale pop on the whole mission pill. Level entry and reset cancel it without playing it. Reduced motion skips it. No layout reads or additional blur layers are added. Dialog cards animate on opening for 180 ms; closing remains immediate to preserve focus, inert state, backdrop handling and preview disposal. Button presses scale the whole control over 180 ms. The global reduced-motion rule removes motion. The tip panel is unchanged.

The unused gate DOM control and stylesheet are removed; switch-panel gameplay is unchanged. Placement and motion feel await Chrome and device checks.

## Kennel fit and the shared sideways strip — 22 December 2026

FLOCK-77 (UI-10, epic FLOCK-67). `kennel-ui.js` and `kennel-ui.css` re-arrange the kennel so it needs no vertical scroll; `src/ui/scroll-strip.js` (with `scroll-strip.css`) is the one sideways card strip, shared with the team picker's dog strip. Nothing in `src/progression/` changed.

- **Height budget.** `.kennel-content` takes `clamp(148px, --kennel-room, 260px)`. `--kennel-room` is the dialog's height less what `modal-shell.css` already spends (safe-area gutters, card padding, the 44 px header and its gap), the roster row (`--kennel-roster`, 64 px, 82 px on screens 560 px or taller) and one 8 px gap, so it follows the shell. The 3D preview fills its half (`.dog-preview-solo` is `flex: 1`); the name is a frosted chip over it and the adopt-another `+` sits in its corner, so the dog keeps the full panel. The fallback without WebGL keeps the portrait and the name in the flow.
- **Skills.** `.kennel-training` is a grid with an `--space-2` gap. Up to 439 px tall it is two columns of two (icon, paws wrapped to two or three short rows, price button, 52 px minimum); above that, four rows. At 568 × 320 the four 44 px skills in one column need 200 px of a 156 px column, which is why they pair up. Two layouts were compared at 568 × 320 and 844 × 390 in Chrome. **Chosen:** a full-width roster strip under the preview and the skills in a 2 × 2 grid, which shows six dogs at once and a 230 × 156 px dog. **Rejected:** the roster under the preview in the left column and one skill per row on the right, which reads the paws better but shows only three dogs, shrinks the preview and, with a lock badge, overflowed the card by 24 px at 568 × 320.
- **Adoption.** An adoptable dog's controls replace its skill rows (`.kennel-training` is `hidden` and emptied; the two never fit together on a phone). Row one is the name field, with a pencil (`edit` icon, decoration only; the input's `aria-label` is still "Name (optional)") and the `Adopt` button, which carries `[bone] price` in `.kennel-price`; row two the coats (also a `scroll-strip`); a short balance note sits last. The name and Adopt row is first so a phone keyboard, which leaves only about 130 px, still shows both; the field has `scroll-margin` for the dialog's sticky header. The button's accessible name, tooltip and `aria-disabled` rules are unchanged.
- **Locked dogs.** `.kennel-adoption-state.is-locked` holds a `lock` icon and `Meadow N` (tabular numerals, dashed outline). Buddy's "Joins with the second crew position" line stays text. Skills stay visible for a locked dog.
- **Adopt another.** `.kennel-adopt-another` is an icon-only 44 px button (`add`), named and tooltipped "Adopt another" plus the kind of dog (`entry.name`, "Daisy", not the pet name). It still just selects the adoption form for that dog.
- **`watchScrollStrip(strip, { prev, next })`.** Adds `scroll-strip`, then keeps `can-scroll-start` and `can-scroll-end` current from the scroll position and a `ResizeObserver`; `scroll-strip.css` turns them into a 28 px faded edge with a mask (opacity only). `prev` and `next` (optional) page by 80 % of the strip's width (`scrollBy`, smooth unless `prefers-reduced-motion`, `scrollLeft` where `scrollBy` is missing), carry `aria-disabled` at their end, have `tabindex="-1"` and cancel `mousedown`, so a click leaves keyboard focus on the card. It returns `{ update, stop }`; callers call `update` after changing the cards and `stop` on close. The team picker (`meadow-party.js`) and the kennel's roster and coat rows use it. The kennel's chevrons are drawn only under `@media (pointer: fine)` (`.kennel-roster-page`), kept in layout but `visibility: hidden` when the roster fits so the strip never jumps; on touch the fade and a swipe are the cue.
- **Roster cards.** 76 px wide, 12 px names (`.kennel-card-label`; they were 11), 8 px gaps, a portrait of 34 px (52 px when the screen is 560 px or taller), and a bare `data-tooltip` so hover and long-press give the whole name.
- **Not changed.** One 3D preview, disposed on close with the strips (`mountKennel` returns one disposer); no extra WebGL context. The kennel opens from Landing, Pause, Results and the team picker through the same `modal-shell`.

`tests/kennel-ui.test.js` covers the price on the button, the lock badge, the pencil, adopt another, the roster cues, chevrons, focus and disposal; `tests/scroll-strip.test.js` the shared strip; `tests/meadow-party.test.js` the team picker's use of it. `scripts/ui-viewport-check.mjs --screens kennel` is clean at all 12 viewports, and nine kennel states (default, locked, trained and unaffordable skills, two adoption states, ten dogs with copies, a 40-character name, a 12,345 balance) were checked at all 12 with the same rules. Appearance and touch feel are pending ([DEVELOPMENT](../DEVELOPMENT.md#kennel-fit-device-checks--22-december-2026)).

## Safe reset and error recovery — 22 December 2026

FLOCK-84: Reset game? uses a short warning and icon-led Meadows, Bones (the shared currency bone) and Dogs labels. Training is mentioned in the Reset tooltip. Keep progress receives synchronous focus. Reset ignores repeated activation and calls showLanding(), then the existing toast() with Game reset or Reset for now when storage is unavailable. Main game-renderer.js preserves three’s default onDeviceLost handling and reports the first unintentional loss to the controller. The controller closes any dialog, stops play and audio, skips further frames and opens #error through error-dialog.js. Its key listener is installed only when shown. The preview factory is unchanged. Bootstrap and loading splash failure handling are unchanged. The unused .eyebrow style is removed; reset automation ids are preserved.

## Text-light loading - 22 December 2026

FLOCK-73 supersedes visible technical startup sentences. Bootstrap loads token and loading styles before importing the game. Stage updates use a polite screen-reader-only region; soft dots are indeterminate. Loading styles stop vignette and dot animation under reduced motion independently of the main stylesheet.

Recovery and Retry use inline SVG in index.html, so a failed main.js import still has usable controls. Slow work and connection errors focus Retry. GRAPHICS_UNAVAILABLE instead explains graphics settings or another browser and hides Retry. Capture accepts clicks on Retry descendants while blocking game input until removal, which restores prior inert values.

## Tips and the controls card — 22 December 2026

FLOCK-80 (UI-13, epic FLOCK-67). The tips are an icon-led cue and a compact card, driven from the controller by three small modules and one stylesheet. See [REQUIREMENTS](../REQUIREMENTS.md#tips-and-the-controls-card--22-december-2026) for the behaviour.

- **`src/progression/mechanics.js`.** `MECHANICS` lists a test per mechanic that says whether a generated meadow uses it (`basics` always, `split-trail` when `level.routes.length > 1`, `gate` when a gate is `operable`). One shared scan generates meadows in order, once each (`scanNextMeadow`), and records the first meadow each mechanic uses; it stops when all are placed (meadow 20, about 20 `createLevel` calls). `main.js` starts it when the landing screen first shows and runs it to completion a meadow per timer tick (`warmTipMechanics`; it does not wait for play, and it stays stopped after a graphics loss), so starting meadow 6 or 20 does no scan. A meadow started before that finishes only scans up to its own index, because only earlier meadows can make it not the first: meadow 1 generates one level, meadow 6 six, a completed meadow or one with no new mechanic none. `mechanicsToTeach(level, profile)` finishes the scan up to that meadow and returns the mechanics introduced on this meadow unless `profile.completedLevels` has it. Nothing is stored: a generator change moves the tip with it. `tests/mechanics.test.js` pins today's indexes (0, 5, 19) against an independent scan.
- **`src/ui/tip-guide.js`.** `cuesFor(mechanics)` gives the cue list (`move, herd, bark` for `basics`; `trail`, `gate`). `createTipGuide(cues, dwellSeconds)` is a pure state machine: `step(dt, actions)` takes the actions of one playing frame (`move`, `bark`, `gate`, and `pushing`, which adds up to `herd` after `HERD_SECONDS`), remembers every action for the meadow so a done cue is skipped, counts `dt` toward the current cue's dwell only, and returns true when the cue changed. `current()` and `dismiss()` complete it. It never touches the DOM, the simulation or a clock.
- **`src/ui/tips.js`.** Strings and markup only: `cueContent(cue, kind, dogName)` (icon and words), `controlsCardMarkup(kind)` and `controlsCardAnnouncement(kind)` (the card body and the sentence a screen reader hears), `initialInputKind(hasMouse)` and `inputKindOf(event)` (which input an event shows). It builds on `icons.js`, which gained `drag`, `keys`, `herd`, `fork` and `gate`; each was compared at 24 and 32 px and passes `scripts/icon-bounds-check.mjs`.
- **Controller (`main.js`).** `startTips` builds the guide at meadow start; each playing frame with a cue showing (none, no work) the controller turns existing state into actions (steering input with the dog moving, `animal.pushed` on any unsaved animal, `barkState.burstRemaining`, a `gateToggled` event) and calls `step`. The simulation does not know tips exist. `noteInput` switches the input kind and redraws; `setControlsCard` owns the card, `aria-expanded` and the Help label. A press outside the card closes it and sets `swallowGesture`, which stops that same gesture from barking through Woof (the next press or key clears it); Pause and Help still act on their own click. A pointer click on Help, the tip's close button or Pause moves focus quietly to the meadow (`releasePointerFocus`), so Space barks instead of pressing the button again. Escape closes the card first. `openModal` closes it, and the landing screen clears the guide.
- **Markup and CSS.** `index.html` has `#tip` (`role="status"`: `#tip-icon`, `#tip-text`, `#dismiss-tip`), `#controls-card` (`role="status"`, filled when opened) and `#toggle-tip`, now `aria-controls="controls-card"` and shown for the whole meadow. `src/ui/tips.css` places `.tip` and `.tip-card` at `top: var(--hud-top)` between `--tip-slot-left` (the HUD left inset, `--hud-status-reserve`, 168 px, and 8 px) and `--tip-slot-right` (the right inset, the Pause and Help column, 12 px, the landscape map and 16 px), centred in that gap with `margin-inline: auto` and `width: fit-content`. Both are `--surface-frost` with the sage border and `--shadow-chip`, and there is no `backdrop-filter`. The tip rules that sat in `style.css` (bottom lane, under the map, 10 px text) are gone; `--tip-bottom` stays, named for the old lane, because the toast still uses it. `#controls-card` is in `PAGE_BACKGROUND`, so a dialog makes it inert.
- **Config.** `controls.json` `tips` is now one value, `dwellSeconds` (10, minimum 10). `cycleSeconds` and `initialSeconds` are removed.
- **Layout check.** At the 568 × 320 minimum the slot is 208 px wide, the card needs 196 px, and `tests/ui-layout.test.js` checks that arithmetic from the CSS. The viewport tool shows every cue and the card at all 12 viewports with no findings.
- **Loss and reset.** `handleGraphicsLoss` drops the guide (`tipGuide = null`), closes the card and hides Help; `warmTipMechanics` does nothing once graphics failed. `showLanding` drops the guide and closes the card, and `begin` builds the next guide from the current `profile`, so meadow 1 teaches again after a QA game reset.

## QA on landing, QA-only reset and streamlined pause menu — 22 December 2026

FLOCK-138. Updates the pause menu and the development-only QA overlay:

- **Pause menu (`src/ui/pause-menu.js`, `src/ui/pause-menu.css`).** Meadows (`#choose-meadow-menu`) and Reset game (`#restart-game-menu`, `.pause-footer` and the `reset-confirm` modal) are removed from the player UI. `pauseMenuMarkup` now renders `#resume` and one balanced row of four tiles (`kennel-menu`, `restart`, `quit`, `menu-sound`) using `repeat(auto-fit, minmax(88px, 1fr))` with no footer. Meadows stays on the landing screen; `chooseMeadow()` no longer carries pause-origin return state.
- **QA on the landing screen (`src/app/main.js`, `src/qa/qa.js`).** Opening `#qa-toggle` while not in a meadow (`inMeadow === false`, including when a landing dialog such as Kennel or Meadows is open) closes any open landing dialog and opens the QA panel over the landing screen without starting a meadow or a test session. Closing QA (`x`, Resume or Escape) returns to `mode = 'intro'` with gameplay controls hidden. Meadow-only tools (`#qa-export`, `#qa-move`) are hidden and disabled while on the landing screen.
- **Lazy test session.** On landing, during play and on results, the isolated test session begins only on a state-changing action (jump, add/remove bones, unlock kennel dogs, reset test session, or a successful animal move). Jumping enters the chosen meadow paused in QA; adding bones, unlocking dogs or resetting the test session stays on the landing screen and updates the wallet there without writing `localStorage`. Opening QA alone never starts isolation or replaces the meadow, dog, elapsed time or result. Rejected moves leave the real profile active; successful moves start isolation after validation. Closing without a change lets meadow rewards save to the real profile. An explicit QA jump or resetting the test session while in a meadow replaces the meadow (reset jumps to index 0). Going Home from a test meadow restores the normal profile.
- **QA Reset game (`#qa-reset-game`).** Lives in a separated section of the QA panel behind `__FLOCK_QA__` so release builds contain no game-reset code. It requires a second confirming press inside the panel (closing QA or running another QA action disarms it), writes a fresh `defaultProfile()` keeping the normal game's `music` setting, reports any storage failure in `#qa-status`, and updates the landing wallet, Play badge and meadow list when on landing. Even while a test session is active, it erases and saves the normal profile so going Home restores the fresh game.

## Meadow strip and kennel WebKit fix — 22 December 2026

FLOCK-139 and FLOCK-140.

- **Kennel roster width on touch (FLOCK-140).** In `.kennel-roster`, `.kennel-catalog` now sits explicitly in `grid-column: 2`, and the outer chevron tracks and column gap collapse to `0` by default (`grid-template-columns: 0 minmax(0, 1fr) 0; gap: 0;`), restoring `auto minmax(0, 1fr) auto` and `gap: var(--space-1)` under `@media (pointer: fine)`. This prevents WebKit from auto-placing the strip into a collapsed `auto` column on touch devices and avoids stray side gaps.
- **Meadow selector as a sideways strip (FLOCK-139).** Replaces the 20-tile page grid, header range badge, dots, and `meadowBrowsePage` state. All 100 meadows sit in one two-row column-major strip (`1` above `2`, `3` above `4`, ...) watched by `watchScrollStrip`, with edge fades and mouse-only paging chevrons (`Earlier meadows` / `More meadows`, collapsed on touch with the same grid pattern as `.kennel-roster`). On opening, the current meadow (or picked meadow on Back from team selection) centres in the strip without animation and receives quiet focus. Arrow keys move across the two rows and columns without picking, and focused tiles scroll into view clear of the focus ring and edge fade.
- **Tiles, weather and best results.** Tiles grow by one third (`clamp(72px, 22dvh, 80px)` tall, `84px` wide, `19px` state glyph) while still fitting two rows at `568 × 320` with no vertical scrolling. Every tile (including locked ones) shows its meadow's real weather icon using the shared `weatherFace` mapping in `src/ui/icons.js` (shared with the in-game HUD `#weather-status`) and includes the weather label in `aria-label`. Completed meadows show their best result as `delivered/total` (e.g. `14/17`, `65/65`) and speak it in `aria-label`, recovered without changing the saved profile via `savedFromDeliveryScore` in `src/simulation/delivery.js` (exact inverse of `deliveryScore`). `defaultLevelSeed` and `levelAnimalCount` in `src/world/world.js` supply the inputs for `weatherForLevel` and total count without calling `createLevel` 100 times; `main.js` passes a per-meadow facts function into `meadow-select.js`, keeping the UI module free of simulation and rendering imports.

`tests/meadow-select.test.js`, `tests/kennel-ui.test.js`, `tests/delivery.test.js`, `tests/icons.test.js` and `tests/ui.test.js` cover the strip, weather, inverse score, keyboard navigation and CSS grid rules. Appearance and touch feel on real devices remain pending ([DEVELOPMENT](../DEVELOPMENT.md#meadow-strip-and-kennel-touch-device-checks--22-december-2026)).

## Outer ground and scenery - 22 December 2026

FLOCK-142 uses the visible support field for the ground mesh, road/bank support and static decoration. Both flat and rolling levels now use a stitched indexed mesh with grid cuts aligned directly to `level.bounds`, finer near-outer cells (`nearExteriorSpacing` within `nearOuterReach`), local subdivision only in exterior cells near cliffs (`nearOuterCliff`), coarser far cells (`exteriorSpacing`) out to a 55 m per-side apron (`apronSize: 110`), and the existing precise interior refinement. Surface normals include the outer gradient, and a minimal build-time `vec2 outerSoil` attribute (`[outerMask, bare]`, mask 0 inside `level.bounds`) keeps interior `slopeSoil` bit-identical while all exterior hills stay grass except on cliff faces. Exterior vertex colors add sculptural form shading on N/E/W hills (darker feet and concave folds, brighter convex crests and ridge lines, stronger sun-side vs shade-side contrast) with no extra render pass, while interior relief shading and vertex colors remain unchanged.

**Earth cliffs are the ground mesh itself (FLOCK-144).** The ground cells an earth face runs through (`earthFacePoints`) are cut into squares of at most `CLIFF_SQUARE` (0.35 m); other cells near a cliff into 4 × 4. `alignToCliff` gives the vertices on the face their place on a few lines that run parallel to the cliff, the first along its foot and the last along its lip. `alignCliffSquares` applies this and moves corners back towards the grid where a square would fold over, and each square is split along the slope, so both edges are smooth curves. The two edge lines close in on each other towards the ends (`earthBand`), so the earth tapers off into the grass. `outerSoil.y` is above zero on bare earth and below it on grass, and the `slopeSoil` patch draws the edge from it per pixel. The earth is medium-dark brown (`CLIFF_EARTH_TINT`) with faint layers at fixed heights (`CLIFF_LAYER_CONTRAST`). Outside the field the ground texture climbs with the hill, so steep faces aren't smeared. Nothing lies on top of an earth cliff and no stone stands in it.

Rock cliffs keep their blocks: `src/rendering/environment/outer-cliffs.js` (`buildOuterCliffs`) adds one `InstancedMesh` of faceted slabs, ledges and foot rubble from `pastureRockGeometry()`, and none on levels without rock cliffs. It casts and receives static shadows and is disposed with the level.

Outer trees (including full 3-tier large trees), bushes, flowers, rocks and grass reuse model geometry and instancing; rough-pasture levels also receive untinted vertex-colored pasture clumps and rivers receive additional reeds. Trees stand only on ground up to `treeMaxSlopeDegrees` (20) across their whole root area; they use footprint grounding (`TREE_FOOTPRINT`) plus trunk sinking so they stand upright with no floating roots on slopes, and stay out of cliff front viewing corridors; outer boulders use `outerRockPose` to align with the footprint-averaged surface normal, flatten gently toward the slope and sink 1/3–1/2 so the ground closes around both uphill and downhill edges; small flowers align to support normals. Standing-object clearance on the south side uses `southSightCeiling` derived from the fixed camera ray slope and a margin above the south edge ground.

Orthographic `camera.near` is negative (`-50`) so tall east/west hills never clip behind the camera plane without flattening relief. Live shadow coverage uses the moving-actor height budget, and `StaticShadows.bake` accepts an optional world coverage box fitted to `level.bounds` plus `shadowReach` so baked tree and fence shadows stay sharp regardless of apron size while upstream casters stay unclipped and distant casters stay off the live pass.

New tuning is documented in `presentation.outerLandscape`, with matching config contracts. Desktop Chromium WebGPU screenshots verify framing, shadows and hills; phone FPS and touch feel remain pending device checks.

## Dirt and rock cliffs — 23 December 2026

FLOCK-147. Supersedes the earlier FLOCK-144/142 notes above where they described `CLIFF_LAYER_CONTRAST`, earth-only edge alignment, and rock cliffs covered by tall faceted slabs and ledges.

- **Procedural rock faces and sparse rubble.** Rock cliff walls are shaded directly on the ground mesh in `src/rendering/tsl/flock-node-materials.js` (`slopeSoil`) as tall, narrow irregular grey vertical stone columns (`cells1D`, ~3.6:1 height:width in world space) with staggered horizontal cross-breaks, weathered slate/granite/limestone tones, directional pillar flank shading, procedural columnar bump (`extraBump`), and a sharp top lip. `buildOuterCliffs` in `src/rendering/environment/outer-cliffs.js` now adds only sparse loose foot rubble seated via `outerRockPose` so boulders do not hide the face or read as a pile.
- **Horizontal dirt strata and soft lip.** Dirt faces derive strata from world elevation (`cliffLayer`, world `y` plus ≤2.5 cm waver) rather than texture UVs or foot/lip shares, with varied earthy beds, darker humus topsoil below a soft rolled grass brow, darker damp foot, and gentle bedding bump (without crossed sine-wave grain that creates periodic checkerboxes).
- **Ground vertex attributes and WebGPU 8-buffer baseline.** `meadowGeometry` (`src/rendering/terrain-view.js`) and flat playable turf (`src/rendering/render.js`) add `cliffLayer` (`float32`, 1 component) and `cliffRock` (normalized `Int16BufferAttribute`, 2 components -> `snorm16x2`, packing the rock tangent coordinate `along / 16` and rock mask). Packing into `vec2 snorm16x2` avoids unsupported 1-component int16 WebGPU vertex formats and keeps the ground mesh at 8 vertex buffers (`position`, `normal`, `uv`, `color`, `outerSoil`, `dirtCliff`, `cliffLayer`, `cliffRock`), within WebGPU's guaranteed 8-buffer `maxVertexBuffers` minimum and existing byte budgets.
- **Rock-edge alignment.** `rockEdgePoints` marks cells crossed by rock cliff feet and sharp lips (`rockBand`, tapering at the outer 28% ends) for alignment in `alignToCliff` (`squareSize = 0.56`) while capping rock-edge cell subdivision at `pieces <= 8` (half of dirt's `CLIFF_SQUARE = 0.35 m` subdivision), keeping clean rock edges without excessive triangle growth.
- **Branched cliff shading for mobile cost.** `installSlopeSoil` wires a shared `cliffShadingEnabled` uniform holder updated per level in `MeadowRenderer.setLevel` (0 on cliff-free levels, 1 on cliff levels). Both the procedural strata/columnar rock loops and `extraBump` derivatives branch on this uniform (uniform control flow for WGSL), and per-fragment color/height math further branches on the cliff and rock masks so the field interior and green exterior hills skip cliff work.

## Dialog camera stability — 24 December 2026

The controller passes `!inMeadow` as the renderer preview flag, so the landing showcase retains preview camera framing while Kennel, Meadows, the party picker or QA is open. The renderer uses that flag without a showcase override. Playing, paused, QA and results in a meadow all use non-preview framing. Dialogs freeze the showcase scan; closing them resumes it without a camera jump or zoom.


## Logical landscape viewport — 26 December 2026

FLOCK-210. `src/ui/landscape-viewport.js` owns the logical viewport and coordinate contract, within browser presentation only. Bootstrap mounts one same-origin iframe with the original URL, including query flags, and starts the game only inside it. The host has no simulation, audio or renderer. The frame persists for the page lifetime; resizing changes dimensions and the clockwise transform, never its source. Width is max(physical width, physical height) and height is min; square stays unrotated. Native browser layout gives all game code logical inner dimensions, client coordinates, rectangles, scrolling and range-input axes, including CSS media queries and vw/vh/dvh units. For portrait, physical (x,y) maps to logical (y,physicalWidth-x); the inverse is (physicalWidth-y,x). No per-control coordinate patches are needed.

The host samples native safe-area environment values and maps top/right/bottom/left to right/bottom/left/top while rotated. Styles consume `--safe-*` with native env fallbacks for standalone document fixtures. Host resize notifies the child even when logical dimensions stay identical, ending held movement via the existing controller reset without pausing or replacing the session. Canvas resolution, aspect and camera framing use the existing renderer resize path. The launch splash has two landscape columns and the original SVG artwork. Portrait suspension and the rotate-device overlay are removed, including the QA gate. Simulation and saved profiles are unchanged.

DevTools must select the `landscape-game` frame for game DOM or QA globals; the shared Chrome tooling selects it automatically; the top document is the viewport host. Native scroll and pointer conversion require real Safari and Chrome phone verification.

## Splash art — 27 December 2026

FLOCK-211 supersedes the clay vignette and its animations above. loading.css references splash.webp through Vite as a centered cover background, with cream fallback, upper-left branding and a bottom-left cream card for dots and recovery. The rotated host fallback and landscape game frame use the same layout. No image promise or event gates boot; failed art leaves readable controls. Reduced motion stops the dots independently of the main stylesheet. Existing stage, Retry, failure and reveal behavior is unchanged.

## Skinned herds — 27 December 2026

FLOCK-162 implements [ADR 0005](../adr/0005-skinned-instanced-livestock.md) for sheep, and FLOCK-163 adds cows. It supersedes the limb-matrix contract and the root bob and roll above for a species whose model is loaded and has a `skinned` entry in `livestock-motion.json`. A species without a loaded model keeps the recipe path.

- **Batch.** `createLivestockHerd` in [livestock-herd.js](../../src/rendering/livestock-herd.js) makes one `InstancedMesh` per species: one draw in the visible pass and one in the shadow pass. Culling and compaction are unchanged. The geometry, material and maps stay in the model cache. The instance buffer and the herd texture belong to the level and go with `mesh.dispose()`.
- **Herd texture.** RGBA32F, one row per drawn animal: three texels (the rows of an affine matrix) for each bone, then one with the coat number, wool swell and number of the horn set to show. For 48 sheep it is 61 × 48 texels, 47 KB, written once a frame.
- **Shader.** `herdBones` in `vertex-deformers.js` swells the wool along its normal, shrinks the horns of every other set to a point and applies up to four bones, for lighting and shadows alike. `coatGrid` in `flock-node-materials.js` picks the coat cell. Programs outlive levels, so [herd-texture.js](../../src/rendering/tsl/herd-texture.js) looks up the texture of the herd being drawn on every draw.
- **Gait.** [livestock-gait.js](../../src/rendering/animation/livestock-gait.js) turns speed, turn rate and `wander.bolting` into a stride: a four-beat walk, a diagonal trot and a bounding run. It mixes two gaits only while changing, and `stride.hysteresis` (m/s either side of a gait's `from`) keeps an animal in its gait while its speed wavers. The phase advances with the ground covered, so stride length and rate match the speed at any size. Strides lengthen with speed up to the leg's reach (`stride.maxReach`), then quicken, so hooves stay planted at the full bolting speed. Legs, bob and roll read a copy taken 12 times a second; bends, gestures, head and grazing update every frame.
- **Pose.** [livestock-rig.js](../../src/rendering/animation/livestock-rig.js) places each hoof on its spot and bends the leg to reach it, sliding the shoulder or hip inside the body when the leg is too short. The hoof is stiff on the shin, so on a slanted shin it stands on its toe or heel: the rig reads the outline of each hoof from the model, solves the leg once, then lifts the whole leg, shoulder or hip included, by the depth of its lowest point. The body matrix of a skinned animal has only its position, heading, scale and terrain tilt.
- **Variants.** `livestockVariant` hashes the level seed and the animal's ID, apart from the simulation's random sequence. For cows it is `cowCoatVariant`, so a cow has the same coat with either model. The culling radius covers the largest variant with its horns.
- **Adding a species.** Export a model that keeps [the herd contract](../ASSETS.md#sheep--27-december-2026), add its catalog entry and its `skinned` numbers. Only the cow's coat hash is named in code.
- **Cost.** Measured with `frame-baseline.mjs` on one desktop (Chrome, WebGPU, NVIDIA) with 48 sheep and 17 cows, recipe sheep first: draw calls 149 → 114 on level 66 and 162 → 126 on level 97, triangles 1.05 → 0.93 million and 1.46 → 1.36 million, mean CPU time 9.1 → 8.6 ms and 8.8 → 8.7 ms. With the skinned cows as well (FLOCK-163), the same tool on the same computer gave 71 and 84 draw calls, 0.86 and 1.29 million triangles and 7.9 and 7.6 ms. Phone frame rate is pending ([sheep](../DEVELOPMENT.md#sheep-phone-checks--27-december-2026) and [cow](../DEVELOPMENT.md#cow-phone-checks--27-december-2026) checks).

## Individual cow spots — 27 December 2026

FLOCK-218 extends the skinned herd path above. The four coat cells still supply the painted face and other details. A procedural TSL colour pattern replaces the body spots, using the cow's bind-pose position so patches deform with the skin rather than sliding over it. Rounded patches have crisp clay edges and use the selected coat's base and patch colours; the muzzle, face, udder, hooves, horns and eyelids keep their paint.

Each cow's presentation seed comes from the level seed and animal ID, independently of simulation randomness, and travels in the fourth component of the existing coat texel. Culling and compaction keep it with the animal's bones and coat. Restarting the same level recreates the same patterns. The species still shares one instanced mesh, material and existing maps, with no extra draw or texture allocation. Both WebGPU and WebGL 2 use the same TSL path. Sheep and dogs retain their current rendering.

Tests establish deterministic seeding and the herd data path. Rendered pictures are still needed to judge patch variety, rounded clay edges, preserved paint and patches staying on animated skin; phone frame time remains pending.

## App icon — 27 December 2026

FLOCK-221 supersedes the earlier icon description on this page (the `createPip()` head on green, the SVG favicon and the SVGRenderer, Inkscape and Pillow generator). The icons are approved raster art: `art/icon/pip-icon.png`, and `art/icon/pip-icon-maskable.png`, a zoomed-out variant for round masks. `scripts/generate-pip-icons.mjs` only resizes them, on a Chrome canvas, into the PNGs under `public/icons/`; the manifest declares the maskable one with purpose `maskable`.
