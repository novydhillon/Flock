# 3D asset inventory and replacement

The [asset catalog](../src/assets/catalog.json) assigns stable IDs to the versioned files, identifies each renderer consumer and records provenance, dependencies and size limits. The [structural contracts](../src/assets/contracts.json) pin the keys, tuple sizes and value types consumers expect. The F-ASSET tracker records migration and cutover status.

## Formats and build

| Option | Fit for Flock |
|---|---|
| Blender with glTF/GLB export | A good match for artist-authored mesh, skeletal rig and sampled clip interchange. Flock's accepted content also uses live foot placement, vertex-colored primitive assemblies, merged livestock batches, terrain-draped geometry and seeded topology. A GLB round trip would require a new exporter and renderer adapters to preserve those behaviors. |
| Versioned JSON recipes compiled by Vite | Keeps the current Three.js geometry, batching, materials and procedural animation. An editor can change transforms, colors, shapes and timing in a text diff. Node tests use the same files as the browser. This is the format for this migration. |

Node uses the repository's supported 22.12 or newer toolchain. The lockfile pins Vite 7.1.9, Three.js 0.180.0 and Rollup 4.64.5. Both game builds validate the editable inputs before bundling compact runtime data into content-hashed JavaScript. `dist/assets/flock-3d-manifest.json` records asset IDs, canonical data hashes, licenses and emitted chunk paths. The game imports the data with its renderer code and makes no additional request for the manifest. The Dev/QA and release builds share the same asset data and use their existing relative base URLs. Deferred inputs are validated and may have an empty output list.

## Inventory

A catalog ID identifies one source file. The keys under that ID identify its interchangeable parts, poses or variants.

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

The recipes accept value changes within the declared shape. A new rig interface, material key or list cardinality needs a contract revision and consumer review. For shared materials, check all listed consumers before changing the palette. Changing a recipe does not edit saved profiles, gameplay collision or world generation parameters.

## Swap, preview and rollback

1. Find the asset ID and editable source in the catalog. Change the compatible data and keep its filename, key names and declared pivots and attachments.
2. Run `npm run assets:check`. Source diagnostics identify the file and the offending key or dependency.
3. Run `npm run dev`. Open the relevant meadow, weather setting or kennel preview and check motion and framing. Run `npm run build:dev` and `npm run build` for the packaged checks. The commands replace `dist/`; preserve each output separately when comparing them.
4. Compare the asset hash and output chunk in the new manifest. To roll back, restore the editable file from the last accepted source revision and rebuild. Restore the catalog and contract in the same change if the revision changed either.

## Cutover comparison

Compare against `08bc1a977a00d9e1a59cd779e20ef4938e88477d`. Use public meadows 1, 6, 20, 32, 50 and 100 with campaign seeds, then exercise the kennel and crew screens with adult Pip, Buddy and a variant coat. Check a flat meadow, rolling terrain, a bridge, wood gates, a barn and rainy water. Use meadow 32 for an operable stone gate in rain. Exercise a bark, idle-to-gait transition, grazing, bird movement, butterfly flap, gate motion, weather and a meadow restart.

Use an iPhone 13-class iOS Safari device and a Pixel 6-class Android Chrome device in portrait and landscape. Compare the same viewport, level, seed and input sequence with three warm runs and three cold loads per build. Allow up to 5% increase in p95 frame interval and peak memory, 10% in median time to interactive, and 5% in transfer bytes. Identical scenes should retain draw call, triangle, geometry and texture counts. Check that silhouettes, contact points, animation timing and traversable boundaries match. A software-rendered desktop comparison provides separate evidence. Native-device observations are required before cutover acceptance.
