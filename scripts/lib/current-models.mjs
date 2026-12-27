import { RiverDetails } from '../../src/rendering/water/river-details.js';
import * as THREE from 'three';
import scenery from '../../src/assets/environment/scenery.json' with { type: 'json' };
import meadow from '../../src/assets/environment/meadow.json' with { type: 'json' };
import rigs from '../../src/assets/actors/wildlife-rigs.json' with { type: 'json' };
import motion from '../../src/assets/actors/wildlife-motion.json' with { type: 'json' };
import { wildlifeBodyGeometry, birdWingGeometry } from '../../src/rendering/environment/wildlife-models.js';
import { createGateView, createStoneWallView } from '../../src/rendering/gate-view.js';
import { pastureClumpGeometry, pastureRockGeometry } from '../../src/rendering/pasture-view.js';
import { plantClumpGeometry } from '../../src/rendering/environment/plant-clumps.js';
import { createLevel, targetFootprint } from '../../src/world/world.js';
import water from '../../src/assets/environment/water.json' with { type: 'json' };
import settings from '../../src/config/presentation.json' with { type: 'json' };
import { outerRockPose } from '../../src/rendering/environment/outer-cliffs.js';

// Canvas is a browser boundary. Geometry builders still run unchanged; the
// reference exporter deliberately uses their material base colours, not maps.
function canvasDocument() {
  return {
    createElement(name) {
      if (name !== 'canvas') throw new Error(`Unexpected DOM element: ${name}`);
      return {
        width: 0,
        height: 0,
        getContext: () => ({
          createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
          putImageData() {},
        }),
      };
    },
  };
}

