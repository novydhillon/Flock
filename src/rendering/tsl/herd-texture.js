import { instanceIndex, int, ivec2, texture } from 'three/tsl';

const nodes = new WeakMap();

// Programs outlive a level, so the texture is looked up again on whichever herd is being drawn.
function herdTexture(builder) {
  if (!nodes.has(builder))
    nodes.set(
      builder,
      texture(builder.object.userData.herdTexture).onObjectUpdate(({ object }) => object.userData.herdTexture),
    );
  return nodes.get(builder);
}

/** One texel of this instance's row in its herd's texture (see livestock-herd.js). */
export const herdTexel = (builder, column) => herdTexture(builder).load(ivec2(column, int(instanceIndex)));

/** Variant after the bones: coat, wool swell, horn set and the cow's exact 24-bit pattern key. */
export function herdVariant(builder, bones) {
  const texel = herdTexel(builder, int(bones * 3));
  return { coat: texel.x, swell: texel.y, accessory: texel.z, pattern: texel.w };
}
