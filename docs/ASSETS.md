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

## Sheep — 27 December 2026

FLOCK-162, with the black sheep's colours (FLOCK-214) and the cream sheep (FLOCK-215). Modelled from the approved [turnaround](../art/references/sheep/) and variants sheet. There is one gameplay version and no preview.

| Item | Where |
|---|---|
| Blender file | `art/blender/sheep.blend`, with packed textures. The hidden collection `Full sculpt` holds the sculpt with its shader materials |
| Export | `art/models/actors/sheep/gameplay.glb`: one skinned mesh, one material, 2,398 triangles |
| Maps | `art/textures/sheep/`: the four coats, normal and roughness at 512 px, baked from the sculpt and embedded in the GLB. [Provenance](../art/textures/sheep/provenance.md) covers the Antigravity wool and clay tiles behind them |
| Sculpt source | [scripts/blender/sheep.py](../scripts/blender/sheep.py), built by [scripts/build-livestock-models.py](../scripts/build-livestock-models.py) |
| Limits | `families.sheep` in the [model catalog](../art/catalog.json) |

A replacement of any herd species must keep this contract:

- **Skeleton.** The 20 bones of [ADR 0005](adr/0005-skinned-instanced-livestock.md) with neutral rest axes, at most four weights per vertex, hooves on the ground at `y = 0` and the nose towards +Z. Bone custom properties give what a glTF bone lacks: `flockBoneEnd`, the end of each `Lower` leg bone from its joint, in glTF axes, and `flockBoneAxis`, the hinge of each eyelid.
- **Coats.** The base color map is a grid of equal cells, one coat each, read left to right and then down. The mesh custom property `flockCoatGrid` gives its columns and rows. The normal and roughness maps are shared by all coats and use the whole UV square. The exported material shows the whole grid; Blender shows the first coat.
- **Variants.** The second UV map marks the skin: U is how much wool swells there, V is the number of the horn set, 0 off the horns. `skinned.<species>.variants` in `livestock-motion.json` gives each variant its coat, visual scale, wool swell in metres and, as `accessory`, the horn set it shows (0 for none). All variants of a species share one mesh and one draw call.
- **Size.** The model keeps the recorded height and length of the recipe animal (`"reference"` in the catalog): the sheep without its horns, the cow with its short ones, because the recipe cow has horns. Variant size and swell are visual only.

## Cow — 27 December 2026

FLOCK-163. Modelled from the approved [turnaround and variants sheet](../art/references/cow/) and built like the sheep, to the same contract.

| Item | Where |
|---|---|
| Blender file | `art/blender/cow.blend`, with packed textures and the hidden `Full sculpt` collection |
| Export | `art/models/actors/cow/gameplay.glb`: one skinned mesh with head, udder, tail and three pairs of horns, one material, 3,196 triangles |
| Maps | `art/textures/cow/`: the four coats, normal and roughness at 512 px. [Provenance](../art/textures/cow/provenance.md) covers the four Antigravity hide pictures |
| Sculpt source | [scripts/blender/cow.py](../scripts/blender/cow.py) |
| Limits | `families.cow` in the [model catalog](../art/catalog.json) |

- **Horn sets.** 1 is short and curved (A), 2 long and wide (B), 3 stubby (D). The tan cow (C) has none. The other sets shrink to a point in the vertex shader, which costs a few hidden triangles and no extra draw.
- **Coats in a grid, not a texture array.** [ADR 0005](adr/0005-skinned-instanced-livestock.md) planned array layers and was amended on 27 December 2026. The coats are cells of one 512 px map, as for the sheep: a core glTF material can't hold a texture array, so the game would have to decode, copy and upload the coats again while loading, and both species would need their own shader path. A coat has 256 px, about 100 texels a metre, which is more than the screen shows at play distance. The coat is still picked by a per-instance number from the same seeded choice.
- **Shared relief.** The coats share one normal map, so the patches are colour only and all four cows have the same locks on the forehead.

### Individual cow spots — 27 December 2026

FLOCK-218 supersedes the four repeated body patterns at runtime. The approved four base/patch colour schemes remain; the existing coat atlas supplies the painted face, muzzle, udder, hooves, horns and eyelids. TSL generates broad, rounded body patches from bind-pose position and a per-cow seed, with crisp clay edges rather than fine noise. Spots follow the animated skin. The level seed and animal ID determine each cow's pattern without advancing simulation randomness, so a restart preserves it.

