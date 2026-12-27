# Cow textures

## Hide pictures

One picture for each coat: both flanks, the back and the belly laid flat, with the throat at one end and the rump at the other.

| Field | Value |
| --- | --- |
| Files | `cow-hide-patched-base-color.png` (A), `cow-hide-charcoal-base-color.png` (B), `cow-hide-tan-base-color.png` (C), `cow-hide-saddle-base-color.png` (D), 756 x 1344 each |
| Generator | Google Antigravity (`agy`), coordinating model `gemini-4-neon-medium`, built-in image tool, one image for each file |
| Date | 27 December 2026 |
| Prompt | Repaint this flat colour layout as a base colour texture of a cow's hide in modelling clay. Keep every patch exactly where it is, with the same size and overall shape, and keep the picture edges and framing; only turn the lumpy outlines into smooth, soft, slightly wavy hand-cut clay edges with rounded lobes. COLOURS. Give both colours soft broad mottling only slightly lighter or darker than the clay itself, blotches about one twentieth of the image wide, faint fingerprint speckle, stop-motion style, matte. Crisp edge between the two colours. Flat orthographic view, flat unlit colour only: no lighting, no shading, no highlights, no shadows, no ambient occlusion, no bevel, no outline round the patches, no perspective, no animal, no text. |
| `COLOURS` | A: Warm cream clay (#efe4cd) with dark slate grey patches (#4f5a61). B: Charcoal clay (#3f4144) with warm cream patches (#efe4cd). C: Warm cream clay (#efe4cd) with warm tan brown patches (#a5673c). D: Warm cream clay (#efe4cd) with one large dark slate grey patch (#4a555c) |
| Inputs | the flat patch layout of the same coat, drawn by `scripts/build-livestock-models.py -- cow --hide-guides <folder>` from the approved [variants sheet](../../references/cow/cow-variants.png) |
| Terms | output used under the Google terms that apply to the owner's Antigravity account; no third-party source image |
| Edits | none |

Observed: the patches stayed where the layouts put them, with a thin darker rim here and there. The colours drifted a little from the ones asked for.

## How the model uses them

`scripts/blender/cow.py` wraps each picture round the body and reads two things from it: which of the two colours a spot has, and its mottling. The colours themselves come from `COATS` in that file, so the four coats share the same cream. Head, legs, udder, tail and horns are painted there too, over [the sheep's clay tile](../sheep/provenance.md).

`scripts/build-livestock-models.py` bakes the result into the maps inside `art/models/actors/cow/gameplay.glb` and copies them here as `cow-coats-base-color.png` (four coats in a 2 x 2 grid), `cow-normal.png` and `cow-roughness.png`. Those three files are generated: change the sculpt or the pictures and run the script again.
