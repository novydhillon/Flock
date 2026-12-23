import { MeshBasicNodeMaterial, MeshStandardNodeMaterial } from 'three/webgpu';
import {
  Fn,
  attribute,
  clamp,
  uniformArray,
  length,
  materialEmissive,
  normalWorld,
  sRGBTransferEOTF,
  normalize,
  context,
  dot,
  max,
  faceDirection,
  select,
  sin,
  float,
  ivec2,
  floor,
  fract,
  materialColor,
  materialOpacity,
  materialReference,
  mix,
  min,
  normalLocal,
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
import { installShadowDeformers, vertexDeformer } from './vertex-deformers.js';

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

// One builder per patch name (see the install functions in terrain-view.js,
// surfaces.js and the other rendering modules). Each builder edits the
// color/normal/opacity chain that a standard node material would otherwise
// derive from its map and color.
const BUILDERS = {
  // Grass above ~18 degrees of slope fades to soil inside the field. Outside the
  // boundary (outerSoil.x -> 1), hills stay green except on rolled cliff faces
  // (outerSoil.y -> 1) which expose layered dirt/sand cliffs (outerSoil.z = 0)
  // or chunky faceted grey rock cliffs (outerSoil.z = 1) with non-stretched UVs.
  slopeSoil(chain, material, { soil, soilBump, cosFull, cosStart, outerCosFull = 0.47, outerCosStart = 0.62 }) {
    const grassMap = texture(material.map),
      outer = attribute('outerSoil', 'vec3'),
      outerMask = clamp(outer.x, 0, 1),
      bareAllowance = clamp(outer.y, 0, 1),
      rockFactor = clamp(outer.z, 0, 1),
      innerWeight = float(1).sub(smoothstep(cosFull, cosStart, normalLocal.y)),
      p = positionWorld.xz.mul(0.24),
      edgeNoise = sin(p.x.mul(1.9).add(sin(p.y.mul(1.5)))).mul(sin(p.y.mul(2.1).sub(sin(p.x.mul(1.3))))),
      edgeShift = edgeNoise.mul(0.065),
      outerWeight = bareAllowance.mul(
        float(1).sub(
          smoothstep(float(outerCosFull).add(edgeShift), float(outerCosStart).add(edgeShift), normalLocal.y),
        ),
      ),
      weight = mix(innerWeight, outerWeight, outerMask),
      // Map cliff faces by height + horizontal run so steep 70–85 degree faces never stretch.
      cliffUv = vec2(positionWorld.x.add(positionWorld.z).mul(0.11), positionWorld.y.mul(0.14)),
      soilUv = mix(grassMap.getTransformedUV(uv()), cliffUv, outerMask.mul(bareAllowance)),
      soilColor = texture(getShared(soil), soilUv),
      // Steep dirt/sand cliff: horizontal sedimentary strata, slope erosion streaks, darker foot.
      strata = sin(
        positionWorld.y.mul(2.2).add(sin(positionWorld.x.mul(0.32).add(positionWorld.z.mul(0.32))).mul(1.3)),
      ),
      streak = sin(
        positionWorld.x
          .mul(1.7)
          .sub(positionWorld.z.mul(1.4))
          .add(sin(positionWorld.y.mul(0.7))),
      ),
      dirtBank = soilColor.rgb.mul(float(0.92).add(strata.mul(0.085)).add(streak.mul(0.055))),
      // Chunky faceted grey rock matching pasture boulders (#7e8378 to #afb09a):
      // crisp flat triangle normals + irregular broken ledges/recesses (no regular grid).
      rawFlat = positionWorld.dFdx().cross(positionWorld.dFdy()).normalize(),
      flatN = select(rawFlat.dot(normalWorld).lessThan(0), rawFlat.negate(), rawFlat),
      sunDir = normalize(vec3(-24, 33, 28)),
      facetTint = sin(flatN.x.mul(17.3).add(flatN.z.mul(23.7)).add(flatN.y.mul(11.1))).mul(0.12),
      flatLit = clamp(flatN.dot(sunDir).mul(1.15).add(0.28).add(facetTint), 0.08, 1.0),
      warpY = positionWorld.y
        .add(sin(positionWorld.x.mul(0.31).sub(positionWorld.z.mul(0.27))).mul(1.6))
        .add(sin(positionWorld.x.mul(0.73).add(positionWorld.z.mul(0.61))).mul(0.55)),
      ledgeCrack = smoothstep(0.0, 0.16, sin(warpY.mul(1.35)).abs()),
      crackMask = smoothstep(0.1, 0.7, sin(positionWorld.x.mul(0.29).add(positionWorld.z.mul(0.41)))),
      fracture = smoothstep(
        0.02,
        0.16,
        sin(
          positionWorld.x
            .mul(0.95)
            .sub(positionWorld.z.mul(0.83))
            .add(sin(warpY.mul(1.1)).mul(1.3)),
        ).abs(),
      ),
      crevice = mix(float(1), min(ledgeCrack, mix(float(1), fracture, crackMask)), 0.48),
      rockDark = vec3(0.195, 0.214, 0.18),
      rockLight = vec3(0.44, 0.445, 0.34),
      rockFace = mix(rockDark, rockLight, flatLit).mul(crevice),
      outerBare = mix(dirtBank, rockFace, rockFactor),
      bareRgb = mix(soilColor.rgb, outerBare, outerMask);
    chain.color = vec4(
      mix(grassMap.rgb, bareRgb, weight).mul(materialReference('color', 'color')),
      mix(grassMap.a, soilColor.a, weight),
    );
    const grassBump = texture(material.bumpMap),
      soilTexture = getShared(soilBump);
    chain.height = (at) =>
      mix(
        texture(material.bumpMap, grassBump.getTransformedUV(at)).r,
        texture(soilTexture, mix(grassBump.getTransformedUV(at), cliffUv, outerMask.mul(bareAllowance))).r,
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

/**
 * Adds a builder for patches that live outside the release modules (the
 * development QA overlay). A builder may push `chain.lit` stages: functions
 * from the lit color (vec3) to a new one, applied in patch order before the
 * environment vibrancy gain.
 */
export function registerPatchBuilder(name, build) {
  if (BUILDERS[name] && BUILDERS[name] !== build) throw new Error(`Patch builder "${name}" is already registered`);
  BUILDERS[name] = build;
}

/**
 * Soft visibility at `texel` (a position measured in map texels) from the 3x3 texels around it: `litAt(x, y)` gives
 * the hard 0 or 1 of the texel at that offset. The quadratic B-spline weights add up to 1 and change smoothly from
 * texel to texel. Equal weights jump at every texel edge, which draws the map's texels (up to a quarter of a metre
 * wide on a large meadow) as overlapping squares.
 */
export function smoothVisibility(texel, litAt) {
  const weights = (position) => {
    const t = fract(position),
      rest = t.oneMinus(),
      fromCentre = t.sub(0.5);
    return [rest.mul(rest).mul(0.5), float(0.75).sub(fromCentre.mul(fromCentre)), t.mul(t).mul(0.5)];
  };
  const across = weights(texel.x),
    down = weights(texel.y);
  let visible = float(0);
  for (let y = -1; y <= 1; y++)
    for (let x = -1; x <= 1; x++)
      visible = visible.add(
        litAt(x, y)
          .mul(across[x + 1])
          .mul(down[y + 1]),
      );
  return visible;
}

// The sun's baked depth map is sampled with a smooth 3x3 comparison filter and
// scales the live sun shadow, so only direct sunlight is dimmed. The map's y
// axis follows the WebGPU convention used by three's own shadow nodes.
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
    texel = vec2(p.x, float(1).sub(p.y)).mul(size),
    base = ivec2(floor(texel)),
    depth = p.z.add(bias);
  const visible = smoothVisibility(texel, (x, y) => {
    // Edge texels must not read outside the map: that returns 0 and fringes.
    const at = clamp(base.add(ivec2(x, y)), ivec2(0), ivec2(BAKE_MAP_SIZE - 1));
    return select(depth.lessThanEqual(sampleMap(at)), float(1), float(0));
  });
  const node = select(enabled.greaterThan(0.5).and(inside), visible, float(1));
  return node;
}

export class FlockStandardNodeMaterial extends MeshStandardNodeMaterial {
  constructor(parameters) {
    super(parameters);
    this.litStages = [];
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
      const deformer = vertexDeformer(this);
      if (deformer) this.positionNode = deformer;
      if (chain.emissive) this.emissiveNode = materialEmissive.add(chain.emissive);
      if (chain.height) this.normalNode = bumpFromHeight(chain.height, this.bumpScale);
      if (chain.opacity) this.opacityNode = chain.opacity;
      this.litStages = chain.lit ?? [];
      this.vibrancyGain = chain.vibrancy ?? null;
      // Read back by the shadow context (see installFlockNodeMaterials).
      if (chain.bakedVisibility) builder.addContext({ bakedVisibility: chain.bakedVisibility });
    }
    return super.setup(builder);
  }

  setupOutput(builder, outputNode) {
    if (this.litStages.length)
      outputNode = vec4(
        this.litStages.reduce((rgb, stage) => stage(rgb), outputNode.rgb),
        outputNode.a,
      );
    if (this.vibrancyGain !== null) {
      const luma = dot(outputNode.rgb, vec3(0.2126, 0.7152, 0.0722));
      outputNode = vec4(max(vec3(0), mix(vec3(luma), outputNode.rgb, this.vibrancyGain)), outputNode.a);
    }
    return super.setupOutput(builder, outputNode);
  }
}

/**
 * River wake crests (see RiverDetails). `uniforms` holds `{ value }` objects
 * that the river updates each frame. The wake color is authored as a display
 * value, so it is decoded to linear here and the renderer's output conversion
 * brings it back to the same value on screen.
 */
export class FlockWakeNodeMaterial extends MeshBasicNodeMaterial {
  constructor({ uniforms, ...parameters } = {}) {
    super(parameters);
    this.uniforms = uniforms;
  }

  setup(builder) {
    const read = (key, type) => reference('value', type, this.uniforms[key]).setGroup(renderGroup),
      wave = read('wave', 'vec4'),
      fade = read('fade', 'vec2'),
      edge = uv().x.sub(0.5).abs().mul(2),
      phase = uv()
        .y.mul(wave.x)
        .sub(edge.mul(wave.y))
        .sub(read('time', 'float').mul(read('speed', 'float')).mul(wave.z)),
      crest = sin(phase).max(0).pow(wave.w);
    this.colorNode = vec4(sRGBTransferEOTF(vec4(read('wakeColor', 'vec3'), 1)).rgb, 1);
    this.opacityNode = crest
      .mul(float(1).sub(uv().y))
      .mul(float(1).sub(smoothstep(fade.x, 1, edge)))
      .mul(smoothstep(0, fade.y, uv().y))
      .mul(read('strength', 'float'));
    return super.setup(builder);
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
  installShadowDeformers();
  renderer.flockDepthBake = bakeStaticDepth;
}
