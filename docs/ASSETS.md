# 3D asset inventory and replacement

## Formats and build

| Stage | File or tool |
|---|---|
| Author | Blender `.blend` or the native project in another DCC. Blender can import an FBX handed off from another tool. |
| Source in Flock | glTF 2.0 Separate (`.gltf` with its sidecars) or a self-contained `.glb` for dog slots. Keep the export together in its own folder under `art/models/`. |
| Game | A self-contained, content-hashed `.glb` under `dist/assets/`, shared by Dev and release. Three.js loads it through GLTFLoader. |
| Metadata | [Model catalog](../art/catalog.json) for binding names, required attributes and clips, provenance and budgets. Procedural coefficients and migration-era asset data remain in [src/assets](../src/assets/catalog.json). |

The game build packs and embeds dependencies without Blender at CI time. The compiler uses Node 22.12 or newer and the pinned Khronos glTF Validator from the lockfile. The manifest `dist/assets/flock-model-manifest.json` records source/dependency paths, triangle counts, sizes, hashes and runtime GLBs. Vite serves the same baked GLBs in local Dev and starts a full refresh after a valid export.

## Live DCC assets

| Slot | Blender file | Export and runtime contract |
|---|---|---|
| `butterfly` | [butterfly.blend](../art/blender/butterfly.blend) | `Butterfly` root, `ButterflyBody` centered at origin, `WingHinge` and its child `ButterflyWing`. Model the right wing pointed along +X with its local center offset along +X. Export the looping `Flutter` action as local Z rotation on `WingHinge`. The renderer mirrors the wing and uses its existing instance palette. |
| `pasture-rock` | [pasture-rock.blend](../art/blender/pasture-rock.blend) | `PastureRock` mesh root with normals and vertex colors. Keep it grounded and inside the unit XZ disk so it matches the world collision footprint. |
| `meadow-bush` | Import the [bush glTF](../art/models/environment/meadow-bush/meadow-bush.gltf) into Blender | `MeadowBush` root with `BushBark` and `BushLeaves0`, `BushLeaves1`, `BushLeaves2`. Keep the names and UVs for the shared Flock materials and retain its base at ground level. |

## Dog export and replacement

