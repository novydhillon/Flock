# Art style guide

FLOCK-152. The shared look for every replaced asset. It needs the owner's approval (FLOCK-153) before other assets follow it.

The file and export contract is in [ASSETS.md](ASSETS.md). Budgets are in [art/catalog.json](../art/catalog.json).

## Direction

A hand-made clay, stop-motion English countryside: soft rounded forms, matte surfaces, small irregularities that look pressed by hand. Characters are original designs. The sheep and cow follow the approved turnaround sheets in [art/references](../art/references/), and do not copy any film or studio character.

- **Forms.** Rounded and chunky, with a silhouette that reads at game size. No hard machined edges. Barns, fences and bridges are slightly uneven, never ruler straight.
- **Light.** The game lights the models. Never paint shadows, highlights or ambient occlusion into a base color map.
- **Variation.** Seeded per instance (size, coat, lean), so a herd or a wood never looks stamped out.

## Sheep and cow variants

The owner approved four of each on 26 December 2026, then a new black sheep (FLOCK-214) and a fifth sheep (FLOCK-215): [sheep](../art/references/sheep/sheep-variants.png) and [cows](../art/references/cow/cow-variants.png), lettered left to right. The level picks one per animal at random. Size differences are visual only; collision does not change.

| Variant | Sheep                                                                                                               | Cow                                                           |
| ------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| A       | Cream wool, chocolate face (the approved design)                                                                    | Cream with grey patches, short horns                          |
| B       | Black, extra fluffy, black face with a white blaze down the forehead and nose, black ears and legs, slightly larger | Mostly charcoal, long wide horns, only slightly larger than A |
| C       | Cream medium coat, black face and legs, slightly smaller                                                            | Tan and cream, no horns, small                                |
| D       | Cream, very fluffy, curled ram horns, largest                                                                       | Cream with a saddle patch, stubby horns                       |
| E       | Cream wool, cream face, ears and legs, brown hooves; A's shape with its own coat                                    | None                                                          |

## Palette

[materials.json](../src/assets/environment/materials.json) stays the source of the colors in the game. Reuse its values. A new color starts from a Sanzo Wada color, looked up with the `espectro` MCP server, and is adjusted only as far as the clay look needs. Wada has no off-white, so the creams already in the game are kept.

| Use                           | Color now in the game           | Wada color for new work                            |
| ----------------------------- | ------------------------------- | -------------------------------------------------- |
| Wool, cow cream coat          | `#f5ead3`, `#fff8e7`            | none, keep the game's                              |
| Faces, dark ears, cow patches | `#354b55`, `#20343e`            | Black `#111314` only for pupils                    |
| Muzzle, udder, inner ears     | `#d99f91`, nostril `#704c49`    | Corinthian Pink `#f8b6ba`, Seashell Pink `#fdd4bd` |
| Horns, pale wood              | `#e1bb87`, cow horns `#e4d1ae`  | Pinkish Cinnamon `#eeb480`                         |
| Hooves, deep wood             | `#8b7758`                       | Vandyke Brown `#4b3317`                            |
| Leaves and grass              | `#8cbd8b`, `#b8d28f`, `#619b84` | Rainette Green `#8fa071`, Chromium Green `#719470` |
| Barn and roof                 | `#d9977e`, `#bf755f`            | Sudan Brown `#a36752`                              |
| Stone                         | `#abb7a4`                       | Dark Greenish Glaucous `#b7c2a9`                   |

The sheep's coats use the wool cream above with colours sampled from its approved sheets, and `COATS` in `scripts/blender/sheep.py` holds all of them: chocolate skin `#694638`, black skin `#313234` (the same for face, ears and legs), black wool `#37312c`, blaze `#f1ebe0`, cream skin `#f4e8d5` with hooves `#6a4e3c`.

The cow's coats use colours sampled from its approved sheets, held in `COATS` and `SHARED` in `scripts/blender/cow.py`: cream `#efe4cd`, slate patches `#4f5a61`, charcoal `#474a4e`, tan `#a5673c`, horns `#c29a70` with darker tips. The recipe cow, drawn only without the model, keeps its colours in `src/assets/actors/livestock-rigs.json`.

## Materials

All are opaque, one material per asset unless its family budget allows more.

| Type                       | Roughness            | Surface                                   |
| -------------------------- | -------------------- | ----------------------------------------- |
| Clay (skin, coat, foliage) | 0.9                  | fingerprints and tool marks, very shallow |
| Wool                       | 0.95                 | rounded curls, deeper than clay           |
| Wood and bark              | 0.9                  | grain and grooves along the length        |
| Stone                      | 0.9                  | pitted, with restrained moss              |
| Eyes, nose, wet muzzle     | 0.55                 | smooth                                    |
| Metal fittings             | 0.48, metalness 0.62 | the `brass` profile                       |

