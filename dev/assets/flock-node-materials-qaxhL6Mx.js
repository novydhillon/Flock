import { F as Fn, a as attribute, r as reference, b as renderGroup, n as normalize, p as positionGeometry, c as positionLocal, s as select, f as float, d as cos, e as sin, v as vec3, g as normalGeometry, h as normalLocal, t as transformNormal, i as vec4, j as referenceAttribute, k as buffer, l as instanceIndex, m as instancedDynamicBufferAttribute, o as instancedBufferAttribute, q as mat4, M as MeshBasicNodeMaterial, u as cameraProjectionMatrix, w as positionView, x as MeshStandardNodeMaterial, y as materialColor, z as materialEmissive, A as dot, B as max, C as mix, D as uv$1, E as sRGBTransferEOTF, G as smoothstep, H as context, I as materialOpacity, J as clamp, K as normalWorld, L as min, N as uniform, O as positionWorld, P as texture, Q as materialReference, R as normalView, S as faceDirection, T as vec2, U as uniformArray, V as length, W as ivec2, X as floor } from "./three.webgpu-C4SqT4oq.js";
import { aq as Material, s as DynamicDrawUsage, ah as InterleavedBufferAttribute, aN as BackSide, aO as WebGLCoordinateSystem, S as Scene, C as Color, aP as RenderTarget, am as NearestFilter, aQ as RGBAFormat, aR as FloatType } from "./SkeletonUtils-DQeVXa2r.js";
import { m as materialPatches, r as registerShared, b as getShared } from "./main-VYlYZ97H.js";
import "./index-CENUJ0Ch.js";
import "./model-assets-CcY4qLUo.js";
const MAX_VERTEX_BUFFERS = 8;
function instanceMatrixNode(builder) {
  const { object, geometry } = builder, matrices = object.instanceMatrix, attributes = Object.keys(geometry.attributes).length + 1 + (object.instanceColor ? 1 : 0);
  if (attributes <= MAX_VERTEX_BUFFERS) return referenceAttribute("instanceMatrix", "mat4");
  const count = Math.max(matrices.count, 1);
  if (count * 64 <= builder.getUniformBufferLimit())
    return buffer(matrices.array, "mat4", count).element(instanceIndex);
  const bind = matrices.usage === DynamicDrawUsage ? instancedDynamicBufferAttribute : instancedBufferAttribute;
  return mat4(...[0, 4, 8, 12].map((offset) => bind(new InterleavedBufferAttribute(matrices, 4, offset))));
}
const applyDeformation = (builder, positionDelta, deformedNormal) => {
  const matrix = builder.object.isInstancedMesh ? instanceMatrixNode(builder) : null;
  normalLocal.assign(matrix ? transformNormal(deformedNormal, matrix) : normalize(deformedNormal));
  return positionLocal.add(matrix ? matrix.mul(vec4(positionDelta, 0)).xyz : positionDelta);
};
const DEFORMERS = {
  // Ears, tail, blink and chew are driven per instance from one vec4 buffer
  // (see animalGestureMaterial in models.js).
  animalGesture: () => Fn((builder) => {
    if (!builder.geometry.hasAttribute("animalGesture")) return positionLocal;
    const part = attribute("animalGesturePart", "vec2"), pivot = attribute("animalGesturePivot", "vec3"), gesture = attribute("animalGesture", "vec4"), kind = part.x, isEar = kind.greaterThan(0.5).and(kind.lessThan(1.5)), isTail = kind.greaterThan(1.5).and(kind.lessThan(2.5)), isBlink = kind.greaterThan(2.5).and(kind.lessThan(3.5)), isChew = kind.greaterThan(3.5), swings = isEar.or(isTail), angle = select(isEar, gesture.x.mul(part.y), select(isTail, gesture.y, float(0))), c = cos(angle), s = sin(angle), from = positionGeometry, offset = from.sub(pivot), to = vec3(
      select(swings, pivot.x.add(c.mul(offset.x)).sub(s.mul(offset.y)), from.x),
      select(
        swings,
        pivot.y.add(s.mul(offset.x)).add(c.mul(offset.y)),
        select(
          isBlink,
          pivot.y.add(offset.y.mul(float(1).sub(gesture.z))),
          select(isChew, from.y.add(gesture.w), from.y)
        )
      ),
      from.z
    ), n = normalGeometry, rotated = vec3(c.mul(n.x).sub(s.mul(n.y)), s.mul(n.x).add(c.mul(n.y)), n.z);
    return applyDeformation(builder, to.sub(from), select(swings, rotated, n));
  })(),
  // Trunk and branch width scale about each tree's own center. Batched trees
  // read a per-instance width; a lone tree reads the material's shared value.
  treeWidth: (patch, material) => Fn((builder) => {
    const width = builder.object.isInstancedMesh && builder.geometry.hasAttribute("treeInstanceWidth") ? attribute("treeInstanceWidth", "float") : reference("value", "float", material.userData.treeWidth).setGroup(renderGroup), center = attribute("treeCenter", "vec3"), from = positionGeometry, n0 = attribute("treeNormal0", "vec3"), n1 = attribute("treeNormal1", "vec3"), n2 = attribute("treeNormal2", "vec3"), wooden = normalize(n0.add(width.mul(n1)).add(width.mul(width).mul(n2)));
    return applyDeformation(builder, width.sub(1).mul(from.sub(center)), wooden);
  })()
};
const built = /* @__PURE__ */ new WeakMap();
function vertexDeformer(material) {
  if (built.has(material)) return built.get(material);
  const patch = materialPatches(material).find((p) => DEFORMERS[p.name]);
  const node = patch ? DEFORMERS[patch.name](patch, material) : null;
  if (node) built.set(material, node);
  return node;
}
function installShadowDeformers() {
  Object.defineProperty(Material.prototype, "castShadowPositionNode", {
    configurable: true,
    get() {
      return vertexDeformer(this);
    },
    set(value) {
      Object.defineProperty(this, "castShadowPositionNode", {
        value,
        writable: true,
        configurable: true,
        enumerable: true
      });
    }
  });
}
const BAKE_MAP_SIZE = 2048;
const options = { type: FloatType, format: RGBAFormat, samples: 0, minFilter: NearestFilter, magFilter: NearestFilter };
const bakeTarget = new RenderTarget(BAKE_MAP_SIZE, BAKE_MAP_SIZE, { ...options, depthBuffer: true });
const publishedTarget = new RenderTarget(BAKE_MAP_SIZE, BAKE_MAP_SIZE, { ...options, depthBuffer: false });
const bakeDepthTexture = publishedTarget.texture;
bakeTarget.texture.generateMipmaps = bakeDepthTexture.generateMipmaps = false;
let queue = Promise.resolve();
function bakeStaticDepth({ renderer, casters, camera }) {
  const snapshot = snapshotCasters(casters, camera);
  const run = queue.then(() => drawDepth(renderer, camera, snapshot));
  queue = run.catch(() => {
  });
  return run;
}
function snapshotCasters(casters, camera) {
  const override = new MeshBasicNodeMaterial({ fog: false, side: BackSide });
  override.toneMapped = false;
  const clip = cameraProjectionMatrix.mul(vec4(positionView, 1));
  const ndcZ = clip.z.div(clip.w);
  override.colorNode = vec4(camera.coordinateSystem === WebGLCoordinateSystem ? ndcZ.mul(0.5).add(0.5) : ndcZ, 0, 0, 1);
  const deformed = /* @__PURE__ */ new Map();
  const overrideFor = (material) => {
    const deformer = vertexDeformer(material);
    if (!deformer) return override;
    if (!deformed.has(material)) {
      const clone = override.clone();
      clone.positionNode = deformer;
      deformed.set(material, clone);
    }
    return deformed.get(material);
  };
  const scene = new Scene();
  scene.background = new Color(1, 1, 1);
  for (const object of casters) {
    if (!object.isMesh) continue;
    const proxy = object.clone(false);
    proxy.material = overrideFor(object.material);
    proxy.matrixAutoUpdate = false;
    proxy.matrix.copy(object.matrixWorld);
    proxy.layers.mask = 1;
    proxy.visible = true;
    scene.add(proxy);
  }
  scene.updateMatrixWorld(true);
  return { scene, overrides: [override, ...deformed.values()] };
}
async function drawDepth(renderer, camera, { scene: bakeScene, overrides }) {
  const mapSize = BAKE_MAP_SIZE;
  const target = bakeTarget;
  const previous = renderer.getRenderTarget() === bakeTarget ? null : renderer.getRenderTarget();
  try {
    renderer.setRenderTarget(target);
    let compiled;
    try {
      compiled = renderer.compileAsync(bakeScene, camera);
    } finally {
      renderer.setRenderTarget(previous);
    }
    await compiled;
    renderer.setRenderTarget(target);
    try {
      renderer.render(bakeScene, camera);
    } finally {
      renderer.setRenderTarget(previous);
    }
  } finally {
    for (const material of overrides) material.dispose();
    for (const proxy of bakeScene.children) proxy.dispose?.();
  }
  renderer.copyTextureToTexture(bakeTarget.texture, bakeDepthTexture);
  return {
    texture: bakeDepthTexture,
    size: mapSize,
    dispose() {
    }
  };
}
const bumpFromHeight = (heightAt, scale) => {
  const base = uv$1();
  const h = float(heightAt(base)), dhdx = float(heightAt(base.add(base.dFdx()))).sub(h), dhdy = float(heightAt(base.add(base.dFdy()))).sub(h);
  return Fn(() => {
    const sigmaX = positionView.dFdx().normalize(), sigmaY = positionView.dFdy().normalize(), r1 = sigmaY.cross(normalView), r2 = normalView.cross(sigmaX), det = sigmaX.dot(r1).mul(faceDirection), slope = vec2(dhdx, dhdy).mul(scale), grad = det.sign().mul(slope.x.mul(r1).add(slope.y.mul(r2)));
    return det.abs().mul(normalView).sub(grad).normalize();
  })();
};
const BUILDERS = {
  // Grass above ~18 degrees of slope fades to soil; steep banks are all soil.
  slopeSoil(chain, material, { soil, soilBump, cosFull, cosStart }) {
    const grassMap = texture(material.map), weight = float(1).sub(smoothstep(cosFull, cosStart, normalLocal.y)), soilColor = texture(getShared(soil), grassMap.getTransformedUV(uv$1()));
    chain.color = vec4(
      mix(grassMap.rgb, soilColor.rgb, weight).mul(materialReference("color", "color")),
      mix(grassMap.a, soilColor.a, weight)
    );
    const grassBump = texture(material.bumpMap), soilTexture = getShared(soilBump);
    chain.height = (at) => mix(
      texture(material.bumpMap, grassBump.getTransformedUV(at)).r,
      texture(soilTexture, grassBump.getTransformedUV(at)).r,
      weight
    );
  },
  // World elevation darkens valleys and lifts hills; the shared holder turns
  // the effect off for flat levels without recompiling.
  terrainRelief(chain, material, { enabled, floor: floor2, range, low, high }) {
    const holder = getShared(enabled), active = uniform(0).onRenderUpdate(() => holder.value), height = smoothstep(0, 1, positionWorld.y.sub(floor2).div(range));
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
    const mask = vec3(uv$1(1), uv$1(2).x), coverage = dot(mask, vec3(1)), weights = mask.div(max(coverage, 1e-5)), blend = (m) => sRGBTransferEOTF(
      vec4(
        vec3(m[0], m[1], m[2]).mul(weights.x).add(vec3(m[3], m[4], m[5]).mul(weights.y)).add(vec3(m[6], m[7], m[8]).mul(weights.z)),
        1
      )
    ).rgb;
    chain.tint = mix(vec3(1), blend(to).div(max(blend(from), vec3(1e-5))), min(coverage, 1));
  },
  // Thruster light that pools on the ground under the robot dogs.
  thrusterGlow(chain, material, { source, heightFalloff, gradeFalloff }) {
    const glow = getShared(source), read = (holder, type) => reference("value", type, holder).setGroup(renderGroup), pods = (centers, radius) => {
      const array = uniformArray(centers.value, "vec3"), r = read(radius, "float");
      let amount2 = float(0);
      for (let i = 0; i < 4; i++) {
        const offset = positionWorld.sub(array.element(i)), falloff = float(1).sub(smoothstep(0, r, length(offset.xz)));
        amount2 = amount2.add(
          falloff.mul(falloff).mul(float(1).sub(smoothstep(heightFalloff[0], heightFalloff[1], offset.y.abs())))
        );
      }
      return amount2;
    }, amount = pods(glow.centers, glow.radius).add(pods(glow.buddyCenters, glow.buddyRadius)), grade = smoothstep(gradeFalloff[0], gradeFalloff[1], normalWorld.y);
    chain.emissive = read(glow.tint, "color").mul(min(amount, 1)).mul(read(glow.strength, "float")).mul(grade);
  },
  // Road ribbons fade out at their ends through hashed coverage.
  roadFade(chain) {
    chain.opacity = materialOpacity.mul(clamp(attribute("roadOpacity", "float"), 0, 1));
  }
};
function bakedVisibility(name) {
  const holders = getShared(name), read = (key, type) => reference("value", type, holders[key]).setGroup(renderGroup), sampleMap = (at) => texture(bakeDepthTexture).load(at).r, enabled = read("bakedShadowEnabled", "float"), matrix = read("bakedShadowMatrix", "mat4"), bias = read("bakedShadowBias", "float"), offset = read("bakedShadowOffset", "vec3"), clip = matrix.mul(vec4(positionWorld.add(offset), 1)), p = clip.xyz.div(clip.w), inside = p.x.greaterThanEqual(0).and(p.x.lessThanEqual(1)).and(p.y.greaterThanEqual(0)).and(p.y.lessThanEqual(1)).and(p.z.greaterThanEqual(0)).and(p.z.lessThanEqual(1)), size = float(BAKE_MAP_SIZE), base = ivec2(floor(vec2(p.x, float(1).sub(p.y)).mul(size))), depth = p.z.add(bias);
  let visible = float(0);
  for (let y = -1; y <= 1; y++)
    for (let x = -1; x <= 1; x++) {
      const at = clamp(base.add(ivec2(x, y)), ivec2(0), ivec2(BAKE_MAP_SIZE - 1));
      visible = visible.add(select(depth.lessThanEqual(sampleMap(at)), float(1), float(0)));
    }
  const node = select(enabled.greaterThan(0.5).and(inside), visible.div(9), float(1));
  return node;
}
class FlockStandardNodeMaterial extends MeshStandardNodeMaterial {
  constructor(parameters) {
    super(parameters);
    this.vibrancyGain = null;
  }
  setup(builder) {
    const patches = materialPatches(this);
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
      this.vibrancyGain = chain.vibrancy ?? null;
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
class FlockWakeNodeMaterial extends MeshBasicNodeMaterial {
  setup(builder) {
    const read = (key, type) => reference("value", type, this.uniforms[key]).setGroup(renderGroup), wave = read("wave", "vec4"), fade = read("fade", "vec2"), edge = uv$1().x.sub(0.5).abs().mul(2), phase = uv$1().y.mul(wave.x).sub(edge.mul(wave.y)).sub(read("time", "float").mul(read("speed", "float")).mul(wave.z)), crest = sin(phase).max(0).pow(wave.w);
    this.colorNode = vec4(sRGBTransferEOTF(vec4(read("wakeColor", "vec3"), 1)).rgb, 1);
    this.opacityNode = crest.mul(float(1).sub(uv$1().y)).mul(float(1).sub(smoothstep(fade.x, 1, edge))).mul(smoothstep(0, fade.y, uv$1().y)).mul(read("strength", "float"));
    return super.setup(builder);
  }
}
function installFlockNodeMaterials(renderer) {
  registerShared(
    "bakedShadowContext",
    context({
      getShadow: ({ shadowColorNode }, builder) => {
        const visibility = builder.context.bakedVisibility;
        return visibility ? shadowColorNode.mul(visibility) : shadowColorNode;
      }
    })
  );
  renderer.library.materialNodes.set("MeshStandardMaterial", FlockStandardNodeMaterial);
  renderer.library.materialNodes.set("FlockWakeMaterial", FlockWakeNodeMaterial);
  installShadowDeformers();
  renderer.flockDepthBake = bakeStaticDepth;
}
export {
  FlockStandardNodeMaterial,
  FlockWakeNodeMaterial,
  installFlockNodeMaterials
};
