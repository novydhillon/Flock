# Flock product requirements

## Meadow behind the status bar - 27 December 2026

FLOCK-216, requested by the owner, supersedes the opaque iOS status bar of F-UI-016. In the iPhone home-screen app the rendered view reaches the physical top edge, behind the status bar and notch. HUD controls stay clear through the safe-area insets. iOS reads this setting when the icon is added, so an existing icon must be removed and added again. The view also reaches the physical bottom edge: held upright, the installed app sizes the game to the whole screen, not to the window height iOS reports, which leaves out the status bar. Appearance on a device is pending.

## Landscape launch and continuous play — 26 December 2026

FLOCK-210 updates F-UI-019 and supersedes the orientation gating below. Every screen, including the launch splash, HUD, menus, dialogs and 3D canvas, uses a logical landscape viewport. In a physical portrait viewport the whole game turns clockwise 90 degrees and remains playable, with audio, bark, input and rendering active. Turning the phone either way preserves the session. Pointer coordinates, floating joystick placement, gestures, range controls, scroll strips, preview interaction and tooltip rectangles use that same viewport. CSS viewport queries and units use logical dimensions; safe-area insets rotate with the screen. Square viewports stay unrotated. Launch artwork is unchanged (replacement belongs to FLOCK-211). The rotate-phone screen is removed.


## Landscape orientation — 4 December 2026

F-UI-019 requires landscape for every game screen. Show the splash screen during startup in either orientation. Once loading completes, show a full-screen rotate-phone cue in portrait in the game palette and suspend play until the viewport returns to landscape. Preserve the on-screen size of dogs and livestock relative to the former portrait framing when the same device is rotated. During play, the camera follows the active dog at its actual speed, including speed upgrades. Allow a temporary lag of up to two dog body lengths and settle at center as the dog slows or stops. The landscape HUD keeps the minimap and tips clear of the center lane. The joystick rests in the bottom-left safe area and floats to the active movement touch.

## Replaceable 3D assets and animation — 27 November 2026

All 3D models and authored animation data must come from versioned, replaceable files. Authored meshes, rigs, materials, and keyframed clips use standard Blender/DCC interchange exports. Both Dev and production bake those glTF exports into self-contained GLB files. Compatible asset swaps require only replacing files and rebuilding. Gameplay still controls when motions play, how actors respond to input and where generated scenery appears. The migration must preserve visual, gameplay and mobile performance budgets.

