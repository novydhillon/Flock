# ADR 0005: Skinned, instanced animation for livestock and wildlife

- **Status:** Accepted — approved by the human on 26 December 2026 (FLOCK-158)
- **Issue:** FLOCK-157
- **Date:** 2026-12-26

## Context

Sheep and cows are built from code recipes and drawn as instanced rigid pieces: body, head and four one-piece legs. Ears, tail, blink and chew are a vertex gesture deformer. FLOCK-162 and FLOCK-163 replace them with sculpted, textured models with a skeleton. The largest levels hold 48 sheep and 17 cows, on phones.

The simulation stays unchanged and keeps deciding what an animal does. Only the renderer reads that state (ADR 0001). The renderer is WebGPU with a WebGL 2 fallback and TSL shaders (ADR 0003).

## Options considered

| Option | Cost for 48 sheep + 17 cows | Verdict |
| --- | --- | --- |
| A. Keep rigid pieces, add more (knees, ears, jaw), one instanced batch per piece | No skinning. About 14 to 18 draws per species and per shadow pass. Visible seams at every joint of a one-piece clay sculpt | Rejected: cannot meet the look |
| B. **GPU skinning from an instanced bone texture**, poses computed on the CPU | 1,300 bone matrices per frame (65 x 20 bones), about 83 KB uploaded as one texture per species. One draw per species and pass. 8 texel fetches per vertex at 2 weights, 16 at 4 | **Chosen** |
| C. Baked vertex-animation textures | No CPU pose work and 2 to 4 fetches per vertex, but about 7 MB of texture per species (12 clips x 24 frames x 1,600 vertices, position and normal, half float). Head turn, graze depth, gait blending and terrain tilt are continuous here, so they need layering in the shader or many more baked clips | Rejected: memory, and loses the procedural control the game has |
| D. One `SkinnedMesh` per animal | 65 draws and 65 skeletons per pass | Rejected: draw calls |

For B, assume about 1,200 vertices per sheep and 1,600 per cow (FLOCK-155 sets the caps). The largest herd is then about 85,000 skinned vertices per pass, 170,000 with shadows, or 2.7 million fetches a frame at 4 weights. The costs are estimates. FLOCK-156 must measure B on a phone with the largest herd before FLOCK-162 and 163 are accepted.

## Decision

- One skinned GLB per species (reduced gameplay mesh only; there is no livestock preview), at most 4 weights per vertex.
- Skeleton: `Root`, `Body`, `Chest`, `Neck`, `Head`, `Jaw`, `EarL`, `EarR`, `LidL`, `LidR`, `Tail1`, `Tail2`, and per leg `Upper` and `Lower` (FL, FR, BL, BR): 20 bones. Cows add no bones: horns ride `Head`, the udder rides `Body`.
- `src/rendering/animation/` computes each visible animal's local bone transforms from the existing pose state plus the gait values below, and writes final skinning matrices to one float texture per species. A TSL patch reads the row for the instance, in the visible and shadow passes alike.
- Off-screen animals are compacted out as today. Gait phase stays tied to the original animal index.
- Clip data (rates, amplitudes, timings) stays in `livestock-motion.json`. No keyframe clips are stored in the GLB, so gameplay still chooses when each movement plays.

### Movement stages and poses

Driven only by values the simulation already provides (`vx`, `vz`, `heading`, `alert`, `attentionHeading`, `ordinaryAttentionHeading`, `ordinaryAnticipation`, `relaxation`, `wander.bolting`, `bridgeCrossing`, `saved`) and the renderer's grazing and turn state. Gaits are chosen from speed, with `wander.bolting` forcing Run; being pushed by the dog only matters through the speed it causes.

| Stage or pose | When | On the skeleton |
| --- | --- | --- |
| Stand | at rest | breathing on `Body`, slow weight settle (new) |
| Start and stop | speed leaves or returns to 0 | gait weight eases in and out; a small forward or back lean (new) |
| Walk | slow movement | four-beat lateral-sequence walk with knee and hock bend, head nod (replaces the single swing) |
| Trot | middle speeds | diagonal pairs, more lift and bob (new) |
| Run | `wander.bolting` or top speeds | bounding gallop, body pitch, ears back, tail out (new) |
| Turn in place | heading change while still | stepping gait capped as now; `Chest` and `Neck` lead the turn |
| Turn while moving | heading change in any gait | bend through `Chest`, `Neck` and `Tail1` (new) |
| Notice (anticipation) | before a wander or on a new threat | weight shift and head lift |
| Alert | threatened or not yet relaxed | head up and turned to the attention point, ears forward |
| Graze: lower, hold, raise | quiet on grass | `Neck` and `Head` reach the ground, front legs ease, wobble while held |
| Chew | while grazing | `Jaw` |
| Ear flick, tail swish, blink | rest gestures | `EarL`/`EarR`, `Tail1`/`Tail2`, `LidL`/`LidR` |
| Slopes and bridges | terrain | existing body alignment; legs keep hoof contact |
| Delivered | roaming in pen or barn | the same stand, walk, graze and gestures |