Each of the ten kennel catalog IDs has two independent DCC exports at `art/models/actors/dogs/<catalog-id>/gameplay.glb` and `art/models/actors/dogs/<catalog-id>/preview.glb`. The folder names are `buddy`, `pip` and `dog-3` through `dog-10`. A new adoption uses the pair for its catalog ID. Pip and Buddy are modelled from approved turnaround sheets (see [Pip and Buddy](#pip-and-buddy--25-december-2026)); the other eight are the initial game sculpts. The ten characters vary in silhouette and coat within the current kennel roster.

1. Import the GLB you want to replace in Blender using **Bone Dir → Blender** to preserve the rig's local axes and **Merge Vertices** to weld the surface across UV seams. Keep a local `.blend` as the editable working file. For an FBX handoff, move the replacement surface onto the existing armature and check its weights on the named bones.
2. Keep a single continuous indexed, skinned mesh named `DogMesh`, with one material and one primitive. The scene root is `Dog`, with `DogMesh` and the `Rig` skeleton as direct children. Use metres, +Y up and local +Z forward in the glTF export. Keep mesh and root transforms at identity and the bones' local rest axes and scales unchanged.
3. Retain `Body`, `Tail`, `Head` and the four `ForeLeftUpper`, `ForeRightUpper`, `HindLeftUpper` and `HindRightUpper` leg roots under `Rig`. Keep `EarLeft`, `EarRight` and `Jaw` under `Head`. Each upper leg has the corresponding `Lower` child and that bone has the corresponding `Paw` child. The two links of each leg have equal lengths measured down local −Y. The animator runs the existing motion curves on this hierarchy. The links may be shorter than the shared 0.385 m so that the elbow and knee sit inside a straight leg; the animator then slides the shoulder or hip towards the paw to keep the stride.
   Four more bones are optional: `Chest` under `Body`, `TailTip` under `Tail`, and `EarLeftTip` and `EarRightTip` under their ear bones, with neutral axes like the rest. The ears swing as a pair, so give both a tip or neither; the build rejects a model with only one. The animator moves them when they are there and poses the other bones the same without them. Give the last bone of each chain the custom property `flockBoneEnd`, its end as `[x, y, z]` metres from its joint in glTF axes, because a glTF bone has no length. The game swings an ear tip along it; the tests and preview tools use it for the tail too.
4. Bake the default coat and face and sole details into an embedded PNG albedo on the first UV map. The preview export also needs an embedded fur normal PNG on that UV map and sculpted tail feathers. To support saved alternate coats, set the mesh object's `flockCoatMask` custom property to boolean true. The second UV map carries base and patch weights in U and V in the GLB, and the third carries the cream weight in U. Zero weight preserves painted eye, nose and paw-pad color. Blender flips UV V on import and export. Preserve the two secondary maps when reshaping an existing dog.
5. Export **glTF Binary**, **+Y Up**, **Custom Properties**, **Active Scene**, with **Remove Armature Object** off and animations disabled. Replace only the intended file and run `npm run assets:check`. The checked-in exporter applies the relevant options.

   ```sh
   blender --background my-pip-preview.blend --python-exit-code 1 \
     --python scripts/export-gltf.py -- art/models/actors/dogs/pip/preview.glb --no-animations
   ```

The eight starter exports use 1,790 gameplay triangles and 6,400 preview triangles. The build validates the caps and the binding contract in the [model catalog](../art/catalog.json). A rebuild updates the content hash for the changed dog and variant. Follow the [tool catalog](../scripts/README.md) if you need to regenerate the starter sculptures.

## Pip and Buddy — 25 December 2026

FLOCK-159. Both dogs are modelled from the turnaround sheets the owner approved, [Pip's](../art/references/dogs/pip-turnaround.jpg) and [Buddy's](../art/references/dogs/buddy-turnaround.png). [Making a character model](agents/model-creation.md) describes the workflow.

| Item | Where |
|---|---|
| Blender files | `art/blender/dogs/{pip,buddy}-{gameplay,preview}.blend`, with packed textures |
| Exports | `art/models/actors/dogs/{pip,buddy}/{gameplay,preview}.glb`, the same slots as before |
| Sculpt source | [scripts/blender/collies.py](../scripts/blender/collies.py), built by [scripts/build-collie-models.py](../scripts/build-collie-models.py) |
| Limits | `dogs.overrides` in the [model catalog](../art/catalog.json): gameplay 4,000 triangles and 384 KB, preview 30,000 triangles and 2 MB. The other eight dogs keep the shared limits |

- **Rig.** The shared hierarchy and neutral rest axes stay, so the existing motion data drives both dogs. Each sculpt has its own joints (`joints` in `collies.py`):
  - **Legs.** The four elbows and knees sit in the middle of the leg, with the hip above the paw and two equal links as long as that takes (0.33 to 0.34 m). In the stand Pip's elbow is 11 cm from the outer skin and 11 and 12 cm from the front and back; his knee is 13, 17 and 17 cm.
  - **Chest.** `Chest` bends the back 8 cm ahead of the middle of the body when a dog looks far to one side. It takes over from `Body` gradually between 18 cm behind and 32 cm ahead of the middle (`CHEST_JOINT` and `CHEST_BLEND` in `dog_rig.py`), so the whole back shares the bend. The bones under `Rig` stay where they were: the animator moves the head and the fore shoulders along with the chest.
  - **Tail.** `TailTip` starts inside the brush, about three fifths of the way along, and reaches the tip.
  - **Ears.** Each ear bone starts where its ear leaves the skull, and its tip bone at the fold of the tipped ear or halfway up the upright one. They run through the wall of the ear, because its cup is hollow. The skin at the base of the ear belongs wholly to `Head`. `EarLeft` or `EarRight` takes over gradually on the way up its bone, and the tip bone holds everything from its joint on. No vertex shares the head and a tip bone.

  The sculpt is made in the runtime standing pose and un-posed through its skin weights to the bind pose.
- **Gameplay** uses the baked albedo and normal map on the stock material.
- **Preview** adds a roughness map (glossier nose and eyes) and the `clay` TSL patch: fine relief, uneven roughness and a soft edge light. `createDogModel` applies it only to a preview whose mesh has the `flockClay` custom property set to true. Its values are `material.clay` in [dog-rig.json](../src/assets/actors/dog-rig.json).
- **Alternate coats** use the same `flockCoatMask` weights as the other dogs. Their colour edges are painted across triangles, so the mesh also has `flockPaintedBorders` set to true: the recolour (`paintedCoat` in `flock-node-materials.js`) then reads from the albedo how much of the fur is dark or pale, or colour edges would glow. It also leaves alone texels that are darker than fur (nose, lips), redder than fur (inner ears, mouth) or the white of an eye. Keep new paint within those limits: fur is at least 0.4 times as bright as the dark coat and its red at most 1.2 times its green, in linear light.
- **One-sided.** The sculpts are closed, so the material draws only front faces (`use_backface_culling` in Blender).
- **Buddy's chest.** Chest, neck and nape are smooth and black, and the front runs nearly straight from the throat to between the front legs. The colour is the same in the texture and in the coat weights, so an alternate coat has no pale patch there either. This replaces the white fluff on his sheet at the owner's request; Pip keeps his sculpted white ruff.
- **Known limits.** In a gathered gallop the fore paws pass through the thighs, because the body is short for the stride. Buddy's belly dips 3 to 4 cm into the ground when he lies down. The upright ear and the wall of the tipped one are thin, so their bones have only 2 to 3 cm of clay on either side.
- **Editing.** A change made by hand in a `.blend` is exported with `export-gltf.py --no-animations --compact`. Running `build-collie-models.py` afterwards replaces both files, so carry lasting changes into the script or stop using it for that dog. `generate-dog-models.py` refuses Pip and Buddy.

## Inventory

The inventory below tracks the full migration. The registered DCC slots above are active in the game. The dogs use the GLBs above with the existing motion data. Livestock, the remaining wildlife, and the other scenery and effects still use legacy recipe data or procedural generation.

| Catalog ID or existing source | Content | Main consumers | Ticket |
|---|---|---|---|
| `dog-rig` | Named pivot reference, coat palette and legacy standalone sculpt parameters | Dog pose evaluator, coat variants and standalone tooling | F-ASSET-003 |
| `dog-motion`, `dog-preview` | Stand, sit, play bow, lie, scratch, roll, walk, gallop and bark curves and durations. Idle and turn controls, foot-contact recovery, preview entrance/exit, framing, lighting and contact shadow | Meadow dog poses, kennel and crew previews | F-ASSET-003 |
| `livestock-rigs`, `livestock-motion` | Sheep, cow, drone, generated cow coat maps and horn/profile controls. Leg/head pivots, stepping, turn, grazing, blink, ear, chew, tail, drone hover and rotor curves | Instanced herd, gesture and shadow materials, helper renderer | F-ASSET-003 |
| `wildlife-rigs`, `wildlife-motion` | Birds, butterflies, squirrels and rabbits. Body pieces and wing shapes, color variants, flight, landing, hops, foraging, flap and gait controls | MeadowNature, wildlife movement and instancing | F-ASSET-003 |
| `materials` | Enamel, clay, cyan and brass profiles, palettes, clay/wood/bark/foliage texture recipes | Animals, drone, scenery and vegetation meshes | F-ASSET-004 |
| `scenery`, `tree-wood` | Reusable barn and fence prefabs, active post/rail fence pieces, bridges and supports, flowers, bushes, trees with trunk and branch profiles and canopy variants | Scenery batching, cutaway structures, deck-conforming surfaces and shadow casters | F-ASSET-004 |
| `gates` | Timber and stone gate pieces, pivots, sliding panels and indicators, stone-wall variants | Gate and stone-wall views, static and dynamic shadow casters | F-ASSET-004 |
| `meadow`, `pasture`, `plant-clumps` | Terrain mesh sampling and grass/soil materials, hill silhouettes, road/bank surfaces, goal highlights and the active meadow barn walls, roof, trim and floor, rough-pasture clumps and outcrops, edge grasses, bark ring templates | Terrain and pasture views, meadow renderer, cutaway, surface and goal views | F-ASSET-004 |
| `water`, `rain` | River stones and wakes, reeds and water grasses, puddle and splash templates, wetness, flow appearance and rain streaks by severity | Water effects, river details and vegetation, precipitation view | F-ASSET-004 |
| `feedback`, `src/config/presentation.json` | Halo, goal pointer, bark and confetti materials and movement. Existing effect counts, lifetimes, camera/light settings and shadow limits | Meadow renderer and surfaces | F-ASSET-004 |
| `cloud`, `legacy-robot-effects` | Deferred cloud quads, projected shadows and motion, and the hover glow and tail-light palettes of the retired pre-kennel dog models | Dormant atmosphere and legacy feedback modules | F-ASSET-004 |
| `src/config/terrain.json`, `src/world/`, and Three.js view algorithms | Authoritative land/water/deck fields, seed and placement, world collision shapes, mesh construction and shader implementations | Simulation, navigation and renderer | F-ASSET-001 boundary |

The renderer builds the active barn and fences from generated meadow dimensions. The standalone `createBarn` and `createFence` prefabs remain available to source consumers. Their prefab-only fields may be omitted from a game bundle.

## Compatibility contract

| Interface | Rules for compatible edits |
|---|---|
| Space | Metres, +Y up, local +Z forward for character recipes. Rotation and angular motion values use radians unless named or marked otherwise. Mesh parts use local XYZ offsets and existing Euler order. |
| Pivots and attachments | Keep the dog rig at its ground origin and keep the named body, head, jaw, tail and limb hierarchy. Keep the two dog limb links equal along local −Y for foot placement, wing hinge origins, and the gate panel’s origin at its barrier endpoint. The panel slides along its local X axis by the passage width. Attachment coordinates are presentation transforms. |
| Pose and timing | Preserve state/address keys and sequence ordering in the contracts. Motion values are evaluated at the current gait phase or elapsed seconds. Gait choice, velocity, idle selection, event dispatch, contact constraints, transition interruption and terrain alignment remain runtime decisions. |
| LOD and variants | Dogs use independent gameplay and preview exports per kennel catalog ID. Both exports bind the same motion interface. Livestock keep instancing-compatible mesh layouts. Vegetation uses seeded variant and maturity selection. |
| World links | World and simulation own occupancy, route finding, collision sizes, crossing support, gate state and rewards. Scenery render templates use the dimensions, endpoints and terrain samples supplied by those systems. Compatibility requires visual alignment with those footprints. |
| Materials and rights | Preserve material and palette IDs, transparency semantics, shadow ownership and shared texture dependencies. Catalog records project-origin material under the repository's existing terms. Add provenance and applicable license terms for any external asset before including it. |
| Resource ownership | Shared tree and livestock resources still use the renderer's cache. Preview rigs and per-level water, shadow and scenery buffers follow their existing disposal paths. Changing an authored value must preserve the appropriate instance and batching budgets. |

Keep the registered root, mesh, socket, material and clip bindings stable. Instanced assets use one triangle primitive per bound mesh. A new binding or a new asset slot requires renderer integration. Keep character roots at the ground origin and export metres, +Y up and +Z forward. Avoid external URLs and required glTF extensions.

## Swap, preview and rollback

1. Open the matching Blender file or import the slot's glTF into your DCC. Edit the mesh, materials or keyframes while keeping the slot contract. For an FBX handoff, import the FBX into Blender, then normalize names, pivots and orientation before export.
2. Export **File → Export → glTF 2.0** with **glTF Separate**, **+Y Up**, and animations enabled for animated assets. Export a single active asset scene and include the adjacent binary and image files. Keep the catalogued path. For repeated exports, use the checked-in Blender script. Blender 4.3.2 was used to verify the samples.

   ```sh
   blender --background art/blender/butterfly.blend --python-exit-code 1 \
     --python scripts/export-gltf.py -- art/models/actors/butterfly/butterfly.gltf
   ```

3. Run `npm run assets:check`, then `npm run dev` and preview the asset in the meadow. Use `npm run build:dev` or `npm run build` to package and verify the output. Check the GLB path and digest in the model manifest. The recipe manifest continues to cover procedural and migration-era inputs.
4. Commit the exported file and its dependencies together. To roll back, restore that set from the last accepted revision and rebuild.

## Cutover comparison

Compare against `08bc1a977a00d9e1a59cd779e20ef4938e88477d`. Use public meadows 1, 6, 20, 32, 50 and 100 with campaign seeds, then exercise the kennel and crew screens with adult Pip, Buddy and a variant coat. Check a flat meadow, rolling terrain, a bridge, wood gates, a barn and rainy water. Use meadow 32 for an operable stone gate in rain. Exercise a bark, idle-to-gait transition, grazing, bird movement, butterfly flap, gate motion, weather and a meadow restart.

Use an iPhone 13-class iOS Safari device and a Pixel 6-class Android Chrome device in portrait and landscape. Compare the same viewport, level, seed and input sequence with three warm runs and three cold loads per build. Allow up to 5% increase in p95 frame interval and peak memory, 10% in median time to interactive, and 5% in transfer bytes. Identical scenes should retain draw call, triangle, geometry and texture counts. Check that silhouettes, contact points, animation timing and traversable boundaries match. A software-rendered desktop comparison provides separate evidence. Native-device observations are required before cutover acceptance.

On 4 December 2026, Novy approved a transfer allowance of approximately 20% for the DCC build over the recipe-based revision `8828cb8537f58438b9c29a02bb96266464090dbb`. Measured gzip transfer increased 18.88% in Dev and 19.83% in release across HTML, CSS, JavaScript, and GLB. The physical-device comparison and the other cutover criteria remain open. [Dev publication record](validation/F-ASSET-005-dev-publication.json)

## Non-dog Blender pipeline — 26 December 2026

FLOCK-154 uses `art/blender/<asset-id>.blend` (or a category subfolder) for editable sources, `art/textures/<asset-id>/` for generated PNG maps, and `art/models/<category>/<asset-id>/gameplay.glb` for exports. An asset with a preview also has `preview.glb` beside gameplay. Sheep and cow (FLOCK-162/163) will each have one skinned gameplay GLB and no preview; this task creates neither model. Large binaries are stored as plain Git files. Git LFS requires the human's approval.

Run from the repository root with Blender 5.2 (bundled Python/NumPy); no extra dependencies:

```sh
blender --background art/blender/example.blend --python-exit-code 1 \
  --python scripts/export-gltf.py -- art/models/actors/example/gameplay.glb \
  --bake-textures art/textures/example --no-animations
```

The active scene's meshes need non-overlapping UVs on the first UV map (smart projection is generated when absent). Shader materials should describe dielectric surfaces with base color, tangent-space normal and roughness; unsupported properties such as transmission, emission, metallic surfaces and displacement are outside this three-map contract. Cycles CPU bakes unlit diffuse color, tangent normals and roughness to PNG, then connects image inputs to glTF-compatible Principled materials. Maps are embedded in the GLB; standalone PNGs remain available for inspection. The command changes only the in-memory scene and writes exports and textures, never the source `.blend`. Skin weights and armatures remain in the export. Bake time depends on mesh and image size; `--texture-size` defaults to 1024.

For an asset with a preview, add `--preview path/to/preview.glb --gameplay-ratio 0.5`. One command bakes once, exports full detail first, then applies mesh decimation for gameplay. Omit `--preview` for gameplay-only assets: no decimation is applied. Inspect reduced skin weights and silhouette before accepting art. Existing dog exports retain their specialized sculpt bake workflow; the shared bake module now also supports Blender shader graphs.

A catalog asset may name `"reference": "sheep"` or `"reference": "cow"`. `npm run assets:check` then compares exported rest-scene height (Y) and length (Z), including node transforms, against [recorded dimensions](../art/reference-dimensions.json), with a relative tolerance of 10% on each dimension. Empty geometry and unknown references fail with the asset ID. Entries without a reference are unaffected; add the reference when the new livestock exports exist. Use identity mesh/rest transforms for skinned sources; animated poses are not measured.

Regenerate the recorded dimensions with `node scripts/measure-livestock.mjs`. This reads `src/assets/actors/livestock-rigs.json`, recreates the primitive vertices, sculpt displacement, horn bends, rotations, head/leg pivots and species scale used in `src/rendering/models.js`, and writes `art/reference-dimensions.json`. It measures the neutral pose, including feet, horns and tail; it does not measure animated gestures or a collision footprint. Review reference changes when runtime recipes change.

Device appearance and animation checks remain pending for future model consumers.

## Asset budgets — 26 December 2026

FLOCK-155 adds build-time budgets only; no runtime or dependency changes.

The authoritative limits are `families`, `instanceCounts` and `setBudget` in [art/catalog.json](../art/catalog.json). Each export must name a family; omitted variant means gameplay. Unknown families fail. Future families are inert until an asset names them. Existing dog-specific triangle/byte limits remain additional, tighter checks for the starter dogs. Family limits cannot be relaxed by entry overrides.

| Family | Gameplay / preview triangles | Gameplay / preview bytes | Max texture edge, gameplay / preview | Texture count, gameplay / preview | Materials / draws (both variants) |
| --- | ---: | ---: | ---: | ---: | ---: |
| dog | 4000 / 30000 | 393216 / 2097152 | 512 / 1024 | 2 / 3 | 1 / 1 |
| sheep | 2400 / 9000 | 262144 / 524288 | 512 / 1024 | 1 / 2 | 1 / 1 |
| cow | 3200 / 12000 | 524288 / 1048576 | 512 / 1024 | 4 / 4 | 1 / 1 |
| butterfly | 600 / 1200 | 32768 / 65536 | 256 / 256 | 0 / 1 | 2 / 2 |
| rock | 240 / 480 | 24576 / 49152 | 256 / 256 | 0 / 1 | 1 / 1 |
| bush | 2600 / 4000 | 98304 / 196608 | 512 / 512 | 0 / 1 | 4 / 4 |
| tree | 1800 / 4000 | 196608 / 393216 | 512 / 1024 | 2 / 2 | 2 / 2 |
| scenery | 4000 / 8000 | 262144 / 524288 | 512 / 1024 | 2 / 2 | 4 / 4 |
| wildlife | 1200 / 4000 | 131072 / 262144 | 512 / 512 | 1 / 1 | 1 / 1 |
| vegetation | 240 / 480 | 32768 / 65536 | 256 / 256 | 1 / 1 | 1 / 1 |

Sheep and cow gameplay exports must be skinned, with a single primitive/draw per species, suitable for instancing. The cow's four coat layers share that draw: four embedded images/texture objects maximum, not four materials. These caps allow 115,200 sheep and 54,400 cow triangles at 48 sheep and 17 cows, below the existing bush workload of 312,320 triangles at the planning count. A 512-square RGBA8 layer with mips costs about 1.33 MiB; all four cow layers cost about 5.33 MiB. Keep normal/roughness maps within the same texture count. These are phone planning ceilings, not measured phone frame-rate guarantees. ADR 0003's WebGL 2 fallback remains the limiting target.

Whole-set ceilings: **10,944,512 uncompressed GLB bytes** (the existing catalog ceiling, unchanged), **64 MiB estimated GPU storage**, and **1,500,000 instanced triangles**. Sum every catalog export, including deferred previews: geometry/textures once per export; instance transforms at 64 bytes and bone matrices at 64 bytes per joint per instance. Charge every registered dog export for three dogs even though they cannot all appear together. This deliberately overestimates resident catalog use. Scenery planning counts per export: butterfly 64, rock 256, bush 128, tree 128, scenery 256, wildlife 64, vegetation 2048. New exports consume the remaining total, rather than reserving space while absent. These are explicit planning envelopes, not claims that procedural placements are runtime-clamped to those counts; consumers must check their maximum placements when registering assets.

GPU estimation charges the whole embedded binary buffer (including encoded image bytes, conservatively), plus each texture object (and each unused image) decoded as RGBA8 with a full mip chain. Thus packed images cannot hide texture memory behind compression. Counts include unused embedded images and texture objects; the largest edge includes both width and height. Draws count mesh primitives at every mesh node. GPU driver allocation, shader programs, framebuffers, shadows, terrain and procedural recipe geometry/textures are outside this **authored GLB set** estimate. Runtime peak memory/FPS still need real phone measurement; this is not a whole-process memory measurement.

Repeat baseline with `npm run assets:check` (Node 22.12+ and installed locked dependencies). It reads catalogs and exports, validates, and prints each asset's triangles, bytes, texture edge/count, materials, draws, GPU estimate and instance count; it writes no files. Both builds enforce the same family and set caps and put measurements in the model manifest. On this worktree: 23 GLBs, **7,662,548 bytes**, **51,716,261 estimated GPU bytes**, **741,674 instanced triangles**, and 19 procedural sources at **11,006 gzip bytes**. Current assets leave about 14.7 MiB GPU headroom. Pip/Buddy measure 3,898/3,900 gameplay triangles and 28,500 preview triangles, with 512/1024-square textures (two/three embedded maps); eight starter dogs measure 1,790/6,400 triangles. Existing untextured rock/butterfly/bush measure 80/280/2,440 triangles. The limits preserve those measured assets with modest headroom; they do not justify filling every family cap simultaneously.

### Transfer allowance remains a separate approval gate

The 4 December approval above remains **approximately 20% over recipe revision `8828cb8537f58438b9c29a02bb96266464090dbb`**. It does not approve the catalog's uncompressed capacity. The [source validation record](validation/F-ASSET-005-source-validation.json) gives recipe gzip HTML/CSS/JS baselines of 279,482 release and 401,072 Dev bytes (recipe build had no GLBs). Integer 20% ceilings are 335,378 and 481,286 bytes.

For a reproducible conservative whole-set transfer check, run `npm run build`, then `npm run assets:check -- --transfer release`; use `npm run build:dev` followed by `npm run assets:check -- --transfer development` for Dev. The option requires the matching freshly built `dist/`. It sums per-file gzip of every HTML/CSS/JS/GLB, including deferred downloads, excludes fonts/audio/images/manifests as in the historical comparison, and fails above the unchanged approved ceiling. It reads dist and writes nothing. Ordinary `assets:check` enforces model budgets without requiring a build.

Measured release whole-set transfer here is **6,001,284 gzip bytes**, already above the approved ceiling before new herd exports. This is a full catalog download envelope, not an initial page-load trace. **The current set and any plan to ship additional models need human approval for a larger transfer allowance, or payload reduction/re-scoping to meet the original allowance. No increase is approved by FLOCK-155.** The optional transfer check intentionally fails. Adding caps adds no GLB/network payload. The device comparison and memory criteria above remain pending.
