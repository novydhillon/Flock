# 3D asset inventory and replacement

## Formats and build

| Stage | File or tool |
|---|---|
| Author | Blender `.blend` or the native project in another DCC. Blender can import an FBX handed off from another tool. |
| Source in Flock | glTF 2.0 Separate (`.gltf`, its adjacent `.bin`, and adjacent PNG/JPEG textures). Keep the export together in its own folder under `art/models/`. |
| Game | A self-contained, content-hashed `.glb` under `dist/assets/`, shared by Dev and release. Three.js loads it through GLTFLoader. |
| Metadata | [Model catalog](../art/catalog.json) for binding names, required attributes and clips, provenance and budgets. Procedural coefficients and migration-era asset data remain in [src/assets](../src/assets/catalog.json). |

The game build packs and embeds dependencies without Blender at CI time. The compiler uses Node 22.12 or newer and the pinned Khronos glTF Validator from the lockfile. The manifest `dist/assets/flock-model-manifest.json` records source/dependency paths, triangle counts, sizes, hashes and runtime GLBs. Vite serves the same baked GLBs in local Dev and starts a full refresh after a valid export.

## Live DCC assets

| Slot | Blender file | Export and runtime contract |
|---|---|---|
| `butterfly` | [butterfly.blend](../art/blender/butterfly.blend) | `Butterfly` root, `ButterflyBody` centered at origin, `WingHinge` and its child `ButterflyWing`. Model the right wing pointed along +X with its local center offset along +X. Export the looping `Flutter` action as local Z rotation on `WingHinge`. The renderer mirrors the wing and uses its existing instance palette. |
| `pasture-rock` | [pasture-rock.blend](../art/blender/pasture-rock.blend) | `PastureRock` mesh root with normals and vertex colors. Keep it grounded and inside the unit XZ disk so it matches the world collision footprint. |
| `meadow-bush` | Import the [bush glTF](../art/models/environment/meadow-bush/meadow-bush.gltf) into Blender | `MeadowBush` root with `BushBark` and `BushLeaves0`, `BushLeaves1`, `BushLeaves2`. Keep the names and UVs for the shared Flock materials and retain its base at ground level. |

## Inventory

The inventory below tracks the full migration. The registered DCC slots above are active in the game. Pip, Buddy, livestock, the remaining wildlife, and the other scenery and effects still use legacy recipe data or procedural generation.

| Catalog ID or existing source | Content | Main consumers | Ticket |
|---|---|---|---|
| `dog-rig` | Pip, Buddy, head/ear/jaw/tail and four articulated legs, coat palette and kennel variants, mesh detail and sculpt parameters | Meadow renderer, kennel and crew previews, dog pose evaluator | F-ASSET-003 |
| `dog-motion`, `dog-preview` | Stand, sit, play bow, lie, scratch, roll, walk, gallop and bark curves and durations. Idle and turn controls, foot-contact recovery, preview entrance/exit, framing, lighting and contact shadow | Meadow dog poses, kennel and crew previews | F-ASSET-003 |
| `livestock-rigs`, `livestock-motion` | Sheep, cow, drone, generated cow coat maps and horn/profile controls. Leg/head pivots, stepping, turn, grazing, blink, ear, chew, tail, drone hover and rotor curves | Instanced herd, gesture and shadow materials, helper renderer | F-ASSET-003 |
| `wildlife-rigs`, `wildlife-motion` | Birds, butterflies, squirrels and rabbits. Body pieces and wing shapes, color variants, flight, landing, hops, foraging, flap and gait controls | MeadowNature, wildlife movement and instancing | F-ASSET-003 |
| `materials` | Enamel, clay, cyan and brass profiles, palettes, clay/wood/bark/foliage texture recipes | Animals, drone, scenery and vegetation meshes | F-ASSET-004 |
| `scenery`, `tree-wood` | Reusable barn and fence prefabs, active post/rail fence pieces, bridges and supports, flowers, bushes, trees with trunk and branch profiles and canopy variants | Scenery batching, cutaway structures, deck-conforming surfaces and shadow casters | F-ASSET-004 |
| `gates` | Timber and stone gate pieces, pivots, sliding panels and indicators, stone-wall variants | Gate and stone-wall views, static and dynamic shadow casters | F-ASSET-004 |
| `meadow`, `pasture`, `plant-clumps` | Terrain mesh sampling and grass/soil materials, hill silhouettes, road/bank surfaces, goal highlights and the active meadow barn walls, roof, trim and floor, rough-pasture clumps and outcrops, edge grasses, bark ring templates | Terrain and pasture views, meadow renderer, cutaway, surface and goal views | F-ASSET-004 |
| `water`, `rain` | River stones and wakes, reeds and water grasses, puddle and splash templates, wetness, flow appearance and rain streaks by severity | Water effects, river details and vegetation, precipitation view | F-ASSET-004 |
| `feedback`, `src/config/presentation.json` | Halo, goal pointer, bark and confetti materials and movement. Existing effect counts, lifetimes, camera/light settings and shadow limits | Meadow renderer and surfaces | F-ASSET-004 |
| `cloud`, `legacy-robot-effects` | Deferred cloud quads, projected shadows and motion, and legacy hover glow and tail-light palettes | Dormant atmosphere and legacy feedback modules | F-ASSET-004 |
| `src/config/terrain.json`, `src/world/`, and Three.js view algorithms | Authoritative land/water/deck fields, seed and placement, world collision shapes, mesh construction and shader implementations | Simulation, navigation and renderer | F-ASSET-001 boundary |

The renderer builds the active barn and fences from generated meadow dimensions. The standalone `createBarn` and `createFence` prefabs remain available to source consumers. Their prefab-only fields may be omitted from a game bundle.

## Compatibility contract

| Interface | Rules for compatible edits |
|---|---|
| Space | Metres, +Y up, local +Z forward for character recipes. Rotation and angular motion values use radians unless named or marked otherwise. Mesh parts use local XYZ offsets and existing Euler order. |
| Pivots and attachments | Keep the dog rig at its ground origin and keep the named body, head, jaw, tail and limb hierarchy. Keep the two dog limb links equal along local −Y for foot placement, wing hinge origins, and the gate panel’s origin at its barrier endpoint. The panel slides along its local X axis by the passage width. Attachment coordinates are presentation transforms. |
| Pose and timing | Preserve state/address keys and sequence ordering in the contracts. Motion values are evaluated at the current gait phase or elapsed seconds. Gait choice, velocity, idle selection, event dispatch, contact constraints, transition interruption and terrain alignment remain runtime decisions. |
| LOD and variants | Dogs use distinct gameplay and preview tessellation settings. Coat IDs follow the kennel model and roster, using the same rig. Livestock keep instancing-compatible mesh layouts. Vegetation uses seeded variant and maturity selection. |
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
