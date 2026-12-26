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
| B. **GPU skinning from an instanced bone texture**, poses computed on the CPU | About 1,100 bone matrices per frame (65 x about 17), one 70 KB texture upload. One draw per species and pass. 8 texel fetches per vertex at 2 weights, 16 at 4 | **Chosen** |
| C. Baked vertex-animation textures | No CPU pose work. Head turn, graze depth, gait blending and terrain tilt are continuous here, so they need layering in the shader or many baked clips | Rejected: loses the procedural control the game has |
| D. One `SkinnedMesh` per animal | 65 draws and 65 skeletons per pass | Rejected: draw calls |

The costs are estimates. FLOCK-156 must measure B on a phone with the largest herd before FLOCK-162 and 163 are accepted.

## Decision

- One skinned GLB per species (reduced gameplay mesh only; there is no livestock preview), at most 4 weights per vertex.
- Skeleton: `Root`, `Body`, `Chest`, `Neck`, `Head`, `Jaw`, `EarL`, `EarR`, `LidL`, `LidR`, `Tail1`, `Tail2`, and per leg `Upper` and `Lower` (FL, FR, BL, BR). Cows add no bones: horns ride `Head`, the udder rides `Body`.
- `src/rendering/animation/` computes each visible animal's local bone transforms from the existing pose state plus the gait values below, and writes final skinning matrices to one float texture per species. A TSL patch reads the row for the instance, in the visible and shadow passes alike.
- Off-screen animals are compacted out as today. Gait phase stays tied to the original animal index.
- Clip data (rates, amplitudes, timings) stays in `livestock-motion.json`. No keyframe clips are stored in the GLB, so gameplay still chooses when each movement plays.

### Movement stages and poses

Driven only by values the simulation already provides (velocity, heading, alert, bolting, anticipation, relaxation) and the renderer's grazing and turn state.

| Stage or pose | When | On the skeleton |
| --- | --- | --- |
| Stand | at rest | breathing on `Body`, slow weight settle (new) |
| Start and stop | speed leaves or returns to 0 | gait weight eases in and out; a small forward or back lean (new) |
| Walk | slow movement | four-beat lateral-sequence walk with knee and hock bend, head nod (replaces the single swing) |
| Trot | pushed by the dog | diagonal pairs, more lift and bob (new) |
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

Gait is chosen from speed with blended transitions. Thresholds are tuned per species and size, and stride frequency follows ground speed so hooves do not slide.

Lying down, sleeping and jumping are not in the list: gameplay has no such state, and adding one would be a gameplay change.

### Variants, QA colors and shadows

- **Coats:** the four cow coats are layers of one texture array, picked by a per-instance index from the same seeded choice as today.
- **Size:** instance matrix scale, as today.
- **QA instance colors:** instance color attribute, unchanged.
- **Shadows:** the same skinning node in the shadow material, so shadows match the pose.

### Wildlife (birds, rabbits, squirrels, butterflies)

The same bone-texture path, with small skeletons: bird (body, head, two 2-bone wings), rabbit (body, head, ears, fore and hind legs), squirrel (body, head, 3-bone tail, legs), butterfly (two wing bones). Their current flight, hop, scurry and flutter curves drive those bones. FLOCK-164 to 167 list each pose.

## Consequences

- A new render path: a bone texture and a skinning patch for instanced meshes, on both backends.
- CPU pose work grows with visible animals. If it is too slow on a phone, the fallback is updating distant animals at half rate.
- The `animalGesture` vertex deformer and the recipe livestock are removed once both species are accepted.

## How to reverse it

The change is presentation only. Restoring the recipe builder and the gesture deformer from Git brings back today's animals; no save data or simulation behavior changes.
