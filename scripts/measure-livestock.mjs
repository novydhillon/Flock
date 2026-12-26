import {
  Box3,
  CylinderGeometry,
  SphereGeometry,
  Mesh,
  Group,
  MeshBasicMaterial,
  Vector3,
  Matrix4,
  Quaternion,
} from 'three';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function measureRig(recipe) {
  const root = new Group();
  root.scale.setScalar(recipe.scale);
  function pieces(items, pivot = [0, 0, 0]) {
    const group = new Group();
    group.position.fromArray(pivot);
    root.add(group);
    for (const p of items) {
      let geometry;
      if (p.primitive === 'sphere') {
        const detail = p.detail ?? 10;
        geometry = new SphereGeometry(1, detail, p.sculpt === undefined ? 6 : Math.max(3, Math.round(detail * 0.6)));
        if (p.sculpt !== undefined) {
          const a = geometry.attributes.position;
          for (let i = 0; i < a.count; i++) {
            const x = a.getX(i),
              y = a.getY(i),
              z = a.getZ(i);
            const f = 1 + p.sculpt * Math.sin(x * 4.1 + z * 2.8) * Math.cos(y * 3.7 - z * 1.3);
            a.setXYZ(i, x * f, y * f, z * f);
          }
        }
      } else if (p.primitive === 'cylinder') geometry = new CylinderGeometry(p.radius, p.radius, p.height, 10);
      else if (p.primitive === 'bentHorn') {
        geometry = new CylinderGeometry(...p.radii, p.height, ...p.segments);
        const a = geometry.attributes.position;
        for (let i = 0; i < a.count; i++) {
          const y = a.getY(i),
            t = (y + p.height / 2) / p.height;
          a.setXYZ(i, a.getX(i) + p.bend[0] * t + p.bend[1] * t * t, y, a.getZ(i) + p.bend[2] * t * t);
        }
      } else throw new Error(`Unknown primitive ${p.primitive}`);
      const mesh = new Mesh(geometry, new MeshBasicMaterial());
      mesh.position.fromArray(p.at);
      if (p.scale) mesh.scale.fromArray(p.scale);
      if (p.rotation) mesh.rotation.set(...p.rotation);
      group.add(mesh);
    }
  }
  pieces(recipe.torso);
  pieces(recipe.head.pieces, recipe.head.pivot);
  for (const pivot of recipe.legs.pivots) pieces(recipe.legs.pieces, pivot);
  root.updateMatrixWorld(true);
  const bounds = new Box3();
  root.traverse((object) => {
    if (!object.isMesh) return;
    const a = object.geometry.attributes.position;
    for (let i = 0; i < a.count; i++)
      bounds.expandByPoint(new Vector3().fromBufferAttribute(a, i).applyMatrix4(object.matrixWorld));
    object.geometry.dispose();
    object.material.dispose();
  });
  const size = bounds.getSize(new Vector3());
  if (bounds.isEmpty()) throw new Error('Empty rig geometry');
  return { height: size.y, length: size.z };
}

export function checkReference(id, dimensions, name, references) {
  const ref = references[name];
  if (!ref) throw new Error(`${id}: unknown reference ${name}`);
  for (const axis of ['height', 'length']) {
    if (!Number.isFinite(dimensions[axis]) || dimensions[axis] <= 0) throw new Error(`${id}: empty geometry`);
    if (Math.abs(dimensions[axis] / ref[axis] - 1) > ref.tolerance)
      throw new Error(`${id}: ${axis} ${dimensions[axis]} outside reference ${name} tolerance ${ref.tolerance}`);
  }
}

export function measureExport(model, payload) {
  const jsonLength = payload.readUInt32LE(12);
  const binary = payload.subarray(28 + jsonLength);
  const bounds = new Box3();
  function visit(index, parent) {
    const node = model.nodes[index];
    const local = node.matrix
      ? new Matrix4().fromArray(node.matrix)
      : new Matrix4().compose(
          new Vector3(...(node.translation ?? [0, 0, 0])),
          new Quaternion(...(node.rotation ?? [0, 0, 0, 1])),
          new Vector3(...(node.scale ?? [1, 1, 1])),
        );
    const world = parent.clone().multiply(local);
    for (const primitive of model.meshes?.[node.mesh]?.primitives ?? []) {
      const a = model.accessors[primitive.attributes.POSITION];
      if (a.componentType !== 5126 || a.sparse) throw new Error('Reference measurement requires dense float positions');
      const view = model.bufferViews[a.bufferView];
      for (let i = 0; i < a.count; i++) {
        const offset = (view.byteOffset ?? 0) + (a.byteOffset ?? 0) + i * (view.byteStride ?? 12);
        bounds.expandByPoint(
          new Vector3(
            binary.readFloatLE(offset),
            binary.readFloatLE(offset + 4),
            binary.readFloatLE(offset + 8),
          ).applyMatrix4(world),
        );
      }
    }
    for (const child of node.children ?? []) visit(child, world);
  }
  for (const root of model.scenes[model.scene ?? 0].nodes ?? []) visit(root, new Matrix4());
  const size = bounds.getSize(new Vector3());
  return { height: size.y, length: size.z };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rigs = JSON.parse(readFileSync('src/assets/actors/livestock-rigs.json', 'utf8'));
  const references = Object.fromEntries(
    ['sheep', 'cow'].map((id) => [id, { ...measureRig(rigs[id]), tolerance: 0.1 }]),
  );
  writeFileSync('art/reference-dimensions.json', JSON.stringify(references, null, 2) + '\n');
}