## Detail at phone zoom

Animals are small on a phone, so gameplay models carry shape first and texture second.

- The play camera shows 39 m of ground across the screen width in landscape (`presentation.camera.playPortraitHeight`, kept at the same scale after rotation), so on a phone 800 CSS pixels wide 1 m is about 20 pixels. Anything that must read in play is at least 15 cm (about 3 pixels) wide.
- Model anything that changes the silhouette: ears, horns, udder, tail, wool clumps at the outline.
- Paint what must read from the play camera (face, patches, hooves) as large flat areas with a clear value difference from the coat.
- Keep fingerprints, fine curls and grain for the close preview. They may vanish at game size.
- Check every texture at 25% of its resolution. A feature that disappears there will not be seen in the meadow.

## Naming

Follow the [source layout](ASSETS.md): `art/blender/<asset-id>.blend`, `art/textures/<asset-id>/`, `art/models/<category>/<asset-id>/gameplay.glb` (and `preview.glb` where a preview exists). Asset ids are lower-case with hyphens. Texture files are `<asset-id>-<part>-<map>.png`, where map is `base-color`, `normal` or `roughness`, the names [material_bake.py](../scripts/blender/material_bake.py) writes. It takes the first part from the object name, so name each baked object `<asset-id>-<part>`, for example `cow-coat-a`.

## Texture recipe (Antigravity)

Images come only from Antigravity, through the `agy` skill's `image` command, in a new empty folder:

```sh
bash ~/.claude/skills/agy/agy-run.sh image --name <asset-id>-<part>-base-color --prompt "<prompt>"
```

The command runs `gemini-4-neon-medium`, which calls agy's built-in image tool.

Tileable prompt:

> Seamless tileable square albedo texture, flat top-down orthographic view. Flat unlit colour only: no lighting, no shading, no highlights, no shadows, no ambient occlusion, no bevel. `<surface>` in modelling clay, `<colors>`, `<feature size>`, faint fingerprint speckle, stop-motion style, matte, identical exposure edge to edge. No text.

`<feature size>` states how large the largest repeated shape is compared with the tile, for example "about five curls across the image". Size it so the shape is at least 15 cm on the model.

UV-painted textures need an input image, which the `image` command cannot take. Put the model's UV layout export (`uv-layout.png`, islands on a plain background) in a new empty folder and run a `design` task there:

```sh
bash ~/.claude/skills/agy/agy-run.sh run design --prompt-file <prompt.md> --cwd <that folder>
```

`<prompt.md>` holds:

> Use your image generation tool once, with uv-layout.png in the current folder as the input image, and save the result there as `<asset-id>-<part>-base-color.png`. Image prompt: Paint inside this UV layout. The outlined areas are UV islands: keep every island exactly where it is, with the same shape and size, and keep the background plain. Fill each island with flat unlit `<surface, colors>` in hand-rolled modelling clay, `<feature size>`, matte, faint fingerprint speckle. Base colour map only: no lighting, shading, highlights, shadows, perspective or text.

Check the result against the layout: an island that moved or changed shape means a rejected image.

After generating:

1. Open the image. Reject baked light, perspective, text or a visible seam. For a tile, check it repeated 2 by 2.
2. Convert to PNG and downscale to the family's cap (gameplay 512, preview 1024). Base color is sRGB.
3. Do not generate normal or roughness images. The Blender bake produces them, in linear (non-color) space, from the shader materials.
4. Record the prompt, date and model in `art/textures/<asset-id>/provenance.md`.

## Provenance and license

Each asset entry in [art/catalog.json](../art/catalog.json) records `license: "flock-original"` under the repository's existing terms. A generated texture also gets this record next to it:

| Field     | Value                                                                                                         |
| --------- | ------------------------------------------------------------------------------------------------------------- |
| File      | texture file name                                                                                             |
| Generator | Google Antigravity (`agy`), coordinating model and image tool                                                 |
| Date      | generation date                                                                                               |
| Prompt    | exact text                                                                                                    |
| Inputs    | reference images or UV layouts used, or none                                                                  |
| Terms     | output used under the Google terms that apply to the owner's Antigravity account; no third-party source image |
| Edits     | crops, color changes, hand painting                                                                           |

Never use an image of another studio's character as an input.

## Reference of the current models

Renders and measured sizes of the models being replaced are in [art/references/current](../art/references/current/). A replacement matches the recorded height and length within 10%.

The renders show shape and size, not surface: procedural canvas textures and shader patterns are left out, so the cow's coat patches do not appear. Rebuild them with `node scripts/capture-current-models.mjs --blender <path>` (see the [tool catalog](../scripts/README.md)).
