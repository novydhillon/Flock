import { DynamicDrawUsage, InterleavedBufferAttribute, Material } from 'three';
import {
  Fn,
  abs,
  buffer,
  instanceIndex,
  instancedBufferAttribute,
  instancedDynamicBufferAttribute,
  mat4,
  attribute,
  cos,
  dot,
  float,
  int,
  normalGeometry,
  normalLocal,
  normalize,
  transformNormal,
  positionGeometry,
  positionLocal,
  reference,
  referenceAttribute,
  renderGroup,
  select,
  sin,
  vec3,
  vec4,
} from 'three/tsl';
import { herdTexel, herdVariant } from './herd-texture.js';
import { materialPatches } from './patch-registry.js';

// Deformers move vertices in the object's own space. three applies the instance
// matrix before positionNode runs, so each one works out the deformed position
// and normal in object space and applies the instance matrix to them itself.
// They reassign normalLocal there, which is read later, so lighting follows.
// The instance matrix three itself would bind (see createInstanceMatrixNode in
// three's Instance.js). Meshes with many attributes exceed the 8 vertex buffers
// WebGPU allows, so three reads the matrices from a uniform buffer or from
// interleaved columns and referenceAttribute('instanceMatrix') would not exist.
const MAX_VERTEX_BUFFERS = 8;
function instanceMatrixNode(builder) {
  const { object, geometry } = builder,
    matrices = object.instanceMatrix,
    attributes = Object.keys(geometry.attributes).length + 1 + (object.instanceColor ? 1 : 0);
  if (attributes <= MAX_VERTEX_BUFFERS) return referenceAttribute('instanceMatrix', 'mat4');
  const count = Math.max(matrices.count, 1);
  if (count * 64 <= builder.getUniformBufferLimit())
    return buffer(matrices.array, 'mat4', count).element(instanceIndex);
  const bind = matrices.usage === DynamicDrawUsage ? instancedDynamicBufferAttribute : instancedBufferAttribute;
  return mat4(...[0, 4, 8, 12].map((offset) => bind(new InterleavedBufferAttribute(matrices, 4, offset))));
}

// Positions get the deformation as an object-space offset carried through the
// matrix's linear part. The normal is replaced outright by the deformed object
// normal, then transformed the way three transforms instance normals, so it
// stays correct under any instance scale.
const applyDeformation = (builder, positionDelta, deformedNormal) => {
  const matrix = builder.object.isInstancedMesh ? instanceMatrixNode(builder) : null;
  normalLocal.assign(matrix ? transformNormal(deformedNormal, matrix) : normalize(deformedNormal));
  return positionLocal.add(matrix ? matrix.mul(vec4(positionDelta, 0)).xyz : positionDelta);
};

const DEFORMERS = {
  // Ears, tail, blink and chew are driven per instance from one vec4 buffer
  // (see animalGestureMaterial in models.js).
  animalGesture: () =>
    Fn((builder) => {
      if (!builder.geometry.hasAttribute('animalGesture')) return positionLocal;
      const part = attribute('animalGesturePart', 'vec2'),
        pivot = attribute('animalGesturePivot', 'vec3'),
        gesture = attribute('animalGesture', 'vec4'),
        kind = part.x,
        isEar = kind.greaterThan(0.5).and(kind.lessThan(1.5)),
        isTail = kind.greaterThan(1.5).and(kind.lessThan(2.5)),
        isBlink = kind.greaterThan(2.5).and(kind.lessThan(3.5)),
        isChew = kind.greaterThan(3.5),
        swings = isEar.or(isTail),
        angle = select(isEar, gesture.x.mul(part.y), select(isTail, gesture.y, float(0))),
        c = cos(angle),
        s = sin(angle),
        from = positionGeometry,
        offset = from.sub(pivot),
        to = vec3(
          select(swings, pivot.x.add(c.mul(offset.x)).sub(s.mul(offset.y)), from.x),
          select(
            swings,
            pivot.y.add(s.mul(offset.x)).add(c.mul(offset.y)),
            select(
              isBlink,
              pivot.y.add(offset.y.mul(float(1).sub(gesture.z))),
              select(isChew, from.y.add(gesture.w), from.y),
            ),
          ),
          from.z,
        ),
        n = normalGeometry,
        rotated = vec3(c.mul(n.x).sub(s.mul(n.y)), s.mul(n.x).add(c.mul(n.y)), n.z);
      return applyDeformation(builder, to.sub(from), select(swings, rotated, n));
    })(),
  // Skins a herd (ADR 0005): each instance reads its own bones, then its variant's wool and horns, from one texture.
  // uv1 marks the skin: x is how much wool grows there, y is the number of the horn set, 0 off the horns.
  herdBones: ({ bones }) =>
    Fn((builder) => {
      if (!builder.object.userData.herdTexture) return positionLocal;
      const { swell, accessory } = herdVariant(builder, bones),
        wool = attribute('uv1', 'vec2'),
        indices = attribute('skinIndex', 'uvec4'),
        weights = attribute('skinWeight', 'vec4'),
        // Horns of every other set shrink to a point.
        shown = select(wool.y.greaterThan(0.5).and(abs(wool.y.sub(accessory)).greaterThan(0.5)), float(0), float(1)),
        rest = vec4(positionGeometry.add(normalGeometry.mul(wool.x.mul(swell))).mul(shown), 1).toVar(),
        rows = [0, 1, 2].map((row) =>
          ['x', 'y', 'z', 'w']
            .map((k) => herdTexel(builder, int(indices[k]).mul(3).add(row)).mul(weights[k]))
            .reduce((sum, texel) => sum.add(texel))
            .toVar(),
        ),
        posed = vec3(...rows.map((row) => dot(row, rest))),
        normal = vec3(...rows.map((row) => dot(row.xyz, normalGeometry)));
      return applyDeformation(builder, posed.sub(positionGeometry), normal);
    })(),
  // Trunk and branch width scale about each tree's own center. Batched trees
  // read a per-instance width; a lone tree reads the material's shared value.
  treeWidth: (patch, material) =>
    Fn((builder) => {
      const width =
          builder.object.isInstancedMesh && builder.geometry.hasAttribute('treeInstanceWidth')
            ? attribute('treeInstanceWidth', 'float')
            : reference('value', 'float', material.userData.treeWidth).setGroup(renderGroup),
        center = attribute('treeCenter', 'vec3'),
        from = positionGeometry,
        n0 = attribute('treeNormal0', 'vec3'),
        n1 = attribute('treeNormal1', 'vec3'),
        n2 = attribute('treeNormal2', 'vec3'),
        wooden = normalize(n0.add(width.mul(n1)).add(width.mul(width).mul(n2)));
      return applyDeformation(builder, width.sub(1).mul(from.sub(center)), wooden);
    })(),
};

const built = new WeakMap();

/** The vertex deformation node for a material's patches, or null. */
export function vertexDeformer(material) {
  if (built.has(material)) return built.get(material);
  const patch = materialPatches(material).find((p) => DEFORMERS[p.name]);
  const node = patch ? DEFORMERS[patch.name](patch, material) : null;
  if (node) built.set(material, node);
  return node;
}

/**
 * Shadow passes read castShadowPositionNode from the original material, never
 * from the converted node material, so expose the deformation there. Node
 * materials declare the property themselves, which the setter lets through.
 */
export function installShadowDeformers() {
  Object.defineProperty(Material.prototype, 'castShadowPositionNode', {
    configurable: true,
    get() {
      return vertexDeformer(this);
    },
    set(value) {
      Object.defineProperty(this, 'castShadowPositionNode', {
        value,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    },
  });
}