The seed occupies the previously unused fourth component of the herd's coat texel. The GLB, geometry, coat grid, normal and roughness maps and their memory budgets are unchanged; cows retain one instanced draw per visible pass. No new texture is uploaded for a pattern. Both WebGPU and WebGL 2 share this material path. The source hide pictures remain the colour and clay-style reference, while their repeated body layouts no longer define runtime spots. Sheep and dogs are unaffected. Asset checks establish resource budgets, not rendered appearance or phone frame time.

## Inventory

The inventory below tracks the full migration. The registered DCC slots above are active in the game. The dogs use the GLBs above with the existing motion data. The sheep and the cow use their GLBs with [the skinned herd path](#sheep--27-december-2026). The remaining wildlife and the other scenery and effects still use legacy recipe data or procedural generation.

| Catalog ID or existing source | Content | Main consumers | Ticket |
|---|---|---|---|
| `dog-rig` | Named pivot reference, coat palette and legacy standalone sculpt parameters | Dog pose evaluator, coat variants and standalone tooling | F-ASSET-003 |
| `dog-motion`, `dog-preview` | Stand, sit, play bow, lie, scratch, roll, walk, gallop and bark curves and durations. Idle and turn controls, foot-contact recovery, preview entrance/exit, framing, lighting and contact shadow | Meadow dog poses, kennel and crew previews | F-ASSET-003 |
| `sheep` | The skinned sheep: mesh, 20 bones, four painted coats and ram horns | Instanced herd | FLOCK-162 |
| `cow` | The skinned cow: mesh, 20 bones, four painted coats and three horn sets | Instanced herd | FLOCK-163 |
| `livestock-rigs`, `livestock-motion` | Recipe sheep and cow (drawn only when their GLB is not loaded), drone, generated cow coat maps and horn/profile controls. Leg/head pivots, stepping, turn, grazing, blink, ear, chew, tail, drone hover and rotor curves | Instanced herd, gesture and shadow materials, helper renderer | F-ASSET-003 |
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

FLOCK-154 uses `art/blender/<asset-id>.blend` (or a category subfolder) for editable sources, `art/textures/<asset-id>/` for generated PNG maps, and `art/models/<category>/<asset-id>/gameplay.glb` for exports. An asset with a preview also has `preview.glb` beside gameplay. Sheep and cow (FLOCK-162/163) each have one skinned gameplay GLB and no preview. Large binaries are stored as plain Git files. Git LFS requires the human's approval.

Run from the repository root with Blender 5.2 (bundled Python/NumPy); no extra dependencies:

```sh
blender --background art/blender/example.blend --python-exit-code 1 \
  --python scripts/export-gltf.py -- art/models/actors/example/gameplay.glb \
  --bake-textures art/textures/example --texture-size 512 --no-animations
```

With `--bake-textures` or `--preview`, only meshes visible in the active view layer and enabled for render are baked and exported; a plain export keeps every object. Preview reduction rejects shape keys before writing outputs and makes linked mesh data single-user. The active scene's meshes need non-overlapping UVs on the first UV map (smart projection is generated when absent). Shader materials should describe dielectric surfaces with base color, tangent-space normal and roughness; unsupported properties such as transmission, emission, metallic surfaces and displacement are outside this three-map contract. Cycles CPU bakes unlit diffuse color, tangent normals and roughness to PNG, then connects image inputs to glTF-compatible Principled materials. Maps are embedded in the GLB; standalone PNGs remain available for inspection. The command changes only the in-memory scene and writes exports and textures, never the source `.blend`. Skin weights and armatures remain in the export. Bake time depends on mesh and image size; `--texture-size` defaults to 1024.

For an asset with a preview, add `--texture-size 1024 --preview path/to/preview.glb --gameplay-ratio 0.5 --gameplay-texture-size 512`. One command bakes once, exports full detail and 1024 maps first, then downsamples unique maps to 512 and applies mesh decimation for gameplay. Gameplay PNGs are saved under the bake directory's `gameplay/` subfolder, preserving preview PNGs. The gameplay size requires baking and preview and must be positive and no larger than the bake size. Omit `--preview` for gameplay-only assets: no decimation is applied. Inspect reduced skin weights and silhouette before accepting art. Existing dog exports retain their specialized sculpt bake workflow; `scripts/blender/material_bake.py` handles Blender shader graphs separately.

A catalog asset may name `"reference": "sheep"` or `"reference": "cow"`. `npm run assets:check` then compares exported rest-scene height (Y) and length (Z), including node transforms, against [recorded dimensions](../art/reference-dimensions.json), with a relative tolerance of 10% on each dimension. Empty geometry and unknown references fail with the asset ID. Entries without a reference are unaffected; add the reference when the new livestock exports exist. Use identity mesh/rest transforms for skinned sources; animated poses are not measured.

Regenerate the recorded dimensions with `node scripts/measure-livestock.mjs`. This reads `src/assets/actors/livestock-rigs.json`, recreates the primitive vertices, sculpt displacement, horn bends, rotations, head/leg pivots and species scale used in `src/rendering/models.js`, and writes `art/reference-dimensions.json`. It measures the neutral pose, including feet, horns and tail; it does not measure animated gestures or a collision footprint. Review reference changes when runtime recipes change.

Device appearance and animation checks remain pending for future model consumers.

## Asset budgets — 26 December 2026

FLOCK-155 adds build-time budgets only. The authoritative limits are `families`, `instanceCounts` and `setBudget` in [art/catalog.json](../art/catalog.json). Each export names a family; omitted variant means gameplay. Unknown families fail. Families without exports consume no budget. Entry caps remain additional checks and cannot relax family caps.

| Family | Gameplay / preview triangles | Gameplay / preview bytes | Texture edge gameplay / preview | Texture count gameplay / preview | Materials / draws |
|---|---|---|---|---|---|
| dog | 4000 / 30000 | 393216 / 2097152 | 512 / 1024 | 2 / 3 | 1 / 1 |
| sheep | 2400 / 9000 | 1048576 / 2883584 | 512 / 1024 | 3 / 3 | 1 / 1 |
| cow | 3200 / 12000 | 1572864 / 4456448 | 512 / 1024 | 6 / 6 | 1 / 1 |
| butterfly | 600 / 1200 | 524288 / 2621440 | 256 / 1024 | 6 / 6 | 2 / 2 |
| rock | 240 / 480 | 262144 / 262144 | 256 / 256 | 3 / 3 | 1 / 1 |
| bush | 2600 / 4000 | 2097152 / 5505024 | 512 / 1024 | 12 / 12 | 4 / 4 |
| tree | 2000 / 4000 | 1310720 / 3145728 | 512 / 1024 | 6 / 6 | 2 / 2 |
| scenery | 4000 / 8000 | 2359296 / 6291456 | 512 / 1024 | 12 / 12 | 4 / 4 |
| wildlife | 1200 / 4000 | 786432 / 1310720 | 512 / 512 | 3 / 3 | 1 / 1 |
| vegetation | 240 / 480 | 262144 / 262144 | 256 / 256 | 3 / 3 | 1 / 1 |

Non-dog counts reserve three maps per mesh object: current butterfly has two mesh nodes, pasture rock one and meadow bush four. Sheep/wildlife/vegetation plan one, cow/tree two and scenery up to four; future exports must verify those replacement units. Match the exporter's `--texture-size` (preview or gameplay-only) and `--gameplay-texture-size` (reduced gameplay) to the family edge cap: rock 256 for both variants, butterfly gameplay 256, vegetation 256 for both. The default 1024 does not fit these families.

Non-dog byte caps use measured embedded PNGs from the checked-in dog GLBs: six 512-square images span 33,663–89,558 bytes and four 1024-square images span 192,503–273,243 bytes. Reserve 128 KiB per 512 map, 384 KiB per 1024 map and an area-scaled 32 KiB per 256 map (an estimate, no 256 sample). Add 160 bytes per allowed triangle for geometry/attributes plus 64 KiB for metadata, skin and animation, then round up to 256 KiB. Entry caps for butterfly, rock and bush match gameplay family caps. These are planning allowances, not compression guarantees; download size is waived for now while the existing whole-set guards and GPU ceiling still apply.

Sheep and cow gameplay exports must be skinned with one primitive/draw per species. Sheep, rock, butterfly and bush allow base color, normal and roughness. Cow allows four coat colors plus one shared normal and one shared roughness: six textures, one material/draw. A 512-square RGBA8 map including mips costs 1,398,100 bytes; three sheep maps plus six cow maps cost 12,582,900 bytes (12 MiB). Current authored assets leave 14.66 MiB of the 64 MiB GPU ceiling; those nine future maps alone leave 2.66 MiB for their buffers, encoded images, transforms and bones. Future assets must pass the actual set check; this does not reserve space or promise simultaneous family caps fit. Sheep/cow have no planned previews. Phone performance remains unmeasured. The cow export (FLOCK-163) uses three of its six textures, because its coats share one map.

### Placement measurements and triangle ceiling

**The scene triangle ceiling is 2,900,000, exceeding 2,000,000.** Run `node scripts/measure-asset-instances.mjs` from the root with Node 22.12+ and installed dependencies. It reads the real world and placement modules, generates all 100 campaign levels (indexes 0–99, default seeds), and reports counts and the first public level attaining each maximum. It writes nothing. These campaign maxima do not bound arbitrary custom seeds.

| Family / component | Maximum | Public level |
|---|---|---|
| tree: interior non-rock obstacles plus outer tree sites | 349 | 80 |
| bush: root hedges + field hedges + outer sites + meadow clusters | 583 | 80 |
| root hedge bushes alone (four per selected interior tree) | 372 | 80 |
| field hedge bushes alone | 44 | 23 |
| outer bushes alone | 75 | 6 |
| cluster bushes alone | 106 | 52 |
| rock: physical pasture rocks plus outer sites | 158 | 6 |
| butterfly population | 8 | 6 |
| other wildlife: bird + rabbit + squirrel | 18 | 46 |
| sheep / cow | 48 / 17 | 21 |
| scenery assembly upper bound | 284 | 91 |
| vegetation clump upper bound | 3494 | 16 |

The bush maximum is the maximum of each level's combined total, not the sum of independent component maxima. Field hedges follow the renderer's non-stone target segments and `ceil(segment length / hedgeSpacing)`. Root selection uses `hasRootHedge`; meadow clusters use `generateBushClusters`; exterior sites use `outerScenerySites`. Wildlife counts use `wildlifePopulation`, including storm suppression; invisible failed placements still allocate slots. Dogs retain the three-active-dog allowance per export.

Scenery has no registered GLB slot yet. Its count is an upper bound in whole assemblies: candidate interior flower patches + accepted outer flower patches + fence segments + gates + bridges + one destination. A fence assembly includes its posts/rails and subdivisions. Vegetation sums candidate tufts, outer grass, rough pasture clumps (2000 cap), additional rough outer rosettes both interior/exterior bank-reed caps and 30 water clumps per river. Renderer-local rejection/random streams can reduce those two bounds. These definitions must be checked against any future asset's actual replacement unit, especially individual fence components, individual water blades or flowers within a patch; the generic family counts do not claim those are all separate exports today.

The measurement also counts actual wood geometry plus crown and mark triangles using the renderer's sphere tessellation: tree tiers are 1348, 1572 and 1796 triangles. The tree gameplay cap is 2000 (11.4% above the largest tier); bush stays 2600 (6.6% above its measured 2440). At measured counts these family caps charge 698,000 tree and 1,515,800 bush triangles. Existing other exports charge 405,834; adding sheep at 48 × 2400 = 115,200 and cow at 17 × 3200 = 54,400 gives 2,789,234, leaving 110,766 triangles (4%) below 2,900,000. This accounts for a future tree export without shrinking existing bushes. Absent families are still inert, so future models consume remaining capacity and can require an explicit rebudget.

### Accounting and current check

Whole-set ceilings are **33,554,432 uncompressed GLB bytes**, **67,108,864 estimated GPU bytes (64 MiB)** and **2,900,000 instanced triangles**. The owner waived download-size limiting for now on 26 December 2026, to optimise later; the byte ceiling is raised to 32 MiB as a temporary catalog guard, rather than the previous 10,944,512-byte restriction. Both catalog `maxBytes` and `setBudget.maxDownloadBytes` use 33,554,432. Per-family byte caps still apply.

Sum every registered export including deferred previews, geometry/textures once per export, transforms at 64 bytes and bone matrices at 64 bytes per joint per instance. Every dog export is charged for three dogs, although all exports cannot appear together. Triangles/draws are counted once over active-scene mesh nodes, including repeated mesh instances and excluding detached nodes. GPU estimation charges the whole embedded buffer (including encoded images), plus RGBA8 decoded images with full mip chains per texture object (and unused image). This includes unused images and sampler variants. PNG/JPEG dimensions include both width and height.

`npm run assets:check` validates and reports without writing files. Both Vite builds enforce the same caps. Current result: **23 GLBs, 7,662,548 bytes, 51,735,525 estimated GPU bytes, 1,828,354 instanced triangles**; 19 procedural sources total 11,006 gzip bytes. The larger bush count is included. Driver allocation, shaders, framebuffers, shadows, terrain and procedural resources are outside the authored GLB GPU estimate. Device memory/FPS checks remain pending.

### Transfer size is reported, not capped

The owner's 26 December waiver supersedes the 4 December 20% transfer ceiling above. To measure, run `npm run build`, then `npm run assets:check -- --transfer release`; use `npm run build:dev` and `--transfer development` for Dev. Release requires manifest mode `production`, development requires `qa`; a mismatch fails.

The report sums per-file gzip of HTML, CSS, JS and GLB in fresh `dist/`, including deferred downloads, excluding fonts/audio/images/manifests. Recipe baselines are 279,482 release and 401,072 Dev bytes from the [source validation record](validation/F-ASSET-005-source-validation.json). It never fails on transfer size. Earlier release evidence was 6,001,284 gzip bytes on 26 December 2026; this rework did not repeat that build measurement. This is a full catalog envelope, not an initial load trace.

## Runtime detail slots — 26 December 2026

FLOCK-156 extends the existing catalog and loader; no asset exports or procedural appearances change.

An entry in `art/catalog.json` can declare `slot` (a logical asset ID) and `variant` (`gameplay` or `preview`). Omitted values mean its own ID and gameplay. Use distinct entry IDs and source paths for each detail, the same slot for the pair, and the existing family budgets. A slot must have gameplay, can omit preview, and cannot shadow a different export ID. Duplicate details, missing files, malformed glTF, missing image sidecars and invalid texture headers fail both builds with the source path. Preview entries are always deferred. Dog expansion exposes the existing exports under `dog-<id>` slots as well as their original IDs.

The Vite virtual module exports the detail mapping alongside eager and deferred URLs. Bootstrap passes it to `loadModelAssets` and awaits all eager models and image decoding before initializing the meadow. The existing indeterminate splash stays visible during slow loading and offers recovery; a declared map that fails decoding is an asset load error, even when Three.js resolves the scene without that map. Deferred preview callers await `ensureModelAsset(slot, 'preview')`; no gameplay fallback silently replaces a missing preview.

`getModelAsset(slot, detail)` reads the application-owned template. `cloneModelAsset` shares geometry/materials/maps and clones skeleton state. `instanceModelAsset(slot, count, detail)` builds one rigid batch per primitive, bakes node transforms into level-owned geometry, shares materials/maps and enables shadow casting/receiving. Use the same instance transforms on each batch. The existing level cleanup disposes tagged geometry and instance buffers, retaining cached resources. Existing butterfly batches already retain maps when cloning their materials; textured bush and rock replacements now retain authored maps too, while current untextured exports keep their procedural material choices. Both renderer backends use the existing standard-to-TSL material route.

The instancing helper explicitly rejects skinned meshes. The sheep export and the ADR 0005 bone-texture path arrived later with [FLOCK-162](#sheep--27-december-2026); the cow export followed with [FLOCK-163](#cow--27-december-2026). The largest-herd phone benchmark remains pending. Simulation and collision continue to use their own data and never inspect model resources.

`tests/model-asset-runtime.test.js` exercises real glTF parsing of temporary textured gameplay/preview fixtures, deferred retries, slow loading, map sharing, tagged disposal, shadow preparation, node-material map retention, zero/invalid counts and catalog/export/image failures. Browser fetch, image decoding and Canvas are the only substitutes in those fixtures. These checks establish resource and material contracts, not observed GPU rendering.

## Loading splash — 27 December 2026

FLOCK-211: `art/splash/splash.webp` is a 1344 × 672, 144 KB WebP q0.82 export of the owner-approved master. Vite emits a hashed relative URL from loading.css; the image is decorative and does not gate boot. See [provenance](../art/references/provenance.md). Transfer mode currently excludes images, so its gzip total does not include this 144 KB download. The owner accepts app size increases for now; budget caps are unchanged.
