import { MeshStandardNodeMaterial } from 'three/webgpu';
import {
  Fn,
  attribute,
  clamp,
  cos,
  sin,
  referenceAttribute,
  uniformArray,
  length,
  materialEmissive,
  normalWorld,
  positionGeometry,
  normalGeometry,
  sRGBTransferEOTF,
  normalize,
  context,
  dot,
  max,
  faceDirection,
  select,
  float,
  ivec2,
  floor,
  materialColor,
  materialOpacity,
  materialReference,
  mix,
  min,
  normalLocal,
  positionLocal,
  normalView,
  positionView,
  positionWorld,
  reference,
  renderGroup,
  smoothstep,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { BAKE_MAP_SIZE, bakeDepthTexture, bakeStaticDepth } from './depth-bake.js';
import { getShared, materialPatches, registerShared } from './patch-registry.js';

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
  staticShadow(chain, material, { uniforms }) {
    chain.bakedVisibility = bakedVisibility(uniforms);
  },
  // Saturation gain after lighting, before fog and tone mapping.
  environmentVibrancy(chain, material, { gain }) {
    chain.vibrancy = gain;
  },
  // Ears, tail, blink and chew are driven per instance from one vec4 buffer
  // (see animalGestureMaterial in models.js). The offset is worked out in the
  // object's own space and carried through the instance matrix, because
  // positionNode runs after three has already applied that matrix.
  animalGesture(chain, material, patch, builder) {
    if (!builder.geometry.hasAttribute('animalGesture')) return;
    const part = attribute('animalGesturePart', 'vec2'),
      pivot = attribute('animalGesturePivot', 'vec3'),
      gesture = attribute('animalGesture', 'vec4'),
      kind = part.x,
      isEar = kind.greaterThan(0.5).and(kind.lessThan(1.5)),
      isTail = kind.greaterThan(1.5).and(kind.lessThan(2.5)),
      isBlink = kind.greaterThan(2.5).and(kind.lessThan(3.5)),
      isChew = kind.greaterThan(3.5),
      angle = select(isEar, gesture.x.mul(part.y), select(isTail, gesture.y, float(0))),
      c = cos(angle),
      s = sin(angle),
      from = positionGeometry,
      offset = from.sub(pivot),
      swingY = pivot.y.add(s.mul(offset.x)).add(c.mul(offset.y)),
      to = vec3(
        select(isEar.or(isTail), pivot.x.add(c.mul(offset.x)).sub(s.mul(offset.y)), from.x),
        select(
          isEar.or(isTail),
          swingY,
          select(
            isBlink,
            pivot.y.add(offset.y.mul(float(1).sub(gesture.z))),
            select(isChew, from.y.add(gesture.w), from.y),
          ),
        ),
        from.z,
      ),
      n = normalGeometry,
      rotatedNormal = vec3(c.mul(n.x).sub(s.mul(n.y)), s.mul(n.x).add(c.mul(n.y)), n.z),
      matrix = builder.object.isInstancedMesh ? referenceAttribute('instanceMatrix', 'mat4') : null,
      carry = (delta) => (matrix ? matrix.mul(vec4(delta, 0)).xyz : delta);
    // normalLocal is already instance-transformed here; the carried delta
    // keeps the lighting normal turning with the ear or tail.
    chain.position = Fn(() => {
      normalLocal.assign(normalize(normalLocal.add(carry(select(isEar.or(isTail), rotatedNormal.sub(n), vec3(0))))));
      return positionLocal.add(carry(to.sub(from)));
    })();
  },
  // Recolors a coat atlas blend: the mask arrives in uv1 and uv2.x.
  dogCoat(chain, material, { from, to }) {
    const mask = vec3(uv(1), uv(2).x),
      coverage = dot(mask, vec3(1)),
      weights = mask.div(max(coverage, 0.00001)),
      blend = (m) =>
        sRGBTransferEOTF(
          vec4(
            vec3(m[0], m[1], m[2])
              .mul(weights.x)
              .add(vec3(m[3], m[4], m[5]).mul(weights.y))
              .add(vec3(m[6], m[7], m[8]).mul(weights.z)),
            1,
          ),
        ).rgb;
    chain.tint = mix(vec3(1), blend(to).div(max(blend(from), vec3(0.00001))), min(coverage, 1));
  },
  // Thruster light that pools on the ground under the robot dogs.
  thrusterGlow(chain, material, { source, heightFalloff, gradeFalloff }) {
    const glow = getShared(source),
      read = (holder, type) => reference('value', type, holder).setGroup(renderGroup),
      pods = (centers, radius) => {
        const array = uniformArray(centers.value, 'vec3'),
          r = read(radius, 'float');
        let amount = float(0);
        for (let i = 0; i < 4; i++) {
          const offset = positionWorld.sub(array.element(i)),
            falloff = float(1).sub(smoothstep(0, r, length(offset.xz)));
          amount = amount.add(
            falloff.mul(falloff).mul(float(1).sub(smoothstep(heightFalloff[0], heightFalloff[1], offset.y.abs()))),
          );
        }
        return amount;
      },
      amount = pods(glow.centers, glow.radius).add(pods(glow.buddyCenters, glow.buddyRadius)),
      grade = smoothstep(gradeFalloff[0], gradeFalloff[1], normalWorld.y);
    chain.emissive = read(glow.tint, 'color').mul(min(amount, 1)).mul(read(glow.strength, 'float')).mul(grade);
  },
  // Road ribbons fade out at their ends through hashed coverage.
  roadFade(chain) {
    chain.opacity = materialOpacity.mul(clamp(attribute('roadOpacity', 'float'), 0, 1));
  },
};

