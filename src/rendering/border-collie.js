import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone as cloneSkinnedScene } from 'three/addons/utils/SkeletonUtils.js';
import { BUDDY_BODY_SCALE, createPipMotionState, applyDogPose } from './animation/pip-motion.js';
import { addMaterialPatch } from './tsl/patch-registry.js';
import { ensureModelAsset, getModelAsset, hasDeferredModelAsset } from './model-assets.js';
import source from '../assets/actors/dog-rig.json' with { type: 'json' };
import kennel from '../config/kennel.json' with { type: 'json' };

const catalog = new Map(kennel.dogs.map((entry) => [entry.id, entry]));
const assetId = (dog, variant) => `dog-${dog.catalogId ?? dog.model ?? 'pip'}-${variant}`;

// An undefined return lets a cached team enter the meadow without an async transition.
export function loadDogModels(dogs, variant = 'gameplay') {
  const ids = new Set(dogs.map((dog) => assetId(dog, variant)));
  const requests = [...ids].map(ensureModelAsset).filter(Boolean);
  if (requests.length) return Promise.all(requests);
}

let clay;
const palette = Object.fromEntries(
  Object.entries(source.material.palette).map(([name, color]) => [name, new THREE.Color(color)]),
);
function coatPalette(coat) {
  const colors = source.coats[coat];
  if (!colors) return palette;
  const [base, patch, light] = colors.map((color) => new THREE.Color(color));
  return {
    ...palette,
    coat: base,
    cheek: patch,
    muzzle: light ?? palette.cream,
    brow: patch,
    cream: light ?? palette.cream,
    ivory: light ?? palette.ivory,
  };
}
function makeSpheres(detail) {
  return {
    large: new THREE.SphereGeometry(1, ...detail.large),
    small: new THREE.SphereGeometry(1, ...detail.small),
  };
}
let gameplaySpheres;
let previewSpheres;

// Sculpt operators act on the unit surface, so each authored deformation and
// marking remains in joint-local space as the rig moves.
const sculpts = {
  blaze(p, a) {
    if (p.z > a.minDepth && Math.abs(p.x + a.shift) < a.width * (a.height - p.y)) return 'muzzle';
  },
  muzzle(p, a) {
    p.y += a.rise * p.z;
    p.x *= 1 - a.narrow * p.z;
  },
  nose(p, a) {
    p.x *= 1 + a.flare * p.y;
  },
  cheek(p, a, { side }) {
    p.x -= side * a.sweep * p.y;
    p.z += a.tilt * p.y;
    p.x *= a.width + a.flare * p.y;
  },
  brow(p, a, { side }) {
    p.y -= side * a.tilt * p.x;
  },
  ear(p, a, { side, puppy }) {
    const h = (p.y + 1) / 2;
    const inside =
      p.z > a.insideDepth && h > a.insideHeight[0] && h < a.insideHeight[1] && Math.abs(p.x) < a.insideWidth;
    p.x = p.x * (a.width - a.taper * h) + side * h * a.splay;
    if (side > 0 || puppy) {
      const fold = Math.max(0, h - (side > 0 ? a.rightFold : a.puppyLeftFold));
      p.y -= fold * a.foldDrop;
      p.z += fold * a.foldBend;
    }
    if (inside) return 'ear';
  },
  upperLeg(p, a) {
    p.x *= 1 + a.width * p.y;
    p.z *= 1 + a.depth * p.y;
  },
  lowerLeg(p, a, { fore }) {
    const dark = p.y > (fore ? a.foreSock : a.hindSock) + a.seamTilt * p.x;
    if (!fore) p.z -= a.hindSweep * (1 - p.y * p.y);
    return dark ? 'coat' : 'cream';
  },
  paw(p, a) {
    p.y = Math.max(a.sole, p.y);
    p.x *= 1 + a.flare * p.z;
  },
  waist(p, a, { variant }) {
    const waist = 1 - a.strength * Math.exp(-((p.z - a.center) ** 2) / a.spread);
    p.x *= waist;
    p.y = p.y * waist + a.rise * (1 - waist);
    if (variant && p.z < a.patchDepth + p.x * a.patchTilt && p.y > a.patchHeight) return 'cheek';
  },
  ruff(p, a) {
    p.z += a.tilt * p.y;
    p.x *= a.width + p.y * a.flare;
  },
  breast(p, a) {
    p.x *= a.width + a.flare * p.y;
  },
  feather(p, a, { side }) {
    p.x -= side * a.sweep * p.y;
    p.x *= a.width + a.flare * p.y;
  },
  tail(p, a) {
    const tip = (1 - p.z) / 2;
    p.y += a.curl * tip ** 2 - a.curlSlope * tip;
    p.x *= 1 - a.taper * tip;
    if (tip > a.tip + a.tipTilt * p.y) return 'cream';
  },
};