The migration covers the [F-ASSET-001 asset inventory and replacement contract](ISSUES_CLOSED.md#f-asset-001--inventory-3d-assets-and-define-the-replacement-contract), [F-ASSET-002 build pipeline](ISSUES_CLOSED.md#f-asset-002--build-and-validate-3d-assets-for-dev-and-production), [F-ASSET-003 animated actors](ISSUES.md#f-asset-003--move-animated-actors-and-their-clips-into-replaceable-files), [F-ASSET-004 environment assets](ISSUES.md#f-asset-004--move-scenery-props-and-effects-into-replaceable-files) and [F-ASSET-005 cutover verification](ISSUES.md#f-asset-005--verify-asset-swaps-and-retire-embedded-3d-content).

See the [3D asset inventory and compatibility contract](ASSETS.md) for versioned source formats, ownership and cutover checks.

## Dog kennel and meadow lineups — 26 November 2026

This is the next P1 gameplay initiative. The [kennel stories](ISSUES_CLOSED.md#f-kennel-001--start-with-buddy-and-buy-meadow-slots) are open for planning. The kennel replaces the Workshop marketplace. The campaign still awards bones through its existing reward ledger, and players spend them on slot openings, adoptions and individual dog upgrades.

### Slot progression

All numbers below are public meadow numbers. Reaching a milestone makes the slot purchasable. A purchase opens the slot permanently and a dog must be assigned for it to participate in a meadow.

| Slot | Available from | Control | How the player fills it |
| --- | --- | --- | --- |
| 1 | Meadow 1 | Player | Already open with Buddy. Assign another owned dog from the kennel when desired. |
| 2 | Meadow 20 | CPU | Buy the slot for 600 bones (provisional). Existing Pip-start saves without Buddy still receive Buddy with this purchase. |
| 3 | Meadow 40 | CPU | Buy the slot for 850 bones (provisional) and assign an owned dog. |

Slot 1 is free. The 600 and 850 bone prices are provisional playtest values from the old Buddy tier prices; `src/config/kennel.json` holds the gates and prices. The highest unlocked campaign meadow determines purchase eligibility. Reaching the threshold, paying for a slot, owning a dog and assigning a dog are distinct steps. Every opened slot can be used in an earlier meadow replay, and any owned dog can be assigned to an opened slot regardless of when it became adoptable. A player with three opened slots can take a full lineup into meadow 1. The preview shows the lineup that will play. The three slot cards share one horizontal row. Locked slots display the required meadow. After the meadow is reached, the card displays a bone icon and the price. Older four-slot saves retain their owned dogs and first three slots.

Players can own more dogs than they have opened slots. Proposed defaults are sequential slot purchases, an optional empty CPU slot, and one assignment per owned dog. Multiple copies of the same dog can play together. Every meadow entry, including restart and replay, opens team selection. Choose Player or a numbered Partner, then choose an owned dog by portrait. Enter meadow commits the displayed team and any position purchases. Cancel discards the draft. The animated 3D crew preview mirrors the staged assignments and uses each dog’s model and coat. The kennel handles adoption and individual training.

### Owned dogs and training

The initial roster has ten dog entries. Buddy is the starter, Pip is a one-time adoption for 100 bones at meadow 3, and entries 3–10 use Pip and Buddy models with distinct combinations of white, blonde, brown, black and auburn. Each entry gets a matching 2D portrait. A bone adoption creates a separate owned dog with its own name, coat, upgrades and assignment. Players can own multiple copies of each paid catalog dog. The placeholder roster precedes the distinct breeds in [F-DOG-002](ISSUES.md#f-dog-002--ten-additional-dog-breeds-and-progression).

The eight additional entries become adoptable at meadow 10 and one at a time every five meadows through meadow 45. The first paid entry costs 600 bones, the existing price for the first paid dog. Each successive entry costs 200 bones more. Prices are per adoption of that catalog entry. Adoption gates follow the highest unlocked campaign meadow independently of slot purchases. Coats in the table are proposed defaults for the preview and portraits.

| Entry | Base model | Default coat | First availability | Adoption cost |
| --- | --- | --- | --- | ---: |
| 1 | Buddy | Existing Buddy coat | Meadow 1 starter | Starter included |
| 2 | Pip | Existing Pip coat | Meadow 3 | 100 bones, once |
| 3 | Pip | Blonde and white | Meadow 10 | 600 bones |
| 4 | Buddy | Brown and white | Meadow 15 | 800 bones |
| 5 | Pip | Auburn and white | Meadow 20 | 1,000 bones |
| 6 | Buddy | Black and blonde | Meadow 25 | 1,200 bones |
| 7 | Pip | Black, brown and white | Meadow 30 | 1,400 bones |
| 8 | Buddy | Blonde and auburn | Meadow 35 | 1,600 bones |
| 9 | Pip | Brown and auburn | Meadow 40 | 1,800 bones |
| 10 | Buddy | Black, auburn and white | Meadow 45 | 2,000 bones |

| Attribute | In-meadow effect | Proposed icon |
| --- | --- | --- |
| Speed | Walk and light jog at baseline. Successive upgrades add fast jog, light run and all-out run as maximum gaits. | Dog running |
| Agility | Successive upgrades tighten the moving turn radius. All tiers use continuous forward travel to turn. Dogs never spin in place. | Dog turning |
| Influence | Increases effect range using the existing Friendly signal progression. Current tiers open at meadows 7, 10 and 15, cost 120, 180 and 260 bones, and add 2, 3 and 4 m respectively. | Dog with signal rings |
| Bark intensity | Increases the effect of that dog's bark. Bark reach, charges and cooldown need an explicit balance decision if they change. | Dog barking |

Apply trained attributes to the actual dog assigned to each slot. Player input, camera follow and the bark control belong to slot 1. CPU dogs use their own movement, influence and bark state. Start with the accepted Buddy behavior as the CPU baseline and define how helpers divide the work. Three dogs should remain controllable around tight crossings and may support delivery without assuming the player's role.

### Kennel screen

- Open the kennel from pause in place of the Workshop. Route any existing Workshop entry, including the end-of-meadow reward screen, to the kennel and return players to the screen they came from.
- Dock a single, horizontally scrolling row of square 2D dog portraits at the bottom center. Default to the dog assigned to Slot 1 on entry. Keep each portrait in its coat colors and mark unavailable dogs with a lock. Name each dog. Give each owned copy its own roster card so a single selection controls the preview and training.
- Above the row, show the selected dog from head height in a higher-detail 3D preview. Use the same camera and model detail in the meadow crew preview. Reuse the in-game random idle poses and hold timing. The dog occasionally play-bows toward the player as it would toward nearby livestock. When it turns around, its head finishes facing the player and its body settles within 30° left or right. Show a playful, happy demeanor.
- On a change of selection, the outgoing dog blends to standing in place before running offscreen right (F-KENNEL-010) and the incoming dog runs in from the left. Rapid selection changes must settle on the latest selection with one visible dog. Keep the preview separate from paused meadow actors and timing.
- Stack the four attribute icons on the opposite side of the preview. Use dog illustrations for speed, agility, influence and bark. Show base paws in brown, purchased paws in green and remaining paws in gray. Each dog has a configured base and three to five purchasable paws per attribute. Show the next bone price, grey out blocked purchases, and hide the training price when all purchasable paws are green. On phones, reserve space for the dog, portrait strip, controls and safe areas in portrait and landscape.
- Replace all marketplace items with kennel functions. Remove Flock harmony and its purchased effect. Keep ordinary baseline flock behavior. Handling older Scout drone and other Workshop purchases is a deferred decision.

### Delivery plan

| Order | Work | Exit criteria |
| --- | --- | --- |
| 1 | Complete the economy and saved lineup rules. See F-KENNEL-001, F-KENNEL-002 and F-KENNEL-004. | Validate the adoption ladder and tune the remaining bone prices against attainable earnings. |
| 2 | Wire the gameplay loop in stages. Prove Buddy as the starter, Pip adoption, and two- and three-slot lineups. See F-KENNEL-003. | Each slot uses its assigned dog and control source. Personal upgrades, helper behavior and pause/restart work on the relevant meadow gates. |
| 3 | Deliver the kennel UI and art. Build selection, adoption, assignment, stats and previews. Cut over every Workshop entry and preserve campaign progress under the new rules. See F-KENNEL-005, F-KENNEL-006 and F-KENNEL-007. | Players can reach the core actions, with readable price, ownership and lock states. |
| 4 | Validate the full loop in Dev once implementation is authorized. See F-KENNEL-008. | Review gameplay, economy, saved progress, mobile presentation and performance. Record evidence for playtest and sign-off. |

Before implementation, resolve these design decisions:

- Confirm the provisional slot prices (600 and 850 bones for slots 2–3), and set gates and prices for additional copies of Pip and Buddy, and prices and gates for speed, agility and bark. Use spendable bone totals and reward ledgers at slot and adoption milestones to test typical and low-scoring play and check that sensible earlier spending leaves a route to each slot.
- Confirm repeat-adoption presentation, coat/name selection, wardrobe limits if any, and assignment timing. Decide how to show slot eligibility, adoption availability and next-tier prices before a player can act. Confirm whether training tier effects on replay follow campaign ownership or the meadow being played.
- Confirm how CPU dogs coordinate around the same herd, how upgraded influence combines across dogs, how advanced Buddy behaviors work under the new model, and how bark strength and charges progress.

**Deferred decision — 26 November 2026**

Legacy Workshop purchase conversion and refunds can be decided later because this progression has yet to ship live. Revisit how to handle prior Buddy, dog attribute, Scout drone and Flock harmony purchases before a release that needs that compatibility. Preserve campaign progress and the existing earned-bone ledger as part of the kennel cutover.

F-KENNEL-009 puts the adoption price in bones at the lower-right of the dog preview, shows base and maximum training potential before adoption, and adds a development-only full-roster grant.

## F-RENDER-002 — Half-resolution 3D rendering — 25 November 2026

Render the main 3D canvas at 50% of the browser viewport's native pixel width and height. A 1080 × 1920 native viewport renders at 540 × 960. Preserve the CSS viewport layout, camera aspect ratio, and existing real-time and baked shadow map sizes.

## F-ASSET-003 — Dog meshes — 5 December 2026

Give each current kennel dog its own editable gameplay and preview export. Each export has one skinned mesh compatible with the named dog rig. Gameplay uses a lighter model. The preview sculpt includes bushy tail geometry and painted coat, fur, eyes and paw pads. Replacing a compatible export leaves all other dog models, gait and idle behavior, saved coats and training intact. Kennel and crew previews use only preview models, and the meadow uses only gameplay models.

## Sheep model and variants — 27 December 2026

FLOCK-162, FLOCK-214 and FLOCK-215. The flock uses a sculpted, skinned sheep that walks, trots, runs, turns, notices, stands alert, grazes, chews, flicks its ears, swishes its tail and blinks, as listed in [ADR 0005](adr/0005-skinned-instanced-livestock.md). Each sheep has one of the five looks in the [art style guide](ART_STYLE.md#sheep-and-cow-variants), picked from the level seed. The black sheep's face, ears and legs are black, with a white blaze down the forehead and nose. The cream sheep has cream wool, face, ears and legs. Looks are visual only: size handling, collision, herd behaviour and saved progress do not depend on them.

## Cow model and coats — 27 December 2026

FLOCK-163. Cows are sculpted, skinned Holsteins with the same movements as the sheep. Each has one of the four looks in the [art style guide](ART_STYLE.md#sheep-and-cow-variants): cream with slate patches and short horns, charcoal with long horns, tan and cream without horns, or cream with a saddle patch and stubby horns. The level seed picks the coat and the size exactly as it did for the earlier cow. Height and length match the earlier cow within 10%, and looks are visual only.

## F-DOG-001 — 25 November 2026

Idle dogs can move directly from one pose to another. Typical holds last 2–5× the original duration, lying lasts up to 8×, and scratching lasts 1–3× within a sit-to-scratch-to-sit sequence. A livestock animal within eight world units can occasionally invite a play bow. Nearby livestock approach resting dogs, settle with space around them, and respond to herding as soon as control resumes. Dogs use two entry bands scaled from Pip’s reference clearance. Half of the livestock can enter the outer third and a quarter can enter the next third. The innermost third stays clear. Livestock inside their assigned boundary back out, and the dog faces visible livestock during each play bow. The decorative dogs wander in the landing meadow between rests. During play, Pip may walk at 0.8 m/s within three world units of the release point after 60 seconds of released input. The delay is tunable. Joystick, keyboard movement, and bark immediately interrupt the idle walk.

The gallop follows the running references: a lowered head and long body during extension, followed by the fore and hind paws nearly passing beneath the belly during collection. Both dogs have a faster top gait. Touch input reserves more radial travel for walking and fast walking, and caps speed throughout the outer 10% of the radius. This supersedes the 85% cap in the historical F-INPUT-001 entry.

Pip is an adult black-and-white clay border collie. Buddy is a smaller, livelier puppy with a lower sprint speed. Both blend from walking to running, turn more tightly at low speed, and can bark, sit, lie down, play bow, scratch and roll.

## Source organization - 10 November 2026

F-ARCH-002: organize runtime source into folders by system and responsibility. Preserve the accepted F-PERF-002 code and performance, module behavior/dependency relationships, seeded outcomes, progress storage and graphics quality. Update imports, dynamic QA entry, CSS, HTML entry, tests, tools and current source links. Keep JavaScript formatted, Dev readable and live minified, with game/tracker delivery separate. Source-only work; no main merge or new deployment requested.

## Engineering and performance review - 10 November 2026

F-PERF-002: review current main for maintainability, separation of concerns and resource lifetime. Keep JavaScript readable in source control and Dev, and minify live game builds. Separate game and tracker build, test and deployment entry points and outputs. Preserve gameplay, graphics, saved progress and unrelated deployed content. Apply behavior-preserving performance changes where justified. Novy explicitly authorizes game staging at `/dev_performance/` for this branch, overriding the normal non-main `/dev/` destination for this target; production merge/publication is not requested.

## Static environment shadow bake — 10 November 2026

F-SHADOW-001: bake shadows for all static environment objects once per generated meadow, including trees, bushes, bridges, fences, barns, pens, rocks and static wall/gate supports. Camera movement must not rerender static casters or shift their shadows. Preserve real-time shadows for moving actors and gate panels, correct receiving surfaces over terrain/decks, disposal and shadow-free grass/reeds. A bake may retain the physical exterior barn silhouette while its visual cutaway exposes occupants.


## Compact riverbanks resumed — 9 November 2026

F-TERRAIN-BANK-001 resumes on current accepted terrain. Novy explicitly allows bank faces up to80degrees. Preserve30degrees for ordinary pasture and bridge decks,9m total relief, smooth continuous height/normal joins, first-five flat levels, fixed lower camera and existing navigation. Compact raised spans should stop close to the physical banks, with smoothly varied ordinary bank slopes, dirt on steep ground and grass on gentler ground. The bank exception is localized; it does not raise the global pasture/deck cap. The80degree value is an upper bound, not a requirement that every bank reach it.


## F-CAMERA-001 — Lower camera viewpoint — 9 November 2026

Lower the fixed camera height by 25%, from 36 to 27 world units above the ground datum. Preserve the existing look target and camera-to-target distance sqrt(2257), approximately 47.508 units, by increasing the center-relative Z offset from 29 to approximately 37.08964. The target remains at center Z minus 2, with zero elevation; terrain elevation does not drive camera height. Apply the shared camera configuration to gameplay and landing in both orientations, preserving orthographic scale, follow behavior and progression. This supersedes the previous camera height/angle only.


## Double-height experiment — 6 November 2026

F-TERRAIN-HEIGHT-001 explores a 9 m height ceiling, doubling the accepted 4.5 m range without raising the 30-degree pasture/support slope limit. Actual seeded terrain must gain approximately twice the physical relief; widening hills is permitted to preserve grades. Retain shared actor/road/structure/water support, smooth normals and transitions, fixed camera world height and flat first five levels. The separate F-TERRAIN-BANK-001 compact/steep bank feature stays Deferred. User acceptance of the earlier profile does not accept this experiment.

## Hill readability — 6 November 2026

F-TERRAIN-002: make rounded crests and valleys easier to read with contours off, using a stronger smooth hill profile, lower directional sunlight and restrained continuous crest/valley brightness on meadow and roads. Preserve 4.5m maximum relief, 30-degree pasture/support grades, the static camera, flat first five levels, shared physical support, eligible lowland water and bounded geometry. Native appearance remains an acceptance check.

## Fixed camera height — 29 October 2026

F-TERRAIN-002: the camera stays at a static world height as Pip crosses hills, valleys and elevated bridges. Terrain elevation must not lift/lower the camera or its look target. Preserve original viewing angle, field of view and horizontal following/landing scan behavior. Actors and their illumination still follow the physical support surface. This supersedes the terrain-height-following camera behavior in the previous terrain candidate.

## Elevated river crossings — 29 October 2026

F-TERRAIN-002/003/004: bridges may connect elevated positions on opposite riverbanks. Match the actual elevation on both sides, allowing a smooth graded deck between them instead of forcing every crossing down to the low channel. Keep ground/deck transitions smooth and crossable, preserve shared physical/rendered footprints and navigation, and remain within 4.5m total playable height difference and 30-degree maximum grade. A bounded subset of rolling crossings may use this form; existing low crossings may remain.

## Riverbank relief clarification — 29 October 2026

F-TERRAIN-002/003: riverbanks may have larger height differences and stronger grades, within the agreed 4.5m total playable relief and 30-degree maximum slope. Preserve smooth transitions without visible triangulation. Local bridge approaches remain gentle and continuous with the deck; do not flatten every riverbank to the bridge approach grade. Large rain pools form only on eligible low-gradient low ground.

## Issue table sorting — 28 October 2026

Novy accepted F-DOCS-001 and authorized main source merge on 28 October 2026. Its complete record is preserved in [Closed issues](ISSUES_CLOSED.md#f-docs-001--sort-issue-overview-tables). No deployment was requested.

F-DOCS-001: active and closed generated documentation overview tables support ascending/descending sorting by ID, Priority, Type and Status using keyboard-accessible column buttons, numeric ID ordering and accessible direction indicators. Preserve links, archived formatting and original tie order. Other reference tables retain source order.

## F-013 closed for now — 28 October 2026

F-013 is Closed for now at Novy's request. This administrative decision supersedes historical Open-status wording for F-013; it does not establish a pacing fix or a human difficulty verdict. The original simulated timings and investigation criteria are preserved in [Closed issues](ISSUES_CLOSED.md#level-5-pacing-concern-closed-for-now--28-october-2026), and the concern can be reopened with new pacing feedback. Other open work retains its current status.

## Configuration refactor accepted — 28 October 2026

F-ARCH-001 is Done by Novy's explicit “looks good. merge to main and close tickets.” acceptance after the dev2 playtest publication. The complete requirement, acceptance criteria, implementation/review records and publication evidence are preserved in [Closed issues](ISSUES_CLOSED.md#configuration-refactor-user-acceptance--28-october-2026). This supersedes earlier pending-acceptance wording for this refactor. The user authorizes main source merge; production deployment was not requested. The requirements below remain the behavior contract, and F-AUDIO-003 remains Open independently of this acceptance.

## Soundtrack acceptance and persistent launch regression — 26 October 2026

Novy accepts the soundtrack feature for main merge as F-MUSIC-001. This music work was called F-AUDIO-001 on the feature branch; the renamed ID preserves main's separate accepted livestock-tuning F-AUDIO-001. F-AUDIO-003 remains Open: music does not start automatically on browser or iOS Home Screen app launch, and the user must turn audio off and on to start it. Prior activation attempts and mock tests did not establish physical resolution. Investigate actual device/browser behavior and eliminate the settings-toggle requirement at the earliest browser-permitted activation while respecting saved mute. No new runtime fix or production publication is included in this merge.

## Browser and Home Screen audio launch — 26 October 2026

F-MUSIC-001: attempt enabled music as soon as landing is ready. If autoplay is restricted, the first normal touch, click, pointer or keyboard interaction must retry directly without toggling Sound. Foreground return and visible user interaction must recover from a missing focus event; hidden pages remain silent and gameplay remains paused on return. Preserve saved mute, one scheduler and the existing 50% music-gain increase. Browser policy may require interaction; no-touch audible launch cannot be guaranteed.

## Continuous landing and menu soundtrack — 25 October 2026

F-MUSIC-001: music starts on the landing page when browser autoplay permits it, with normal pointer/keyboard gestures retrying restricted activation. The same soundtrack continues without restarting or releasing music voices when Let's Herd begins a meadow, menus/popups/workshop/results/QA open, levels restart/change or the player returns to landing. Gameplay ambience and livestock clocks still pause with gameplay. Preserve saved mute and the 50% louder mix; hidden/unfocused pages silence the soundtrack and resume safely on return. Browser restrictions may require the first user interaction before any audible landing music. This supersedes earlier guidance that gameplay menus pause the entire soundtrack.


## Music volume follow-up — 25 October 2026

F-MUSIC-001: increase music gain by 50% from the reviewed lo-fi mix, including proportional thunder duck/recovery. Preserve effects, ambience, livestock and dog levels, composition and playback lifecycle. Update the development build; user listening acceptance remains separate.


## Independent chill soundtrack — 25 October 2026

F-MUSIC-001 reworks the background music into a mellow, gently evolving lo-fi ambient score. Music composition and instrument synthesis belong in a dedicated JavaScript module imported by `audio.js`. Preserve the accepted livestock calls and Pip/Buddy voices, weather mix, mute, pause/resume, async activation guards and bounded resources. No sharp noise percussion or abrupt note endpoints. Listening acceptance remains a separate check. Development publication is authorized; production and merge are not.


## Existing saturated voice-steal investigation — 25 October 2026

F-AUDIO-002 is separately queued: investigate a gentle release for an existing livestock call replaced at the six-call cap, preserving immediate bolt onset and bounded ownership. This source-level discontinuity risk predates F-AUDIO-001 and has not been confirmed by listening; it is not part of the current tuning implementation.

## Livestock call tuning — 25 October 2026

F-AUDIO-001 applies to a new feature branch after the approved P1 merge. Sheep-only scheduled intervals double; cow intervals stay at the accepted baseline. All flockcalls become exactly20%quieter with subtle pitch/durationvariation. Preserve real recordedassets, lifecycle/statevolume/boltcontracts and Pip/Buddy bark/music. Novy accepted F-AUDIO-001 and requested main merge on 25 October 2026; its complete record is archived. Production publication remains separate.

## P1 branch acceptance — 25 October 2026

Novy approved the current development build and requested merging `p1_gameplay_polish` to main. The fourteen P1 items (F-026/F-030/F-036/F-042/F-043/F-044/F-050 and F-HERD-001/002/003/004/006/007/008) plus F-POLISH-001/002/003 are Done and archived. Their historical pending-review/listening text is superseded by this acceptance. Clouds remain Deferred; broader unimplemented bird, companion and UI plans remain Open. Acceptance authorizes main merge, not production publication or unmeasured FPS/causal proof.

## Remove sharp soundtrack clicks — 24 October 2026

F-POLISH-003 investigates the supplied screenrecording and removes the offending sharp clicking from the soundtrack, preserving mellowlo-fi chords/bass, animalcalls and wildlife visuals. Evidence/inference must be labelled accurately; listeningapproval remains separate.

## Lo-fi music and animal mix — 24 October 2026

F-POLISH-002 reduces call frequency again and livestock gain by exactly25% relative to the F-POLISH-001 mix, adds procedurally generated lo-fi chill music, and deepens Pip's bark while preserving Buddy's existing bark. Source lifecycle/saved-game contracts remain unchanged. Listening approval and deployment are separate milestones.

## Animal and water follow-up — 24 October 2026

F-POLISH-001: quieter and less frequent recorded animal calls where licensed samples are obtainable, capped sheep pitch/slightly higher cows, realistic bark; subdued varied waves; clay birds with hinged wing flight, grounded folded wings, dry landings, hopping/pecking and coherent transitions.

## P1 gameplay batch — 24 October 2026

Implement the explicit reprioritized P1 backlog F-026/F-030/F-036/F-042/F-043/F-044/F-050 and F-HERD-001/002/003/004/006/007/008 using their tracker acceptance criteria. Clouds remain deferred. Quit discards the transient meadow and returns to landing while retaining the campaign profile, upgrades and earned bolts; returning Play starts the campaign continuation meadow anew. Bark tier 3 uses two charges with the existing 2.1-second cooldown beginning after the second bark, then restores both; pause freezes burst/cooldown time. Tier 2 and tier 3 retain a +33% force increase relative to tier 1. Tuning and appearance await gameplay/listening sign-off.

## Map-generation sign-off — 24 October 2026

Novy explicitly accepted all changes from this map-generation work: F-031/F-032/F-034/F-038/F-UI-013/F-VIS-002/F-VIS-003 are Done and archived; F-VIS-001 barn acceptance was already recorded. This includes final gate-light batching correction `00bdda0`, manually deployed by Novy to dev. Historical pending-review statements below are superseded. Production merge/publication remains separate.

## Live gate-state lamp synchronization — 23 October 2026

F-032 must keep the rendered lamp domes and halos synchronized after full renderer scenery batching: red closed, green open, on both sides. IMG_8440 demonstrates that standalone gate-view state tests did not establish this integration contract. Verify real contact, live scene membership, repeated transitions and level replacement; preserve safe closing and existing illumination. Fix and dev deployment continue under the authorized gate follow-up.

## Gate illumination, grass continuity and rounded junctions — 23 October 2026

Novy accepts the barn fix (F-VIS-001) and existing path terminal fade. F-032 follow-up must make mounted indicator lights visibly illuminated from the gameplay camera, red when closed and green when open (IMG_8438/8439.jpeg). F-VIS-002 extends rounding to near-reversals and multiple roads ending together (IMG_8436.jpeg), preserving the accepted terminal fade. F-VIS-003 requires matching grass color/texture/wetness/glow inside and outside playable fields (IMG_8437.jpeg), preserving physical boundaries. Work and dev deployment are authorized on `map_generation_improvements`; new appearance acceptance remains pending. These requirements supersede the contrasting darker countryside and insufficient vertical-only indicator presentation.

## Gate panels, barn cutaway and path terminals — 23 October 2026

F-032 follow-up replaces ground gate pads with vertical switch panels attached to the fence or wall beside the opening, on both approaches. Each has a visible indicator light: red when closed, green when open, synchronized to actual gate state. Pip and an active Buddy can activate a panel by contact, without automatic gate-seeking. Preserve debounce, occupied closing refusal and collision/navigation/minimap cache updates. This supersedes earlier Pip-only ground-pad instructions.

F-VIS-001 fixes inconsistent barn-roof transparency visible in IMG_8435.jpeg. The occupied barn's entire pitched roof and camera-facing walls retain the accepted 0.7 opacity without stacked or backface bands. Preserve opaque restoration, pause, collision and resource ownership. F-VIS-002 gives road cores and shoulders rounded terminal shapes with a gradual fade into grass while preserving opaque-depth behavior, shared route geometry, water/bridges and barn floors. These are Review candidates on `map_generation_improvements`: 415 regressions and both checked builds pass; independent review is 8/10 with no material source blocker and a persistent rendered/device evidence limit, below the usual 9/10 gate. User appearance/gameplay acceptance and new dev publication remain pending.

## Map layout follow-up and F-UI-013 camera — 22 October 2026

On `map_generation_improvements`, extend F-038 with goals in either L offshoot and U/Z/other angular layouts that require the flock to go around corners. Add denser trees and groves in large starter fields from public level 60, while retaining clear routes, spawns and helper movement. Increase river-to-fence spacing and vary rivers with stronger meanders on some levels. Keep the early teaching levels intact. F-UI-013 keeps Pip near screen center in every travel direction, independent of distant flock/goal positions, while preserving intro framing and pause behavior. This follow-up is a Review source candidate; the previously published dev build remains `ed7a2cb` until an explicitly recorded replacement deployment.

## Map generation improvements — 22 October 2026

Current work on `map_generation_improvements`, based on main `f5301a4fd8cf3fc6110bb692b1f0978145a4e594`, covers F-031, F-032, F-034 and F-038. This section supersedes older statements that gate closing is unrequested or every late map must have gates. All four items are Review as source candidates; combined checked build and independent review are pending. No development publication, production merge or user acceptance is claimed.

- **F-038:** progressively larger, less-linear levels with routes in multiple directions across fields, rivers and tree clusters. Later fields and overall maps may be nonrectangular, including L shapes and other angular, nonorganic layouts. The playable boundary, fence, ground and minimap must agree. The minimap may scroll with Pip and show a local portion of a large/nonrectangular map; retain destination guidance and clip offscreen content to the map frame. Routes must fit the largest cows and helpers and preserve early teaching/crossing regressions. Evaluate later layouts with helpers; geometry alone does not establish difficulty or fun.
- **F-031:** public levels below 20 have no operable gates. At level 20 onward, seeded generation mixes gated and gate-free maps; some gated maps provide a complete body-clear route with no panel to operate. Open route gaps remain physical openings even when a gate panel is omitted.
- **F-032:** place reachable ground buttons on both sides of each operable gate. Pip touching either toggles the same panel; both show red when closed and green when open. Avoid repeated toggles while Pip remains touching a pad, refuse closing through an occupied panel and keep collision/navigation/minimap synchronized. Helpers do not activate buttons; movement works through existing touch and keyboard input without a second thumb.
- **F-034:** use an independent seeded 15% stone-wall choice per level, replacing the fixed every-fourth-level rule. Preserve the accepted dry-stone appearance, physical thickness and route openings.

Exact gate distribution, field-growth and layout-shape weights are implementation tuning choices to review; only the 15% stone-wall probability is user-specified. Saved progress, unlocks, scoring and player-attended delivery are preserved. Implemented work remains Review until Novy's sign-off.

## F-OPS-001 — Standard delivery automation

Accepted by Novy on 19 October 2026, 14:47 America/Creston. The closed tracker holds the acceptance record.

Provide shared checked builds and a manual GitHub Actions deployment for dev and production. Enforce main-only production and non-main dev, QA mode checks, preserved unrelated Pages content, concurrent publication rejection and live hash verification. Document future entry points and setup/connector limitations. Production approval remains explicit.


## F-OPS-003 — Live validation of the delivery workflow

Accepted by Novy on 19 October 2026, 14:47 America/Creston. The closed tracker holds the acceptance record.

Run the standard checked build and **Deploy Flock** for real on a fresh branch from main, publishing to `/Flock/dev/` only. Confirm the published files match the checked build and that every other Pages path is preserved. Fix any defect or warning the run exposes, rerun the deployment on the fixed revision, and record the evidence. No production publication or merge is included.


## F-HERD-005 and F-WORLD-001 — Herd bottlenecks at crossings

Accepted by Novy on 19 October 2026, 21:03 America/Creston, after testing on dev. The closed tracker holds the acceptance record.

Animals approaching a bridge deck or gate take lanes and yield rather than surging and reversing. Separation must not push an animal backward against its flock's travel near an opening. A short commit zone before the deck carries pressured animals onto it, and bounded yielding ends in a deadlock escape. The player can still deliberately turn a flock back before the commit zone. F-WORLD-001 lengthens the stretch between the last bridge and the gate as herds grow, without changing early levels.


## F-OPS-002 — Shared agent instructions

Accepted by Novy on 19 October 2026, 14:03 America/Creston. The closed tracker holds the acceptance record.

Keep one instruction file, AGENTS.md, for every coding agent (Codex, Claude Code, Gemini CLI and others) and for people. `CLAUDE.md` and `GEMINI.md` are symlinks to it at the root and beside folder guides for runtime source, tests and documentation. AGENTS.md keeps every existing rule. It adds per-tool mappings for the connector-only rule and the model tiers, a tool-neutral blind review procedure, verified commands and easily-missed invariants. Claude Code also gets a blind-critic subagent definition. Validation limits are stated honestly.


## F-TRACK-001 — Public read-only work tracker

Accepted by Novy on 18 October 2026 at 22:45 America/Creston for the deployed `/Flock/tracker/` site; push and main merge authorized. The closed tracker owns the acceptance record.

Provide a standalone modern minimalist board at `/Flock/tracker/`, explicitly requested for this tool rather than the game development destination. Read public GitHub main active/closed tracker files at one resolved main revision per refresh. Four columns: Open, In progress, In review, Closed. Preserve Deferred/Blocked labels under Open. Sort ascending numeric priority; vertical color bars P0 red, P1 orange, P2 yellow, P3 purple, P4 blue, unknown white. Clicking reveals full recorded details and working/completed branches, or an explicit missing-record message. No ticket movement or write controls. Support mobile, keyboard, loading, partial failure visibility and retry. Existing game publication and progress remain unchanged.

## F-066 grazing

Calm sheep and cows lower their complete heads close to grass when settled. Bush ground is eligible; paths and shoulders, bridge decks, water and barn interiors are excluded at both the feet and feeding point. Moving, turning or threatened animals raise their heads. Pause freezes the pose and level replacement clears it. Existing physical steering, collision, cow sizes and coats remain unchanged.

## F-057 minimap placement — 18 October 2026

Center the minimap horizontally at the safe top edge. Preserve its size, contrast, information and interaction. Below 384px width, keep it centered in the next top lane under the weather/livestock/timer and pause/help controls to prevent collisions. This supersedes earlier top-right minimap placement.

## Minimal gameplay HUD and Level-number animation — 18 October 2026

This supersedes the earlier F-056 status card and F-063 full-title introduction. Display only “Level #” at the screen center with no panel: fade in over 0.65 active seconds while expanding from 0.72 to 1.2 scale over three active seconds, then fade out from 1.8 to 3 seconds. Menus hide/freeze it; restart/new level replay it; completion hides it. Reduced-motion users retain the fade without scaling. Remove level-name text, objective, reward score, progress bar and white status panel. Top-left HUD contains weather immediately followed by delivered/total livestock x/y, with the existing active delivery timer below. Keep internal reward scoring, results, economy and saved progress. Preserve minimap, tips, controls and Buddy. Follow-up remains Review for user appearance acceptance and publishes to `/Flock/dev/`.

## F-063 — Centered level-title introduction

18 October clarification: display text directly over the game without a white/cream panel or box shadow; preserve wrapping, fixed font size, margins and fade behavior.

Move the level name and number from the top-left status panel to a temporary overlay centered vertically and horizontally. Fill the screen width except safe side margins of at least 20px. Center the title text and wrap long names onto further lines without shrinking the fixed 28px title font. Show the actual generated level title on each start/restart, hold for 2.5 active seconds, then fade for 1.25 active seconds. Pause freezes the clock and hides the overlay behind menus; resuming restores its remaining introduction. Completion hides it. Overlay input passes through to gameplay. Keep delivery, score, weather and countdown in the compact status panel. This modifies the combined UI/Buddy candidate on `UI_refinement`; publish to `/Flock/dev/` and retain Review for appearance acceptance.

## F-062 — Combined Buddy/UI integration

Keep the accepted Buddy source and the still-unaccepted UI refinement candidate integrated on `UI_refinement`. Run the combined source regression and both release/development artifact-mode checks, obtain an independent integrated review, then publish only to `/Flock/dev/` when authorized. Preserve production and existing Pages paths. F-048/F-061 remain Done by Buddy acceptance; F-055–F-060 remain Review until the user signs off. Runtime and publication evidence belong in the tracker and quality record.

## Buddy user acceptance — 18 October 2026

F-048 and F-061 are **Done** by Novy’s “Looks great. Merge to main” sign-off at 12:45 America/Creston for `/Flock/dev/`, runtime source `6b5e650` / Pages `2e1ec4c`. The accepted scope is Buddy’s reference puppy appearance, size, floating pose and smooth movement. Historical Review/pending statements below refer to earlier checkpoints. Main merge was authorized; production publication was not requested. Acceptance adds no independent native shader or phone-FPS measurement.

## F-061 - Buddy reference and movement refinement - 17 October 2026

On a new `buddy_update` branch from main, replace Buddy's orange walking model with a silver/cream puppy matching IMG_8400 (picture 1): rounded head, large expressive eyes, short black-nosed muzzle, folded ears, small rounded body, four hover pods and a spring-like blue tail light. IMG_8401 (picture 2) establishes Buddy as smaller than Pip; enlarge the relative size slightly for normal-zoom legibility. Exact rendered proportions remain an implementation choice for visual review. Use Pip-like sinusoidal floating, head looking into turns, bounded inward bank and acceleration/braking pitch, without changing simulation colliders or tier unlocks/costs. Blue pod illumination belongs on terrain/bridge surfaces, not floating planes.

Fix F-048 low-speed stutter and inspect outstanding Buddy movement issues. Preserve previously accepted tier-1 rear herding, tier-2 smaller-flock/passages/barking, tier-3 retrieval, independent split flocks, body-clear obstacle navigation, smooth heading reversal and player-attended scoring. Bolters may escape ahead while Buddy catches up. F-047 second Buddy remains queued. Source regression, blind review, documentation and development publication precede user visual/gameplay sign-off; do not deploy main/root for this request. Effective 18 October, this non-main branch publishes to `/Flock/dev/`, preserving existing dev2 and legacy paths.

## User sign-off - 16 October 2026, 00:14 Vancouver

F-035/F-037/F-039/F-041/F-046/F-051/F-052 are **Done** by Novy's explicit sign-off on all items in Review. This accepts the flock/Buddy and bridge follow-ups, compact HUD/tip/bark/goal-pointer refinements and development QA gear. Older pending/Review descriptions are historical and superseded by this record. Open and Deferred requirements are unchanged; no runtime change or new independent device measurement is implied. See the [current tracker](ISSUES_CLOSED.md#user-sign-off---16-october-2026-0014-vancouver).

## User sign-off - 15 October 2026, 16:34 Vancouver

Novy explicitly signed off all pending Review items: **F-022, F-023, F-024 and F-040 are Done**. Acceptance applies to the live development build at Pages `bf26e67732434e902fdbaef10cac72d6814c33b0`, runtime source `1909c87bc1f70c4e53f4b38d64beaa2d4bb6d3aa`, including full-view/angled rain, no storm wildlife, accumulating puddles, deeper variable 3-5 second reverberant thunder after lightning, the 50% master volume increase and brighter lightning. This is user acceptance; historical headless checks and device-performance evidence retain their original limits. **At that weather sign-off checkpoint no items remained in Review.** The later flock-behavior batch F-035/F-037/F-039/F-041 is now Review. Open queued items remain Open; F-008 clouds remain Deferred. Older Review/pending wording below describes earlier checkpoints and is superseded by this sign-off. Documentation only; game bytes are unchanged.


## Weather follow-up - 15 October 2026, 12:22 Vancouver

Current requested behavior supersedes the earlier weather details below. Rain/storm appearance was positively received, with these repairs required. F-022/F-023/F-024/F-040 are **Done** by user acceptance of the repaired build on 15 October 2026 at 16:34 Vancouver; F-008 clouds remain **Deferred**. No other queued gameplay features are included.

- Rain begins beyond the top of the screen and extends past both side edges, with no cloud-height cutoff. A camera-local foreground curtain overscans all four edges through portrait/landscape, camera movement and resizing. Storm rain has a visible wind angle.
- Fixed storm levels contain no ambient wildlife for the entire level, including birds, butterflies, rabbits and squirrels. Other weather retains its existing species shelter behavior. Ambient bird audio is suppressed in storms.
- Paired lightning/thunder retains bounded timing. Thunder uses a clearer crack followed by rumble on the effects bus and briefly ducks music; mute, pause, replacement and disposal cancel it and restore the mix.
- Rainy levels start with a seeded choice of no visible puddles or 1-3 small puddles. Puddle area and opacity grow to larger, safe footprints over an estimated level duration: longest route at 2 metres/second plus the actual delivery countdown, bounded to 45-240 seconds. This is visual tuning, not measured player pacing. Wet ground may already be darkened; puddles no longer start large in heavy rain/storms.
- Only unpaused presentation time accumulates water. Restart restores the same seeded start; dry levels do not grow puddles. Splashes follow the current growing footprint. Puddles do not change movement or scoring.
- Placement favors safe sites near spawn and distributed along playable routes, with field-wide fallback if route candidates are blocked. This helps players encounter accumulation; it does not guarantee every site is always on screen. Maximum footprints remain clear of obstacles, rivers and bridge decks.

QA: public levels **9 / 16 / 24** show light rain / heavy rain / storm. Check full-view rain at portrait and landscape edges; storm absence of wildlife; thunder above music after the first 8-12 unpaused seconds; and puddle growth over the estimated duration. Source/geometry/audio tests cannot establish phone pixels, speaker timbre or GPU frame rate.


Snapshot: 15 October 2026; integrated P2 source candidate at `b431cfe`. P0/P1 acceptance and deployment evidence remain in [validation](validation/P0-P1.md). Audience: implementers, reviewers and players checking intended behavior. Public campaign levels are **1–100**; source indexes are **0–99**.

This document separates implemented candidates from accepted behavior. **Review** means code and focused regressions exist, but the P2 feature still needs blind review and rendered/device acceptance; it is not Done. **Open** means implementation or acceptance remains incomplete. All P0/P1 issues are Done by user sign-off on 14 October 2026. F-028 goal roaming was accepted on 15 October 2026 at 00:28 America/Vancouver for the deployed build. P2 source candidates described below await review/integration acceptance; F-013 and F-015 remain Open because they require human pacing and device performance evidence. [ISSUES.md](ISSUES.md) owns priority, acceptance criteria and execution records. [QUALITY.md](QUALITY.md) owns historical test/review evidence and its limits. This document does not implement or deploy anything.

## Product and approved engine

Flock: Little Dogs, Big Pastures is a cheerful, true-3D herding game for portrait phones, playable with one thumb. The player adopts dogs from a kennel and steers a sheepdog such as Pip behind a flock to guide it along countryside trails to a pen, fenced field or barn. Rewards buy skills and companions; companions support the player rather than delivering the flock unattended. Preserve the rounded, colorful, handmade countryside and each dog's distinct character. The requested visual direction was bright, organic, clay/stop-motion countryside inspired by Aardman; characters and assets remain original.

The original engine request was ThreeRust. Investigation found no publicly documented reusable runtime SDK suitable for this repository; the user approved **Three.js** as the fallback. The implemented stack is Three.js/WebGL, JavaScript modules and Vite, with procedural geometry/textures and generated audio. Do not describe this as ThreeRust, `three-rs` or `threers`. See [README.md](../README.md) and [package.json](../package.json).

The current product is a standalone static development build with local browser saves. Accounts, online multiplayer and cloud saves are outside the implemented baseline. Local development and explicit `build:dev` distributions include isolated QA tools; normal production builds exclude them.

## Implemented baseline to preserve

### Play and state

- Drag the meadow or movement control to steer; WASD/arrows support desktop. Tap Woof, double-tap the meadow or press Space to bark. Bark applies a short herding burst; the current controller uses a 650 ms burst and 2,100 ms cooldown. Preserve single-thumb access when adding interactions.
- Pip's proximity pushes flock animals away; grouping behavior respects barriers. Gameplay bodies (Pip, the flock and ground helpers) cannot cross fences, stone walls, closed gates, bridge rails, rivers outside decks, trees or the map perimeter. Ambient wildlife can cross fence lines and briefly roam beyond/re-enter the playfield; water and trees still constrain it. Pip's herding signal may pass low wooden fences/rails, but stone walls, barns, water and trees shield it. Companion attendance, movement and delivery use clear ground paths.
- Delivery requires Pip near the destination, an unheld animal fully inside the shared rotated rectangular enclosure footprint and clear ground attendance. Delivered animals remain saved and roam gently within the body-contracted goal footprint (F-028). First valid arrival starts a 30–60 second recovery countdown; all delivered ends early, otherwise timeout freezes a partial result. HUD and results show score / possible score. Pause, menus, workshop and QA editing do not advance simulation time or admissions.
- Pause/menu/workshop suspend gameplay and audio. Workshop and results support replay/continuation. Restart meadow resets the current scenario; confirmed **Reset** clears campaign progress, bones and purchases and returns to the landing screen. Cancelling preserves progress.
- Music begins after user interaction and shares a mute control with wildlife/weather ambience. Pending audio activation must not undo pause; delayed music scheduling must stay bounded.

Code: [main.js](../src/app/main.js) (`begin`, `bark`, `menu`, `confirmRestart`, `complete`, `frame`), [simulation.js](../src/simulation/simulation.js) (`stepSimulation`), [audio.js](../src/audio/audio.js). Regressions: UI, simulation, audio and herding-journey tests under [tests/](../tests/).

```mermaid
stateDiagram-v2
    [*] --> Intro
    Intro --> Playing: Play
    Playing --> Paused: Menu
    Paused --> Playing: Resume
    Playing --> Complete: All saved or recovery timeout
    Complete --> Playing: Next or replay
    Paused --> Workshop
    Complete --> Workshop
    Workshop --> Playing: Back to active meadow
    Workshop --> Intro: Back to intro
    Workshop --> Complete: Return to results
    Paused --> Intro: Confirm Reset
```

This diagram summarizes current player states. Workshop return follows its originating gameplay state: opening it through a paused gameplay menu and closing it resumes play; an intro visit returns to intro, and results return to results. The controller also opens the workshop directly from play. Restart confirmation/cancellation is omitted here. The recovery countdown starts only on the first valid attended arrival; travel beforehand has no deadline.

### Campaign, map size and routes

The recorded user baseline asks for a small sheep-to-pen tutorial, increasing flock size and journey distance, procedural fields/rivers/bridges/roads/gates, and progression points unlocking skills and autonomous helpers. Later direction preserves compact single-path levels 1–5, asks for **1–2 routes at levels 6–15** and **1–3 routes from level 16**, expands vertical roaming bounds by **3–4× from level 6**, and continues increasing the playable expanse. Drone starts at 10; the more expensive Buddy starts at 20; other skills appear across the first fifteen levels. These are intent constraints.

The table below records current generator rules, not newly proposed balance targets. Exact starting count 5, +3 animals per level and cap 65 are implementation-derived, not additional user-specified numbers. The current late generator chooses two or three routes within the requested one-to-three range; it does not generate single-route late levels. Deterministic default seed is `index * 7919 + 42`; custom seeds are supported by `createLevel`. Index is clamped to 0–99.

| Aspect | Current implementation |
|---|---|
| Animal count | `min(5 + 3 * index, 65)`: levels 1–5 have 5, 8, 11, 14, 17; level 21 onward has 65. Journey distance continues growing. |
| Species | Sheep initially; from level 4 every fourth animal (ID divisible by 4) is a cow. |
| Compact levels 1–5 | Canonical bounds: travel axis −32 to `30 + 3 * index`, cross axis −24 to +24. At level 1 this is 62 × 48 world units; at level 5, 74 × 48. |
| Expanded levels 6–100 | Canonical travel bounds −40 to `63 + 3 * index`; half cross extent `84 + 14 * floor(index / 15)`. Level 6 is 118 × 168 before rotation/final bounds adjustment. The generator additionally expands final Z bounds to cover ±half cross extent. |
| Destination distance | Canonical destination axis `15 + 3 * index` for levels 1–5, `48 + 3 * index` thereafter; spawn is −20 early, −26 later. These are world-coordinate distances, not completion times. |
| Route count | Levels 1–5: one. Levels 6–15: one or two (zero-based odd indexes get two). Level 16 onward: two or three (indexes divisible by 3 get three). |
| Direction | First level fixed; other early levels use two opposing orientations; later levels rotate across four compass directions according to seed. |
| Water/gates/walls | Level 1 has no river; other early levels one. Later levels one until level 15, two from level 16. Gate openings begin at level 3; operable gates are closed at public level 20+ and can be opened by Pip nearby. Stone replaces selected interior/perimeter fence segments from public level 8 on a four-level cadence. |
| Destinations | Repeat pen, field, barn by index modulo 3. Target radius is a sizing input `4.7 + 0.2 * sqrt(animal count)`; shared rectangular half-extents are radius + 1.4, with a 7-unit entrance. Highlight, map, walls and full-body admission derive from the footprint. |
| Roads and bridges | Usable roads are 4.1 units early, except level 2 at 9.4, and 4.8 later; decorative shoulders are excluded. Deck width is exactly 1.25 × usable road width. Decks and straight road approaches align perpendicular to the sampled river segment. Length is river width + 1.5 (0.75 nominal bank overlap per end); sampled strip coverage is tested across deck width. Dry route turning planes remain independent of the shorter deck. Blocked animal steering routes toward the nearest local opening around solid rail ends. |

Examples: level 8 is index 7, has 26 animals and two routes, and is the first level using stone wall segments; level 17 is index 16 and is the first level eligible for conditional straggler bolts. The special wide level-2 crossing repaired a demonstrated simulated retrieval stall; preserve that regression when changing bridge rules.

Maps provide alternate trails, winding roads, real bridge/gate openings, destination staging room, continuous rivers beyond boundaries and decorative hills outside playable ground. Alternate routes are generated by level rules, not purchased or independently unlocked. See [world.js](../src/world/world.js) (`createLevel`, `canOccupy`, `terrainHeight`, `navigationTarget`, `openingSteer`) and world/journey tests. Geometry-route reachability is not proof that every human can deliver every flock.

### Progress, economy and helpers

The initial profile has zero bolts, no upgrades, no completed levels and only level 1 available. Any positive delivery at completion unlocks the next meadow (capped at level 100). Possible score is `80 + 25 * index`; earned score is `floor(possibleScore * saved / total)`. A run pays only `max(0, score - previousLifetimeBestEarnedBolts)`. Equal/worse replays pay zero; later improvement pays only the delta even after spending/reloading. For example, a best score of 32 followed by 64 adds 32 bolts. Zero deliveries neither pay nor unlock. Profile version 2 stores an authoritative `bestEarnedBolts` ledger; legacy completed levels migrate to fully earned entitlements without crediting spendable points again. Purchased tiers remain saved, but only tiers unlocked for the meadow being played apply. Invalid profile fields are sanitized; legacy boolean purchases migrate to tier 1. Browser storage failure retains the session and shows feedback. Key: `flock-foundry-v1`; do not clear or rename it for F-025. F-029 records this existing, tested rule as Done; the latest P0 missing-bolts-on-replay report was withdrawn as invalid. See [F-029 in the issue tracker](ISSUES_CLOSED.md#f-029--lifetime-best-score-improvement-pays-only-its-difference).

| Skill | Tier unlock levels | Tier costs (bolts) | Current tier effects |
|---|---|---|---|
| Turbo paws | 2 / 6 / 11 | 80 / 120 / 200 | +1.8 / +2.7 / +3.5 m/s |
| Friendly signal | 7 / 10 / 15 | 120 / 180 / 260 | +2 / +3 / +4 m range |
| Scout drone | 10 / 14 / 18 | 200 / 360 / 540 | Support strength 0.7 / 0.93 / 1.17 |
| Buddy dog | 20 / 24 / 28 | 600 / 850 / 1200 | Rear herding / smaller flock, local passages and autonomous bark / also retrieves strays |
| Happy bark | 4 / 8 / 13 | 100 / 160 / 240 | +0.25 / +0.45 / +0.65 strength |
| Flock harmony | 12 / 14 / 15 | 160 / 220 / 320 | +12% / +23% / +35% regrouping |

Drone unlock is exactly level **10**; Buddy is exactly **20** and costs more. The drone attends the largest connected herd and holds it when Pip leaves. Buddy tier 1 herds from the rear in measured flock travel direction; tier 2 stays with the smaller split flock and helps through nearby bridges and goal entrances, and barks autonomously; tier 3 returns wandering/bolting or locally settled animals to the closest flock group while retaining autonomous bark. Buddy must navigate solid ground and needs local, clear rear pressure. Helpers cannot admit unattended deliveries; Pip still participates at the destination. See [progression.js](../src/progression/progression.js), profile functions in [simulation.js](../src/simulation/simulation.js), progression/companion tests.

### Art, wildlife and weather

Current sheep/cows have articulated, instanced stop-motion leg poses. Ground uses deterministic tileable color/bump textures, with decorative grass, flowers and reeds. Foliage includes larger foreground trees, textured bark and leaf surfaces, plus seeded clusters of varied, non-colliding bushes placed away from routes, water, trees, fences, spawns and destinations. Squirrels and rabbits have merged anatomical body meshes and animated paw instances; squirrel/rabbit/bird/butterfly populations scale reproducibly with usable meadow area and remain capped. Wildlife can cross fence lines and roam within a small outside margin, while trees, water, barn walls and stone walls continue to block ground fauna. Novy accepted these original P2 wildlife/vegetation features on 15 October 2026 for Pages `cc13865`; new requests are tracked separately.

In the fixed-weather source candidate, [`weather.js`](../src/rendering/weather/weather.js) chooses a fixed seeded weather kind once per level, with no snow or timed weather transitions (F-040). Rain unlocks at public level 9, heavy rain at 16 and storms at 24; 16/24 and other-level weights are initial source tuning choices. Those three levels are guaranteed QA examples. Nature advances the shared clock only for cloud/rain animation and paired lightning events, while kind, rain, wind, severity and daylight remain fixed. `RainView` uses 96/176/256 visible downward streaks for light/heavy/storm; Visible clouds and their shadows are now disabled at Novy’s request; F-008 is Deferred. The dormant `Atmosphere` module is not used by the renderer. Storm lightning first occurs after 8–12 seconds, then at 24-second intervals; flashes peak .38 for .22 seconds, with .8–1.6-second delayed thunder. Light rain keeps wildlife active; heavy/storm severity progressively shelters species. Fixed rain starts with existing wet ground (.03/.35/.60 light/heavy/storm); heavy/storm puddles start at .40/.65 depth, then accumulation continues. Weather does not change collisions, movement speed, delivery or rewards. The mission panel labels the fixed condition. These weather changes are source-reviewed candidates pending fresh phone acceptance.

## Requested change traceability

Status: the original P0/P1 batch and F-028 remain accepted for their deployed builds. Weather F-008/F-022–F-024 has since reopened as P1 under F-040. The 11 original P2 items listed as Done were accepted by Novy; the new fixed-weather P1 candidate is **Review** pending fresh phone acceptance; F-013 and F-015 and other unimplemented work remain **Open**. Detailed evidence, dependencies and decisions are in [ISSUES.md](ISSUES.md).

| ID | Priority | Required outcome and exact constraints | Status | Current implementation candidate / remaining acceptance |
|---|---|---|---|
| F-025 | **P0, first** | Canonical public game at **https://novydhillon.github.io/Flock/dev2/**; deploy `dev2/` on `gh-pages`, preserve unrelated files and saved profiles; explicitly migrate old URL. | Done: verified canonical migration at Pages `baca95c7ba618d736730194b433254bf5058dd66`; legacy redirect preserves query/fragment. P1 development release verified at Pages `9346f26`. |
| F-001 | P1 | Continuous textured path corners without black triangles, gaps, spikes or flicker; check reported levels 4/8. | Done: user signed off 14 October 2026. `surfaces.js` unions stroke pieces into disjoint upward triangles with world UVs. |
| F-002 | P1 | Bark above grass/path/ground and bridge decks, normally occluded by fences/rails. | Done: user signed off 14 October 2026. `barkSurface` splits at deck/plank edges, lifts above each surface, retains depth testing and bounded pause-aware lifetime. |
| F-003 | P2 | Detailed recognizable squirrel; coordinated scurry/bound/alert motion, stable idle/blocked heading, no spinning. | Done: accepted 15 October 2026 at approximately 10:56 America/Vancouver for Pages `cc13865`, source `b1fdac3`. | Part-based squirrel model, locomotion/alert gait and retained heading are in `wildlife-models.js`, `wildlife.js` and `nature.js`; rendered motion/recognizability still need blind and device review. |
| F-004 | P2 | Subtle animated running-water texture following local river direction, seamless banks/bends, pause-safe. | Done: accepted 15 October 2026 at approximately 10:56 America/Vancouver for Pages `cc13865`, source `b1fdac3`. | `WaterEffects` clones river geometry and assigns local arc-length UVs from the sampled centerline, so procedural flow follows each bend rather than a whole-curve compass heading; each flow map repeats 1×1 and freezes at zero dt. |
| F-005 | P1 | Crossings perpendicular to local river tangent; bridge width **1.25 × crossing path width**; minimal safe dry-ground extension. | Done: Novy accepted the deployed bridge follow-up on 14 October 2026 (Vancouver), Pages `8a76de36bbb61ba824bc9371f85971667f786c35`. |
| F-006 | P2 | Gates requiring player opening at **level 20+**; visible/collidable state and single-thumb interaction. Levels 1–19 retain accessible openings. | Done: accepted 15 October 2026 at approximately 10:56 America/Vancouver for Pages `cc13865`, source `b1fdac3`. | `gates.js`, `gate-view.js`, `world.js`, `main.js` and renderer add operable panels from public level 20, a contextual Open gate action within 3.2 units with a clear approach, shared live collision/map state, and a sliding leaf. There is no close action. Review touch reachability and rendering. |
| F-007 | P2 | Stone walls replace fences on selected levels with consistent collision and usable entrances. | Done: accepted 15 October 2026 at approximately 10:56 America/Vancouver for Pages `cc13865`, source `b1fdac3`. | `world.js` assigns stone to selected segments from public level 8; `gate-view.js` renders masonry and `world.js` gives it a .30-unit collision radius (wood is .18). Openings remain the generated passages. |
| F-008 | P1 | Clouds temporarily removed, including their shadows, at user request on 15 October 2026. | **Deferred** | No runtime `Atmosphere` instance; dormant module/tests retained for future work. Rain, weather lighting and storm effects remain active. |
| F-009 | P1 | First valid arrival starts **30–60 s** countdown by complexity; finish at zero or all delivered; partial score shown as **score / possible score**. | Done: user signed off 14 October 2026. first-arrival countdown, proportional floor score, positive partial unlock and best-improvement ledger implemented. |
| F-010 | P1 | Highlight, delivery region, minimap and rotated pen/field/barn enclosure share the same shape. | Done: user signed off 14 October 2026. shared rotated footprint drives enclosure, highlight, minimap and full-body admission. |
| F-011 | P2 | Pip tail light normally blue, flashes red on bark then restores reliably. | Done: accepted 15 October 2026 at approximately 10:56 America/Vancouver for Pages `cc13865`, source `b1fdac3`. | `tail-light.js` colors Pip's dedicated light blue at rest and red during the bounded bark effect; restore behavior is covered by source tests. |
| F-012 | P2 | From **level 8**, up to **15%** eligible animals have **33%** chance to wander away while not actively herded. From **level 17**, up to **10%** chance to bolt for **1–3 s**. | Done: accepted 15 October 2026 at approximately 10:56 America/Vancouver for Pages `cc13865`, source `b1fdac3`. | `wandering.js` selects `floor(15% × flock)` by seeded rank and evaluates one 33% opportunity every five simulation seconds; bolts use a conditional 10% roll from public level 17 for 1–3 seconds. Saved and actively herded animals are excluded; confirm the chosen integer rounding and player-facing pacing. |
| F-013 | P2 | Investigate level-5 pacing with humans, retrieval/chokepoint evidence and unchanged ordinary-input regressions. | **Closed for now** | Simulated level-5 time spike known; no confirmed human difficulty verdict. World/journey balance. |
| F-014 | P1 | Real-phone controls, portrait readability, gestures, modals, sound and restart verified with device/revision evidence. | Done: user confirmed real-phone QA on 14 October 2026; device/browser details not supplied. |
| F-015 | P3 | Measure mobile GPU and repeated transition stability on normal, large/split herds and weather scenes. | **Open** | Submission/resource checks exist; phone frame times unmeasured. Set device targets before verdict. |
| F-016 | P1 | Any dog/flock animal under cover fades the entire roof and full camera-facing wall side(s) to 30% transparency (opacity 0.70); restore when empty; retain collision. | Done: Novy accepted the deployed barn follow-up on 14 October 2026 (Vancouver), Pages `8a76de36bbb61ba824bc9371f85971667f786c35`. |
| F-017 | P2 | Add detailed hopping rabbits; random rabbit/squirrel populations scale with usable level area. | Done: accepted 15 October 2026 at approximately 10:56 America/Vancouver for Pages `cc13865`, source `b1fdac3`. | `wildlife.js`, `wildlife-models.js` and `nature.js` add seeded, area-scaled populations capped at 8 rabbits/7 squirrels (also capped birds/butterflies); spawn search is bounded and unsafe slots stay hidden. Visual quality and area-density balance remain open. |
| F-018 | P1 | Dev-only QA menu: level **0–100**, add/remove bolts, pause and reposition individual animals using touch/mouse. Available in deployed dev build; absent in release. | Done: user signed off 14 October 2026. isolated dev-only menu; 0 = tutorial shortcut, 1–100 = public campaign. Paused coordinate edits, bounded override, currency, reset and JSON export; production exclusion tested. Animal selection and coordinate positioning are temporarily hidden in the QA panel. |
| F-019 | P2 | Organic varied bushes without blocked routes/spawns or hidden critical play areas. | Done: accepted 15 October 2026 at approximately 10:56 America/Vancouver for Pages `cc13865`, source `b1fdac3`. | `vegetation.js` generates deterministic, non-colliding clusters (area target 3–24, 3–5 varied bushes each) away from routes, water, obstacles, fences, spawn and target; renderer adds them. |
| F-020 | P2 | Visibly larger trees while maintaining proportion, actor visibility and route clearance. | Done: accepted 15 October 2026 at approximately 10:56 America/Vancouver for Pages `cc13865`, source `b1fdac3`. | `models.js` supplies detailed tree variants; renderer scales obstacle trees to 1.45× their collision radius. This is an implementation choice, not a confirmed visual size target; review visibility, proportions and performance. |
| F-021 | P2 | Richer tree/bush foliage and bark detail/textures, cheerful organic appearance with mobile budget. | Done: accepted 15 October 2026 at approximately 10:56 America/Vancouver for Pages `cc13865`, source `b1fdac3`. | `models.js` adds procedural bark/foliage textures, sculpted leaf clusters and three bush variants, rendered via cached geometry/materials. |
| F-022 | P1 | Light rain/wind retain wildlife; heavy rain shelters smaller species; fixed storm levels contain no ambient wildlife. | **Done**, user accepted 15 October 2026 at 16:34 Vancouver. | Fixed light/heavy/storm severity is .28/.60/.88; existing thresholds retain light-weather fauna and shelter smaller species in heavy rain; storm population is zero. |
| F-023 | P1 | Fixed per-level atmosphere, clouds and lighting; lightning flashes paired with thunder where applicable. Historical dynamic-ramp criteria are superseded by F-040. | **Done**, user accepted 15 October 2026 at 16:34 Vancouver. | No weather ramps remain. Fixed storm levels pair deterministic bounded flashes and thunder; cloud/rain motion and lightning animate without changing weather type. |
| F-024 | P1 | Fixed-type rain accumulates wetness; heavier rain forms puddles/splashes and rivers respond coherently. | **Done**, user accepted 15 October 2026 at 16:34 Vancouver. | All rainy levels seed no puddles or 1-3 small puddles, then grow area/opacity over estimated level duration; moving actors splash the actual growing footprint. Pause/restart restore the correct level baseline. |
| F-028 | P2 | Delivered animals roam gently inside the rotated enclosure after arrival, including during results; full-body confinement, pause safety and immutable delivery results. | Done: user accepted deployed Pages `639a9b45608fa0ad6aaa8189dd91dd7ba24b082d` on 15 October 2026 at 00:28 America/Vancouver; F-012 escaping behavior still excludes delivered animals. |
| F-026 | P3 | Pause-menu Quit returns to the landing page while preserving saved progress. | Open; distinct from Reset game. In-progress-meadow resume policy unresolved. |
| F-027 | P2 | Wildlife may cross fences and leave/reenter the game area. | Done: accepted 15 October 2026 at approximately 10:56 America/Vancouver for Pages `cc13865`, source `b1fdac3`. | `wildlife.js` uses a fence-permeable occupancy view and permits ambient fauna up to .45 units outside the bounds; water, trees, barn walls and stone walls remain solid. Gameplay actors (dogs and livestock) remain behind fences, stone walls, closed gates and map limits. |
| F-030 | P3 | Lighter, more contrasting water waves. | Open | New request; F-004 acceptance does not include this enhancement. |
| F-031 | P2 | Gates on some, not all, levels 20+; some gate levels have an ungated alternative. | Review | New request; retain accepted F-006 gate interaction. |
| F-032 | P3 | Open/close buttons on both sides of each gate; closed red/open green; dog touch activates. | Review | New request; coordinate with F-031 and F-006. |
| F-033 | P2 | Photo-referenced claymation English dry-stone walls: irregular weathered hand-laid stones, no mortar, uneven coping, restrained moss/lichen staining. | Done: Novy signed off 16 October 2026 at 14:00 America/Vancouver, Pages `29f48f3`, source `1941302`. | Three shared sculpted shapes, matte warm-grey per-instance color, tapered courses; physical strip/openings unchanged. User acceptance recorded; no independent phone FPS measurement. F-007 remains Done. |
| F-034 | P3 | Seeded 15% stone-wall chance per level, replacing fixed four-level sequence. | Review | New generation request; depends on F-033. |
| F-035 | P2 | Baseline bolts 3-5s; public40-69 4-6s,70+5-10s. | **Done** | Seeded durations, pause/restart and interruption checks implemented. |
| F-036 | P3 | Unattended flock spreads across field. | Open | New behavior, separate from straggler behavior F-012 and saved roaming F-028. |
| F-037 | P2 | Per-level cap floor(20% of current undelivered animals), no cross-level memory. | **Done** | Seeded ranking refreshes after delivery; saved/herded animals excluded from excursions. |
| F-038 | P2 | Progressively larger multi-directional, less-linear levels over fields/rivers/tree clusters; body clearance, no stuck animals, later difficulty accounts for helpers. | Review | Preserve F-005 and accepted F-006 navigation. |
| F-039 | P2 | Independent 5-8s checks; 33% early,20% at41-70,25% at71+ wander odds; conditional bolt10% early,20% at41+. | **Done** | New user clarification supersedes former30%/50% ambiguity. See current revision table. |
| F-040 | P1 | Remove all snow; select a fixed weather type once per level. Public level 9 starts light rain; later levels may become heavier. Public levels 16 and 24 are guaranteed heavy-rain/storm QA fixtures. Their use as permanent unlock thresholds and the seeded selection weights remain provisional tuning choices. | **Done**, user accepted 15 October 2026 at 16:34 Vancouver. | Implemented fixed kinds, no snow, public 9/16/24 QA anchors and seeded other-level selection. Later unlock numbers and weights remain tunable source choices; the current weather build was accepted on 15 October 2026 at 16:34 Vancouver. |
| F-041 | P2 | Wanderers/bolters settle locally until actively herded. | **Done** | Cohesion/alignment suppressed; calm roaming within3m, collision/player/helper/delivery regressions implemented. |
| F-054 | P2 | Replace the segmented-looking trunk/forks seen in phone references IMG8395 and IMG8396 with a true single contiguous, smooth trunk-and-branch surface; preserve the organic tree direction, size rules and varied crown. | **Review**; implementation, deployment and new visual sign-off pending on `pip_update` / `dev2`. The user selected `gpt-6-astra` at high effort for implementation and final mesh/visual review. | One connected smooth surface must pass through welded forks: no detached rings, chunk steps, seams, caps or visibly separate branch pieces. Preserve the bent trunk, curved limbs, Leonardo fork exponent 2, seeded yaw variation, multi-cluster overlapping foliage, and linearly interpolated 30%/10% trunk-thickness reductions. The first fork is around trunk mid-height; subsequent forks are staggered upward. Prior reviews are source-only and did not establish phone pixels. |

### Decisions still open

Resolve only the choices needed for an implementation; independent repairs can proceed. Record actual approvals in ISSUES.md. The following are **not approved defaults**:

- F-006/F-007 are accepted. Gate closing is not implemented or currently requested; new gate distribution, dog-touch controls and dry-stone art/probability are separate queued changes F-031–F-034.
- F-008 is Deferred at user request; F-022–F-024/F-040 remain P1 candidates in Review. Snow must be removed and weather types fixed per level; F-023 dynamic-ramp criteria are historical only. Public level 9 starts light rain. Public levels 16/24 are guaranteed QA fixtures for heavy rain/storm. Permanent unlock thresholds and other-level weather weights remain source tuning choices rather than explicit user-provided probabilities.
- F-011: whether Buddy shares Pip's tail convention on a real Buddy bark event.
- F-012: source currently chooses floor rounding, a seeded five-second opportunity cadence, 4–7 units of wander distance, and bolts as a conditional roll; test outcomes and human pacing remain open. A 33% chance is **not** permission to roll every frame. Small flocks can have a zero-sized eligible cohort under floor rounding.
- F-017/F-019/F-020: wildlife area/count ranges, caps, absence/spawn rules; bush collision policy; tree scale/range.
- F-022–F-024: while fixed weather is implemented, species thresholds, lightning frequency/intensity, wetness/drying rates, puddle placement, river response and actor splash rules still need acceptance. No weather movement penalty is approved.

```mermaid
flowchart TD
    W["Shared weather state: F-023"] --> C["Clouds and lighting: F-008/F-023"]
    W --> A["Wildlife shelter: F-022"]
    W --> R["Wetness and puddles: F-024"]
    W --> S["Lightning and thunder: F-023"]
    P["Population: F-017"] --> A
    F["Directional river flow: F-004"] --> R
```

This describes the fixed-weather source candidate. The prior published dynamic/snow behavior is superseded; release evidence is tracked separately in QUALITY.md.

## Implemented P1 decisions and deployment boundary

User-approved on 14 October 2026: positive partial delivery unlocks the next meadow; proportional earned score uses `floor(reward * saved / total)`; lifetime best improvement pays only the delta; QA 0 is a tutorial shortcut and public levels remain 1–100. Implemented recovery duration is `clamp(30 + ceil(max(0,total-5)/5) + 4*(routes-1) + 2*floor(spawnToGoalDistance/40), 30, 60)` seconds of simulation time. This formula is a source balance choice to review, not measured human pacing.

**F-025 is Done.** Canonical URL: **https://novydhillon.github.io/Flock/dev2/**. Pages commit `baca95c7ba618d736730194b433254bf5058dd66` deployed the preceding game at `dev2/`, with a query/fragment-preserving legacy redirect, matching hashes for all 15 game files and redirect, and unchanged 17 unrelated blobs. Existing local-storage key remains `flock-foundry-v1`; real browser continuity is still a device check.

The helper validates the build's relative asset graph and stages canonical output without committing/pushing. Normal `build` excludes QA; `build:dev` explicitly includes it. Source completion, bundle checks, Pages commit, native publication and live verification are separate milestones. The P1 development build from source `7a8519d37a8f447652f0449e16a050fc76a6d3e0` is now live at Pages `9346f26c5a145698b34e2c4504236c494023817d`; 17 game files plus redirect match expected hashes, and 18 outside-`dev2/` blobs remain unchanged. See [runbook](validation/P0-P1.md).

## Verification and handoff contract

For each implemented request, record requirement ID, source commit, level/seed, expected/observed outcome, relevant commands/results and remaining limitations in ISSUES.md. Run meaningful regression checks and production build. Retain the solved companion hold/no-autonomous-delivery, level-10/20 unlock, level-2 bridge retrieval, profile/restart and audio pause/scheduling cases.

`npm test` covers source simulation/profile/controller behavior, real Three.js geometry/matrices behind a substituted GPU interface, resource disposal and synthetic audio lifecycles. `npm run build` checks production packaging. Existing historical evidence reports **93 passing tests**, route sweeps, bounded legitimate-input flock deliveries and fresh blind reviews at **9.1/10 technical / 8.6/10 gameplay**. These are bounded historical findings from QUALITY.md, not a new assessment of this document or the pending requests.

Headless checks cannot verify rendered pixels/flicker, motion quality, real Safari gestures, portrait touch ergonomics, perceived sound balance or phone GPU frame time. Screenshots establish visible artifacts; they do not establish temporal flicker/spinning or a root cause. Real-device records must identify device/browser and source/deployment revision, with scenario evidence. Preserve F-013/F-015 as Open. F-014 was accepted by the user on 14 October 2026; separate visual issues retain their own acceptance criteria. Do not convert historical critic scores into a verified overall game score.

Next: obtain rendered/device acceptance for the source-reviewed P2 candidates; preserve F-013/F-015 as Open until human pacing and phone performance evidence exists. Publish/verify any accepted batch separately. This requirements snapshot records implementation candidates and source-level evidence only; it adds no gameplay changes or new browser/device validation.

## P1 acceptance

Novy signed off all remaining P1 review items (F-001, F-002, F-009, F-010 and F-018) on 14 October 2026 at 21:10 America/Vancouver, following F-005/F-016 acceptance at 21:08. All P0 and P1 issues are Done. Acceptance applies to the deployed development build at Pages `8a76de36bbb61ba824bc9371f85971667f786c35`, including the approved temporarily hidden animal-position controls. This is user acceptance; it does not expand the measured scope of source tests or close P2/P3 work.

P2 source-reviewed candidate publication: runtime source `b1fdac3`, Pages `cc13865`, live at `/Flock/dev2/`; CI/Pages succeeded and live hashes match. Requirements remain Review pending user acceptance, with F-013 Open. See [verified evidence](QUALITY.md#verified-p2-development-publication--15-october-2026).

Fixed-weather Review candidate is published at `/Flock/dev2/`: runtime source `878efee`, Pages `27b1bf5`; CI/Pages and live hashes are verified. QA public levels 9/16/24 provide fixed light/heavy/storm tests. Earlier 11 P2 approvals remain Done; F-030–F-039 remain Open. See [verified evidence](QUALITY.md#verified-fixed-weather-publication--15-october-2026).

Current cloud policy: F-008 is Deferred following the 11:22 Vancouver request on 15 October 2026. Cloud puffs and cloud shadows are absent; no removal of rain, storm lighting/thunder or wet-ground effects is requested. This supersedes earlier cloud-visibility requirements until further cloud work is requested.

F-041 was added on 15 October 2026 at 11:23 Vancouver: unattended wanderers/bolters should remain near their new location instead of returning through normal flock cohesion. This is a queued P2 behavior change, not part of cloud removal.

## Queued requests migrated from GitHub Issues - 15 October 2026

The authoritative tracker is [ISSUES.md](ISSUES.md), not GitHub Issues. These requests remain Open; this migration implements no game changes.

- F-042 (P3): investigate and fix apparently missing back legs on small wild animals, both idle and moving.
- F-043 (P3): make the bark sound recognizably like a barking dog.
- F-044 (P3): randomized occasional individual sheep bleats and cow moos that together sound like a flock/herd. Wandering calls are more frequent at baseline volume; herding calls are less frequent and 25% louder. Bolting immediately triggers a call, then uses herding frequency and volume.
- F-045 (P4): add raindrop impacts/splashes to rivers, streams and other water surfaces during heavy rain or stronger, including thunderstorms.

P4 is lower-priority optional polish. Full acceptance criteria and original issue links are retained in the tracker.

## Flock wandering and bolting revision - 15 October 2026

F-035/F-037/F-039/F-041 are implemented and in **Review** pending new gameplay acceptance. Earlier weather sign-offs remain Done. Each level/restart owns fresh animal schedules and a seeded cohort capped at floor(20% of current undelivered animals). Saved animals are excluded and retain confined goal roaming. Individual opportunity intervals are seeded random 5-8 simulation seconds, not synchronized five-second or per-frame rolls; zero-time calls freeze state and gaps cannot replay a backlog.

| Public levels | Wander chance per eligible check | Conditional bolt chance | Bolt duration |
|---|---|---|---|
| 1-7 | None | None | None |
| 8-16 | 33% | None | None |
| 17-39 | 33% | 10% | 3-5 seconds |
| 40 | 33% | 10% | 4-6 seconds |
| 41-69 | 20% | 20% | 4-6 seconds |
| 70 | 20% | 20% | 5-10 seconds |
| 71-100 | 25% | 20% | 5-10 seconds |

The user clarification replaces the earlier 30%/50% late-level odds. Earlier levels retain their accepted 33% opportunity odds; the 20% cohort cap remains per-level at all levels. Duration changes are step bands at 40 and 70. An active wander lasts up to 2.5 seconds or reaching its short target; bolt targets are farther than possible travel during the rolled duration. Active clear Pip pressure or helper herding interrupts either. If delivery reduces cohort eligibility, an excluded active excursion ends locally to preserve the cap.

During an excursion and after local settling, ordinary cohesion/alignment do not pull the animal back. At excursion end, the reached position becomes its home; it calmly roams within 3m, with actual body collision. Settled animals do not repeatedly escape until active herding clears their home. Companion hold remains authoritative; active helper assist restores normal herding. Delivery clears transient excursion/home/scheduling fields before goal roaming.

Regression checks cover seeded odds/boundaries, random schedules/frame-rate independence, changing undelivered counts, local settling under nearby herd attraction, collisions, player/helper interruption, pause, restart and goal confinement. The unchanged full-flock journey controller remains the delivery regression. These are source/headless checks, not measured player pacing. Earlier fixed-five-second/15%/1-3 second descriptions below are historical and superseded.

## QA flock behavior debug - 15 October 2026, 17:37 Vancouver

Open QA and enable the single **Flock debug** checkbox, then resume test play. A numeric countdown with tenths appears immediately above Woof at bottom right: seconds until the soonest check among eligible undelivered animals that are not already wandering/bolting or locally settled. It shows a dash when there is no eligible pending check (including early levels or before schedules initialize). Checks that occur under player/helper pressure can still be suppressed normally.

Chosen wanderers have a clear yellow tint; chosen bolters a clear red tint. Each tint remains until that animal's next scheduled check, including after settling or active herding; delivered animals are untinted. Selection history lives only in the QA renderer, leaving simulation state untouched. The toggle is off by default and survives level jumps for the current page; reloading resets it to off; it is not saved to normal progress. Menu/pause/results hide the countdown, and paused simulation leaves scheduled time frozen. Disabling debug clears all instance tint slots, including currently culled slots; replacing a level rebuilds instance state. No simulation/scheduling/profile state is modified. This feature is included only in the QA development build; release artifacts exclude its toggle, countdown, CSS and code.

## QA workshop level gates - 15 October 2026

In an isolated QA session, workshop unlocks and purchases use the public level currently being tested, including after backward jumps. Each next tier still requires its normal bolt cost and unlock level. Owned upgrades and test bolts carry between jumps; higher tiers stay inactive below their normal activation level. QA purchases never save to the normal campaign. Normal play continues to use earned campaign progress for purchases.


## Buddy dog revision - 15 October 2026

F-046 implements the requested tiered behavior: rear herding along actual group movement at tier 1, smaller-group support from tier 2, and retrieval to the closest flock group plus autonomous barking from tier 3. Existing purchase/activation levels 20/24/28 and prices 600/850/1200 are unchanged. This supersedes earlier blanket descriptions that all companions hold the largest flock and never retrieve. Drone behavior remains as before. No goal steering or unattended scoring is added. Source implementation is **Review** pending user gameplay acceptance; see [behavior and tuning](systems/GAMEPLAY.md#buddy-dog-tiers-15-october-2026).

User clarification (15 October 2026, 18:53 Vancouver): a bolter may get away and gain distance; Buddy should pursue and catch up by running. Retrieval does not require immediate interception or prevent the initial escape. No teleport, recall, artificial bolter slowdown or guarantee of catching every bolt before expiry is intended.


## Queued second Buddy progression - F-047 (P4)

After meadow 40, offer a second Buddy dog with independently saved leveling. Price its purchase and upgrades for later-game bolt earnings and make its maximum tier attainable by meadow 70. Exact costs remain to be tuned. This is queued only; see [F-047 in the tracker](ISSUES.md#f-047---second-buddy-dog-with-independent-progression-p4).


## Buddy follow-up requirements - 15 October 2026, 19:11 Vancouver

F-046 remains Review for repaired behavior: Buddy must navigate around trees, turn gradually without rapid opposite-facing flicker inside a flock, and guide nearby sheep through bridges and goal entrances from **Buddy tier 2**. Independent flocks and isolated individuals must not automatically attract back together. Cohesion may stabilize a connected flock but must not reunite separated groups. Existing tier-3 retrieval, ground collisions, active-player delivery, purchase gates and costs remain in force. The second Buddy (F-047) is still queued and is not implemented here. Headless regression evidence is recorded separately from user play acceptance.


## Forward-flow and bridge-completion request - 15 October 2026, 22:33-22:39 Vancouver

Leading animals should keep moving with their flock instead of returning to its centre, with back/side animals near the dogs carrying pushing pressure forward. Interpret the user's "load the flock cohesion" as lowering cohesion: use a 30% reduction from the previous baseline while retaining proportional upgrade effects. Separate groups remain independent. Direct player steering, physical collision and attended scoring remain authoritative.

Animals that start walking on a bridge should proceed to its opposite bank; this applies to sheep and cows at every meadow level and requires no Buddy purchase. Keep body-clear travel and pause/reset semantics. Buddy's own autonomous bark moves from tier 3 to **tier 2**, with unchanged price/unlock progression, effects and cooldown. Individual stray retrieval remains tier 3. These changes remain Review for user gameplay acceptance.

## Buddy low-speed movement fix - F-048 (P2)

Fix Buddy dog stuttering when moving slowly. Low-speed movement, stopping and resuming should be smooth while preserving herding behavior and collision handling. Implemented on `buddy_update` with regression coverage; source review and development publication are recorded separately, and user gameplay acceptance remains pending. See [F-048 in the tracker](ISSUES_CLOSED.md#f-048---buddy-stutters-when-moving-slowly-p2).


## Queued QA menu focus fix - F-049 (P4)

Open the QA menu without automatically focusing, selecting or expanding the level dropdown. Keep the list collapsed until the player deliberately activates it. Initial focus should go to the menu container or a suitable non-dropdown control. Preserve the current level value. Open, queued only. See [F-049 in the tracker](ISSUES.md#f-049---keep-the-qa-level-dropdown-unfocused-on-menu-opening-p4).


## Queued bark upgrade tiers - F-050 (P2)

Bark level 2 increases bark strength by 33%, and the workshop displays that percentage. Bark level 3 allows two barks before the cooldown. Open, queued only. See [F-050 in the tracker](ISSUES_CLOSED.md#f-050---bark-strength-and-two-bark-upgrade-tiers-p1).

### F-051 - Compact gameplay HUD

Keep the mission/score card and minimap side by side, including portrait screens. After the last introductory tip, wait its full 14-second cycle then hide it and expose a question-mark toggle immediately after pause. Dismissal also exposes the toggle; each meadow resets tips. Reopened tips are manually controlled. Use a circular Woof control with title, symbol and double-tap text inside. Replace the destination label/distance with a goal-facing triangle outside Pip’s selection ring.


F-051 evidence: implementation commit `1e000ce` on `flock_3D_chatgpt-work`; controller/markup/styles are in `src/app/main.js`, `index.html`, `src/ui/style.css`; the goal triangle is in `src/rendering/render.js`. `tests/ui.test.js` exercises tip expiry, reopening, hiding and meadow reset. `npm test` passes 275 tests; `npm run build` plus the release mode check passes with zero QA assets, and `npm run build:dev` plus the development mode check passes with two QA assets. Generated documentation checks pass. These are source/DOM/build checks; there is no dedicated pointer render regression or native phone evidence for halo placement or portrait usability.


F-051 follow-up: every tutorial tip must remain visible for its full display interval. Early animal delivery must not skip tip 02 or shorten its interval. The automatic sequence advances at most once per frame; reopening/dismissing help and final-tip expiry retain their existing behavior. Source regression includes delivery before the second tip.


F-051 reopened-help refinement: pressing ? to unhide help resets the applicable tip list to 01 and starts a repeating 14-second cycle. After the final tip it returns to 01 until toggled/dismissed; pause freezes this timer. The initial automatic sequence still finishes and hides, exposing ?. New meadows reset help state.


### F-052 - QA gear launcher

The development-only QA launcher uses a gear icon centered at the bottom of the screen, with at least a 44px touch target and bottom safe-area clearance. Its accessible name identifies QA and an active test session. Release builds continue excluding QA.


### F-053 - Pip reference model and hover rings

**Accepted:** Novy signed off the current Pip presentation, including the floating-motion follow-up, on 17 October 2026 at 20:56 America/Creston. F-053 is Done for dev2 runtime `f0cb0c2` / Pages `c4e275b`; earlier pending acceptance wording is historical.

On branch `pip_update`, replace player Pip with the reference-inspired silver dog: angular body, expressive eyes, plate ears, black nose, blue tail light and four leg pods. No blue thruster flames. Each pod has three blue rings descending and fading in a repeating cycle. The top ring stays attached to Pip; the bottom ring trails his movement and the middle ring lies between. Preserve gameplay collision, control, bark and goal pointer behavior; Buddy retains its existing appearance.


### F-053 follow-up - Smaller Pip and grounded thruster glow

Movement requirements: gentle sinusoidal hover during idle and travel; head anticipates turn direction; body banks into turns according to tightness with a 20-degree cap. Pitch backward under forward acceleration and forward under braking, with each direction capped at 10 degrees and scaled to acceleration/deceleration. At constant speed for roughly two seconds, or after stopping, settle level. Keep simulation, collision and Buddy unchanged; animate the visual rig independently of ground halo/pointer and keep pod rings/glow aligned. Pause must freeze motion, heading wrap must not create spikes, and restart/level jump/teleport must not retain stale inertia. Use the existing worktree, test/documentation, blind-review and dev2 release workflow.

17 October tuning: reduce the current 0.85 glow strength by another 30%, to 0.595. Keep diffuse radius, color, falloff, ground opacity and Pip unchanged. No blind review is required for this adjustment.

Latest glow tuning: interpret 50% more transparent as halving the illumination contribution, leaving ground opacity unchanged. Make the footprint more diffuse with a wider radius and smooth feathering; keep illumination bound to receiving surfaces.

Latest size request supersedes the unfinished 33% reduction: reduce Pip's current published 1.35 linear scale by 25%, to 1.0125. Include pods and rings, but preserve the selection halo and goal pointer's world-space size. Retain the pending lighter silver finish. Add four soft blue ground glows, one directly below each pod, following terrain/bridge height and heading without following body bob or trailing rings. The 19:16 clarification requires the glow to color the ground surface itself, without hovering transparent sheets. Preserve collision, herding and Buddy. Use an isolated worktree; visual acceptance remains pending.

### F-054 - Oak-like handmade tree appearance

Update tree visuals to use continuously tapered, slightly bent warm-brown clay trunks and longer branches that curve at staggered heights. Replace the flat stump-cap / thin central-stem silhouette: the trunk continues and tapers through each fork. Use Leonardo branching exponent 2 at forks, so parent radius² equals the sum of child radii², counting the continuing trunk as a child ([PLOS ONE reference](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0093535)). Give every tree seeded rotation variation. Use varied overlapping foliage and several clusters around the center rather than one large ball; larger trees carry more foliage. Reduce trunk thickness by 30% at the smallest supported rendered tree size and 10% at the largest supported rendered tree size, with linear interpolation between those endpoints. Vary crown mesh sizes by radial distance from the trunk centerline, larger near the axis and smaller farther away. Retain the small pressed oval leaf texture and handmade trunk details such as exposed roots, grooves and knots. Preserve tree placement, collision footprints, route clearance and actor visibility. Assess texture/shadow cost and mobile performance as applicable. The reduction percentages and linear interpolation are user requirements. Implementation uses the full renderer scale range 1.015–3.1, including background trees, as the endpoints; gameplay tree colliders remain 0.7–1.4. Other numeric dimensions are implementation choices. The earlier `bf5bb48` publication is historical first-pass evidence; the follow-up remains Review until its `dev2/` visual sign-off.


## F-064 cow art — 18 October 2026

On `art_update_cow` from main, replace the cow appearance with a rounded clay Holstein following IMG_8387: irregular black/cream coat, expressive eyes, broad pink muzzle with nostrils, dark ears, small curved ivory horns, cloven hooves and tail. Use 1.5× sheep linear body size; preserve sheep and existing instanced gait/rendering contracts. Publish only to `/Flock/dev/`; user visual acceptance is a separate Review milestone.

## UI refinement — 17 October 2026

User approval covers F-055–F-060 on `UI_refinement`, using IMG_8398/IMG_8399 as visual references. Hide branding/music/wallet during gameplay, put sound and wallet/workshop access in Pause, compact the mission panel while enlarging delivery/score values, omit the first-arrival explanation and show a prominent timer only after it starts. Simplify weather into an accessible icon; keep a compact adjacent minimap without its caption; shorten finite/manual tips; simplify joystick/bark decoration while showing cooldown progress; briefly introduce and fade a smaller destination sign. Preserve economy/saved progress, input, active-time/pause/reset behavior, goal markings and development-only QA. The QA gear is excluded from this redesign. Follow root AGENTS.md for parallel implementation, model selection and blind review; retain Review statuses until explicit user acceptance. See the tracker for per-item criteria and validation/publication evidence.

Traceability: F-055 gameplay chrome/settings; F-056 status/countdown; F-057 minimap/tips; F-058 controls/cooldown; F-059 destination introduction; F-060 standing development rules.

18 October tip clarification: retain a visible numbered badge (01, 02, 03) beside each concise tip, matching the supplied reference. Keep existing automatic/manual sequencing and dismissal unchanged. Publish this branch to `/Flock/dev/`, not dev2.

18 October 2026 F-056/F-057 follow-up: increase minimap contrast and displayed size, and make level information more compact. Keep score/countdown readable, preserve map content and inputs, and retain separate source review, dev2 publication and user sign-off.


## F-064 cow proportions and herd size variation — 18 October 2026

Requested follow-up on `art_update_cow`: lengthen the cow torso 25% along its forward/back axis, moving attached anatomy to suit. Then assign each cow one of four uniform sizes: 100%, 108⅓%, 116⅔%, 125% of that revised base cow. These are linear scale factors, not volume percentages. Assign using a separate seeded random stream at herd creation; preserve layout, sheep and stable sizes during animation/pause/restart. Each choice has equal probability; small herds need not contain all four. Share the same baked mesh/materials, scaling both body and articulated hip transforms per instance and conservative culling bounds. Physical clearance/separation, bridge traversal, delivery and QA placement must honor the selected cow size. Status: In progress; final appearance sign-off remains Review.

Approach: adjust the procedural cow anatomy and scale existing instanced poses; avoid four duplicate geometry sets. Geometry/rendering and generation/physical sizing use disjoint agent ownership. Follow established independent source review and full build/check process before dev publication.


## F-064 varied cow coats and horn placement — 18 October 2026

On `art_update_cow`, vary the black/cream patch layout between herd cows while retaining the organic Holstein clay appearance. Patterns must remain stable for each animal across animation, camera culling, pause and level restart, and vary independently from the four existing body sizes. Move both horns slightly toward the front of the head (+0.05 local forward Z); preserve body proportions, size range, sheep and physical gameplay. Keep geometry/material resource use bounded and avoid duplicating every cow body/limb batch just for coat variation. Source implementation and fresh blind review precede development publication; user rendered acceptance remains Review.


## F-064 production acceptance — 18 October 2026

Novy approved the current cow update at 17:30 America/Creston and authorized merging `art_update_cow` into main and production-root deployment. F-064 is Done by user acceptance, superseding prior Review/hold wording for this cow work. Accepted dev runtime `b3fb4f5` / Pages `90ee1f5`; current source docs `e05bf79`. Production source must preserve accepted UI/Buddy behavior and exclude QA. Runtime identity and publication verification follow separately; user acceptance adds no independent device FPS measurement.


## Herd pivot presentation (F-065)

Branch `herd_turning_visual`, owner Codex. Review: cap visible turning at 180°/s for sheep and 120°/s for cows, following the shortest angular path. Keep walking legs active during stationary turns and freeze presentation on pause. Initialize facing from the level; retain simulation-owned movement, collisions and heading targets. User visual sign-off and development publication pending.


## Planned bird behavior expansion — 18 October 2026

Requested; not implemented. See [bird feature plan and acceptance criteria](ISSUES.md#bird-behavior-feature-plan--18-october-2026-americacreston), F-BIRD-001–014 (P2, Open).

- Expand existing birds to fly, land on the ground and peck, perch in trees and chirp, and perch on fences/other supported structures to chirp or sit quietly.
- Ground birds fly away from nearby Pip/Buddy and quickly approaching livestock. Grazing or slowly moving livestock alone do not startle them; tune proximity, closing-speed thresholds and relanding hysteresis during implementation.
- Each level has a 10% chance of one nest in one eligible tree, interpreted as a single per-level roll, with zero nests when no eligible tree exists. Use separate seeded randomness and stable restart placement. Nests are decorative for this scope.
- Preserve current bird population caps initially, existing weather sheltering and storm exclusion, gameplay behavior and progress. Pause/resume, cleanup, animation, audio, safe landing anchors and mobile performance require validation before acceptance.

- Additional requested scope: small foraging groups of two or three with staggered takeoff responses; short ground hops and perched head tilts/preening/feather ruffling; reactions to actual Pip/Buddy bark events; occasional nest visits; two or three recognizable bird varieties with different colors/calls; and gradual return to forage after threats leave. Keep bird counts bounded, use shared animation foundations, preserve weather shelter and make birds ambient wildlife without feeding chores or rewards. See F-BIRD-009–014 for dependencies and acceptance criteria.


## Planned herd life and readability enhancements — 18 October 2026

Historical planning entry, superseded by the 28 October implementation record below. F-HERD-001–008 in [the issue tracker](ISSUES.md) are P2 and Open: bounded individual temperaments, movement anticipation, resting gestures, gentle preferred-neighbor relationships, gate/bridge yielding, gradual relaxation, sheep/cow character differences and entrance-clearing arrival behavior. Prioritize yielding, anticipation and arrival behavior. Preserve accepted physical navigation, weak cohesion/forward flow, turn caps, local settling and delivered-animal containment; integrate the separate grass/bush-only grazing request without allowing grazing on paths, bridges or inside barns. Threat response remains immediate and progression/scoring unchanged. See each tracker item's dependencies and shared validation/user-acceptance gate before implementation.


## Planned Pip and Buddy improvements — 18 October 2026

F-COMP-001, F-COMP-002, F-COMP-003 and F-COMP-007 are implemented in Review on `buddy_behaviour` from main for the 19 October 2026 Buddy behaviour batch. F-COMP-004, F-COMP-005, F-COMP-006 and F-COMP-008 remain Open. The P2 scope in [the issue tracker](ISSUES.md) covers: Buddy gives Pip working space, selects useful herding positions, recovers from blocked progress, shows clear attention, animates actual barks/recovery, has a distinct personality from Pip, waits in a useful standby location and shares a brief nonblocking final-delivery celebration. Prioritize working space, positioning and obstacle recovery. Preserve direct Pip control, accepted Buddy tier roles and low-speed movement, physical navigation, current hover/lean/glow, immediate bark effects/cooldowns, scoring and saved progress. See individual dependencies, pose priorities and shared runtime review/user-acceptance requirements in the tracker.


## Planned gameplay, loading and landing UI improvements — 18 October 2026

Historical planning entry, superseded by the 28 October implementation record below. F-UI-001–012 in [the tracker](ISSUES.md) are P2 and Review: bark-ready feedback, distinguishable livestock minimap markers, clearer workshop benefits/previews, loading vignette, honest loading stages, smooth ready-scene reveal, loading-error Retry, progress-aware Start/Continue, a living landing meadow, moving full-game reset into settings/menu, a clear meadow selector with remembered browsing position, and refreshed sheep/cow/Pip/Buddy copy. Prioritize Continue, reset placement, loading recovery and workshop clarity. Explicitly excluded from this new batch: contextual gate controls, cleaner results and control preferences. Preserve accepted minimal gameplay chrome, existing gameplay/progression and production QA exclusion. See the tracker for current individual acceptance criteria, dependencies and review/device-validation requirements.


## Pip app identity (F-067)

Use a closeup of the current silver Pip head for browser favicons and iOS Home Screen artwork. Use a solid grass-green artwork background (`#779c4d`), superseding the initial transparency request on 18 October 2026. Supply SVG plus 16/32/48/96/120/152/167/180/192/512-pixel PNGs; link Apple touch sizes explicitly and provide a relative-scope manifest. Preserve game progression and runtime behavior. Native iOS may composite transparent artwork; verify final Home Screen appearance on device.


## Buddy containment refinement — 19 October 2026

F-COMP-009: Novy requests that Buddy contain the selected flock in its current area when Pip is far away or separated by a river/fence, patrolling around it instead of driving any travel direction. Resume ordinary support when Pip returns nearby with a clear connection, preserving physical crossing safety and existing tiers. Livestock staying relatively in place should settle into the accepted surface-aware grazing pose after about seven seconds. This extends the Buddy behaviour review on `buddy_behaviour`; the initial dev publication predates it. See current F-COMP-009 publication evidence in QUALITY.md.


## Natural containment correction — 19 October 2026

F-COMP-010 addresses Novy's phone report: contained herd members synchronize facing and freeze while a dog circles. Replace rigid individual pinning and endless uniform circling with bounded individual settling/shuffling/orientation and purposeful calm Buddy edge checks/rest. Keep the flock locally contained with no net travel drive and preserve seven-second surface-aware grazing. Investigate Pip/input motion separately, retaining direct player control.


## F-OPS-004 — Connector deployment fallback

Prefer the standard Deploy Flock workflow where connector dispatch is available. Missing/unsupported dispatch permits connector-only atomic gh-pages publication of the approved checked build through the existing planner, with byte-preserving blobs, existing-tree preservation, expected-head non-force update, exact native Pages success and live SHA-256 checks. Keep production approval/main-only and non-main dev-only rules. Failed workflow checks cannot trigger this fallback.

## Buddy behaviour acceptance — 22 October 2026

Novy accepted F-COMP-001/002/003/007/009/010 with “Looks good. Merge to main and close the tickets” after reviewing the dev build. These six requirements are Done on `buddy_behaviour`, with complete requirements, acceptance criteria, historical implementation/publication evidence and closure records in [Closed issues](ISSUES_CLOSED.md#buddy-user-acceptance--22-october-2026). Accepted runtime `17f648d16a33a4114f529b398dc67ece78b8a5bc`, Pages `45110fa71db2922ed1cd6efe62d2f75984b8e886`. This supersedes the older Review/pending acceptance descriptions for these six items elsewhere in this document; F-COMP-004/005/006/008 remain Open and F-OPS-004 is unchanged. Main source merge is authorized; production publication is not requested. Acceptance is user gameplay sign-off, not an independent native-phone FPS/audio/touch measurement.



## Rough pasture and rolling terrain requests — 25 October 2026

- F-TERRAIN-001 (P3): Give some levels a rougher ground appearance inspired by reference pictures 1 and 2: uneven tufted grass, patchy pasture and varied natural ground coverage, retaining the game's claymation style. See [tracker criteria and photo references](ISSUES.md).
- F-TERRAIN-002 (P2): Add rolling, undulating ground to fields that Pip, Buddy and livestock can navigate over. See [tracker criteria and photo references](ISSUES.md).
- F-TERRAIN-003 (P2): Make fences and stone walls follow the undulating ground instead of remaining on a flat plane. See [tracker criteria and photo references](ISSUES.md).
- F-TERRAIN-004 (P2): Route rivers and water through low areas so they do not run uphill. Large rain pools must not form on hillsides or other substantial grades. See [tracker criteria and photo references](ISSUES.md).

## Cohesive modules and validated area settings — 27 October 2026

F-ARCH-001: reduce coupling by extracting profile persistence, delivery policy, companion herd grouping and saved-animal roaming from the simulation facade while preserving its existing public interfaces and behavior. Keep rendering independent from simulation policy and replace imports through the facade with focused policy dependencies where appropriate.

Move owner-specific tunable literals into documented gameplay, delivery, progression, audio, music, weather, controls and presentation JSON areas. Every setting has a value and explanatory comment, with numeric bounds where applicable. Validate the required shape, types, array lengths, finite numeric values and inclusive bounds during initialization through a generic resolver and explicit area contracts; expose deeply frozen runtime values through static imports. Preserve existing defaults, random sequences, profile version/key/ledger semantics, campaign level limits, pause behavior and audio lifecycle. Mathematical and algorithm identities remain in code.

Provide an ownership map and a concrete guide for editing values, changing bounds, adding a setting and rebuilding. Source implementation, automated verification, independent review, development publication and user acceptance remain separate milestones. F-AUDIO-003 stays Open; no audio launch fix or behavior tuning is implied by this refactor.


## P2 UI implementation and control layout - 28 October 2026

Implement F-UI-001 through F-UI-012 and F-UI-014 under their active tracker acceptance criteria. F-UI-014 moves numbered tips to the top; centers the idle joystick at 50% viewport width and five-sixths viewport height, relocates it under the initial movement touch and restores it on input cancellation; moves development QA to bottom left; and makes the minimap circular without a white border, using a drop shadow. Preserve progression, QA isolation, controls, accessible feedback and reduced-motion support. Source review and native-device/user acceptance are separate.

## P2 UI implementation - 28 October 2026

F-UI-001–012 and F-UI-014 are implemented source candidates on `feat/p2-ui`, based on main `0011f9e`; see current acceptance details in [ISSUES.md](ISSUES.md). Loading stages remain indeterminate, retry reloads, failure copy distinguishes unavailable WebGL2, and the ready overlay uses a 0.3-second CSS transition with a 320 ms cleanup timer (immediate cleanup with reduced motion). Landing continuation derives from highest unlocked campaign level, selector paging covers 100 levels, workshop benefits use catalog definitions, showcase state is separate from campaign progression, and reset is in settings. Gameplay UI exposes bark readiness and distinct minimap marker shapes. F-UI-014 sets the top-tip, centered floating joystick, bottom-left development QA and circular borderless minimap layout. Focused test counts are 5 loading, 5 landing, 6 minimap and 55 UI/QA; broader checks remain with integration. Review and user/device acceptance remain pending; no rendered/touch/audio/FPS claims.


F-RENDER-001 remains Open for the separately queued investigation of missing wildlife and environment shadows. It is outside this UI batch; preserve the dormant cloud decision and verify any future shadow repair in a real renderer.


## F-UI-015 - Landing and presentation follow-up - 28 October 2026

Numbered tips belong directly beneath the minimap, superseding the uppermost tips row in the first P2 UI candidate. Remove the upper-screen color fade. The landing screen uses a randomized field size and its appropriate complete flock, safely spread out on grass, grazing with varied headings. Pip wanders calmly without herding or disturbing livestock. Increase environment vibrancy by 25% while retaining weather, actor and HUD readability. Decorative motion never changes campaign progress, rewards or delivery timers. See the active tracker for acceptance and evidence; this is not user sign-off on the prior UI batch.

## F-UI-016 camera and iOS correction - 28 October 2026

Restore the original landing camera scale (50 portrait/44 landscape), drifting over occupied livestock/dog areas rather than fitting the full map. Pip and decorative Buddy both relax and wander without herding; no gameplay Buddy unlock is granted. Flocks may span multiple generated fields. The user clarified the remaining fade is under iOS clock/signal/battery icons, so address status-bar presentation separately from scene fog, preserving safe-area controls and recording native-device verification limits.

## River, shadows and minimap follow-up - 28 October 2026

F-UI-017 places the goal guidance arrow outside the circular minimap, following its perimeter and matching Pip's goal arrow color. F-WATER-001 preserves sunny water color, darkens water with weather severity and adjusts running ripples to weather. Seeded decorative river rocks and bridge footings at bank intersections create water wakes without changing physical routes. F-RENDER-001 restores environmental and animal shadows; static shadows may be baked. Preserve clay style, bounded mobile resources, weather/lifecycle ownership and intentionally absent cloud shadows. Source validation is separate from rendered/device acceptance.


## In-water vegetation — 28 October 2026

F-WATER-002: independently enable standing grass/reed clumps on 20% of water bodies, using seeded presentation randomness. On eligible bodies distribute randomized clumps within water, preferentially near edges while allowing occasional interior growth. Preserve water crossings, simulation/navigation and existing bank vegetation; bound rendering resources and dispose per level. Current generator supplies rivers; future ponds may reuse the surface placement contract.


**F-WATER-002 follow-up — 28 October 2026:** Every in-water grass/reed clump creates an obstacle wake using the same water-clipped, current-aligned and weather/speed-responsive presentation as existing rocks and bridge footings.


**F-WATER-002 static shadows — 28 October 2026:** Grass and reeds must use baked shadows rather than realtime shadow maps, avoiding camera-motion flicker. Bake static projected silhouettes once per level, retaining consistent sun direction and water/deck clipping. Thin plant meshes must not cast or receive realtime shadow-map sampling. Preserve current-responsive wakes.


## F-WATER-002 grass/reed shadows removed — 28 October 2026

Novy explicitly requested removing grass/reed shadows and deploying to dev, with “No need for blind review.” This is an explicit blind-review waiver for this change. Field grass, bank reeds and in-water clumps neither cast nor receive realtime shadows; all baked vegetation shadow creation and unused helper/configuration are removed. Preserve standing plants, seeded placement, animated obstacle wakes and other scenery/animal shadows. Earlier baked-shadow requirements are superseded by this request. Validate shadow absence through camera travel and level replacement, full regression and both artifact modes; device appearance remains separate. Authorized destination is `/Flock/dev/`, not production or main merge.


## F-WATER-003 natural vegetation and rocks — 28 October 2026

Novy requests slender multi-blade grass/reed clumps everywhere, randomized bank spacing/offsets and randomly placed rocks across more of the water width. This supersedes fixed paired bank reeds and single broad ground cones. Preserve 20% per-water-body plant eligibility, in-water edge bias, no plant shadows, bridge/body-clear geometry, seeded restart and current/weather-responsive obstacle wakes. Validate distribution and actual rendered-scene instance contracts without claiming device appearance/FPS; phone portrait/landscape pan in sun/rain, restart and bridge approaches remain manual smoke checks.


## F-WATER-003 downstream reed curvature — 29 October 2026

Some in-water reeds now have a gentle quadratic bend in the local downstream direction shared with obstacle wakes. Other stems remain upright; brown heads follow the bent tips. Geometry is created once per level and uses one additional bounded instanced batch, with shadows still disabled and no simulation changes. Check varied river headings, bends, restart, water edges and camera movement on device; appearance and FPS remain pending.


## Butterfly wing motion — 29 October 2026

F-BUTTERFLY-001 requires bounded, alternating flaps around the butterfly's body attachments during flight. Preserve movement and pause/resume. Use the seeded yellow, orange, blue, purple and pink palette. Use 75% of the initial Dev preview size across the body, wings and attachment offsets. See [user acceptance](ISSUES_CLOSED.md#f-butterfly-001--butterfly-wing-flaps-and-colors).

## Rolling terrain design agreement — 29 October 2026

F-TERRAIN-001–004: implement selected rough pastures and continuous rolling fields after public level 5, capped at 1.5 world units relief and 12-degree slopes. Smooth slope transitions and smoothly shaded ground must avoid visible triangulation. Use a shared authoritative elevation contract for navigable ground, actors, terrain-following boundaries, roads, bridges and goals. Spawns may be on any traversable grade; goals and bridge landings may slope gently rather than being perfectly flat. Rivers occupy low downhill channels; standing water remains level and large rain pools require low areas with less than 3-degree grade. Keep existing controls, planar route connectivity, cow-size clearances and saved progression. Source implementation/review does not establish visual/device acceptance.

## Terrain appearance correction — 29 October 2026

F-TERRAIN-001/002: the first dev candidate visually failed user review. Rolling play space must visibly read as hills/undulations at normal phone zoom while keeping smooth gradients and agreed safety limits. Rough pasture must have tangible dense overgrown grass/clumps and can include large rocks/boulders/outcroppings; flat color spots with sparse needle blades are insufficient. Preserve navigable routes, body clearance, coherent water and resource bounds.


## Flat grass shader regression — 29 October 2026

F-TERRAIN-002: restore visible grass on public levels 1–5 and later flat meadows after the terrain correction. Every surface using the shared vertex-colored grass material must bind RGB vertex colors: neutral white on flat planes and angular overlays, the existing continuous height tint on rolling ground. Preserve current hill dimensions, weather tint, ground glow and level-replacement resource ownership. Source regression checks and rendered user acceptance are separate.

## Expanded rolling-terrain limits — 29 October 2026

Novy explicitly authorizes up to30-degree slopes and4.5m total height difference in the playable area, superseding the earlier12-degree/1.5-unit limits. This changes the actual generated terrain as well as its supported bounds; it is not approval to claim a larger hill from configuration alone. Retain smooth slope transitions/no visible triangulation, grounded livestock and correct hover clearance, terrain-following fences/gates/structures, safe routes and coherent downhill rivers/level lowland pools. Large standing pools still require grades below3degrees. Keep firstfivelevels flat unless separately requested. Blackflatground vertex-color regression is part of this same candidate. Previous source reviews/builds of the lowerrelief terrain do not validate the expanded scope; rerun focused/full checks and freshmediumreview, with high implementation. New visual/phoneacceptance remains pending.



## F-INPUT-001 — Larger logarithmic joystick — 29 October 2026

Double joystick travel radius to 84 CSS pixels and visible ring radius at every responsive size. Apply a normalized radial logarithm with configurable strength 9; reach full speed at 85% travel and hold full speed through the outer 15%. Preserve thumb tracking, heading, keyboard input and stop/cancel behavior.




## Reusable task workflows — 6 November 2026

F-OPS-005: tasks performed more than three times require a checked-in repeatable workflow with reusable tools, documented invocation and meaningful verification. Reuse existing scripts first, retain useful scratch tools, and preserve connector access, publication guards and user sign-off. Inventory current tooling and extract the deployment workflow's inline preflight and native Pages polling without changing destinations or bypassing live hash verification.


## Deferred compact riverbanks — 6 November 2026

F-TERRAIN-BANK-001 preserves the requested compact raised bridge approaches, varied smooth bank slopes and slope-based grass/dirt coverage. Novy deferred this separate work while accepting F-TERRAIN-001–004. The current accepted bank geometry remains in place.


## Odd vegetation clumps — 9 November 2026

F-VEG-001: modeled grass and reeds always form odd clumps of3–11 stems, with mixed heights within and between clumps. Applies to field, bank, rough pasture and water vegetation. Broaden water-grass bank distance variation while retaining edge preference. Eligible water bodies get denser grass/reed coverage (30-clump cap,22m² per target clump); retain independent seeded20% eligibility, shadow-free plants, curved downstream reeds, bridge/footprint safety and bounded resources.

## Landscape phone viewports and no vertical scrolling — 21 December 2026

FLOCK-136 records two requirements from the user: "The UI must work on a variety of landscape phone aspect ratios, resolutions, and dpi's." and "we need to ensure UI elements don't require vertical scrolling."

- **Supported range.** Every screen (landing, meadow select, kennel, team picker, in-game HUD, pause menu, results) must lay out correctly in landscape from 16:9 to 21:9 and wider, at CSS sizes from 568 × 320 up to tablet and desktop, and at device pixel ratios from 2 to 3.5. Layout is in CSS pixels, so a higher ratio changes sharpness and never what fits.
- **Safe areas and browser bars.** Controls and text stay inside the safe-area insets on a notch or camera cutout (left, right and bottom in landscape). Browser address and tool bars reduce the available height (a 390 px tall phone can offer 340 px); every screen must still fit.
- **No vertical scrolling.** No screen, dialog, card or panel may need vertical scrolling or cut its content off vertically at any supported size. Content that does not fit is rearranged or condensed instead. A single strip may scroll horizontally, such as the kennel's dog portraits.
- **Legibility and touch.** Visible text is at least 12 CSS px and every touch target at least 44 × 44 CSS px. Controls neither overlap nor extend past the screen.
- **How it is checked.** `scripts/ui-viewport-check.mjs` ([runbook](../scripts/README.md#ui-viewport-check--21-december-2026)) opens each screen at the matrix of viewports in Chrome, saves screenshots and fails on breaches of the rules above. It runs on emulated devices: it neither replaces nor stands in for checks on real phones, which stay pending. The UI overhaul stories (FLOCK-67) own fixing what it reports.

## HUD status pills — 21 December 2026

Supersedes the bare top-left HUD text of the 18 October 2026 entry; the content and order are unchanged (weather, then delivered/total, with the delivery timer below). The weather icon and the livestock count sit in one light frosted cream pill, and the timer sits in its own compact pill with a clock icon. Text and icons stay at 4.5:1 and 3:1 even over the darkest tree. When 10 seconds or fewer remain the timer pill turns coral and pulses gently, and the pulse stops under reduced motion. The minimap has a light cream ring, Pause sits in the top-right corner with Help stacked directly under it, so hiding Help leaves no gap and moves nothing, and the level number has a soft light halo. Device checks are pending ([DEVELOPMENT](DEVELOPMENT.md#hud-status-pill-device-checks--21-december-2026)).

## One modal shell, close pattern and bone balance — 21 December 2026

FLOCK-71 (epic FLOCK-67).

- **One header.** Meadows, Kennel, Team picker, Pause, the restart confirmation and Results share one compact header: an optional icon, a short title with no final period, an optional `[bone] N` balance and one top-right close or back icon button with a tooltip. A dialog that returns to the one before it (a kennel opened from Pause or Results, the team picker opened from Meadows, Pause or Results, the restart confirmation) shows a back arrow; the others show a cross. Results has no close button because the player must pick what happens next.
- **No bottom Back or Cancel.** Where the header has the close or back button, the dialog has no Back or Cancel button at the bottom.
- **Backdrop.** Tapping the backdrop closes Pause, Meadows, Kennel and the team picker, doing what the header button does. It needs a whole tap on the backdrop (a drag or selection from the card, or the tap that opened the dialog, does not count) and nothing behind the dialog receives the release. Results and the restart confirmation never close this way.
- **Balance.** Bones show as `[bone icon] N` in the same style on the landing screen (inside the Kennel button that opens the kennel, with the spoken name "N bones. Visit the kennel") and on the Kennel, Team picker and Results dialogs (Pause shows it once, as the badge on its Kennel tile, below), and the numbers update as bones are spent. A balance such as 12,345 must not wrap a title or collide with the close button.
- **Landing screen.** Escape no longer opens the pause menu there, and the FLOCK title is plain text (see "Icon-led landing screen" below). Escape still pauses a game in play and closes or goes back from every dialog (Results ignores it; the restart confirmation keeps progress).
- The dialog fits the short landscape screen inside the safe area. A dialog whose content still needs scrolling is fixed by its own screen story, under the no-vertical-scrolling requirement above.

## Pause menu icon grid — 21 December 2026

FLOCK-82 (epic FLOCK-67). Supersedes the stacked text-bar Pause menu.

- **Layout.** No eyebrow and no herding paragraph. A prominent **Resume** button (play icon, tooltip "Keep herding") sits above one row of icon tiles: **Kennel** (with the bone count as a badge), **Meadows**, **Restart** (restarts this meadow), **Home** (quits to the landing page) and **Sound on/off**. Every tile is at least 60 px tall with an icon, a one- or two-word label and a tooltip.
- **Sound.** The tile is a toggle: its icon, label ("Sound on" or "Sound off"), `aria-pressed` and a leaf ring change together, in place; toggling does not rebuild the dialog, move focus or open a tooltip.
- **Reset whole game.** It is no longer one of the main actions. It is a subtle button, a bin icon with the visible label "Reset game" (at least 44 px tall, tooltip "Start over and erase all progress"), centred in a footer under a hairline and away from Sound, so touch players can read what it does without a long-press. It keeps its confirmation dialog.
- **No landing variant.** Superseded by FLOCK-74: the landing screen has no Pause, so Pause only opens during play.
- **Balance.** The pause header no longer shows the bone pill: the Kennel tile's badge, which sits under its label and never over its icon, is the balance, so it appears once.
- **Fit.** The whole menu fits every landscape viewport in `scripts/ui-viewport-check.mjs`, down to 568 × 320 and 844 × 340, with no vertical scrolling and no clipping.

## Results screen — 21 December 2026

FLOCK-83 (epic FLOCK-67). The end-of-level dialog is visual and fits a short landscape phone with no vertical scrolling.

- **Stars.** The centrepiece is one to three filled stars out of three, read by assistive technology as one label ("2 of 3 stars"). Three stars only when every animal was delivered, at least one when any was, two when at least half were, otherwise one. When nothing was delivered it is a gentle paw instead, never a row of empty stars. Stars are presentation only: scores, rewards and the saved ledger are unchanged.
- **Stat pills.** Animals delivered (`5/5`), time (`0:42`) and bones earned (`+120`). Whenever a result earns nothing on a meadow that already had a best (a replay that does not improve, including one that delivers nothing) the bone pill is a "Best" badge instead of `+0`, so a replay never reads as a failure. A first attempt has no best to stand on, so it keeps `+0`. The bone uses the same glyph as the balance pill. No `Score X / Y · Best X / Y` line, no eyebrow and no paragraph. Livestock are always "animals" (cows and sheep), never "robots".
- **Action bar.** One row: a prominent **Next** (**Retry** when nothing was delivered) icon and label button, and icon tiles with tooltips for **Replay**, **Kennel** (its name speaks the bone balance) and **Home**. Replay and Retry still open team selection for the meadow. On the last meadow there is no Next, so Replay leads. Retry and Replay would be the same action, so Retry has no separate Replay tile. Home goes to the landing screen, as Pause's quit does. Kennel keeps its behaviour (the header back button returns to Results).
- **Kennel dot.** A small honey dot marks the Kennel tile when something is affordable now that was not before this result: a dog adoption, a partner position or a training step, allowed by meadow gating and the balance. The button's spoken name says so as well. The set of offers is fixed when the result pays out; returning from the kennel shows the dot only while one of those offers is still available and affordable, so buying it removes the dot and buying something else never adds one.
- **Choice and motion.** Results still needs an explicit choice: Escape and the backdrop never close it. The stars' pop-in is under half a second, off under reduced motion and never delays a button.
- **Fit.** No vertical scrolling at any size in the viewport matrix (568 × 320 up to 1440 × 900); primary targets are 52–56 px with gaps of at least 8 px and text of at least 13 px.

## Team picker fits a phone — 21 December 2026

FLOCK-78 (epic FLOCK-67). Supersedes the layout of the team picker; selecting dogs, paying for positions and entering the meadow behave as before.

- **Two columns on a short phone.** At 480 px tall or less the crew preview is on the left, and the three position cards, the dog strip and the footer are on the right. There is no sticky bar: the footer is its own row, so it never covers a card or clips anything, and the picker needs no vertical scrolling at any size in the viewport matrix. Taller screens stack the same parts in one column.
- **Position cards.** A locked partner shows a lock and its meadow number (`20`, `40`), as in the kennel roster and the meadow selector. A position that can be bought shows a `[bone] price` button; one that cannot be bought yet (too few bones, or the position before it is still closed) shows the same price quietly. Locked and unaffordable cards are `aria-disabled` with a tooltip that gives the reason, and can never spend or select, by tap, Enter or Space. Each card has a spoken name that reads cleanly: "Player: Buddy", "Partner 1: empty", "Partner 1, locked until Meadow 20", "Open Partner 1 for 600 bones. Need 1 bone more".
- **Dog strip.** Dogs sit in one sideways strip beside a visible edge fade that says which way more dogs are. A long name ends in an ellipsis on screen, in full in its spoken name; dogs that share a name are numbered as in the kennel ("Fern, dog 2"). A dog that cannot move (the Player into an empty partner position) is `aria-disabled` and says why.
- **Footer.** The bone balance is the header's pill (the staged balance), there is no Cancel (the header closes), and a Kennel icon with a tooltip sits beside **Enter meadow**.
- **Kennel shortcut.** It lets a player adopt or train before entering. It discards the unfinished draft, exactly as closing the picker does: nothing is charged or saved on the way (a position opened in the draft is only paid for on Enter meadow), and its tooltip says so when the draft has changes. The Kennel's back button returns to a new picker for the same meadow, built from the saved profile, so it shows the new balance and dogs and can never spend bones that are no longer there. That picker's own close or back button still leads where it did before (landing, meadows, pause or results).

## Meadow selector — 21 December 2026

FLOCK-75 (epic FLOCK-67). Choose a meadow is one compact dialog that fits a short landscape phone with no vertical scrolling at any size in the viewport matrix (568 × 320 up to 1440 × 900, notches included).

- **Header.** The shared dialog header: a meadow icon, the title "Meadows", a range badge (`1–20`) and the close button. The old four-line heading, subtitle, range sentence and text legend are gone.
- **Grid.** All twenty meadows of a page are tiles in a 10 × 2 grid, each at least 44 px with gaps of at least 8 px. The meadow number is always visible (three digits for 100). Public meadow numbers stay 1–100; saved indexes stay 0–99.
- **States, never colour alone.** Completed: a green tile with a check. Current: a warm ring (and `aria-current="step"`). Locked: a recessed tile with a small lock. A locked tile can never start a meadow (tap, Enter or Space); its tooltip and label say which meadow to finish first. Every tile has a tooltip and an `aria-label` that name its number and state.
- **Paging.** Two chevron buttons and five page dots ("Meadows 21–40" in the tooltip), each at least 44 px. The current dot is a wider filled pill and carries `aria-current="page"`. The range badge is a polite live region that says "Meadows 21 to 40 of 100" when the page changes. Changing the page keeps focus on the control the player used.
- **Entry points.** Both the landing screen's Choose meadow button and Pause open it, on the page that holds the current meadow, and still lead to team selection, whose back button returns to the same page.

## Icon-led landing screen — 21 December 2026

FLOCK-74 (epic FLOCK-67). Supersedes the landing copy panel (headline, paragraph, meta line and note) and the landing Pause button. The 3D meadow is the star, so the screen is a few small, light controls around it.

- **Removed.** The brand subtitle, the scene tag, the eyebrow, the "Home is where the flock is" paragraph (it still named Pip as the starter and Buddy as an unlock), the meta line and the "Take the scenic route" note.
- **Title.** A compact "FLOCK" in the display font on a light frosted chip, top left. It is the page's one visible heading and plain text, not a link.
- **Kennel and sound.** Top right: a **Kennel** button (a kennel icon beside the shared `[bone] N` pill; tooltip "Dog kennel · N bones"; spoken name "N bones. Visit the kennel") and a **sound** switch (speaker on or off icon, `aria-pressed`, tooltip "Turn sound on or off"). Both are 48 px high. The first-time sound rule is unchanged: a browser may block audio until the first tap, and the saved setting is kept.
- **Play and Choose meadow.** Bottom right, on one light frosted capsule that keeps clear of the dogs near the middle of the scene: **Play** (a bold play icon, the label "Play" and, when continuing, a "Meadow N" badge; 56 px high on a phone, growing with the screen height to 80 px on a tall screen, about 65 px on a 1024 × 768 tablet and 76 px at 1440 × 900; tooltip "Start herding" on a fresh profile, "Continue · Meadow N" otherwise) and **Choose meadow** (a secondary button as high as Play with the meadow icon only; named and tooltipped "Choose meadow"). Play opens the team picker for the meadow it names. After a finished game the badge reads "Meadow 100".
- **No Pause here.** There is nothing to pause on the landing screen, so Pause shows only during play, where the top bar keeps its Pause and Help cluster. The landing variant of the pause menu ("Hello, shepherd") is removed: Kennel, Meadows and Sound are buttons on the landing screen itself. **Reset game is no longer reachable from the landing screen**; it is only in Pause during play (Pause, then "Reset game"), and Home from Pause or Results returns to the landing screen first.
- **Fit.** No findings at any of the 12 viewports of `scripts/ui-viewport-check.mjs` (568 × 320 up to 1440 × 900, notches included), for a fresh profile, a profile continuing at meadow 28 with 12,345 bones, and a finished game; no vertical scrolling.

## Dog roster requirement references

- F-DOG-001 records the model and animation requirements for Pip and Buddy.
- F-DOG-002 records ten additional breeds, including pug, Chihuahua and Newfoundland, with distinct speeds and capabilities, upgrades and boosts.

See the [active issue tracker](ISSUES.md) for acceptance criteria.

## Woof button and joystick — 21 December 2026

FLOCK-81 (UI-14, epic FLOCK-67). Supersedes the "Woof!" label and the 220 px ring in the controls described above; the controls themselves, their timing and their feel do not change.

- **Woof button.** An icon-only round button: a barking dog with sound waves, the radial cooldown ring and no word on it. When the equipped training gives more than one charge (`maxCharges > 1`, currently two) it shows one pip per charge under the dog, filled while that charge is ready and kept in step with the simulation. Every bark, by button, Space or double tap, plays a short bounce, which is off under reduced motion. The just-ready flash uses the shared honey token. On a mouse it has a tooltip, "Woof (Space)", on hover and keyboard focus; on touch the text is "Woof". A long press on touch never opens a tooltip: it barks or repeats exactly as before. The live accessible label still reports the state ("Woof · 2 barks ready", "Woof recharging").
- **Joystick.** The ring is sized from the short side of the screen, `clamp(64px, 19vmin, 92px)` radius (about 148 px across on a 390 px tall phone, 184 px at most), and shows four chevrons around a dot on its thumb. It rests bottom-left in the safe area and floats to the active touch as before. The two-tone ring (cream inside, dark pine outside) is at least 3:1 on the mid meadow green. With only a mouse (no touch screen) it rests as a faint cue and lights up while dragging, and still works by drag.
- **Steering is unchanged.** Speed still depends only on how far the finger travels, measured against `controls.json` `joystickRangePixels` (84 px), never on the ring's drawn size. A smaller ring only draws the thumb as the same fraction of its travel.
- **Status pills.** A touch that starts on the weather, count or countdown pills never steers or moves the joystick, and a long press on the weather icon still opens its tooltip.

## Kennel training states — 21 December 2026

FLOCK-76 (UI-09, epic FLOCK-67). Prices, meadow gates and purchase behaviour are unchanged; only how the training buttons look and explain themselves changes.

- **Three states, never colour alone.** A training button is **meadow-locked** (a lock icon and the meadow number, `[lock] 2`, muted with a dashed outline), **unaffordable** (a bone icon and the price, muted with a solid outline) or **ready** (a bright green button with a bone icon and the price). A skill that is both locked and unaffordable shows the lock, because the meadow is the first thing that has to change. A fully trained skill shows a calm check and "Max" in place of a button.
- **Reasons on touch, mouse and keyboard.** Locked and unaffordable buttons stay focusable (`aria-disabled="true"`). Tapping, hovering or focusing one opens the shared tooltip with the reason: "Unlocks at Meadow 2" or "Need 80 more bones". After a purchase, focus stays on the skill just trained.
- **Plain words.** Each skill's icon and info button say what it does for a child: "Faster running" (Speed), "Quicker turns" (Agility), "Wider herding" (Influence) and "Stronger woof" (Bark intensity), in the shared tooltip (a tap, hover, focus or long-press opens it), never "m/s" or "×1.9". Its accessible name carries the meaning and the level, such as "Speed, faster running, level 2 of 5".
- **Readable at small sizes.** The four skill icons are drawn to read at 24 to 32 px, and the skill info buttons are at least 44 px tall.

## Calm UI feedback — 22 December 2026

Toasts use one frosted icon-and-label pill at the top centre, clear of the HUD, map, Pause, Help and tips from 568 × 320 landscape CSS pixels upwards with safe-area insets. Gate labels are “Gate open”, “Gate closed” and “Gate blocked”; unavailable browser storage shows “Session save only”. Polite announcements replace earlier messages with a fresh timer. Plain-string reset messages remain supported.

Delivery increases briefly pop the whole livestock pill without moving neighbours; entry and reset do not. Dialog opening and button presses use light 150–200 ms surface motion. Closing stays immediate for focus and input safety. Reduced motion makes feedback instant. The tip panel is excluded.

## Kennel fits a phone — 22 December 2026

FLOCK-77 (UI-10, epic FLOCK-67). Prices, meadow gates, coats and purchase behaviour are unchanged; the kennel's layout and cues change. It extends the training states above and the [landscape rule](#landscape-phone-viewports-and-no-vertical-scrolling--21-december-2026): the whole kennel fits every supported viewport without vertical scrolling.

- **Fit.** The header (with the bone balance), the 3D preview, the skills or the adoption controls and the roster strip are all on screen at once at 568 × 320 and above, in every state: an owned dog, a locked dog, an adoptable dog, an unaffordable one, several copies of a dog, a 40-character name and a balance of 12,345. The dog keeps most of the left half. The roster strip scrolls sideways, never up and down.
- **Skills.** Four skills stack in a column on tall screens and sit two by two on a short landscape phone. The training buttons are at least 8 px apart, so a tap cannot buy the neighbouring skill.
- **Adoption.** An adoptable dog shows its adoption controls where the skills are: an optional name field with a pencil, the coats and one `Adopt [bone] price` button, with the price on the button (the badge floating in the preview is gone). A short balance says "Need N more bones" under the button, which stays `aria-disabled` and can never spend. A dog you already own shows a `+` button on the preview, "Adopt another Daisy", for another copy.
- **Locked dogs.** A locked dog shows a `[lock] Meadow N` badge in place of the bare text.
- **Roster.** The strip fades at an edge where more dogs wait, and a mouse (a fine pointer) also gets left and right chevron buttons that page it. The chevrons are `aria-disabled` at the ends, stay out of the tab order and never take focus from the card in use, so the arrow keys keep walking the cards. Card names are at least 12 px; a long name ends in an ellipsis and is whole in the card's label and tooltip.
- **Name field and keyboard.** With the on-screen keyboard open, the name field and the Adopt button stay in the top row of the controls and in view.

## Safe reset and error recovery — 22 December 2026

FLOCK-84: Keep progress is primary and gets immediate focus. Reset game? uses a short warning, trash icon, danger tokens, a loss tooltip and at least 16 px separation. Reset clears meadows, bones and dogs, including training, while preserving sound preference. It returns to landing with Play focused, no meadow badge, zero bones and no active meadow. Escape and header back return to Pause; backdrop taps do nothing. QA resets never write the campaign save. Main graphics device or context loss after startup stops play and audio and shows a named, described alert dialog with an inert background and Reload. Preview loss and intentional disposal do not open it. Startup failures continue to use the loading splash.

## Text-light startup splash - 22 December 2026

FLOCK-73: Keep FLOCK and the readable Little Dogs, Big Pastures name with the warm dog-and-sheep vignette. Gentle indeterminate dots accompany loading; real stage announcements use a screen-reader-only polite live region. Slow loads offer a focused icon-and-label Retry target at least 48 px high. Connection failures offer Retry; unavailable graphics explain browser/settings recovery without a reload button. Startup must fit safe areas from 568x320 landscape and in portrait without scrolling. Reduced motion stops animation before the game module loads. Input stays blocked through reveal; removal restores prior inert state.

## Tips and the controls card — 22 December 2026

FLOCK-80 (UI-13, epic FLOCK-67). Supersedes the numbered, touch-only tips, their 14-second cycle and the question-mark button that waited for the tips to finish (F-051 and its 18 October clarification above); where they disagree, this section wins.

- **Cue.** One cue at a time: an action icon and two to five words, no step number. Move shows a hand dragging (touch) or WASD keys (keyboard), Herd arrows pushing a flock, Bark the barking dog, a split trail a fork in the road and a gate a barred gate. The words are "Drag to move Pip" or "WASD to move Pip" (the playing dog's name, "your dog" without one), "Get behind the flock", "Double-tap to woof" or "Space to woof", "Choose a trail" and "Touch a gate switch". A close button dismisses the cues for the rest of the meadow.
- **Input aware.** The wording and icon follow the last real play input: a press on the meadow or joystick means touch, and a movement or Space key means keyboard. A click on a menu or Tab says nothing. Before any input, a device with a mouse starts on keyboard cues and a touch screen on touch cues.
- **Meadow 1.** Move, Herd and Bark in that order. A cue advances when the player does it: steers the dog, pushes the flock (1.5 seconds of herding in total, so a brush against it does not count) and barks. A cue the player does not act on gives way after 10 seconds of play (`controls.json` `tips.dwellSeconds`, at least 10), and the last one ends the tutorial. Whatever was already done before a cue's turn skips that cue, so nothing flashes up late. Paused time and dialog time do not count.
- **Later meadows.** A tip shows only on the first meadow where the mechanic appears, and only while that meadow is not completed. That meadow is derived from the generator (`src/progression/mechanics.js`), not listed by hand: today a split trail is introduced on meadow 6 and an operable gate on meadow 20. A split trail has no reliable action to detect, so its cue only times out; the gate cue ends when a gate is used. Bridges, wandering animals and the other mechanics get no tip.
- **Controls card.** The Help button (`?`) is available throughout play and opens a small card with Move, Herd and Bark icons side by side, each with a word and how to do it with the current input. It does not pause the game: it is small, in the top slot, clear of the thumb areas and the centre lane. It closes with Help, Escape, a tap on the card, or a tap anywhere else. That closing press never steers or barks, but a button still does its own job: Pause pauses, and Help closes the card and does not reopen it. Escape closes the card before it opens Pause; opening Pause or any dialog closes it. After a mouse or touch press on Help, the tip's close button or Pause, focus goes to the meadow, so Space barks (a keyboard activation keeps focus on the button). It is announced to screen readers when it opens.
- **Place.** The cue and the card share one slot at the top of the screen, level with the status pills, in the gap between them and the map beside the Pause and Help column. They are light cream surfaces without blur, so nothing new filters the live canvas, and they never cover the map, the column, the status pills, the joystick or Woof at any supported viewport. Text is 12 px or more and every target 44 px or more.
- **Loss and reset.** Losing graphics removes the cue, the card and Help, and no cue runs or meadow scan starts behind the alert. A confirmed reset returns to the landing screen with no cue or card; the next meadow 1 starts from the new profile, so its cues show again.
- **Checks.** `scripts/ui-viewport-check.mjs` checks the HUD with a cue and the open card (`--screens hud,controls`). The look and feel on a phone are pending ([DEVELOPMENT](DEVELOPMENT.md#tips-and-controls-card-device-checks--22-december-2026)).

## QA on landing, QA-only reset and streamlined pause menu — 22 December 2026

FLOCK-138. Supersedes the Pause-menu Meadows tile and Reset game footer in FLOCK-82 and the player-facing `Reset game?` confirmation modal in FLOCK-84; where they disagree, this section wins.

- **Pause menu.** Shows Resume and one balanced row of four tiles: Kennel, Restart, Home and Sound. Meadows and Reset game are removed from Pause, leaving no empty footer. Players choose meadows from the landing screen; no player-facing route to erase saved progress exists.
- **QA on landing.** Opening the development QA gear on the landing screen (including when a landing dialog such as Kennel or Meadows is open) shows the QA panel over the landing screen without starting a meadow or a test session, and hides/disables meadow-only tools (move animal, export). Closing QA (`x`, Resume or Escape) returns to a working landing screen with no gameplay controls.
- **Lazy test session.** On landing, during play and on results, the isolated test session begins only on a state-changing action (jump, add/remove bones, unlock kennel dogs, reset test session, or a successful animal move) and inherits the current sound setting so starting or resetting a test session never changes audio mute or the sound button. Jumping enters the meadow paused in QA; bone and kennel actions stay on landing and show the test balance there without writing the normal saved game. Opening and closing QA alone preserves the real profile and normal reward saving, and going Home from a test meadow restores the normal profile.
- **QA-only Reset game.** Lives in a separated section of the development QA panel behind `__FLOCK_QA__` (excluded from release builds) and requires a second confirming press inside the panel. It erases and saves the normal profile with defaults while keeping the normal game's sound setting, even while a test session is active, reports storage failure in the QA status line, and refreshes the landing wallet, Play badge and meadow list. In a meadow it starts a test session first, so the live run cannot write into the erased save.

## Outer ground landscape - 22 December 2026

FLOCK-142 replaces detached round scenery meshes with seeded continuous visible ground outside the field, including flat meadows. Physical terrain, routes, collision, saved data and level layout remain unchanged. Exterior hills rise beyond a narrow fence verge with varied green spurs, bays, saddles and receding ridges up to 3x `maximumRelief` (27 m), shaded with sculptural foot/fold/crest contrast. Each level rolls once from its seed (`bareLevelChance: 0.15`): 85% of levels keep all exterior hills strictly green; on the remaining 15%, each exterior hill section rolls independently (`bareSectionChance: 0.33`) for a steep bare cliff (4–6.8 m high, 9–20 m long, positioned from about 4 m outside the fence, further out when the cliff is turned (`cliffFenceClearance`), with clear viewing corridors so foot, face and green hilltop fit on screen) built either from chunky instanced faceted rock blocks and foot rubble or as a low-poly layered warm-brown earth cliff with an overhanging turf lip, embedded stones and crumbled foot clods. South foreground gets soft, scattered green rolling mounds strictly below the camera sight line; river and road corridors keep natural valleys. Clustered decorations (trees in varied sizes, bushes, slope-aligned boulders embedded 1/3–1/2 into hillsides, flowers, grass tufts, pasture grass and river reeds) continue in the camera-visible outer band without collision and keep trees and bushes off cliff faces and out of cliff viewing corridors. Orthographic `camera.near` is negative so tall side hills never clip; baked static shadow coverage fits the play field plus the visible outer margin to preserve shadow sharpness. Phone appearance and frame time require device acceptance.

## Cliffs and trees outside the field - 22 December 2026

FLOCK-144, from the user's review of FLOCK-142. Where they disagree, this section wins.

- A dirt cliff is part of the hill's own ground mesh, never a piece laid on top of it. Grass runs to its lip and starts again at its foot.
- The mesh at the foot and the top of a dirt cliff is parallel to the cliff and aligned with it, so the change from grass to dirt is a smooth line.
- Its face is medium-dark brown all over, with low-contrast layers.
- No rocks stick out of dirt cliffs, and there is no loose dirt at their foot. Rock cliffs keep their blocks and rubble.
- No tree stands on a steep hill (more than 20 degrees). Rocks, bushes, flowers and grass may.
- The chances (15% of levels, 33% of hill sections) and everything inside the field are unchanged.

### Dirt cliff shading - 22 December 2026

FLOCK-146: keep the dirt cliff size, placement, chances, levels and interior unchanged, and shade dirt cliffs through colouring and shading only so they read as a wall from the game camera, with a crisp top edge and darker toward the foot, while keeping the face medium-dark brown with low-contrast layers and no rocks.

### Dirt and rock cliff profiles - 23 December 2026

FLOCK-147, from the owner's cliff reference photographs. This section supersedes FLOCK-146's crisp dirt top edge and restriction to shading-only changes, and the earlier description of rock cliffs as blocks and rubble.

- Dirt layers follow nearly constant world elevation (`y`), with only slight natural waver, on every face regardless of its slope or turn. They must not follow the face's foot, lip or normalized up coordinate; level 7 must read as a cliff rather than a striped hillside.
- Behind a dirt face, the hill has a broad, deep body with a flat or slightly rounded top rather than a thin ridge. Grass rolls softly over the lip. Keep the medium-dark brown earth, low-contrast layers and darker foot; no rocks protrude from dirt faces.
- Sharp top edges belong to rock cliffs. The face itself is grey stone with a procedural pattern of cracks, fractured blocks and some vertical joints. Some loose rocks are allowed, but blocks must not hide the face or make it read only as a pile of rocks.
- Keep the existing cliff chances and cliff-bearing levels, everything inside the fence, simulation and saved data unchanged. Faces have no mesh folds, and trees and bushes stay off them.
- Both WebGPU (TSL node materials) and WebGL 2 show these features using procedural materials, with no new dependencies or texture files. Keep phone rendering costs bounded without a large triangle-count increase; compare levels 7 and 54 before and after. Geometry and material tests do not establish rendered appearance or phone frame time.

## Pip and Buddy models - 25 December 2026

FLOCK-159, approved by the owner. For Pip and Buddy this supersedes the shared dog model limits and the earlier look of their sculpts.

- Pip (an adult) and Buddy (between a puppy and an adolescent) each have their own model that matches the approved turnaround sheet in `art/references/dogs/` in shape, markings and hand-worked clay style. Each has a full-detail version for the 3D previews and a reduced version for the meadow.
- Buddy has no white chest or collar and no tufts there: his chest and neck are smooth, slim and black like the rest of his coat, so that he looks younger. The front of his chest is flat: it runs nearly straight from the throat down to between the front legs, without a bulge. This holds in every coat. The owner asked for it on 25 December 2026, and it supersedes the chest on `buddy-turnaround.png`. His white legs, paws, belly and tail tip stay. Pip keeps his ruff.
- Limits for these two dogs only: preview at most 30,000 triangles and 2 MB; gameplay at most 4,000 triangles and 384 KB. The other eight dogs keep their models and limits.
- Every existing movement, idle pose and bark works unchanged on the new models, at the same height and length as before.
- Meadow rendering uses baked textures only. The previews add a clay surface and a soft edge light in TSL on the game's renderer, on both backends.
- Saved alternate coats still recolour the fur and leave the eyes, nose, mouth, inner ears and paw pads alone. Saved data is unchanged.
- The Blender files are kept in the repository, and the starter-dog generator must not write over either dog.

## Dog ears and where dogs look - 25 December 2026

FLOCK-159, from the owner's review of the Pip and Buddy models. Presentation only: movement, herding, rules and saved data are unchanged.

- Pip's and Buddy's ears move as if they had weight. They react to the head and body (turns, starts, halts, the bounce of a walk or gallop) with a swing that settles, and never move by themselves. The ears of a dog that stands still are still.
- When Pip or Buddy lies on its back, its ears fall open: the folded ear partly backwards, the upright ear out to the side. The owner accepted this look on 26 December 2026.
- Pip or Buddy on its back lies on the ground with its head, its whole back from the shoulders to the rump, and its tail to the tip. No part floats or goes through the ground, also while the tail wags (owner's request, 26 December 2026).
- In the meadow a dog's head points at the nearest animal that is not delivered yet and is within 5 m, at most 45 degrees to either side of its upper body.
- Past 45 degrees the upper body of Pip and Buddy turns slightly too, and only for a large, lasting move of the animal to that side. The paws stay planted.
- A dog never looks more than 90 degrees from the way it faces. It looks ahead when the animal is behind it, and its head never flicks from one side to the other.
- Sitting, lying, barking and the other idle poses keep working. Reduced motion stops the ears' swing and the turn of the shoulders.

## Dog previews without the rollover - 25 December 2026

FLOCK-159, requested by the owner. In the kennel and crew previews no dog rolls over any more. Standing, sitting, play bow, lying down and scratching stay as they are. In the meadow dogs still roll over. This supersedes the rollover in earlier notes on the previews.

## Livestock size relative to Pip — 27 December 2026

FLOCK-217, owner decision: sheep are drawn at 1.75 times their previous size and cows at 1.5 times, keeping the model-variant and per-cow variation. Cows stay clearly larger than sheep. Pip and the other dogs keep their size.

Collision clearance grows with the drawn size, at 90% of the same factor, so animals do not visibly overlap or clip through gates, fences and bridges. Light contact between horns or wool in a crowd is acceptable, and so is a moderate squeeze at bridges, gates and pens; those are not retuned. All public levels 1–100 stay completable, hooves stay planted, and saved-profile keys and meaning do not change. See [gameplay sizes](systems/GAMEPLAY.md#livestock-size-and-clearance--27-december-2026).

## Splash artwork — 27 December 2026

FLOCK-211 supersedes the FLOCK-73 vignette above: use the owner-approved splash.webp as a full-bleed centered cover background. Preserve PiP and the upper-left title from 4:3 through 21:9 and in the rotated upright-phone frame. Bottom-corner cream recovery controls remain readable; image loading or failure never gates first paint or boot. Loading stages remain polite screen-reader announcements with decorative dots.

## Individual cow spots — 27 December 2026

FLOCK-218 supersedes the repeated painted body patterns of FLOCK-163. Every cow in a herd has its own spot pattern, including cows with the same coat colours. Keep the four approved colour schemes in `art/references/cow/` and `art/textures/cow/`, with broad, rounded patches and crisp clay edges rather than speckled noise. Keep the painted face, muzzle, udder, hooves, horns and eyelids.

The pattern follows the skin through movement and grazing, and stays the same when the same level restarts. Derive its seed from the level seed and animal ID without consuming the simulation's random sequence. Cows still use one instanced draw per visible pass, within the existing draw-call, triangle and texture-memory budgets, on WebGPU and WebGL 2. Sheep and dogs are unchanged. Rendered appearance and phone performance require device observation.

## Destination capacity permission — 28 December 2026

FLOCK-217, explicit owner permission: "Feel free to expand the size of the pen or barn to accommodate the larger animals when needed." This supersedes the earlier prohibition on retuning pens. Size destinations from the actual herd radii, preserve valid layouts and shared world geometry, and keep saved profiles unchanged. Full 65-animal delivery on levels 21 and 100 must settle with at most 0.05 m pair penetration and stop fruitless searching. Drawn sizes, dogs and the 0.9 clearance fraction stay unchanged.

## Approved raster app identity — 27 December 2026

FLOCK-221: approved 27 December 2026. This supersedes the green-background silver-head icon and SVG requirement in “Pip app identity (F-067)” above. Use the approved raster artwork: Pip's head and chest facing the viewer, blue sky, rolling hills, fence and red barn. `art/icon/pip-icon.png` is the square source; `art/icon/pip-icon-maskable.png` is the approved zoomed-out variant for round masks. Sources must not be edited by the resize tool. Supply raster PNGs at 16/32/48/96/120/152/167/180/192/512 pixels, plus a separate 512-pixel maskable PNG declared with purpose `maskable` in the relative-scope manifest. Use explicit Apple touch sizes and raster browser favicons. Resizing introduces no new artwork or runtime behavior changes. Device appearance remains subject to phone smoke checks.

## Preserve the destination approach — 28 December 2026

FLOCK-217, explicit owner permission: "Feel free to increase the size of the level to accommodate the larger pens/barns and animals." Keep the old destination doorway/front in place, grow the destination backwards and sideways, and extend terrain, field boundary and bounds to retain a walkable apron. Preserve the original play-area routes, obstacles, chokepoints and spawn anchors unless sideways destination growth requires clearance changes. Saved profiles and performance budgets stay unchanged.


## Herd movement after body enlargement — 28 December 2026 (FLOCK-224)

This section supersedes earlier stationary livestock turning and social approach to Pip. Livestock start standing with seed-deterministic varied headings and comfortable room based on drawn body size. Heading changes require measurable translation and a bounded body-scaled turn radius; grazing preparation may look with the head while the body holds still. Resting Pip does not attract livestock.

Ordinary separation uses comfortable space; collision clearance permits temporary compression at gates, bridges and inside destinations. Flocks recover space after leaving constrained ground. Herd pressure and speed scale with enlarged species, with controlled crossing speeds. After Pip disengages, animals retain their herding direction for at least ten seconds (currently twelve), extended by the existing Influence upgrade, decelerating before unattended browsing. Barriers and destination attendance still apply. Countdown, progression and saved profiles are unchanged; delivery measurements report balance effects rather than retuning them.

## Team preview preloading — 28 December 2026

FLOCK-223: prepare the saved team's preview models, renderer and first frame behind the loading splash, overlapping the remaining meadow setup. Reuse that renderer when the team dialog first opens so the dogs are already visible, without noticeable startup delay. Only the assigned lineup is preloaded. Reopening, changing dogs and closing retain their existing behavior. Preview failure must remain contained; owned rigs, geometry and GPU contexts must be released on disposal. No simulation or saved-profile changes are required. Device checks establish visible readiness and startup cost.

## Standalone portrait screen coverage — 28 December 2026

FLOCK-216 reopened: with iOS home-screen `black-translucent` status bars, the host root must reach at least `100vh` in portrait, as well as the rotated game frame. A percentage-height clipping root must not expose a bottom strip. Apply root coverage before bootstrap for the launch splash and retain it through menus and play. Paint uncovered host/root surfaces meadow green; retain the splash artwork and cream recovery card. Preserve rotated safe-area insets, landscape sizing and non-installed browser viewport sizing. Device appearance remains pending phone observation.

## Grazing movement and unattended crossings — 29 December 2026

FLOCK-225: grazing animals alternate quiet eating spells with slow steps to a nearby safe spot, then resume eating. Individual seeded schedules stagger the first departure and later cycles. Heads lower while eating and recover for walking; body turns still require translation. Existing grass-only muzzle/hoof checks apply.

Unherded wandering does not acquire bridge crossing intent, funnel steering, opening squeeze or crossing speed at bridges, gaps or gates. An animal may wander across physically clear ground at its ordinary wandering pace. Dog pressure (including bark), connected-flock pressure, travel carry and active companions retain existing herded opening behaviour. A crossing already committed under herding finishes toward its safe far bank even if pressure/carry ends or the animal stops on the deck; it does not drop its lane or resume grazing mid-crossing. Physical collision remains authoritative.

Preserve FLOCK-224 comfortable open-ground spacing, non-overlap, seeded standing starts, at least ten seconds of carry, herded speed and translating turns. Browse tuning lives in gameplay configuration with contracts. No saved-profile or dependency changes. Rendered grazing/walking transitions and phone feel remain pending device observation.


FLOCK-225 review clarification — 29 December 2026: the unherded restriction applies to approach/funnel assistance. Preserve existing safe packing inside destinations and on narrow bridge decks when herding stops, without positional jumps, ejection from pens/barns or rail snaps. Packing safety grants no crossing intent or crossing speed.

## One-way destination entrances — 29 December 2026

FLOCK-225 owner requirement: pens, fields and barns capture livestock once the entire physical body is inside the destination footprint. Every entrance is one-way for livestock: herding, bark, retained carry, wandering, grazing, companion holds, crowd forces and positional separation cannot release a captured animal. This applies at every accepted physical movement substep, for rotated destinations and all body sizes. Dogs may still enter and leave.

Entry does not itself award delivery: retain player attendance and companion permission for scoring. Captured but uncredited animals settle inward using the same reservations and gentle separation as delivered animals, clearing the entrance for subsequent arrivals and using available space without teleportation. Capture state is level-local and transient; the saved profile is unchanged. Device observation of crowded entry and settling remains pending.
