import assets from '../assets/environment/gates.json' with { type: 'json' };
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { gateSwitchPanels } from '../simulation/gates.js';

function ownedGroup() {
  const group = new THREE.Group(),
    geometries = new Set(),
    materials = new Set(),
    textures = new Set();
  group.ownGeometry = (value) => (geometries.add(value), value);
  group.ownMaterial = (value) => (materials.add(value), value);
  group.ownTexture = (value) => (textures.add(value), value);
  group.dispose = () => {
    group.traverse((object) => {
      if (object.isInstancedMesh) object.dispose();
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };
  return group;
}
/** Panels slide along the existing barrier: an open passage has no leaf
 * projecting into its ground corridor. All resources belong to this group. */
export function createGateView(gates = [], groundHeight = () => 0) {
  const { materials, post, panel: panelAsset, switch: switchAsset } = assets.gate;
  const group = ownedGroup(),
    wood = group.ownMaterial(new THREE.MeshStandardMaterial(materials.wood)),
    metal = group.ownMaterial(new THREE.MeshStandardMaterial(materials.metal));
  const cube = group.ownGeometry(new THREE.BoxGeometry(1, 1, 1)),
    panels = [];
  const lightGeometry = group.ownGeometry(new THREE.CylinderGeometry(...switchAsset.bezelGeometry)),
    dome = group.ownGeometry(new THREE.SphereGeometry(...switchAsset.domeGeometry));
  // A shallow vertical disc disappears when a fence points toward the camera.
  // This luminous dome exposes a curved upper surface at every fence heading.
  const red = group.ownMaterial(new THREE.MeshBasicMaterial(materials.closed)),
    green = group.ownMaterial(new THREE.MeshBasicMaterial(materials.open));
  const hot = group.ownMaterial(new THREE.MeshBasicMaterial(materials.core));
  const { size, falloff, opacity } = switchAsset.halo;
  const radius = (size - 1) / 2;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4,
        r = Math.hypot((x - radius) / radius, (y - radius) / radius);
      pixels[i] = pixels[i + 1] = pixels[i + 2] = 255;
      pixels[i + 3] = Math.round(255 * Math.max(0, 1 - r) ** falloff);
    }
  const haloMap = group.ownTexture(new THREE.DataTexture(pixels, size, size));
  haloMap.magFilter = haloMap.minFilter = THREE.LinearFilter;
  haloMap.needsUpdate = true;
  const haloMaterial = (color) =>
    group.ownMaterial(
      new THREE.SpriteMaterial({
        map: haloMap,
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthTest: true,
        depthWrite: false,
        toneMapped: false,
      }),
    );
  const redHalo = haloMaterial(materials.closed.color),
    greenHalo = haloMaterial(materials.open.color);
  const bezel = group.ownMaterial(new THREE.MeshStandardMaterial(materials.bezel));
  const pending = new Map();
  const box = (parent, x, y, w, h, d, material) => {
    let byMaterial = pending.get(parent);
    if (!byMaterial) pending.set(parent, (byMaterial = new Map()));
    let parts = byMaterial.get(material);
    if (!parts) byMaterial.set(material, (parts = []));
    parts.push({ x, y, w, h, d });
  };
  for (const gate of gates.filter((g) => g.operable)) {
    const local = new THREE.Group();
    local.position.set(gate.x, groundHeight(gate.x, gate.z), gate.z);
    local.rotation.y = gate.heading;
    const groundAt = (x) => groundHeight(gate.x + Math.cos(gate.heading) * x, gate.z - Math.sin(gate.heading) * x);
    local.userData.groundAt = groundAt;
    local.userData.baseHeight = local.position.y;
    group.add(local);
    for (const x of [-gate.width / 2, gate.width / 2])
      box(local, x, post.y, post.width, post.height, post.depth, metal);
    const panel = new THREE.Group();
    panel.name = 'gate-panel';
    panel.userData = { ...local.userData };
    local.add(panel);
    const railSpans = Math.ceil(gate.width / panelAsset.span),
      railWidth = gate.width / railSpans;
    for (const y of panelAsset.railY)
      for (let i = 0; i < railSpans; i++)
        box(
          panel,
          -gate.width / 2 + railWidth * (i + 0.5),
          y,
          railWidth,
          panelAsset.railHeight,
          panelAsset.railDepth,
          wood,
        );
    for (let i = 0; i <= railSpans; i++)
      box(
        panel,
        -gate.width / 2 + (gate.width * i) / railSpans,
        panelAsset.upright.y,
        ...panelAsset.upright.size,
        wood,
      );
    box(panel, gate.width / 2 - panelAsset.latch.edgeInset, panelAsset.latch.y, ...panelAsset.latch.size, metal);
    const buttons = gateSwitchPanels(gate).map((point) => {
      const housing = new THREE.Group();
      housing.name = 'gate-switch-panel';
      housing.position.set(point.x, point.y + groundHeight(point.x, point.z), point.z);
      housing.rotation.y = point.heading;
      group.add(housing);
      const plate = new THREE.Mesh(cube, metal);
      plate.scale.set(...switchAsset.plateScale);
      plate.castShadow = plate.receiveShadow = true;
      housing.add(plate);
      const ring = new THREE.Mesh(lightGeometry, bezel);
      ring.rotation.x = Math.PI / 2;
      ring.scale.set(...switchAsset.bezelScale);
      ring.position.set(...switchAsset.bezelPosition);
      housing.add(ring);
      const button = new THREE.Mesh(dome, red);
      button.name = 'gate-button';
      button.userData.dynamicScenery = true;
      button.scale.set(...switchAsset.buttonScale);
      button.position.set(...switchAsset.buttonPosition);
      housing.add(button);
      const highlight = new THREE.Mesh(dome, hot);
      highlight.name = 'gate-light-core';
      highlight.scale.set(...switchAsset.coreScale);
      highlight.position.set(...switchAsset.corePosition);
      housing.add(highlight);
      const halo = new THREE.Sprite(redHalo);
      halo.name = 'gate-light-halo';
      halo.position.copy(button.position);
      halo.scale.set(...switchAsset.halo.scale);
      housing.add(halo);
      return { button, halo };
    });
    panels.push({ gate, panel, buttons });
  }
  const matrix = new THREE.Matrix4(),
    scale = new THREE.Vector3(),
    batches = [];
  for (const [parent, byMaterial] of pending)
    for (const [material, parts] of byMaterial) {
      const mesh = new THREE.InstancedMesh(cube, material, parts.length);
      batches.push({ parent, parts, mesh });
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
    }
  const supportBatch = ({ parent, parts, mesh }) => {
    const slide = parent.name === 'gate-panel' ? parent.position.x : 0;
    parts.forEach((part, i) => {
      const at = (x) => parent.userData.groundAt(x + slide),
        horizontal = part.w > part.h;
      const first = horizontal ? at(part.x - part.w / 2) : at(part.x),
        last = horizontal ? at(part.x + part.w / 2) : first;
      const rise = last - first,
        grade = horizontal ? Math.atan2(rise, part.w) : 0;
      matrix.makeRotationZ(grade);
      // A rolled rail keeps its authored horizontal span and meets both posts.
      matrix.scale(scale.set(horizontal ? Math.hypot(part.w, rise) : part.w, part.h, part.d));
      matrix.setPosition(
        part.x,
        part.y +
          (first + last) / 2 -
          parent.userData.baseHeight -
          (parent.name === 'gate-panel' ? parent.position.y : 0),
        0,
      );
      mesh.setMatrixAt(i, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
  };
  for (const batch of batches) supportBatch(batch);
  group.update = () => {
    for (const { gate, panel, buttons } of panels) {
      const slide = gate.open ? -gate.width : 0;
      if (panel.position.x !== slide) {
        panel.position.x = slide;
        panel.position.y = panel.userData.groundAt(slide) - panel.userData.baseHeight;
        for (const batch of batches) if (batch.parent === panel) supportBatch(batch);
      }
      for (const { button, halo } of buttons) {
        button.material = gate.open ? green : red;
        halo.material = gate.open ? greenHalo : redHalo;
      }
    }
  };
  group.update();
  return group;
}

// Local deterministic noise never consumes simulation/world random state.
function wallRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function clayStone(variant) {
  const { shape, tint } = assets.stoneWall;
  const points = [];
  // A bevelled 24-vertex hull needs only 44 triangles per stone.
  for (let axis = 0; axis < 3; axis++)
    for (const side of [-1, 1])
      for (const u of [-shape.bevel, shape.bevel])
        for (const v of [-shape.bevel, shape.bevel]) {
          const point = new THREE.Vector3();
          point.setComponent(axis, side * shape.halfExtent);
          point.setComponent((axis + 1) % 3, u);
          point.setComponent((axis + 2) % 3, v);
          // Different corner wear and wedge profiles, shared by every instance.
          const wear =
            1 +
            shape.wear *
              Math.sin(
                point.x * shape.wearFrequency[0] +
                  point.y * shape.wearFrequency[1] +
                  point.z * shape.wearFrequency[2] +
                  variant * shape.wearFrequency[3],
              );
          point.multiplyScalar(wear);
          point.x += point.y * (variant - 1) * shape.wedge;
          points.push(point);
        }
  const source = new ConvexGeometry(points),
    positions = source.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      y = positions.getY(i),
      z = positions.getZ(i);
    // Continuous deformation keeps shared corners together; no cracked faces.
    const dent =
      1 +
      shape.dent *
        Math.sin(
          x * shape.dentFrequency[0] +
            y * shape.dentFrequency[1] +
            z * shape.dentFrequency[2] +
            variant * shape.dentFrequency[3],
        );
    positions.setXYZ(i, x * dent, y * dent, z * dent);
  }
  source.deleteAttribute('normal');
  const geometry = mergeVertices(source);
  source.dispose();
  geometry.computeBoundingBox();
  const size = new THREE.Vector3(),
    center = new THREE.Vector3();
  geometry.boundingBox.getSize(size);
  geometry.boundingBox.getCenter(center);
  geometry.translate(-center.x, -center.y, -center.z);
  geometry.scale(1 / size.x, 1 / size.y, 1 / size.z);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  const colors = [],
    p = geometry.attributes.position,
    light = new THREE.Color(tint.light),
    moss = new THREE.Color(tint.moss),
    neutral = new THREE.Color(tint.neutral),
    shade = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const patch = Math.sin(x * 15 + z * 13 + variant * 3) * Math.sin(y * 11 - z * 9);
    // Broad rubbed edges, small pale lichen patches, and damp lower staining.
    shade.copy(neutral).multiplyScalar(0.91 + 0.09 * Math.sin(x * 8 + y * 12 + z * 6 + variant));
    if (patch > 0.24) shade.lerp(light, (patch - 0.24) * 0.42);
    if (y < -0.05 && patch < 0.3) shade.lerp(moss, Math.min(0.34, (-y + 0.05) * 0.55));
    colors.push(shade.r, shade.g, shade.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

/** Hand-laid dry stone, wholly inside the existing .6-unit collision strip.
 * Broad lower stones, staggered smaller infill and upright coping have no mortar.
 * Three shared low-poly clay shapes keep draw calls independent of wall length. */
export function createStoneWallView(segments = [], groundHeight = () => 0) {
  const { material: materialData, palette, rows } = assets.stoneWall;
  const group = ownedGroup(),
    material = group.ownMaterial(new THREE.MeshStandardMaterial(materialData));
  const batches = [[], [], []];
  for (const segment of segments.filter((s) => s.material === 'stone')) {
    const { a, b } = segment,
      length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length < 0.001) continue;
    const random = wallRandom(Math.round(a.x * 997 + a.z * 7919 + b.x * 104729 + b.z * 1543)),
      yaw = -Math.atan2(b.z - a.z, b.x - a.x);
    for (let row = 0; row < 4; row++) {
      const coping = row === 3,
        profile = coping ? rows.coping : rows.base,
        nominal = row === 1 || row === 2 ? rows.fill.nominalWidth : profile.nominalWidth;
      const count = Math.max(1, Math.ceil(length / nominal)),
        weights = Array.from({ length: count }, () => 0.45 + random() * 1.2),
        sum = weights.reduce((v, w) => v + w, 0);
      let start = 0;
      for (const weight of weights) {
        const span = (length * weight) / sum,
          end = start + span,
          mid = (start + end) / 2;
        const width = Math.max(0.0001, span - Math.min(0.018, span * 0.08));
        const height = profile.height + random() * profile.heightVariation;
        const startHeight = groundHeight(a.x + ((b.x - a.x) * start) / length, a.z + ((b.z - a.z) * start) / length);
        const endHeight = groundHeight(a.x + ((b.x - a.x) * end) / length, a.z + ((b.z - a.z) * end) / length);
        const grade = Math.atan2(endHeight - startHeight, span);
        const tilt = grade + (random() - 0.5) * 2 * Math.min(0.065, width / (height * 2));
        const sine = Math.abs(Math.sin(tilt)),
          cosine = Math.cos(tilt);
        // Fit the rolled box to its original slot, including very short ends.
        const fittedWidth = Math.max(0.00001, (width - height * sine) / cosine);
        const rise = (fittedWidth * sine + height * cosine) / 2;
        const contour = Math.sin(mid * 0.79 + a.x * 0.13 + a.z * 0.17) * 0.035;
        const reverse = random() < 0.5;
        batches[Math.floor(random() * 3)].push({
          x: a.x + ((b.x - a.x) * mid) / length,
          z: a.z + ((b.z - a.z) * mid) / length,
          yaw: yaw + (reverse ? Math.PI : 0),
          tilt: reverse ? -tilt : tilt,
          y:
            groundHeight(a.x + ((b.x - a.x) * mid) / length, a.z + ((b.z - a.z) * mid) / length) +
            (row === 0
              ? height / 2 + 0.005
              : coping
                ? rows.coping.centerY + contour + (random() - 0.5) * rows.coping.centerVariation
                : rows.fill.centerY +
                  row * rows.fill.centerYStep +
                  contour +
                  (random() - 0.5) * rows.fill.centerVariation),
          width: fittedWidth,
          height,
          depth: (coping ? rows.coping.depth : rows.base.depth - row * rows.fill.depthStep) * (0.94 + random() * 0.06),
          color: palette[Math.floor(random() * palette.length)],
        });
        start = end;
      }
    }
  }
  const matrix = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    roll = new THREE.Quaternion(),
    axis = new THREE.Vector3(0, 1, 0),
    rollAxis = new THREE.Vector3(0, 0, 1),
    scale = new THREE.Vector3(),
    position = new THREE.Vector3(),
    color = new THREE.Color();
  for (const [variant, blocks] of batches.entries()) {
    if (!blocks.length) continue;
    const mesh = new THREE.InstancedMesh(group.ownGeometry(clayStone(variant)), material, blocks.length);
    mesh.name = 'clay-drystone';
    blocks.forEach((block, i) => {
      position.set(block.x, block.y, block.z);
      q.setFromAxisAngle(axis, block.yaw).multiply(roll.setFromAxisAngle(rollAxis, block.tilt));
      scale.set(block.width, block.height, block.depth);
      matrix.compose(position, q, scale);
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color.set(block.color));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