function clayForm(piece, { colors, spheres, puppy, side, mirror = false, fore }) {
  const [x, y, z] = piece.at;
  const position = [
    (mirror ? side * x : x) + (piece.sideOffset ? side * piece.sideOffset : 0) + (piece.offsetX || 0),
    y,
    puppy ? (piece.puppyZ ?? z) : z,
  ];
  const scale = !fore && piece.hindScale ? piece.hindScale : piece.scale;
  const size = puppy && piece.puppyDepth !== undefined ? [scale[0], scale[1], piece.puppyDepth] : scale;
  const geometry = (Math.max(...size) < source.detail.threshold ? spheres.small : spheres.large).clone();
  const points = geometry.attributes.position;
  const vertexColors = [];
  const point = new THREE.Vector3();
  const sculpt = sculpts[piece.sculpt];
  const sculptParameters = source.sculpts[piece.sculpt];
  const context = { puppy, side, fore, variant: colors !== palette };
  const [ax, az, by, bx] = source.grain.frequency;
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      y = points.getY(i),
      z = points.getZ(i);
    point.set(x, y, z);
    const shade = sculpt?.(point, sculptParameters, context) || piece.material;
    const grain = Math.sin(ax * x + az * z) * Math.cos(by * y + bx * x);
    const press = 1 + source.grain.surface * grain;
    points.setXYZ(i, point.x * size[0] * press, point.y * size[1] * press, point.z * size[2] * press);
    const color = colors[shade],
      value = 1 + source.grain.color * grain;
    vertexColors.push(color.r * value, color.g * value, color.b * value);
  }
  geometry.computeVertexNormals();
  // Average coincident pole/seam normals after sculpting.
  const normals = geometry.attributes.normal;
  const { widthSegments, heightSegments } = geometry.parameters;
  const sum = new THREE.Vector3();
  for (let row = 0; row <= heightSegments; row++) {
    const first = row * (widthSegments + 1);
    const step = row === 0 || row === heightSegments ? 1 : widthSegments;
    sum.set(0, 0, 0);
    for (let col = 0; col <= widthSegments; col += step) sum.add(point.fromBufferAttribute(normals, first + col));
    sum.normalize();
    for (let col = 0; col <= widthSegments; col += step) normals.setXYZ(first + col, sum.x, sum.y, sum.z);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(vertexColors, 3));
  geometry.rotateX(piece.rotation ?? 0);
  geometry.translate(...position);
  return geometry;
}

function attachJoint(parent, recipe, context) {
  const pieces = recipe.pieces.map((piece) => clayForm(piece, context));
  for (const side of [-1, 1]) {
    for (const piece of recipe.pair || []) pieces.push(clayForm(piece, { ...context, side, mirror: true }));
  }
  const geometry = mergeGeometries(pieces);
  for (const piece of pieces) piece.dispose();
  clay ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: source.material.roughness });
  const mesh = new THREE.Mesh(geometry, clay);
  const { side = 1, fore = true } = context;
  const [x, y, z] = recipe.pivot;
  mesh.name = (side === 1 && recipe.rightName) || (!fore && recipe.hindName) || recipe.name;
  mesh.position.set(side * x, y, fore ? z : (recipe.hindZ ?? z));
  if (context.puppy && recipe.puppyScale) mesh.scale.setScalar(recipe.puppyScale);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData.ownedGeometry = true;
  parent.add(mesh);
  return mesh;
}

function makeLeg(rig, side, fore, context) {
  const leg = { ...context, side, fore };
  const upper = attachJoint(rig, source.leg.upper, leg);
  const lower = attachJoint(upper, source.leg.lower, leg);
  const paw = attachJoint(lower, source.leg.paw, leg);
  return legMotion(upper, lower, paw, side, fore);
}

function legMotion(upper, lower, paw, side, fore) {
  return {
    upper,
    lower,
    paw,
    restZ: upper.position.z,
    upperLength: -lower.position.y,
    lowerLength: -paw.position.y,
    side,
    fore,
    target: new THREE.Vector3(),
    planted: false,
    anchor: new THREE.Vector2(),
    release: new THREE.Vector2(),
  };
}

function borderCollie(puppy, coat, highDetail) {
  const colors = coatPalette(coat);
  const spheres = highDetail
    ? (previewSpheres ??= makeSpheres(source.detail.preview))
    : (gameplaySpheres ??= makeSpheres(source.detail.gameplay));
  const context = { colors, spheres, puppy };
  const dog = new THREE.Group();
  dog.name = puppy ? 'Buddy the Border Collie puppy' : 'Pip the Border Collie';
  const rig = new THREE.Group();
  dog.add(rig);
  const body = attachJoint(rig, source.body, context);
  const tail = attachJoint(rig, source.tail, context);
  const legs = [];
  for (const fore of [true, false]) for (const side of [-1, 1]) legs.push(makeLeg(rig, side, fore, context));
  const head = attachJoint(rig, source.head, context);
  const ears = [-1, 1].map((side) => attachJoint(head, source.ear, { ...context, side }));
  const jaw = attachJoint(head, source.jaw, context);
  dog.userData.parts = { rig, body, tail, legs, head, ears, jaw };
  dog.userData.suggestedScale = puppy ? BUDDY_BODY_SCALE : 1;
  dog.userData.motion = createPipMotionState(puppy);
  applyDogPose(dog);
  return dog;
}

