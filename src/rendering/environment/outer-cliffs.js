import * as THREE from 'three';
import { cliffWobble, outerHillSections, smooth } from '../../world/outer-landscape.js';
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

/** The stone of a level's rock cliffs, as one instanced mesh: faceted slabs sunk into the ground step, ledges and
 * rubble at the foot. Earth cliffs need none: they are the ground mesh itself, coloured there. Empty without rock cliffs.
 */
export function buildOuterCliffs(level, groundAt) {
  const rockSections = outerHillSections(level).bareSections.filter((section) => section.material === 'rock');
  if (!rockSections.length) return [];

  const b = level.bounds;
  const random = makeRng((level.seed ^ 0x636c6966) >>> 0);
  const rockPoses = [];

  for (const c of rockSections) {
    const yaw = Math.atan2(c.nx, c.nz);
    const span = c.halfLength * 0.86;
    const step = 1.45;
    for (let along = -span; along <= span; along += step) {
      const endT = Math.abs(along) / c.halfLength;
      const endFade = Math.max(0.25, 1 - Math.max(0, (endT - 0.45) / 0.55));
      const w = cliffWobble(c, along);
      const footX = c.cx + c.tx * along + c.nx * (0.4 - w);
      const footZ = c.cz + c.tz * along + c.nz * (0.4 - w);
      if (fenceDistance(b, footX, footZ) < 1.6) continue;
      const topX = c.cx + c.tx * along + c.nx * (-c.run - 0.5 - w);
      const topZ = c.cz + c.tz * along + c.nz * (-c.run - 0.5 - w);
      const footY = groundAt(footX, footZ);
      const topY = groundAt(topX, topZ);
      const localH = Math.max(1.8, topY - footY);

      // Primary tall slab/column sunk into the ground step with a jagged top line.
      const sx = (1.35 + random() * 0.95) * (0.85 + 0.25 * endFade);
      const sy = localH * (0.82 + random() * 0.34);
      const sz = 1.35 + random() * 0.85;
      const backOffset = -c.run * 0.42 - 0.15 - w;
      const bx = c.cx + c.tx * along + c.nx * backOffset;
      const bz = c.cz + c.tz * along + c.nz * backOffset;
      rockPoses.push({
        x: bx,
        y: footY - 0.45,
        z: bz,
        sx,
        sy,
        sz,
        rx: (random() - 0.5) * 0.22,
        ry: yaw + (random() - 0.5) * 0.9,
        rz: (random() - 0.5) * 0.22,
        shade: 0.82 + random() * 0.26,
      });

      // Secondary protruding blocky ledge on the lower-to-mid cliff face.
      if (random() < 0.72) {
        const lx = c.cx + c.tx * (along + (random() - 0.5) * 0.6) + c.nx * (0.15 - w);
        const lz = c.cz + c.tz * (along + (random() - 0.5) * 0.6) + c.nz * (0.15 - w);
        if (fenceDistance(b, lx, lz) >= 1.5) {
          rockPoses.push({
            x: lx,
            y: footY - 0.3 + random() * localH * 0.28,
            z: lz,
            sx: 0.85 + random() * 0.85,
            sy: localH * (0.32 + random() * 0.3),
            sz: 0.9 + random() * 0.75,
            rx: (random() - 0.5) * 0.3,
            ry: yaw + (random() - 0.5) * 1.4,
            rz: (random() - 0.5) * 0.3,
            shade: 0.76 + random() * 0.3,
          });
        }
      }
    }
    // Foot rubble blocks right along the base of the rock cliff, strictly outside the fence.
    const rubbleCount = 6 + Math.floor(random() * 5);
    for (let k = 0; k < rubbleCount; k++) {
      const along = (random() - 0.5) * c.halfLength * 1.5;
      const w = cliffWobble(c, along);
      const dist = 0.7 + random() * 2.0 - w;
      const rx = c.cx + c.tx * along + c.nx * dist;
      const rz = c.cz + c.tz * along + c.nz * dist;
      if (fenceDistance(b, rx, rz) < 1.3) continue;
      const s = k < 2 ? 0.75 + random() * 0.55 : 0.32 + random() * 0.45;
      rockPoses.push({
        x: rx,
        y: groundAt(rx, rz) - s * 0.28,
        z: rz,
        sx: s * (0.9 + random() * 0.35),
        sy: s * (0.65 + random() * 0.35),
        sz: s * (0.85 + random() * 0.3),
        rx: (random() - 0.5) * 0.35,
        ry: random() * Math.PI * 2,
        rz: (random() - 0.5) * 0.35,
        shade: 0.82 + random() * 0.24,
      });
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
      pose.position.set(p.x, p.y, p.z);
      pose.rotation.set(p.rx, p.ry, p.rz);
      pose.scale.set(p.sx, p.sy, p.sz);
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