Gait is chosen from speed with blended transitions. Thresholds are tuned per species and size, and stride frequency follows ground speed to limit hoof sliding. The leg gait, walk bob and roll keep the current 12 Hz stop-motion stepping (`sampleRate`); head turn, grazing and gestures update every frame, as today.

Lying down, sleeping and jumping are not in the list: gameplay has no such state, and adding one would be a gameplay change.

### Variants, QA colors and shadows

- **Coats:** the four cow coats are layers of one texture array, picked by a per-instance index from the same seeded choice as today. *Amended below, 27 December 2026.*
- **Size:** instance matrix scale, as today.
- **QA instance colors:** instance color attribute, unchanged.
- **Shadows:** the same skinning node in the shadow material, so shadows match the pose.

### Wildlife (birds, rabbits, squirrels, butterflies)

The same bone-texture path, with one batch per species. States, timings and positions stay in `wildlife.js` and `wildlife-motion.json`.

| Species (most per level) | Bones |
| --- | --- |
| Bird (6) | `Root`, `Body`, `Head`, `WingL1`, `WingL2`, `WingR1`, `WingR2`, `LegL`, `LegR`. Legs hang from `Root`, so feet stay planted while `Body` pitches |
| Rabbit (8) | `Root`, `Body`, `Head`, `EarL`, `EarR`, four paws |
| Squirrel (7) | `Root`, `Body`, `Head`, `Tail1`, `Tail2`, `Tail3`, four paws |
| Butterfly (8) | `Root`, `Body`, `WingL`, `WingR` |

| Current clip or behaviour | When | On the skeleton |
| --- | --- | --- |
| Bird `forage`, `peck` | on the ground | `Root` follows the slope; `Body` and `Head` pitch down and recover |
| Bird `hop` | forage hops | `Root` lifts by the hop height; legs tuck |
| Bird `takeoff` | flee or departure | wings unfold over `spreadTime`, `Body` takes the takeoff pitch |
| Bird `flight`, `wingFlap` | airborne | wing bones flap; `Body` holds the flight pitch |
| Bird `landing`, wing fold | approach | landing pitch, then wings fold back at `foldRate` |
| Rabbit `hop` | moving | `Root` lifts while airborne, `Body` pitches, paws lift together |
| Rabbit crouch | ground phase | `Body` squashes by `crouch` |
| Squirrel `scurry` | moving | `Root` bounces, `Body` rolls, paws step, tail follows |
| Quadruped `walk` | rabbit or squirrel drifting | paw bones lift in the `walk.phase` order |
| Alert lift, shelter shrink | threat or weather | `Root` offset and instance scale |
| Butterfly `flutter` | always | wing bones flap, `Root` bobs |

Butterfly instance colors tint only the wings: a vertex mask in the wing material keeps the body's own color.

## Consequences

- A new render path: a bone texture and a skinning patch for instanced meshes, on both backends.
- CPU pose work grows with visible animals. If it is too slow on a phone, the fallback is updating distant animals at half rate.
- The `animalGesture` vertex deformer and the recipe livestock are removed once both species are accepted.

## How to reverse it

The change is presentation only. Restoring the recipe builder and the gesture deformer from Git brings back today's animals; no save data or simulation behavior changes.

## Amendment, 27 December 2026: coats in a grid

Approved by the human on 27 December 2026 (FLOCK-163). The four cow coats are cells of one 512 px map, as the sheep coats are, not layers of a texture array. A per-instance number still picks the coat from the same seeded choice.

A core glTF material cannot hold a texture array, so the game would have had to decode, copy and upload the coats again while loading, and cows and sheep would each have needed their own shader path. A coat has 256 px, about 100 texels a metre, which is more than the screen shows at play distance.