export function applyCoatVariation(material, from, to) {
  const coatMatrix = (coat) => {
    const colors = coatPalette(coat);
    return new THREE.Matrix3().fromArray(
      ['coat', 'cheek', 'cream'].flatMap((key) => colors[key].clone().convertLinearToSRGB().toArray()),
    );
  };
  const original = coatMatrix(from);
  const changed = coatMatrix(to);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.dogCoatFrom = { value: original };
    shader.uniforms.dogCoatTo = { value: changed };
    shader.vertexShader =
      `#ifndef USE_UV1
       attribute vec2 uv1;
       #endif
       #ifndef USE_UV2
       attribute vec2 uv2;
       #endif
       varying vec3 vDogCoatMask;\n` +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        '#include <color_vertex>\nvDogCoatMask = vec3(uv1, uv2.x);',
      );
    shader.fragmentShader =
      'uniform mat3 dogCoatFrom, dogCoatTo; varying vec3 vDogCoatMask;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         // Match the baked atlas blend in sRGB, then transfer the shade in linear light.
         float coverage = dot(vDogCoatMask, vec3(1.0));
         vec3 coatWeights = vDogCoatMask / max(coverage, 0.00001);
         vec3 originalCoat = sRGBTransferEOTF(vec4(dogCoatFrom * coatWeights, 1.0)).rgb;
         vec3 changedCoat = sRGBTransferEOTF(vec4(dogCoatTo * coatWeights, 1.0)).rgb;
         diffuseColor.rgb *= mix(vec3(1.0), changedCoat / max(originalCoat, vec3(0.00001)), min(coverage, 1.0));`,
      );
  };
  material.customProgramCacheKey = () => 'flock-dog-coat-mask';
  addMaterialPatch(material, { name: 'dogCoat', from: original.toArray(), to: changed.toArray() });
}

export function createDogModel(dog, { variant = 'gameplay' } = {}) {
  const entry = catalog.get(dog.catalogId ?? dog.model ?? 'pip');
  const puppy = (entry?.model ?? dog.model) === 'buddy';
  const id = assetId(dog, variant);
  const asset = getModelAsset(id);
  // Standalone model tools can construct the original rig before a manifest is installed.
  if (!asset) {
    if (typeof __FLOCK_REQUIRE_MODEL_ASSETS__ !== 'undefined' || hasDeferredModelAsset(id))
      throw new Error(`The dog asset "${id}" has not loaded.`);
    return borderCollie(puppy, dog.coat, variant === 'preview');
  }
  const scene = cloneSkinnedScene(asset.scene);
  const skin = scene.getObjectByName('DogMesh');
  const bone = (name) => skin.skeleton.getBoneByName(name);
  const legs = [];
  for (const fore of [true, false]) {
    for (const side of [-1, 1]) {
      const name = `${fore ? 'Fore' : 'Hind'}${side === -1 ? 'Left' : 'Right'}`;
      legs.push(legMotion(bone(`${name}Upper`), bone(`${name}Lower`), bone(`${name}Paw`), side, fore));
    }
  }
  skin.material = skin.material.clone();
  skin.userData.ownedMaterial = true;
  skin.castShadow = skin.receiveShadow = true;
  // The bind-pose bounds do not cover an extended gallop or a rollover.
  skin.frustumCulled = false;
  if (
    entry &&
    dog.coat &&
    dog.coat !== entry.coat &&
    skin.userData.flockCoatMask === true &&
    skin.geometry.hasAttribute('uv1') &&
    skin.geometry.hasAttribute('uv2')
  )
    applyCoatVariation(skin.material, entry.coat, dog.coat);
  const actor = new THREE.Group();
  actor.name = dog.name ?? entry?.name ?? 'Dog';
  actor.add(scene);
  actor.userData.assetId = id;
  actor.userData.skin = skin;
  actor.userData.parts = {
    rig: bone('Rig'),
    body: bone('Body'),
    head: bone('Head'),
    jaw: bone('Jaw'),
    tail: bone('Tail'),
    ears: [bone('EarLeft'), bone('EarRight')],
    legs,
  };
  actor.userData.suggestedScale = puppy ? BUDDY_BODY_SCALE : 1;
  actor.userData.motion = createPipMotionState(puppy);
  applyDogPose(actor);
  return actor;
}

export function createPip(coat, { highDetail = false } = {}) {
  return createDogModel({ model: 'pip', coat }, { variant: highDetail ? 'preview' : 'gameplay' });
}
export function createBuddy(coat, { highDetail = false } = {}) {
  return createDogModel({ model: 'buddy', coat }, { variant: highDetail ? 'preview' : 'gameplay' });
}
