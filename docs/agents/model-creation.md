# Making a character model

Read by: workers and coordinators who create or replace a 3D character. Pip and Buddy (FLOCK-159) are the worked example. The export contract is in [`docs/ASSETS.md`](../ASSETS.md) and the tools are in [`scripts/README.md`](../../scripts/README.md); this page is the order of work.

Two versions come out of one sculpt: a **preview** (kennel and crew screens, seen close up) and a **gameplay** model (seen small, several at once).

## 1. Brief and measurements

Write down before drawing anything:

- **Who it is:** age, build, character, coat markings, the material style (hand-worked clay) and what must stay recognisable at game size.
- **What the code already fixes.** Read the pose code (`src/rendering/animation/`) and list each pivot, link length and foot height it hardcodes. Measure the current export's rest bounds. Bone names, hierarchy, local rest axes and those pivots stay; anything the code doesn't read may move.
- **Budgets:** triangles and bytes per version, approved by the human before modelling when they exceed [`art/catalog.json`](../../art/catalog.json). Put a one-character exception under `dogs.overrides`, not in the shared limits.

## 2. Reference sheets with Antigravity

- Generate a **turnaround sheet**: front, back, left, right, top and isometric views of the same standing pose, on a plain background with height lines, no perspective. Images come only from Antigravity (the `agy` skill's `image` command).
- Ask for the runtime's own stand: legs, tail and head where the pose code puts them. A sheet in another pose costs a silhouette mismatch later.
- Check that the views agree on ear, marking and tail sides. "Left" may mean the viewer's left; write down which.

## 3. The human approves the sheets

Stop here until the human approves. The approved files go to `art/references/<kind>/` and are committed with the model. They are the acceptance reference, so don't regenerate them afterwards. When the human later asks for something else, that request wins over the sheet: leave the sheet as it is and write the difference down here.

- **Sheep, 27 December 2026 (FLOCK-214, FLOCK-215).** The owner recoloured the black sheep and added a cream one after approving four variants, and asked for the reference to show it. `sheep-variants.png` was therefore regenerated once; [its provenance](../../art/references/provenance.md) says what changed. The turnaround sheet stands.
- **Buddy, 25 December 2026 (FLOCK-159).** The fluffy white chest and collar on the approved `buddy-turnaround.png` are superseded. The owner asked for no white chest at all: chest, neck and nape are smooth and black like the rest of his coat, for a younger look, and the front of the chest is flat, without a bulge. Everything else on the sheet still holds, including the white legs, paws, belly and tail tip.

## 4. High-detail model

- Trace the sheet: map its pixels to metres once per view, then place forms by sheet pixel, so every number can be checked against the picture.
- **Sculpt in the standing pose, not the bind pose.** Un-pose the mesh through its own skin weights to get the bind mesh. The runtime stand then gives back the approved silhouette exactly.
- Keep it one closed surface. Separate shells open gaps at the joints.
- Let the eyeball fill its opening. A gap round it shades like a heavy lid and makes the character look sleepy. Check the eyes from the side too: the iris must show there.
- For a young character, a bigger, lower face, larger eyes and a shorter muzzle do more than a smaller body. Smooth, simple forms and a slim neck and chest read as young; tufts and a ruff read as grown up.
- Big forms first (torso, head, legs), then silhouette features (ears, ruff, tufts, tail locks), then dents. Compare with the sheet after each stage.
- The dogs are scripted signed-distance sculpts ([`scripts/blender/collies.py`](../../scripts/blender/collies.py)). A hand-made Blender sculpt is just as good if it is exported through the same contract.

## 5. Skeleton and skin

- Keep the shared bone names, hierarchy and axes, but place the joints for the new shape: elbows, knees and paws in the middle of the leg's cross-section, ear and tail bones along the ear and tail. Read cross-sections of the finished mesh in the stand rather than guessing from the sheet, and check every joint for being inside the skin (`tests/collie-models.test.js` does).
- The bind pose holds the legs straight down, hip above paw, with two equal links. A nearly straight standing leg needs short links, so the animator lends it reach by sliding the shoulder or hip. Look at the gallop for a body that drops or paws that slide, and at a slow walk for knees that pop: a leg that reaches full length snaps straight.
- Leave the base of an ear on the head and let its first bone take over on the way up. An ear bone that moves its own base shears the skull.
- Give the front of the body its own `Chest` bone if the character should look over its shoulder. Spread the change from `Body` over half the back, or the twist shows as a crease.
- Give a long tail and the ears a second bone, and record where the last bone ends in `flockBoneEnd`. Without it a tail is one stiff stick that goes through the floor when the dog sits.
- Give each region an owner bone, then blend across a band that suits the joint: wide at shoulders and hips, narrow at the jaw. Four weights per vertex at most, normalized.
- A joint outside the skin folds to a point however it is blended, so fix the joint before the weights. Then `relax_folds` in `dog_rig.py` fits the weights to smoothed folded poses instead of guessing blend widths. Its `FOLDS` are the leg angles of the runtime poses, so read them again after moving a leg joint.
- A mouth that opens needs a real slot between the lips, with each wall on one bone (head or jaw). Skin shared across the slot tears in a bark. Let the floor follow the jaw gradually from the throat, or its back swings down through the neck and the coat pokes through the tongue. Close the slot after skinning, not in the sculpt.
- The roll pose skins every vertex on the CPU each frame (`groundRoll` in `pip-motion.js`), so preview vertices cost frame time as well as memory.
- Check the extreme poses, not the stand: gallop reach, sit, lie, play bow, scratch, roll and bark.

## 6. Low-poly version and bakes

- Pip's and Buddy's textures were baked procedurally from the sculpt (`paint` in `collies.py`), so they needed no Antigravity image textures. Antigravity made Buddy's reference sheet.
- Reduce the same sculpt. Spend triangles on the head and silhouette, not on flat flanks.
- Bake colour, contact shade and normals from the full sculpt, sampling the sculpt itself rather than the reduced mesh. Give the face a larger share of the atlas.
- Check that no two triangles share texels. Blender's Smart UV Project can fold a curled island over itself, which paints one part's colour on another. `flat_islands` in `dog_bake.py` splits such islands, and `tests/collie-models.test.js` checks the finished files.
- Trace each texel in from just outside the mesh. The nearest surface to a thin petal can be the dark coat behind it, which bakes in as black cracks.
- The gameplay model uses baked textures and the stock material only. No extra shader work in the meadow.
- Carry the coat weights on the secondary UV maps so saved alternate coats still work. Eyes, nose, mouth, inner ears and pads get zero weight. If a colour edge crosses triangles instead of following an edge loop, set `flockPaintedBorders` on the mesh too.

## 7. Export and shaders

- Save the `.blend` with packed textures in `art/blender/`, and export through [`scripts/export-gltf.py`](../../scripts/export-gltf.py).
- A preview-only surface effect is a TSL patch in `src/rendering/tsl/flock-node-materials.js`, recorded with `addMaterialPatch` and switched on by a custom property on the mesh. Extend `customProgramCacheKey`, or two different materials share a program.
- Run `npm run assets:check`. Make sure no older generator can write over the new files.

## 8. Side-by-side comparison

- Photograph the **exported GLB in the game's renderer**, not the Blender viewport: `node scripts/dog-turnaround.mjs` draws the sheet's views and every pose, for both versions.
- Put each view beside the same crop of the sheet. List the differences, fix the largest first and repeat. Look at the face at full size; most of the character is there.
- Then look at every pose for tears, spikes, collapsed joints and texture seams, and at one alternate coat.
- Keep comparison pictures out of the repository and link them for the reviewer.

## Herd animals

Sheep follow the same steps, with these differences. `scripts/blender/sheep.py` and `cow.py` with `scripts/build-livestock-models.py` are the worked examples. They share the build script, `herd_rig.py` and all of the runtime.

- There is one reduced version. It must keep [the herd contract](../ASSETS.md#sheep--27-december-2026): the 20 bones of ADR 0005, one mesh, one material and one draw.
- Look at each variant, not only the first: swollen wool can open a ledge at the edge of the face, and a coat can bleed along a seam.
- `node scripts/herd-turnaround.mjs` photographs the variants, the sheet's views and every pose. Run it once with `--webgl` too.
- Check that the muzzle reaches the grass, that an eyelid covers the whole pupil, and that hooves stay put through a stride. The tests measure these on the real export.
- For a patterned coat, draw the patch layout from the sheet, export it with `--hide-guides` and give it to the image tool as the input. Patches then stay where the sheet has them on every side.
- Let islands follow a few hand-picked seams. Smart UV Project cut the sheep into many small islands, which added 700 vertices along seams and let the background show through in distant mipmaps.

## 9. Blind review and device acceptance

- The reviewer gets the approved sheets, the comparison pictures, the diff and the contract, never the author's reasoning.
- Headless Chrome shows the look on one desktop GPU. It says nothing about phone frame rate, memory or colour. Add phone steps to `docs/DEVELOPMENT.md` and leave the issue In Review until the human has seen the model on a device.
