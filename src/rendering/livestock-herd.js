import { DataTexture, DynamicDrawUsage, FloatType, InstancedMesh, Matrix4, NearestFilter, RGBAFormat } from 'three';
import motion from '../assets/actors/livestock-motion.json' with { type: 'json' };
import { BONE_TEXELS, createLivestockRig, poseLivestock } from './animation/livestock-rig.js';
import { cowPatternSeeds, livestockVariant } from './animation/livestock-gait.js';
import { getModelAsset } from './model-assets.js';
import { addMaterialPatch, materialPatches } from './tsl/patch-registry.js';

const { skinned } = motion.livestock;
const placed = new Matrix4();

/** The skinned mesh of a species, or undefined while its model is not loaded. */
function skinnedModel(type) {
  let found;
  if (skinned[type])
    getModelAsset(type)?.scene.traverse((object) => {
      if (object.isSkinnedMesh) found = object;
    });
  return found;
}

/** Patches the shared herd material once, so it skins each animal and picks its coat. */
function patchHerdMaterial(material, bones, [columns, rows], model, type) {
  if (materialPatches(material).some(({ name }) => name === 'herdBones')) return;
  addMaterialPatch(material, { name: 'herdBones', bones });
  addMaterialPatch(material, { name: 'coatGrid', columns, rows, bones });
  if (type === 'cow') {
    const hideBones = model.skeleton.bones.flatMap(({ name }, index) =>
      ['Body', 'Chest', 'Neck', 'FLUpper', 'FRUpper', 'BLUpper', 'BRUpper'].includes(name) ? [index] : [],
    );
    addMaterialPatch(material, { name: 'cowSpots', bones, hideBones });
  }
  material.customProgramCacheKey = () => `herd-${type}-${bones}-${columns}x${rows}`;
}

/**
 * One species of a level's herd: a single instanced draw whose animals each have their own pose (ADR 0005). The herd
 * texture holds one row per drawn animal: its bones, three texels each, then its variant. Geometry, material and
 * maps stay in the model cache; the instance buffer and the texture belong to the level and go with `mesh.dispose()`.
 * Returns undefined when the species has no loaded skinned model, and the caller draws the recipe model instead.
 */
export function createLivestockHerd(type, level, indices) {
  const model = skinnedModel(type);
  if (!model) return;
  const rig = createLivestockRig(type, model),
    width = rig.count * BONE_TEXELS + 1,
    data = new Float32Array(width * indices.length * 4),
    texture = new DataTexture(data, width, indices.length, RGBAFormat, FloatType),
    { variants } = skinned[type],
    chosen = new Map(
      indices.map((index) => [index, variants[livestockVariant(type, level.seed, level.animals[index].id ?? index)]]),
    ),
    mesh = new InstancedMesh(model.geometry, model.material, indices.length),
    seeds =
      type === 'cow'
        ? cowPatternSeeds(
            level.seed,
            indices.map((i) => level.animals[i].id ?? i),
          )
        : [],
    patterns = new Map(indices.map((index, slot) => [index, seeds[slot] ?? 0]));
  texture.magFilter = texture.minFilter = NearestFilter;
  patchHerdMaterial(model.material, rig.count, model.userData.flockCoatGrid, model, type);
  mesh.name = `${type}-herd`;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.userData.herdTexture = texture;
  mesh.addEventListener('dispose', () => texture.dispose());
  if (!model.geometry.boundingSphere) model.geometry.computeBoundingSphere();
  const sphere = model.geometry.boundingSphere;
  return {
    mesh,
    // About the animal's origin, so it covers every pose, the fluffiest wool and the horns of the largest variant.
    radius: Math.max(...variants.map(({ scale, swell }) => (sphere.center.length() + sphere.radius + swell) * scale)),
    variantOf: (index) => chosen.get(index),
    /** Poses the visible animals into the first rows, in drawing order. */
    write(visible, poses) {
      visible.forEach((index, slot) => {
        const { coat, scale, swell, accessory } = chosen.get(index),
          pose = poses[index],
          row = slot * width * 4,
          traits = row + rig.count * BONE_TEXELS * 4;
        placed.copy(pose.matrix);
        for (let i = 0; i < 12; i++) if (i % 4 !== 3) placed.elements[i] *= scale;
        mesh.setMatrixAt(slot, placed);
        poseLivestock(rig, pose.userData, index, data, row);
        data[traits] = coat;
        data[traits + 1] = swell;
        data[traits + 2] = accessory;
        data[traits + 3] = patterns.get(index) ?? 0;
      });
      texture.needsUpdate = visible.length > 0;
    },
  };
}