export async function buildCurrentModels() {
  const originalDocument = globalThis.document;
  if (!originalDocument) globalThis.document = canvasDocument();
  try {
    const models = await import('../../src/rendering/models.js');
    const result = [];
    const add = (id, object, source, notes = 'Neutral pose; unit placement scale.') => {
      result.push({ id, object, source, notes });
    };
    const source = 'src/rendering/models.js';
    add('sheep', models.createAnimal('sheep'), source);
    add(
      'cow',
      models.createAnimal('cow'),
      source,
      'Base adult; rig scale included. Other live cow scales are separate entries.',
    );
    for (const scale of [13 / 12, 7 / 6, 1.25]) {
      const cow = models.createAnimal('cow');
      cow.scale.multiplyScalar(scale);
      add(`cow-scale-${scale.toFixed(4)}`, cow, source, `Discrete live instance scale ${scale}.`);
    }
    add('drone', models.createDrone(), source);
    add(
      'barn-builder',
      models.createBarn(),
      source,
      'Legacy exported builder; current destination barn is assembled in render.js.',
    );
    const level = createLevel(2);
    const target = level.target;
    const s = targetFootprint(target).halfLength;
    const barnAsset = meadow.destination.barn;
    const barn = new THREE.Group();
    const materials = models.createMaterials();
    const sine = Math.sin(target.heading),
      cosine = Math.cos(target.heading);
    const local = (point) => ({
      x: cosine * (point.x - target.x) - sine * (point.z - target.z),
      z: sine * (point.x - target.x) + cosine * (point.z - target.z),
    });
    for (const segment of level.fenceSegments.filter((segment) => segment.kind === 'target')) {
      const a = local(segment.a),
        b = local(segment.b);
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      for (const trim of [false, true]) {
        const height = trim ? barnAsset.wallTrimHeight : barnAsset.wallHeight;
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(length, height, trim ? barnAsset.wallTrimThickness : barnAsset.wallThickness),
          materials[barnAsset.materials[trim ? 'trim' : 'wall']],
        );
        mesh.position.set((a.x + b.x) / 2, trim ? barnAsset.wallTrimY : height / 2, (a.z + b.z) / 2);
        mesh.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
        barn.add(mesh);
      }
    }
    const extent = s + barnAsset.roofOverhang;
    const rows = Math.ceil((s * 2) / barnAsset.roofRowWidth);
    const depth = (extent * 2) / rows;
    const zs = [-extent];
    for (let i = 1; i < rows; i++)
      zs.push(
        -extent + i * depth - barnAsset.roofGrooveWidth,
        -extent + i * depth,
        -extent + i * depth + barnAsset.roofGrooveWidth,
      );
    zs.push(extent);
    const positions = [],
      indices = [];
    const ridge = barnAsset.roofRidgeBase + s * 0.5 * Math.tan(barnAsset.roofPitch);
    for (let j = 0; j < zs.length; j++)
      for (const x of [-extent, 0, extent])
        positions.push(
          x,
          ridge -
            Math.abs(x) * Math.tan(barnAsset.roofPitch) -
            (j > 0 && j < zs.length - 1 && (j - 2) % 3 === 0 ? barnAsset.roofGrooveDepth : 0),
          zs[j],
        );
    for (let j = 0; j < zs.length - 1; j++)
      for (let i = 0; i < 2; i++) {
        const a = j * 3 + i,
          b = a + 3;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    const roof = new THREE.BufferGeometry();
    roof.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    roof.setIndex(indices);
    roof.computeVertexNormals();
    barn.add(new THREE.Mesh(roof, materials[barnAsset.materials.roof]));
    add(
      'barn',
      barn,
      'src/rendering/render.js',
      'Current destination barn assembly, public level 3 footprint at flat neutral ground, including opening and roof grooves; destination size varies by level. Ground floor and label excluded.',
    );
    // Match MeadowRenderer.placeFence on neutral flat ground, including caps.
    const fence = new THREE.Group();
    const { post, rail, span, materials: fenceMaterials } = scenery.fence;
    const sections = Math.ceil(4 / span);
    const postGeometry = new THREE.CylinderGeometry(post.radius, post.radius, post.height, post.segments);
    const capGeometry = new THREE.SphereGeometry(...post.capGeometry);
    const railGeometry = new THREE.BoxGeometry(1, rail.height, rail.depth);
    for (let i = 0; i <= sections; i++) {
      const x = -2 + (4 * i) / sections;
      const shaft = new THREE.Mesh(postGeometry, materials[fenceMaterials.post]);
      shaft.position.set(x, post.centerY, 0);
      const cap = new THREE.Mesh(capGeometry, materials[fenceMaterials.post]);
      cap.position.set(x, post.capPosition, 0);
      cap.scale.fromArray(post.capSize);
      fence.add(shaft, cap);
    }
    for (let i = 0; i < sections; i++) {
      for (const y of rail.heights) {
        const beam = new THREE.Mesh(railGeometry, materials[fenceMaterials.rails]);
        beam.position.set(-2 + (4 * (i + 0.5)) / sections, y, 0);
        beam.scale.x = 4 / sections + rail.overhang;
        fence.add(beam);
      }
    }
    add(
      'fence',
      fence,
      'src/rendering/render.js',
      'Representative 4 m span assembled as placeFence on flat ground; level spans vary.',
    );

    // Use the renderer's existing builder, retaining its seeded radius and tilt.
    const riverGeometry = new THREE.PlaneGeometry(100, 100);
    riverGeometry.rotateX(-Math.PI / 2);
    const riverRoot = new THREE.Group();
    const riverMesh = new THREE.Mesh(riverGeometry);
    const details = new RiverDetails(
      riverRoot,
      {
        mesh: riverMesh,
        points: [
          { x: -40, z: 0 },
          { x: 40, z: 0 },
        ],
        width: 20,
        heightAt: () => 0,
      },
      152,
    );
    const batch = details.root.getObjectByName('Seeded river rocks');
    if (!batch?.count) throw new Error('Reference river fixture produced no rocks');
    const riverRock = new THREE.Mesh(batch.geometry.clone(), batch.material.clone());
    const rockMatrix = new THREE.Matrix4();
    batch.getMatrixAt(0, rockMatrix);
    riverRock.applyMatrix4(rockMatrix);
    riverRock.position.set(0, water.riverRock.verticalOffset, 0);
    riverRock.rotation.y = 0;
    add(
      'river-rock',
      riverRock,
      'src/rendering/water/river-details.js',
      'First seeded rock from a flat 80 m river, seed 152; runtime radius, tilt and water-asset scale ratios, centered with neutral heading. Continuous radii vary by site.',
    );
    details.dispose();
    riverGeometry.dispose();
    riverMesh.material.dispose();
    add(
      'bridge',
      models.createBridge(2.2, 4.5, () => 0),
      source,
      'Representative 2.2 x 4.5 m bridge on flat ground; live bridges drape to terrain.',
    );
    for (let variant = 0; variant < scenery.tree.materialVariants.length; variant++) {
      for (let tier = 0; tier < 3; tier++) {
        const tree = models.createTree(variant, tier);
        const scale = [1, 2, 2.7][tier];
        tree.scale.multiplyScalar(scale);
        const wood = tree.getObjectByName('tree-wood');
        wood.geometry = models.deformTreeGeometry(wood.geometry, models.treeTrunkFactor(scale));
        add(
          `tree-${variant}-${tier}`,
          tree,
          source,
          `Canopy tier ${tier}, representative live placement scale ${scale}; continuous scale varies by site.`,
        );
      }
    }
    for (let variant = 0; variant < scenery.bush.materialVariants.length; variant++)
      add(
        `bush-${variant}`,
        models.createBush(variant),
        source,
        'Procedural fallback; catalog meadow-bush supplies the normal runtime replacement. Placement scale varies by site.',
      );
    for (let variant = 0; variant < scenery.flowers.typeCount; variant++)
      add(
        `flowers-${variant}`,
        models.createFlowerPatch(variant, 3),
        source,
        'Representative 3-flower patch, unit placement scale; patch counts and scale vary by site.',
      );
    for (const kind of ['bird', 'squirrel', 'rabbit']) {
      const root = new THREE.Group();
      root.add(
        new THREE.Mesh(
          wildlifeBodyGeometry(kind),
          new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rigs.roughness }),
        ),
      );
      for (const part of rigs[kind].filter((p) => p.part === 'paw')) {
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(1, ...rigs.sphereSegments),
          new THREE.MeshStandardMaterial({ color: part.color }),
        );
        mesh.position.fromArray(part.at);
        mesh.scale.fromArray(part.scale);
        root.add(mesh);
      }
      if (kind === 'bird')
        for (const side of [-1, 1]) {
          const wing = new THREE.Mesh(birdWingGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true }));
          const p = rigs.birdWing.pivot;
          const flap = motion.bird.clips.wingFlap;
          wing.position.set(side * p[0], p[1], p[2]);
          wing.rotation.set(0, side * flap.foldYaw, (side < 0 ? Math.PI : 0) + side * flap.foldRoll);
          root.add(wing);
        }
      add(
        kind,
        root,
        'src/rendering/environment/wildlife-models.js',
        'Resting anatomy, paws included; bird wings folded using runtime resting angles.',
      );
    }
    for (const material of ['wood', 'stone']) {
      add(
        `gate-${material}`,
        createGateView([{ x: 0, z: 0, heading: 0, width: 4, operable: true, material, open: false, openness: 0 }]),
        'src/rendering/gate-view.js',
        'Closed representative 4 m gate, including switch housings; luminous sprite halos excluded.',
      );
    }
    add(
      'stone-wall',
      createStoneWallView([{ a: { x: -2, z: 0 }, b: { x: 2, z: 0 }, material: 'stone' }]),
      'src/rendering/gate-view.js',
      'Representative seeded 4 m wall on flat ground.',
    );
    const vertexMaterial = () =>
      new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 });
    add(
      'pasture-rock-procedural',
      new THREE.Mesh(pastureRockGeometry(), vertexMaterial()),
      'src/rendering/pasture-view.js',
      'Unit obstacle radius and height; procedural fallback if catalog rock is unavailable.',
    );
    for (const blades of [3, 5, 7, 9, 11]) {
      add(
        `pasture-grass-${blades}`,
        new THREE.Mesh(pastureClumpGeometry(blades), vertexMaterial()),
        'src/rendering/pasture-view.js',
        'Unit site scale; live clumps vary in scale and blade count.',
      );
      for (const kind of ['grass', 'bankReed']) {
        const asset = meadow[kind];
        const material = new THREE.MeshStandardMaterial({
          ...asset.material,
          color: asset.color ?? asset.material.color,
        });
        add(
          `${kind}-${blades}`,
          new THREE.Mesh(plantClumpGeometry(...asset.geometry, blades), material),
          'src/rendering/environment/plant-clumps.js',
          'Unit placement scale; bank/meadow clump scales vary by site.',
        );
      }
    }
    for (const kind of ['grass', 'reed']) {
      const root = new THREE.Group();
      const asset = water.vegetation[kind];
      const height = settings.waterVegetation[kind === 'grass' ? 'grassHeight' : 'reedHeight'].value;
      const geometry =
        kind === 'grass' ? new THREE.ConeGeometry(...asset.geometry) : new THREE.CylinderGeometry(...asset.geometry);
      const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: asset.color, roughness: 1 }));
      mesh.scale.y = height;
      mesh.position.y = height / 2 - water.vegetation.rootDepth;
      root.add(mesh);
      if (kind === 'reed') {
        const head = water.vegetation.head;
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(...head.geometry),
          new THREE.MeshStandardMaterial({ color: head.color, roughness: 1 }),
        );
        cap.scale.y = head.height;
        cap.position.y = height - water.vegetation.rootDepth;
        root.add(cap);
      }
      add(
        `water-${kind}`,
        root,
        'src/rendering/water/water-vegetation.js',
        'Representative single upright blade, unit site scale and nominal configured height. Runtime assembles variable clumps, with some reeds bent by 0.1 m at the tip.',
      );
    }
    const butterfly = new THREE.Group();
    const butterflyRig = rigs.butterfly;
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(1, ...rigs.sphereSegments),
      new THREE.MeshStandardMaterial({ color: butterflyRig.body.color }),
    );
    body.scale.fromArray(butterflyRig.body.scale);
    butterfly.add(body);
    for (const side of [-1, 1]) {
      const hinge = new THREE.Group();
      hinge.position.fromArray(butterflyRig.wing.pivot);
      hinge.position.x *= side;
      const wing = new THREE.Mesh(
        new THREE.SphereGeometry(1, ...rigs.sphereSegments),
        new THREE.MeshStandardMaterial({ color: butterflyRig.colors[0] }),
      );
      wing.scale.fromArray(butterflyRig.wing.scale);
      wing.position.x = side * butterflyRig.wing.scale[0];
      hinge.add(wing);
      butterfly.add(hinge);
    }
    butterfly.scale.setScalar(butterflyRig.scale);
    add(
      'butterfly-procedural',
      butterfly,
      'src/rendering/environment/nature.js',
      'Procedural fallback, wings held level in neutral pose; catalog butterfly is normal runtime replacement.',
    );
    for (let variant = 0; variant < 4; variant++) {
      const mesh = new THREE.Mesh(pastureRockGeometry(), vertexMaterial());
      const pose = outerRockPose(() => 0, 0, 0, 1, 0, variant);
      mesh.position.copy(pose.position);
      mesh.quaternion.copy(pose.quaternion);
      mesh.scale.copy(pose.scale);
      add(
        `outer-rock-${variant}`,
        mesh,
        'src/rendering/environment/outer-cliffs.js',
        'Unit site scale on flat ground; full model bounds include buried geometry. Live scales and slopes vary.',
      );
    }
    // Exporters receive ordinary meshes, including each stone's instance tint.
    for (const entry of result) {
      const instances = [];
      entry.object.traverse((object) => {
        if (object.isInstancedMesh) instances.push(object);
      });
      for (const batch of instances) {
        for (let index = 0; index < batch.count; index++) {
          const matrix = new THREE.Matrix4();
          batch.getMatrixAt(index, matrix);
          const material = batch.material.clone();
          if (batch.instanceColor) {
            const color = new THREE.Color();
            batch.getColorAt(index, color);
            material.color.multiply(color);
          }
          const mesh = new THREE.Mesh(batch.geometry, material);
          mesh.applyMatrix4(batch.matrix.clone().multiply(matrix));
          batch.parent.add(mesh);
        }
        batch.removeFromParent();
      }
    }
    return result;
  } finally {
    if (!originalDocument) delete globalThis.document;
  }
}
