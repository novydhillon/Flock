import { TREE_FOOTPRINT, ROCK_FOOTPRINT, solidObjectsOverlap } from '../../world/solid-footprints.js';
import * as THREE from 'three';
import { cliffWobble, outerHillSections, outerScenerySites } from '../../world/outer-landscape.js';
import { pastureRockGeometry } from '../pasture-view.js';

const UP = new THREE.Vector3(0, 1, 0);

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function fenceDistance(bounds, x, z) {
  return Math.max(bounds.minX - x, x - bounds.maxX, bounds.minZ - z, z - bounds.maxZ);
}

/** Compute slope-aligned pose for an outer boulder or rock.
 * Averages the ground surface over the whole footprint so rocks on hillsides lie flush
 * with the slope, slightly flattened toward the normal, and sunk 1/3–1/2 so the ground
 * closes around both uphill and downhill edges with no visible underside or gap.
 * Rocks on flat ground remain upright.
 */
export function outerRockPose(groundAt, x, z, scale, heading, variant = 0) {
  const r = Math.max(0.45, scale * 0.85);
  const centerY = groundAt(x, z);
  let sumDx = 0,
    sumDz = 0,
    sumY = centerY;
  // Average surface gradient and elevation over the full circular footprint.
  const dirs = [
    [1, 0],
    [0, 1],
    [0.7071, 0.7071],
    [0.7071, -0.7071],
  ];
  for (const [ux, uz] of dirs) {
    const hp = groundAt(x + ux * r, z + uz * r);
    const hm = groundAt(x - ux * r, z - uz * r);
    sumY += hp + hm;
    const slope = (hp - hm) / (2 * r);
    sumDx += slope * ux;
    sumDz += slope * uz;
  }
  const dx = sumDx / 2;
  const dz = sumDz / 2;
  const avgY = sumY / (1 + dirs.length * 2);
  const normal = new THREE.Vector3(-dx, 1, -dz).normalize();
  const slopeAngle = Math.acos(Math.min(1, normal.y));

  const sx = scale;
  const sz = scale * (0.82 + (variant % 4) * 0.07);
  const baseH = scale * (0.78 + (variant % 3) * 0.14);
  const isSloped = slopeAngle >= 0.08;
  // Flatten gently toward the slope normal so hillside rocks read as emerging stone, not protruding balls.
  const flatten = isSloped ? 1 - 0.28 * Math.min(1, slopeAngle / 0.85) : 1;
  const sy = baseH * flatten;

  const quat = new THREE.Quaternion();
  if (isSloped) {
    quat.setFromUnitVectors(UP, normal);
    quat.multiply(new THREE.Quaternion().setFromAxisAngle(UP, heading));
  } else {
    quat.setFromAxisAngle(UP, heading);
  }

  // Sink 1/3 to 1/2 of height along the surface normal on slopes (and ensure downhill rim is below ground).
  const sinkFrac = isSloped ? 0.38 + 0.1 * Math.min(1, slopeAngle / 0.85) : 0.15;
  const pos = new THREE.Vector3(x, isSloped ? avgY : centerY, z).addScaledVector(normal, -sy * sinkFrac);

  // Lower the rock until its whole base rim is under the ground. Straight down keeps every rim point over the same
  // spot, so one correction is exact even where the hill curves away or drops.
  const rim = new THREE.Vector3();
  let above = 0;
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8;
    rim
      .set(Math.cos(a) * sx * 0.85, 0, Math.sin(a) * sz * 0.85)
      .applyQuaternion(quat)
      .add(pos);
    above = Math.max(above, rim.y - groundAt(rim.x, rim.z));
  }
  if (above > 0) pos.y -= above + 0.04;

  return { position: pos, quaternion: quat, scale: new THREE.Vector3(sx, sy, sz), normal };
}

/** Loose stone at the foot of rock cliffs. The ground face carries the continuous fractured stone surface;
 * tall overlapping slabs would hide it and read as a pile. Earth cliffs have no additional stones.
 */
export function buildOuterCliffs(level, groundAt, sites = outerScenerySites(level)) {
  const rockSections = outerHillSections(level).bareSections.filter((section) => section.material === 'rock');
  if (!rockSections.length) return [];

  const trees = sites.filter((site) => site.kind === 'tree');
  const b = level.bounds;
  const random = makeRng((level.seed ^ 0x636c6966) >>> 0);
  const rockPoses = [];

  for (const c of rockSections) {
    // Sparse, well-seated rubble blocks along the base of the rock cliff, strictly outside the fence.
    const rubbleCount = 4 + Math.floor(random() * 4);
    for (let k = 0; k < rubbleCount; k++) {
      const along = (random() - 0.5) * c.halfLength * 1.4;
      const w = cliffWobble(c, along);
      const dist = 0.8 + random() * 2.1 - w;
      const rx = c.cx + c.tx * along + c.nx * dist;
      const rz = c.cz + c.tz * along + c.nz * dist;
      if (fenceDistance(b, rx, rz) < 1.3) continue;
      const s = k < 2 ? 0.65 + random() * 0.45 : 0.32 + random() * 0.38;
      const rockPose = outerRockPose(groundAt, rx, rz, s, random() * Math.PI * 2, k);
      const shade = 0.82 + random() * 0.24;
      // Consume every draw before skipping, so later rubble keeps its original pose and tint.
      if (
        trees.some((tree) =>
          solidObjectsOverlap(rockPose.position, ROCK_FOOTPRINT * s, tree, TREE_FOOTPRINT * tree.scale),
        )
      )
        continue;
      rockPoses.push({ pose: rockPose, shade });
    }
  }

  const meshes = [];
  const pose = new THREE.Object3D();
  const tint = new THREE.Color();

  if (rockPoses.length) {
    const geometry = pastureRockGeometry();
    // Match pasture boulder material (not added to wet pathMaterials so stone stays grey in rain).
    const material = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      roughness: 1,
      flatShading: true,
    });
    const batch = new THREE.InstancedMesh(geometry, material, rockPoses.length);
    rockPoses.forEach((p, i) => {
      pose.position.copy(p.pose.position);
      pose.quaternion.copy(p.pose.quaternion);
      pose.scale.copy(p.pose.scale);
      pose.updateMatrix();
      batch.setMatrixAt(i, pose.matrix);
      batch.setColorAt(i, tint.setRGB(p.shade, p.shade, p.shade));
    });
    batch.name = 'Outer rock cliffs';
    batch.castShadow = batch.receiveShadow = true;
    batch.userData.ownedGeometry = batch.userData.ownedMaterial = true;
    meshes.push(batch);
  }

  return meshes;
}
