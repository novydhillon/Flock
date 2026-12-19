import { MeshStandardNodeMaterial } from 'three/webgpu';
import {
  Fn,
  attribute,
  clamp,
  faceDirection,
  float,
  materialColor,
  materialOpacity,
  materialReference,
  mix,
  normalLocal,
  normalView,
  positionView,
  positionWorld,
  smoothstep,
  texture,
  uniform,
  uv,
  vec2,
  vec4,
} from 'three/tsl';
import { getShared, materialPatches } from './patch-registry.js';

// Same surface-gradient bump perturbation as three's BumpMapNode, but over any
// height function so two textures can be blended before the gradient is taken.
const bumpFromHeight = (heightAt, scale) => {
  const base = uv();
  const h = float(heightAt(base)),
    dhdx = float(heightAt(base.add(base.dFdx()))).sub(h),
    dhdy = float(heightAt(base.add(base.dFdy()))).sub(h);
  return Fn(() => {
    const sigmaX = positionView.dFdx().normalize(),
      sigmaY = positionView.dFdy().normalize(),
      r1 = sigmaY.cross(normalView),
      r2 = normalView.cross(sigmaX),
      det = sigmaX.dot(r1).mul(faceDirection),
      slope = vec2(dhdx, dhdy).mul(scale),
      grad = det.sign().mul(slope.x.mul(r1).add(slope.y.mul(r2)));
    return det.abs().mul(normalView).sub(grad).normalize();
  })();
};

// TSL counterparts of the GLSL install functions in terrain-view.js and
// surfaces.js. Each builder edits the color/normal/opacity chain that a
// standard node material would otherwise derive from its map and color.
const BUILDERS = {
  // Grass above ~18 degrees of slope fades to soil; steep banks are all soil.
  slopeSoil(chain, material, { soil, soilBump, cosFull, cosStart }) {
    const grassMap = texture(material.map),
      weight = float(1).sub(smoothstep(cosFull, cosStart, normalLocal.y)),
      soilColor = texture(getShared(soil), grassMap.getTransformedUV(uv()));
    chain.color = vec4(
      mix(grassMap.rgb, soilColor.rgb, weight).mul(materialReference('color', 'color')),
      mix(grassMap.a, soilColor.a, weight),
    );
    const grassBump = texture(material.bumpMap),
      soilTexture = getShared(soilBump);
    chain.height = (at) =>
      mix(
        texture(material.bumpMap, grassBump.getTransformedUV(at)).r,
        texture(soilTexture, grassBump.getTransformedUV(at)).r,
        weight,
      );
  },
  // World elevation darkens valleys and lifts hills; the shared holder turns
  // the effect off for flat levels without recompiling.
  terrainRelief(chain, material, { enabled, floor, range, low, high }) {
    const holder = getShared(enabled),
      active = uniform(0).onRenderUpdate(() => holder.value),
      height = smoothstep(0, 1, positionWorld.y.sub(floor).div(range));
    chain.shade = (chain.shade ?? float(1)).mul(mix(1, mix(low, high, height), active));
  },
  // Road ribbons fade out at their ends through hashed coverage.
  roadFade(chain) {
    chain.opacity = materialOpacity.mul(clamp(attribute('roadOpacity', 'float'), 0, 1));
  },
};

export class FlockStandardNodeMaterial extends MeshStandardNodeMaterial {
  setup(builder) {
    const patches = materialPatches(this);
    if (patches.length && !this.flockChainApplied) {
      const chain = {};
      for (const patch of patches) BUILDERS[patch.name]?.(chain, this, patch);
      if (chain.color || chain.shade) {
        const base = chain.color ?? vec4(materialColor.rgb, this.map ? materialColor.a : 1);
        this.colorNode = chain.shade ? vec4(base.rgb.mul(chain.shade), base.a) : base;
      }
      if (chain.height) this.normalNode = bumpFromHeight(chain.height, this.bumpScale);
      if (chain.opacity) this.opacityNode = chain.opacity;
      this.flockChainApplied = true;
    }
    return super.setup(builder);
  }
}

/** Route every MeshStandardMaterial through the patched node material. */
export function installFlockNodeMaterials(renderer) {
  renderer.library.addMaterial(FlockStandardNodeMaterial, 'MeshStandardMaterial');
}
