import * as THREE from 'three';

import rig from '../../assets/actors/wildlife-rigs.json' with { type: 'json' };

export const wildlifeParts = { bird: rig.bird, squirrel: rig.squirrel, rabbit: rig.rabbit };

/** Compose static anatomy into one vertex-colored geometry per species, keeping
 * per-animal pose updates batched. Paws remain separate animated instances. */
function anatomyGeometry(parts) {
  const positions = [],
    normals = [],
    colors = [];
  const unitSphere = new THREE.SphereGeometry(1, ...rig.sphereSegments).toNonIndexed();
  const sourcePositions = unitSphere.getAttribute('position');
  const sourceNormals = unitSphere.getAttribute('normal');
  const color = new THREE.Color();
  const normalMatrix = new THREE.Matrix3();
  for (const part of parts) {
    if (part.part === 'paw') continue;
    const rotation = new THREE.Euler(part.tilt || 0, 0, 0);
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(...part.at),
      new THREE.Quaternion().setFromEuler(rotation),
      new THREE.Vector3(...part.scale),
    );
    normalMatrix.getNormalMatrix(matrix);
    color.set(part.color);
    for (let i = 0; i < sourcePositions.count; i++) {
      const point = new THREE.Vector3().fromBufferAttribute(sourcePositions, i).applyMatrix4(matrix);
      const normal = new THREE.Vector3().fromBufferAttribute(sourceNormals, i).applyMatrix3(normalMatrix).normalize();
      positions.push(point.x, point.y, point.z);
      normals.push(normal.x, normal.y, normal.z);
      colors.push(color.r, color.g, color.b);
    }
  }
  unitSphere.dispose();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

export function wildlifeBodyGeometry(kind) {
  return anatomyGeometry(wildlifeParts[kind]);
}

/** Local origin is the shoulder hinge; turn 180 degrees for the other side. The
 * rounded trailing feathers form a single owned, vertex-colored draw geometry. */
export function birdWingGeometry() {
  return anatomyGeometry(rig.birdWing.pieces);
}