// The sun's baked depth map is sampled with a 3x3 comparison filter and scales
// the live sun shadow, matching the GLSL path that scaled direct light. The
// map's y axis follows the WebGPU convention used by three's own shadow nodes.
function bakedVisibility(name) {
  const holders = getShared(name),
    read = (key, type) => reference('value', type, holders[key]).setGroup(renderGroup),
    sampleMap = (at) => texture(bakeDepthTexture).load(at).r,
    enabled = read('bakedShadowEnabled', 'float'),
    matrix = read('bakedShadowMatrix', 'mat4'),
    bias = read('bakedShadowBias', 'float'),
    offset = read('bakedShadowOffset', 'vec3'),
    clip = matrix.mul(vec4(positionWorld.add(offset), 1)),
    p = clip.xyz.div(clip.w),
    inside = p.x
      .greaterThanEqual(0)
      .and(p.x.lessThanEqual(1))
      .and(p.y.greaterThanEqual(0))
      .and(p.y.lessThanEqual(1))
      .and(p.z.greaterThanEqual(0))
      .and(p.z.lessThanEqual(1)),
    size = float(BAKE_MAP_SIZE),
    base = ivec2(floor(vec2(p.x, float(1).sub(p.y)).mul(size))),
    depth = p.z.add(bias);
  let visible = float(0);
  for (let y = -1; y <= 1; y++)
    for (let x = -1; x <= 1; x++) {
      // Edge texels must not read outside the map: that returns 0 and fringes.
      const at = clamp(base.add(ivec2(x, y)), ivec2(0), ivec2(BAKE_MAP_SIZE - 1));
      visible = visible.add(select(depth.lessThanEqual(sampleMap(at)), float(1), float(0)));
    }
  const node = select(enabled.greaterThan(0.5).and(inside), visible.div(9), float(1));
  return node;
}

export class FlockStandardNodeMaterial extends MeshStandardNodeMaterial {
  constructor(parameters) {
    super(parameters);
    this.vibrancyGain = null;
  }

  setup(builder) {
    const patches = materialPatches(this);
    // Rebuilt on every program build: patches can be added after the first one
    // (the static shadow receiver is installed once the level has loaded).
    if (patches.length) {
      const chain = {};
      for (const patch of patches) BUILDERS[patch.name]?.(chain, this, patch, builder);
      if (chain.color || chain.shade || chain.tint) {
        const base = chain.color ?? vec4(materialColor.rgb, this.map ? materialColor.a : 1);
        this.colorNode = vec4(base.rgb.mul(chain.shade ?? 1).mul(chain.tint ?? 1), base.a);
      }
      if (chain.position) this.positionNode = chain.position;
      if (chain.emissive) this.emissiveNode = materialEmissive.add(chain.emissive);
      if (chain.height) this.normalNode = bumpFromHeight(chain.height, this.bumpScale);
      if (chain.opacity) this.opacityNode = chain.opacity;
      this.vibrancyGain = chain.vibrancy ?? null;
      // Read back by the shadow context (see installFlockNodeMaterials).
      if (chain.bakedVisibility) builder.addContext({ bakedVisibility: chain.bakedVisibility });
    }
    return super.setup(builder);
  }

  setupOutput(builder, outputNode) {
    if (this.vibrancyGain !== null) {
      const luma = dot(outputNode.rgb, vec3(0.2126, 0.7152, 0.0722));
      outputNode = vec4(max(vec3(0), mix(vec3(luma), outputNode.rgb, this.vibrancyGain)), outputNode.a);
    }
    return super.setupOutput(builder, outputNode);
  }
}

/** Route every MeshStandardMaterial through the patched node material. */
export function installFlockNodeMaterials(renderer) {
  // NodeBuilder reads a material's contextNode from the original material
  // before converting it, so static-shadow receivers get this context assigned
  // on the material itself (see StaticShadows.install).
  registerShared(
    'bakedShadowContext',
    context({
      getShadow: ({ shadowColorNode }, builder) => {
        const visibility = builder.context.bakedVisibility;
        return visibility ? shadowColorNode.mul(visibility) : shadowColorNode;
      },
    }),
  );
  // addMaterial refuses to replace the built-in mapping, so set it directly.
  renderer.library.materialNodes.set('MeshStandardMaterial', FlockStandardNodeMaterial);
  renderer.flockDepthBake = bakeStaticDepth;
}
