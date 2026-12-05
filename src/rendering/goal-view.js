import asset from '../assets/environment/meadow.json' with { type: 'json' };
import * as THREE from 'three';
import { targetFootprint, targetWorldPoint } from '../world/world.js';

// World-space vertices keep the floor, highlight and map on the same physical
// enclosure corners without relying on plane/Euler rotation conventions.
export function goalSurface(target, y = asset.destination.surfaceOffset) {
  const geometry = new THREE.BufferGeometry(),
    corners = targetFootprint(target).corners;
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      corners.flatMap((p) => [p.x, y, p.z]),
      3,
    ),
  );
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(asset.destination.surfaceUv, 2));
  geometry.setIndex(asset.destination.surfaceIndices);
  geometry.computeVertexNormals();
  return geometry;
}

export function goalOutline(target, width = asset.destination.outlineWidth, y = asset.destination.outlineOffset) {
  const shape = targetFootprint(target),
    u = Math.max(0, shape.halfLength - width),
    v = Math.max(0, shape.halfWidth - width);
  const inner = [
    [-u, -v],
    [u, -v],
    [u, v],
    [-u, v],
  ].map(([a, b]) => targetWorldPoint(target, a, b));
  const geometry = new THREE.BufferGeometry(),
    indices = [];
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [...shape.corners, ...inner].flatMap((p) => [p.x, y, p.z]),
      3,
    ),
  );
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    indices.push(i, j, j + 4, i, j + 4, i + 4);
  }
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function drawGoalMap(ctx, target, project) {
  const corners = targetFootprint(target).corners;
  ctx.fillStyle = asset.destination.mapFill;
  ctx.strokeStyle = asset.destination.outlineColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  corners.forEach((p, i) => {
    const q = project(p);
    if (i) ctx.lineTo(q.x, q.y);
    else ctx.moveTo(q.x, q.y);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}
