// Shared vertex transforms keep offline reference measurements identical to runtime shapes.
export function sculptSphereVertices(vertices, amount) {
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i);
    // Continuous surface displacement keeps UV seams and pole vertices joined.
    const factor = 1 + amount * Math.sin(x * 4.1 + z * 2.8) * Math.cos(y * 3.7 - z * 1.3);
    vertices.setXYZ(i, x * factor, y * factor, z * factor);
  }
}

export function bendHornVertices(positions, height, bend) {
  const [sweep, curve, tip] = bend;
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i);
    const t = (y + height / 2) / height;
    positions.setXYZ(i, positions.getX(i) + (sweep * t + curve * t * t), y, positions.getZ(i) + tip * t * t);
  }
}
