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

// Warm layered earth cliff palette (bottom foot -> sandy/clay strata -> dark under-lip -> green turf cap).
const DIRT_LAYERS = [
  new THREE.Color('#6b4c2c'), // foot earth
  new THREE.Color('#8a6239'), // lower dark loam
  new THREE.Color('#b68950'), // warm ochre bank
  new THREE.Color('#cda56b'), // pale sandy layer
  new THREE.Color('#9c7040'), // upper clay
  new THREE.Color('#755331'), // topsoil under the turf; the overhang's own shadow darkens it further
];
// Share of an earth cliff's half length that stands straight; beyond it the face curls back and sinks into the hill.
const STRAIGHT_PART = 0.55;
const TURF_LIP_COLOR = new THREE.Color('#7f9f48');
const TURF_BACK_COLOR = new THREE.Color('#94b257');

function pushQuad(positions, colors, a, b, c, d, color) {
  positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  positions.push(a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
  for (let i = 0; i < 6; i++) colors.push(color.r, color.g, color.b);
}

/** Build chunky faceted rock-cliff slabs, layered low-poly dirt cliffs, and cliff-foot rubble.
 * Returns empty lists on all-green levels (zero draw calls, zero allocations).
 */
export function buildOuterCliffs(level, groundAt) {
  const { bareSections } = outerHillSections(level);
  if (!bareSections.length) return { meshes: [], wetMaterials: [] };

  const b = level.bounds;
  const random = makeRng((level.seed ^ 0x636c6966) >>> 0);
  const rockPoses = [];
  const dirtClodPoses = [];
  const dirtPositions = [];
  const dirtColors = [];

  for (const c of bareSections) {
    const yaw = Math.atan2(c.nx, c.nz);
    if (c.material === 'rock') {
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
    } else {
      // Dirt/sand cliff: crisp low-poly face with wavy horizontal brown layers + overhanging turf lip.
      // Positioned slightly forward of the ground step so the terrain never pokes through.
      const span = c.halfLength * 0.88;
      const cols = Math.max(8, Math.round((span * 2) / 1.1));
      const rows = DIRT_LAYERS.length;
      const grid = [];
      for (let i = 0; i <= cols; i++) {
        const along = -span + (2 * span * i) / cols;
        const w = cliffWobble(c, along);
        const footDist = 0.75 - w;
        const lipDist = -c.run * 0.42 - w;
        const backDist = -c.run - 1.35 - w;
        const fx = c.cx + c.tx * along + c.nx * footDist;
        const fz = c.cz + c.tz * along + c.nz * footDist;
        const lx = c.cx + c.tx * along + c.nx * lipDist;
        const lz = c.cz + c.tz * along + c.nz * lipDist;
        const bx = c.cx + c.tx * along + c.nx * backDist;
        const bz = c.cz + c.tz * along + c.nz * backDist;
        const footY = groundAt(fx, fz);
        const topY = Math.max(groundAt(lx, lz), groundAt(bx, bz));
        const backY = groundAt(bx, bz);
        const h = Math.max(0.4, topY - footY);
        const colPts = [];
        for (let r = 0; r <= rows; r++) {
          const frac = r === rows ? 1 : (r / (rows - 1)) * 0.94;
          const wave = r > 0 && r < rows ? Math.sin(along * 0.42 + r * 1.45 + c.phase) * Math.min(0.24, h * 0.05) : 0;
          const y = footY - 0.4 * (1 - frac) + (h + 0.16) * frac + wave;
          const out = footDist + (lipDist - footDist) * frac + (r === rows ? 0.1 : 0);
          colPts.push([c.cx + c.tx * along + c.nx * out, y, c.cz + c.tz * along + c.nz * out]);
        }
        colPts.push([
          c.cx + c.tx * along + c.nx * (lipDist + 0.12),
          topY + 0.24,
          c.cz + c.tz * along + c.nz * (lipDist + 0.12),
        ]);
        colPts.push([bx, backY + 0.04, bz]);
        // Both ends curl back and sink into the hill, so the face never stops at a cut edge. They sink faster than
        // they curl, or the top corner would stand clear of the slope as a horn.
        const end = Math.max(0, (Math.abs(along) / span - STRAIGHT_PART) / (1 - STRAIGHT_PART));
        const curl = smooth(end),
          sink = smooth(end * 1.5);
        grid.push(
          colPts.map(([px, py, pz]) => {
            const x = px + (bx - px) * curl,
              z = pz + (bz - pz) * curl;
            return [x, py + (Math.min(py, groundAt(x, z)) - 0.5 - py) * sink, z];
          }),
        );
      }
      for (let i = 0; i < cols; i++) {
        const A = grid[i],
          B = grid[i + 1];
        for (let r = 0; r < rows; r++) {
          // Counter-clockwise outward winding along +(nx, nz) so FrontSide faces the camera.
          pushQuad(dirtPositions, dirtColors, A[r], A[r + 1], B[r + 1], B[r], DIRT_LAYERS[r]);
        }
        pushQuad(dirtPositions, dirtColors, A[rows], A[rows + 1], B[rows + 1], B[rows], TURF_LIP_COLOR);
        // The turf runs back onto the hilltop, except at the sinking ends: there the hill itself shows, and the turf
        // would stand up beside it as a flap.
        const middle = Math.max(Math.abs(i / cols - 0.5), Math.abs((i + 1) / cols - 0.5)) * 2;
        if (middle <= STRAIGHT_PART)
          pushQuad(dirtPositions, dirtColors, A[rows + 1], A[rows + 2], B[rows + 2], B[rows + 1], TURF_BACK_COLOR);
      }

      // Stones embedded in the dirt cliff face + crumbled dirt clods at the foot.
      const faceStones = 3 + Math.floor(random() * 3);
      for (let k = 0; k < faceStones; k++) {
        // Only on the straight middle: towards its ends the face curls away and a stone would hang in the air.
        const along = (random() - 0.5) * span;
        const w = cliffWobble(c, along);
        const frac = 0.25 + random() * 0.5;
        const out = 0.75 - w + (-c.run * 0.42 - 0.75) * frac;
        const sx = c.cx + c.tx * along + c.nx * out;
        const sz = c.cz + c.tz * along + c.nz * out;
        if (fenceDistance(b, sx, sz) < 1.3) continue;
        const footY = groundAt(c.cx + c.tx * along + c.nx * (0.75 - w), c.cz + c.tz * along + c.nz * (0.75 - w));
        const topY = groundAt(c.cx + c.tx * along + c.nx * (-c.run - w), c.cz + c.tz * along + c.nz * (-c.run - w));
        const s = 0.35 + random() * 0.42;
        rockPoses.push({
          x: sx,
          y: footY + (topY - footY) * frac,
          z: sz,
          sx: s * 1.15,
          sy: s * 0.75,
          sz: s,
          rx: (random() - 0.5) * 0.5,
          ry: random() * Math.PI * 2,
          rz: (random() - 0.5) * 0.5,
          shade: 0.78 + random() * 0.24,
        });
      }
      const clods = 6 + Math.floor(random() * 5);
      for (let k = 0; k < clods; k++) {
        const along = (random() - 0.5) * span * 1.5;
        const w = cliffWobble(c, along);
        const dist = 0.9 + random() * 1.6 - w;
        const cx = c.cx + c.tx * along + c.nx * dist;
        const cz = c.cz + c.tz * along + c.nz * dist;
        if (fenceDistance(b, cx, cz) < 1.2) continue;
        const s = 0.24 + random() * 0.36;
        dirtClodPoses.push({
          x: cx,
          y: groundAt(cx, cz) - s * 0.28,
          z: cz,
          sx: s * 1.25,
          sy: s * 0.55,
          sz: s * 1.1,
          ry: random() * Math.PI * 2,
          shade: 0.8 + random() * 0.24,
        });
      }
    }
  }

  const meshes = [];
  const wetMaterials = [];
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

  if (dirtPositions.length) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(dirtPositions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(dirtColors, 3));
    geometry.computeVertexNormals();
    // Single-sided FrontSide prevents BackSide static depth bake from self-shadowing the vertical face.
    const material = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      roughness: 1,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'Outer earth cliffs';
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.ownedGeometry = mesh.userData.ownedMaterial = true;
    meshes.push(mesh);
    wetMaterials.push(material);
  }

  if (dirtClodPoses.length) {
    const geometry = pastureRockGeometry();
    const material = new THREE.MeshStandardMaterial({
      color: '#b08450',
      roughness: 1,
      flatShading: true,
    });
    const batch = new THREE.InstancedMesh(geometry, material, dirtClodPoses.length);
    dirtClodPoses.forEach((p, i) => {
      pose.position.set(p.x, p.y, p.z);
      pose.rotation.set(0, p.ry, 0);
      pose.scale.set(p.sx, p.sy, p.sz);
      pose.updateMatrix();
      batch.setMatrixAt(i, pose.matrix);
      batch.setColorAt(i, tint.setRGB(p.shade, p.shade, p.shade));
    });
    batch.name = 'Outer earth cliff rubble';
    batch.castShadow = batch.receiveShadow = true;
    batch.userData.ownedGeometry = batch.userData.ownedMaterial = true;
    meshes.push(batch);
    wetMaterials.push(material);
  }

  return { meshes, wetMaterials };
}
