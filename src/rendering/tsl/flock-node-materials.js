import { MeshBasicNodeMaterial, MeshStandardNodeMaterial } from 'three/webgpu';
import { Color } from 'three';
import {
  Fn,
  If,
  abs,
  attribute,
  clamp,
  uniformArray,
  length,
  log2,
  luminance,
  materialEmissive,
  materialNormal,
  materialRoughness,
  mx_noise_float,
  normalWorld,
  sRGBTransferEOTF,
  sRGBTransferOETF,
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
  mul,
  normalLocal,
  normalView,
  positionGeometry,
  positionViewDirection,
  positionView,
  positionWorld,
  reference,
  renderGroup,
  smoothstep,
  sub,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { BAKE_MAP_SIZE, bakeDepthTexture, bakeStaticDepth } from './depth-bake.js';
import { herdVariant } from './herd-texture.js';
import { getShared, materialPatches, registerShared } from './patch-registry.js';
import { installShadowDeformers, vertexDeformer } from './vertex-deformers.js';

/**
 * Reads one texel of a painted dog coat: `pale` is the share of pale fur in it, `fur` how much of it is fur.
 * `shade` is its luminance over the dark coat's, `brightness` its place between the dark coat (0) and the
 * cream (1) in sRGB, and `redness` its red over its green. `coverage` and `cream` are the interpolated mask.
 * `math` supplies the operators: TSL in the shader, plain numbers in the tests.
 */
export function paintedCoat(
  { shade, brightness, redness, coverage, cream },
  { clamp, max, min, mul, smoothstep, sub },
) {
  const leather = sub(1, smoothstep(0.25, 0.4, shade)),
    skin = smoothstep(1.2, 1.4, redness),
    partly = sub(1, smoothstep(0.9, 1, coverage)),
    eye = mul(smoothstep(0.6, 0.8, brightness), mul(sub(1, smoothstep(0, 0.2, cream)), partly));
  return {
    // The recolour divides by the old coat, so that must never be darker than the texel, or a blended edge glows.
    // The mask only adds pale fur in shade, which is still brighter than the dark coat.
    pale: max(clamp(brightness, 0, 1), mul(cream, smoothstep(1.4, 2.2, shade))),
    // The mask also crosses the edges of the face. Leather is darker than any fur, skin is redder, and the
    // white of an eye is bright where the mask has no pale fur. Fur beside them keeps more than its mask.
    fur: mul(min(mul(coverage, 1.5), 1), mul(mul(sub(1, leather), sub(1, skin)), sub(1, eye))),
  };
}

// Same surface-gradient bump perturbation as three's BumpMapNode, but over any
// height function so two textures can be blended before the gradient is taken,
// and world-space cliff relief can contribute screen-space derivatives directly.
const bumpFromHeight = (heightAt, scale, extraBump = null) => {
  const base = uv();
  const h = float(heightAt(base));
  let dhdx = float(heightAt(base.add(base.dFdx()))).sub(h),
    dhdy = float(heightAt(base.add(base.dFdy()))).sub(h);
  return Fn(() => {
    const gx = dhdx.toVar(),
      gy = dhdy.toVar();
    if (extraBump) {
      const eh = float(extraBump.height),
        ew = float(extraBump.weight);
      // Uniform control flow: skip procedural cliff bump derivatives completely on cliff-free levels.
      If(extraBump.active.greaterThan(0.5), () => {
        gx.assign(mix(gx, eh.dFdx().mul(extraBump.scale), ew));
        gy.assign(mix(gy, eh.dFdy().mul(extraBump.scale), ew));
      });
    }
    const sigmaX = positionView.dFdx().normalize(),
      sigmaY = positionView.dFdy().normalize(),
      r1 = sigmaY.cross(normalView),
      r2 = normalView.cross(sigmaX),
      det = sigmaX.dot(r1).mul(faceDirection),
      slope = vec2(gx, gy).mul(scale),
      grad = det.sign().mul(slope.x.mul(r1).add(slope.y.mul(r2)));
    return det.abs().mul(normalView).sub(grad).normalize();
  })();
};

// The same surface-gradient perturbation on top of the material's own normal map, for a height
// given in metres over the surface, so its slope is the same at any zoom.
const reliefFromHeight = (height) =>
  Fn(() => {
    const normal = materialNormal.toVar(),
      sigmaX = positionView.dFdx(),
      sigmaY = positionView.dFdy(),
      r1 = sigmaY.cross(normal),
      r2 = normal.cross(sigmaX),
      det = sigmaX.dot(r1).mul(faceDirection);
    return det
      .abs()
      .mul(normal)
      .sub(det.sign().mul(height.dFdx().mul(r1).add(height.dFdy().mul(r2))))
      .normalize();
  })();

// Turns the field's sandy soil into the medium-dark brown earth of the outer cliffs (linear RGB factors).
const CLIFF_EARTH_TINT = [0.44, 0.43, 0.55];

// 1D irregular cell partition (3-tap Voronoi) used to build tall, narrow, uneven rock columns
// and their staggered horizontal cross-breaks without crazy-paving polygons or brick grids.
function cells1D(coord, seedA, seedB) {
  const i = floor(coord),
    f = fract(coord);
  let d1 = float(8),
    d2 = float(8),
    id = float(0),
    id2 = float(0),
    signed = float(0);
  for (let o = -1; o <= 1; o++) {
    const c = i.add(o);
    const r1 = fract(sin(c.mul(seedA).add(1.37)).mul(43758.5453));
    const r2 = fract(sin(c.mul(seedB).add(4.91)).mul(24634.6345));
    const off = float(o).add(r1.mul(0.68).add(0.16)).sub(f);
    const dist = off.abs();
    const closer1 = dist.lessThan(d1);
    const closer2 = dist.lessThan(d2);
    d2 = select(closer1, d1, select(closer2, dist, d2));
    id = select(closer1, r1, id);
    id2 = select(closer1, r2, id2);
    signed = select(closer1, off, signed);
    d1 = select(closer1, dist, d1);
  }
  return { edge: d2.sub(d1), id, id2, signed };
}

// One builder per patch name (see the install functions in terrain-view.js,
// surfaces.js and the other rendering modules). Each builder edits the
// color/normal/opacity chain that a standard node material would otherwise
// derive from its map and color.
const BUILDERS = {
  // Grass above ~18 degrees of slope fades to soil inside the field. Outside the
  // boundary (outerSoil.x -> 1) hills stay green at any slope, except on cliff faces,
  // where outerSoil.y rises above zero. On dirt cliffs outerSoil.x rises from 1 at the
  // foot to 2 at the top lip so the shader can keep a soft turf roll, subtle under-lip
  // overhang shadow, and vertical darkening toward the foot. dirtCliff independently
  // fades these effects at tapered ends and leaves rock cliffs and plain exterior unchanged.
  slopeSoil(chain, material, { soil, soilBump, cliffEnabled, cosFull, cosStart }) {
    const grassMap = texture(material.map),
      outer = attribute('outerSoil', 'vec2'),
      dirtMask = attribute('dirtCliff', 'float'),
      layerHeight = attribute('cliffLayer', 'float'),
      px = positionWorld.x,
      py = positionWorld.y,
      pz = positionWorld.z,
      cliffRock = attribute('cliffRock', 'vec2'),
      rockMask = smoothstep(-0.018, 0.018, cliffRock.y),
      along = cliffRock.x.mul(16),
      cliffHolder = getShared(cliffEnabled),
      cliffActive = uniform(1).onRenderUpdate(() => cliffHolder.value),
      outerMask = smoothstep(0.0, 0.15, clamp(outer.x, 0, 1)),
      cliffUp = clamp(outer.x.sub(1), 0, 1),
      // Dirt rolls softly from grass to earth at the rounded brow; rock keeps a sharp edge.
      edgeHalf = mix(float(0.018), mix(float(0.032), float(0.125), smoothstep(0.4, 0.92, cliffUp)), dirtMask),
      cliffEarth = smoothstep(edgeHalf.negate(), edgeHalf, outer.y),
      cliffFaceWeight = outerMask.mul(cliffEarth),
      innerWeight = float(1).sub(smoothstep(cosFull, cosStart, normalLocal.y)),
      weight = mix(innerWeight, cliffEarth, outerMask),
      nearEdge = smoothstep(-0.32, 0.0, outer.y).mul(outerMask),
      browLift = nearEdge.mul(smoothstep(0.62, 0.95, cliffUp)).mul(0.04),
      footGrassAo = nearEdge.mul(float(1).sub(smoothstep(0.05, 0.35, cliffUp))).mul(0.18),
      grassTint = mix(float(1), float(1).add(browLift).sub(footGrassAo), dirtMask),
      soilMap = texture(getShared(soil), grassMap.getTransformedUV(uv())),
      baseSoil = soilMap.rgb.mul(mix(vec3(1), vec3(...CLIFF_EARTH_TINT), outerMask));
    // Branch on both the per-level cliff uniform and per-fragment cliff/rock masks so cliff-free
    // levels, the field interior and green exterior hills skip the strata/columnar rock loops.
    const cliffSample = Fn(() => {
      const outColor = baseSoil.toVar();
      const outHeight = float(0.5).toVar();
      If(cliffActive.greaterThan(0.5), () => {
        If(cliffFaceWeight.greaterThan(0.001), () => {
          const dirtCol = baseSoil.toVar();
          const dirtH = float(0.5).toVar();
          If(rockMask.lessThan(0.999), () => {
            // Horizontal dirt strata follow world elevation (layerHeight) with varied natural bed thicknesses,
            // rich dark topsoil under the grass brow, and a darker damp foot.
            const strataY = layerHeight.add(sin(px.mul(0.55).add(pz.mul(0.48))).mul(0.035)),
              bedBroad = sin(strataY.mul(2.5).add(0.4)),
              bedMed = sin(strataY.mul(5.8).add(1.7)),
              bedFine = sin(strataY.mul(11.6).add(2.9)),
              bedSeam = smoothstep(
                0.68,
                0.95,
                sin(strataY.mul(5.8).add(0.3))
                  .mul(0.65)
                  .add(sin(strataY.mul(11.6)).mul(0.35)),
              ),
              strataMix = clamp(bedBroad.mul(0.24).add(bedMed.mul(0.18)).add(bedFine.mul(0.07)).add(0.5), 0, 1),
              // Subtle vertical soil wash & broad earthy mottle break up uniform stripes without tilting horizontal beds.
              washMod = sin(
                px
                  .mul(2.1)
                  .sub(pz.mul(1.8))
                  .add(sin(py.mul(1.4)).mul(0.5)),
              )
                .mul(0.06)
                .add(sin(px.mul(0.9).add(pz.mul(1.1)).sub(py.mul(0.8))).mul(0.05)),
              ochreBand = vec3(0.45, 0.295, 0.15),
              loamBand = vec3(0.24, 0.138, 0.066),
              topSoilCol = vec3(0.125, 0.075, 0.038),
              topSoilMask = smoothstep(0.64, 0.96, cliffUp),
              lipShadow = float(1).sub(smoothstep(0.8, 0.98, cliffUp).mul(0.16)),
              footShade = mix(float(0.68), float(1.04), smoothstep(0.0, 0.58, cliffUp)),
              footCool = mix(vec3(0.86, 0.9, 1.03), vec3(1), smoothstep(0.0, 0.5, cliffUp)),
              dirtBase = mix(loamBand, ochreBand, clamp(strataMix.add(washMod), 0, 1)).mul(
                float(1).sub(bedSeam.mul(0.18)),
              );
            dirtCol.assign(
              mix(dirtBase, topSoilCol, topSoilMask.mul(0.54)).mul(footShade).mul(lipShadow).mul(footCool),
            );
            dirtH.assign(bedBroad.mul(0.08).add(bedMed.mul(0.07)).sub(bedSeam.mul(0.09)));
          });
          const stoneCol = dirtCol.toVar();
          const stoneH = dirtH.toVar();
          If(rockMask.greaterThan(0.001), () => {
            // Tall, narrow, irregular columnar rock blocks (~3.6:1 height:width in world space):
            // long mostly-vertical joints with slight jagged rock wander and fewer staggered horizontal breaks.
            const colWander = sin(py.mul(0.85).add(along.mul(0.32)))
                .mul(0.11)
                .add(sin(py.mul(2.55).sub(along.mul(0.95))).mul(0.052))
                .add(sin(py.mul(5.8).add(along.mul(1.8))).mul(0.02)),
              // ~0.90 m average column width in world space.
              cols = cells1D(along.mul(1.12).add(colWander), 127.1, 269.5),
              // Staggered vertical block segments (~3.3 m tall -> ~3.6:1 aspect ratio) with slight natural dip per column.
              breakTilt = cols.signed.mul(cols.id2.sub(0.5).mul(0.18)),
              breakJig = sin(along.mul(2.9).add(cols.id.mul(13.7)))
                .mul(0.032)
                .add(sin(along.mul(7.1).sub(py.mul(1.4))).mul(0.01)),
              blocks = cells1D(py.mul(0.3).add(cols.id.mul(7.13)).add(breakTilt).add(breakJig), 311.7, 183.3),
              // Major vertical clefts alternate between deep shadowed fissures and tighter joints.
              cleftDepth = smoothstep(0.15, 0.85, cols.id2),
              vertWidth = mix(float(0.05), float(0.115), cleftDepth),
              vertCrack = float(1).sub(smoothstep(0.012, vertWidth, cols.edge)),
              // Fewer, narrower staggered horizontal cross-breaks that terminate cleanly at column joints.
              horizStrength = smoothstep(0.28, 0.72, blocks.id2),
              horizCrack = float(1)
                .sub(smoothstep(0.006, 0.032, blocks.edge))
                .mul(mix(float(0.45), float(0.92), horizStrength)),
              allCracks = max(vertCrack, horizCrack),
              // Strong per-column identity + subtle block variation + directional pillar flank shading (sun vs shadow side).
              pillarTone = mix(cols.id, blocks.id, 0.26),
              pillarFacet = cols.signed.mul(0.32).add(cols.id.sub(0.5).mul(0.28)),
              coolSlate = vec3(0.2, 0.225, 0.255),
              midGranite = vec3(0.39, 0.405, 0.405),
              lightLimestone = vec3(0.56, 0.565, 0.545),
              warmWeather = vec3(0.41, 0.395, 0.35),
              stoneTone = mix(
                mix(coolSlate, midGranite, smoothstep(0.0, 0.62, pillarTone)),
                lightLimestone,
                smoothstep(0.52, 1.0, pillarTone),
              ),
              stoneWeathered = mix(stoneTone, warmWeather, smoothstep(0.7, 0.98, cols.id2).mul(0.35)).mul(
                clamp(pillarFacet.add(1), 0.68, 1.26),
              ),
              creviceColor = vec3(0.05, 0.06, 0.07),
              colBevel = smoothstep(0.0, 0.2, cols.edge),
              blockNotch = smoothstep(0.0, 0.06, blocks.edge);
            stoneCol.assign(mix(stoneWeathered, creviceColor, allCracks.mul(0.86)));
            stoneH.assign(colBevel.mul(mix(float(0.65), float(1.0), blockNotch)).mul(cols.id.mul(0.55).add(0.45)));
          });
          outColor.assign(mix(dirtCol, stoneCol, rockMask));
          outHeight.assign(mix(dirtH.mul(0.32), stoneH, rockMask));
        });
      });
      return vec4(outColor, outHeight);
    })();
    const soilColor = vec4(cliffSample.xyz, soilMap.a);
    chain.color = vec4(
      mix(grassMap.rgb.mul(grassTint), soilColor.rgb, weight).mul(materialReference('color', 'color')),
      mix(grassMap.a, soilColor.a, weight),
    );
    const grassBump = texture(material.bumpMap),
      soilTexture = getShared(soilBump);
    // Replace directional UV grain on cliff faces with world-space procedural relief:
    // gentle horizontal bedding on dirt, protruding chiseled vertical pillars & cross-notches on rock.
    chain.height = (at) =>
      mix(
        texture(material.bumpMap, grassBump.getTransformedUV(at)).r,
        texture(soilTexture, grassBump.getTransformedUV(at)).r,
        weight,
      );
    chain.extraBump = {
      height: cliffSample.w,
      weight: cliffFaceWeight,
      scale: float(5.0),
      active: cliffActive,
    };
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
  // With `paintedBorders`, colour edges cross the triangles, so the interpolated mask is wrong beside an
  // edge and `paintedCoat` reads the texel instead.
  dogCoat(chain, material, { from, to, paintedBorders }) {
    const mask = vec3(uv(1), uv(2).x),
      coverage = dot(mask, vec3(1)),
      blend = (m, weights) =>
        sRGBTransferEOTF(
          vec4(
            vec3(m[0], m[1], m[2])
              .mul(weights.x)
              .add(vec3(m[3], m[4], m[5]).mul(weights.y))
              .add(vec3(m[6], m[7], m[8]).mul(weights.z)),
            1,
          ),
        ).rgb,
      recolor = (weights) => blend(to, weights).div(max(blend(from, weights), vec3(0.00001)));
    let tint,
      fur = min(coverage, 1);
    if (paintedBorders) {
      const patch = mask.y.div(max(mask.x.add(mask.y), 0.00001)),
        tone = (color) => sRGBTransferOETF(vec4(vec3(luminance(color)), 1)).x,
        dark = luminance(blend(from, vec3(1, 0, 0))),
        shade = luminance(materialColor.rgb).div(dark),
        darkTone = tone(vec3(dark)),
        brightness = tone(materialColor.rgb)
          .sub(darkTone)
          .div(tone(blend(from, vec3(0, 0, 1))).sub(darkTone)),
        redness = materialColor.r.div(max(materialColor.g, 0.00001)),
        texel = paintedCoat(
          { shade, brightness, redness, coverage, cream: mask.z },
          { clamp, max, min, mul, smoothstep, sub },
        ),
        { pale } = texel,
        coat = float(1).sub(pale);
      fur = texel.fur;
      tint = recolor(vec3(coat.mul(float(1).sub(patch)), coat.mul(patch), pale));
    } else tint = recolor(mask.div(max(coverage, 0.00001)));
    chain.tint = mix(vec3(1), tint, fur);
  },
  // One of the painted coats in the base color map, a grid of equal cells, picked per animal of a herd.
  coatGrid(chain, material, { columns, rows, bones }, builder) {
    if (!builder.object.userData.herdTexture) return;
    const { coat } = herdVariant(builder, bones),
      cell = vec2(coat.mod(columns), floor(coat.div(columns))).toVarying();
    chain.color = vec4(texture(material.map, uv().add(cell).div(vec2(columns, rows))).rgb, 1);
  },
  // Broad single-scale clay islands in bind space: no UV seams or swimming during skinning.
  cowSpots(chain, material, { bones, hideBones }, builder) {
    if (!builder.object.userData.herdTexture) return;
    const { coat, pattern } = herdVariant(builder, bones),
      key = pattern.toVarying('cowPatternKey').setInterpolation('flat'),
      palette = coat.toVarying('cowPalette').setInterpolation('flat'),
      offset = vec3(key.mod(256), floor(key.div(256)).mod(256), floor(key.div(65536))).mul(0.37),
      p = positionGeometry,
      field = mx_noise_float(p.mul(4.5).add(offset)),
      edge = max(abs(field.dFdx()).add(abs(field.dFdy())).mul(0.65), 0.012),
      patch = smoothstep(float(0.08).sub(edge), float(0.08).add(edge), field),
      colors = [
        ['#efe4cd', '#4f5a61'],
        ['#474a4e', '#efe4cd'],
        ['#efe4cd', '#a5673c'],
        ['#efe4cd', '#4a555c'],
      ].map((pair) => pair.map((hex) => vec3(...new Color(hex).toArray()))),
      tone = (index) =>
        colors.slice(1).reduce((value, pair, i) => select(palette.equal(i + 1), pair[index], value), colors[0][index]),
      indices = attribute('skinIndex', 'uvec4'),
      weights = attribute('skinWeight', 'vec4'),
      hide = ['x', 'y', 'z', 'w']
        .map((k) => hideBones.reduce((sum, bone) => sum.add(select(indices[k].equal(bone), weights[k], 0)), float(0)))
        .reduce((sum, part) => sum.add(part))
        .toVarying(),
      // The udder ends below 0.66 m in this export; lower legs and all face bones retain their paint.
      mask = smoothstep(0.8, 0.98, hide).mul(smoothstep(0.66, 0.7, p.y)),
      mottle = mx_noise_float(p.mul(18).add(offset)).mul(0.025).add(0.975),
      color = mix(tone(0), tone(1), patch).mul(mottle);
    chain.color = vec4(mix(chain.color.rgb, color, mask), chain.color.a);
  },
  // Hand-worked clay for the kennel previews (FLOCK-159). The relief is noise over the bind pose, so
  // it stays put on the skin while the dog moves. `layers` holds [features per metre, height in metres].
  clay(chain, material, { layers, mottle, rim, rimPower }) {
    const restX = length(positionGeometry.dFdx()),
      restY = length(positionGeometry.dFdy()),
      stretch = (rest, posed) => abs(log2(max(rest, 1e-7).div(max(length(posed), 1e-7)))),
      // Skin that folds at a bent joint would squash the noise into wrinkles, so it stays smooth.
      even = float(1).sub(
        smoothstep(0.35, 0.8, max(stretch(restX, positionView.dFdx()), stretch(restY, positionView.dFdy()))),
      );
    const noiseAt = (frequency) => {
      const spread = max(restX, restY).mul(frequency);
      // Features smaller than a couple of pixels would shimmer, so they fade out first.
      return mx_noise_float(positionGeometry.mul(frequency))
        .mul(float(1).sub(smoothstep(0.25, 0.7, spread)))
        .mul(even);
    };
    const [broad, fine] = layers.map(([frequency, height]) => ({ noise: noiseAt(frequency), height }));
    chain.relief = broad.noise.mul(broad.height).add(fine.noise.mul(fine.height));
    chain.roughness = clamp(materialRoughness.add(broad.noise.mul(mottle)), 0.05, 1);
    // A soft edge light picks the dark coat off the background, stronger towards the sky.
    const edge = float(1)
        .sub(min(abs(dot(normalView, positionViewDirection)), 1))
        .pow(rimPower),
      sky = normalWorld.y.mul(0.35).add(0.65);
    (chain.lit ??= []).push((rgb) => rgb.add(vec3(...rim).mul(edge.mul(sky))));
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
      if (chain.height) this.normalNode = bumpFromHeight(chain.height, this.bumpScale, chain.extraBump);
      if (chain.relief) this.normalNode = reliefFromHeight(chain.relief);
      if (chain.roughness) this.roughnessNode = chain.roughness;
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
