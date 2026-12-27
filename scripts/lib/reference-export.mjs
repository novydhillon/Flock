import * as THREE from 'three';

// Export exactly the world-space triangles used for measuring, including bind-pose skinning.
export function exportModel(object) {
  object.updateMatrixWorld(true);
  const pieces = [];
  const bounds = new THREE.Box3();
  object.traverseVisible((mesh) => {
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry;
    const position = geometry.getAttribute('position');
    if (!position) throw new Error('Mesh has no positions');
    const vertices = [];
    for (let i = 0; i < position.count; i++) {
      const p = mesh.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);
      if (!p.toArray().every(Number.isFinite)) throw new Error('Non-finite vertex');
      vertices.push(p.toArray());
      bounds.expandByPoint(p);
    }
    const indices = geometry.index
      ? Array.from(geometry.index.array)
      : Array.from({ length: position.count }, (_, i) => i);
    if (indices.length % 3) throw new Error('Expected triangles');
    if (indices.some((index) => !Number.isInteger(index) || index < 0 || index >= position.count))
      throw new Error('Invalid triangle index');
    const groups = geometry.groups.length ? geometry.groups : [{ start: 0, count: indices.length, materialIndex: 0 }];
    const materials = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map((m) => ({
      color: (m.color ?? new THREE.Color('white')).toArray(),
      opacity: m.opacity,
      albedo: m.userData.referenceAlbedo ?? null,
    }));
    const colors = geometry.getAttribute('color');
    pieces.push({
      vertices,
      uv: geometry.getAttribute('uv')
        ? Array.from({ length: position.count }, (_, i) => [
            geometry.attributes.uv.getX(i),
            geometry.attributes.uv.getY(i),
          ])
        : null,
      indices,
      groups,
      materials,
      colors: colors
        ? Array.from({ length: colors.count }, (_, i) => [colors.getX(i), colors.getY(i), colors.getZ(i)])
        : null,
    });
  });
  if (bounds.isEmpty()) throw new Error('Empty model');
  const size = bounds.getSize(new THREE.Vector3());
  return {
    dimensions: { height: size.y, length: size.z, width: size.x },
    min: bounds.min.toArray(),
    max: bounds.max.toArray(),
    pieces,
  };
}
