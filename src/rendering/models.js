import { getModelAsset, getModelNode } from './model-assets.js';
import materialAsset from '../assets/environment/materials.json' with { type: 'json' };
import scenery from '../assets/environment/scenery.json' with { type: 'json' };
import * as THREE from 'three';
import { addMaterialPatch } from './tsl/patch-registry.js';
import actorAssets from '../assets/actors/livestock-rigs.json' with { type: 'json' };
import actorMotion from '../assets/actors/livestock-motion.json' with { type: 'json' };
import { createTreeWood, configureTreeMaterial } from './environment/tree-geometry.js';
export { createPip, createPip as createDog, createBuddy, createDogModel } from './border-collie.js';
export { DOG_SOCIAL_RADIUS, updatePipPose } from './animation/pip-motion.js';
export { deformTreeGeometry } from './environment/tree-geometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Rounded sculpted forms and tiny enamel/brass details give the machines a
// friendly hand-built character. Geometry is shared between flock members.
const geometryCache = new Map();
// Static constructor references let the production bundler omit unused Three
// exports instead of retaining the entire namespace for dynamic lookup.
const geometryConstructors = {
  TorusGeometry: THREE.TorusGeometry,
  SphereGeometry: THREE.SphereGeometry,
  BoxGeometry: THREE.BoxGeometry,
  CylinderGeometry: THREE.CylinderGeometry,
  ConeGeometry: THREE.ConeGeometry,
};
const modelCache = new Map();
let materialCache;

// Tree trunk width follows the rendered instance scale continuously; canopy
// maturity remains in three shared tiers so cache size never grows per tree.
export function treeTrunkFactor(scale) {
  const { minScale, maxScale, widthAtMin, widthGrowth } = scenery.tree.trunkWidth;
  return widthAtMin + widthGrowth * Math.max(0, Math.min(1, (scale - minScale) / (maxScale - minScale)));
}

// A flock may contain dozens of animals. Collapse decorative pieces by material
// and share the resulting geometry across clones; limb meshes retain hip pivots.
function bakeModel(root) {
  root.updateMatrixWorld(true);
  const byMaterial = new Map();
  root.traverse((object) => {
    if (!object.isMesh) return;
    if (!byMaterial.has(object.material)) byMaterial.set(object.material, []);
    const piece = object.geometry.clone().applyMatrix4(object.matrixWorld);
    if (root.userData.animalRig) {
      const count = piece.attributes.position.count,
        tag = object.userData.gestureKind || 0;
      const pivot = new THREE.Vector3(...(object.userData.gesturePivot || [0, 0, 0])).applyMatrix4(root.matrixWorld);
      const tags = new Float32Array(count * 2),
        pivots = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        tags[i * 2] = tag;
        tags[i * 2 + 1] = object.userData.gestureSide || 1;
        pivots.set(pivot.toArray(), i * 3);
      }
      piece.setAttribute('animalGesturePart', new THREE.BufferAttribute(tags, 2));
      piece.setAttribute('animalGesturePivot', new THREE.BufferAttribute(pivots, 3));
    }
    byMaterial.get(object.material).push(piece);
  });
  const baked = new THREE.Group();
  baked.name = root.name;
  baked.userData.parts = {};
  for (const [material, pieces] of byMaterial) {
    const combined = mergeGeometries(pieces, false);
    pieces.forEach((piece) => piece.dispose());
    if (root.userData.animalRig) combined.userData.animalRig = true;
    const object = new THREE.Mesh(combined, root.userData.animalRig ? animalGestureMaterial(material) : material);
    object.castShadow = object.receiveShadow = true;
    baked.add(object);
  }
  return baked;
}

function cachedModel(key, root) {
  const baked = bakeModel(root);
  modelCache.set(key, baked);
  return baked.clone();
}

function geometry(kind, args) {
  const key = `${kind}:${args.join(',')}`;
  if (!geometryCache.has(key)) geometryCache.set(key, new geometryConstructors[kind](...args));
  return geometryCache.get(key);
}

function clayTexture() {
  const profile = materialAsset.textures.clay;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = profile.size;
  const context = canvas.getContext('2d');
  const data = context.createImageData(profile.size, profile.size);
  for (let p = 0; p < data.data.length; p += 4) {
    // Deterministic grain, kept subtle enough for the model's silhouette to read.
    const n = profile.brightness + ((p * 13 + (p >>> 5) * 7) % profile.grainRange);
    data.data[p] = data.data[p + 1] = data.data[p + 2] = n;
    data.data[p + 3] = 255;
  }
  context.putImageData(data, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(...profile.repeat);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function woodTexture() {
  const profile = materialAsset.textures.wood;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = profile.size;
  const context = canvas.getContext('2d');
  const data = context.createImageData(profile.size, profile.size);
  for (let y = 0; y < profile.size; y++) {
    for (let x = 0; x < profile.size; x++) {
      const grain = Math.sin(x * profile.grainFrequency + Math.sin(y * profile.grainDrift) * profile.grainBend);
      const knots = Math.sin(
        Math.hypot(x - profile.knotPosition[0], (y - profile.knotPosition[1]) * profile.knotShape) *
          profile.knotFrequency,
      );
      const value = Math.round(
        profile.brightness + grain * profile.grainDepth + knots * profile.knotDepth + ((x * 7 + y * 11) % 7),
      );
      const p = (y * profile.size + x) * 4;
      data.data[p] = data.data[p + 1] = data.data[p + 2] = value;
      data.data[p + 3] = 255;
    }
  }
  context.putImageData(data, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function barkTexture() {
  const profile = materialAsset.textures.bark;
  const [[frequencyA, driftA, bendA, strengthA], [frequencyB, driftB, bendB, strengthB]] = profile.grooves;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = profile.size;
  const context = canvas.getContext('2d');
  const data = context.createImageData(profile.size, profile.size);
  for (let y = 0; y < profile.size; y++)
    for (let x = 0; x < profile.size; x++) {
      // Long, gently wandering ridges read as bark at phone scale without a
      // high-frequency stripe pattern that shimmers as the camera moves.
      const groove =
        Math.sin(x * frequencyA + Math.sin(y * driftA) * bendA) * strengthA +
        Math.sin(x * frequencyB + Math.sin(y * driftB) * bendB) * strengthB;
      const scar =
        Math.sin(
          Math.hypot(x - profile.scarPosition[0], (y - profile.scarPosition[1]) * profile.scarShape) *
            profile.scarFrequency,
        ) * profile.scarDepth;
      const grain = ((x * 17 + y * 31 + ((x * y) % 29)) % 9) - 4;
      const value = Math.max(0, Math.min(255, Math.round(profile.brightness + groove + scar + grain)));
      const p = (y * profile.size + x) * 4;
      data.data[p] = value;
      data.data[p + 1] = value;
      data.data[p + 2] = value;
      data.data[p + 3] = 255;
    }
  context.putImageData(data, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(...profile.repeat);
  return texture;
}

function foliageTexture() {
  const profile = materialAsset.textures.foliage;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = profile.size;
  const context = canvas.getContext('2d');
  const image = context.createImageData(profile.size, profile.size);
  const { palette } = profile;
  // Wide, deterministic mottles suggest layers of leaves. Pixel generation
  // uses the same minimal Canvas surface as the existing model textures.
  for (let y = 0; y < profile.size; y++)
    for (let x = 0; x < profile.size; x++) {
      const wave = Math.sin(x * 0.17 + Math.sin(y * 0.11) * 1.4) + Math.cos(y * 0.19 - x * 0.07);
      const grain = ((x * 17 + y * 31 + ((x * y) % 29)) % profile.grainRange) - Math.floor(profile.grainRange / 2);
      const color =
        palette[
          (Math.floor((wave + 2) * 1.25) + Math.floor(x / profile.tile[0]) + Math.floor(y / profile.tile[1])) %
            palette.length
        ];
      const p = (y * profile.size + x) * 4;
      image.data[p] = Math.max(0, Math.min(255, color[0] + grain));
      image.data[p + 1] = Math.max(0, Math.min(255, color[1] + grain));
      image.data[p + 2] = Math.max(0, Math.min(255, color[2] + grain));
      image.data[p + 3] = 255;
    }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createMaterials() {
  if (materialCache) return materialCache;
  const tactile = clayTexture();
  const { profiles } = materialAsset;
  materialCache = {};
  for (const kind of ['clay', 'enamel'])
    for (const [name, color] of Object.entries(materialAsset[kind]))
      materialCache[name] = new THREE.MeshStandardMaterial({ ...profiles[kind], color, map: tactile });
  for (const kind of ['brass', 'cyan']) materialCache[kind] = new THREE.MeshStandardMaterial(profiles[kind]);
  materialCache.eye = materialCache.white;
  materialCache.pupil = materialCache.black;
  const grain = woodTexture();
  for (const name of ['wood', 'paleWood']) materialCache[name].map = grain;
  const bark = barkTexture();
  materialCache.bark.map = materialCache.bark.bumpMap = bark;
  materialCache.bark.bumpScale = materialAsset.textures.bark.bumpScale;
  // Forks have no global cylindrical UV chart. Their dedicated material uses
  // subtle, seam-free vertex grain; ordinary bush stems retain their bark UVs.
  materialCache.treeWood = materialCache.bark.clone();
  materialCache.treeWood.map = materialCache.treeWood.bumpMap = null;
  materialCache.treeWood.vertexColors = true;
  configureTreeMaterial(materialCache.treeWood);
  const foliage = foliageTexture();
  for (const name of ['leaves', 'leavesLight', 'leavesDark']) materialCache[name].map = foliage;
  materialCache.leaves.needsUpdate =
    materialCache.leavesLight.needsUpdate =
    materialCache.leavesDark.needsUpdate =
      true;
  return materialCache;
}

function mesh(parent, type, args, material, pos = [0, 0, 0], scale = [1, 1, 1]) {
  const object = new THREE.Mesh(geometry(type, args), material);
  object.position.set(...pos);
  object.scale.set(...scale);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}
function sphere(parent, material, pos, scale, detail = 10) {
  return mesh(parent, 'SphereGeometry', [1, detail, 6], material, pos, scale);
}
function sculptedSphere(parent, material, pos, scale, amount = 0.025, detail = 10) {
  const key = `sculpted-sphere:${amount}:${detail}`;
  if (!geometryCache.has(key)) {
    const sculpted = geometry('SphereGeometry', [1, detail, Math.max(3, Math.round(detail * 0.6))]).clone();
    const vertices = sculpted.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i),
        y = vertices.getY(i),
        z = vertices.getZ(i);
      // Continuous surface displacement keeps UV seams and pole vertices joined.
      const factor = 1 + amount * Math.sin(x * 4.1 + z * 2.8) * Math.cos(y * 3.7 - z * 1.3);
      vertices.setXYZ(i, x * factor, y * factor, z * factor);
    }
    sculpted.computeVertexNormals();
    geometryCache.set(key, sculpted);
  }
  const object = new THREE.Mesh(geometryCache.get(key), material);
  object.position.set(...pos);
  object.scale.set(...scale);
  object.castShadow = object.receiveShadow = true;
  parent.add(object);
  return object;
}
function box(parent, material, pos, scale) {
  return mesh(parent, 'BoxGeometry', [1, 1, 1], material, pos, scale);
}
function cylinder(parent, material, pos, radius, height, rotation) {
  const object = mesh(parent, 'CylinderGeometry', [radius, radius, height, 10], material, pos);
  if (rotation) object.rotation.set(...rotation);
  return object;
}
const cowCoat = actorAssets.cowCoat;
const cowCoatMaterials = [];
export function cowCoatVariant(seed, index) {
  // Separate from the size RNG and immutable under visible-instance compaction.
  let identity = 0;
  for (const char of String(index)) identity = Math.imul(identity ^ char.charCodeAt(0), 16777619);
  let value = (seed ^ identity ^ 0x434f4154) >>> 0;
  value = Math.imul(value ^ (value >>> 16), 0x85ebca6b);
  value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35);
  return (value ^ (value >>> 16)) >>> 30;
}
export function createCowCoatMaterial(variant = 0) {
  if (!Number.isInteger(variant) || variant < 0 || variant >= cowCoat.patches.length)
    throw new RangeError('Unknown cow coat variant');
  if (cowCoatMaterials[variant]) return cowCoatMaterials[variant];
  const canvas = document.createElement('canvas');
  const [width, height] = cowCoat.resolution;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d'),
    image = context.createImageData(width, height);
  // Broad organic islands follow the body surface without raised spot discs.
  const patches = cowCoat.patches[variant];
  const [rimSin, rimCos] = cowCoat.rim;
  const [waveSin, phaseSin, waveCos, phaseCos] = cowCoat.wave;
  const [grainX, grainY, grainPeriod, grainBias] = cowCoat.grain;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const u = x / width,
        v = y / height;
      const black = patches.some(([cx, cy, rx, ry]) => {
        const dx = Math.min(Math.abs(u - cx), 1 - Math.abs(u - cx)) / rx,
          dy = (v - cy) / ry;
        const angle = Math.atan2(dy, dx);
        return (
          dx * dx + dy * dy <
          1 + rimSin * Math.sin(angle * waveSin + cx * phaseSin) + rimCos * Math.cos(angle * waveCos + cy * phaseCos)
        );
      });
      const color = black ? cowCoat.dark : cowCoat.light,
        grain = ((x * grainX + y * grainY) % grainPeriod) - grainBias;
      const i = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) image.data[i + c] = color[c] + grain;
      image.data[i + 3] = 255;
    }
  context.putImageData(image, 0, 0);
  const coatTexture = new THREE.CanvasTexture(canvas);
  coatTexture.colorSpace = THREE.SRGBColorSpace;
  const coat = new THREE.MeshStandardMaterial({ color: '#ffffff', map: coatTexture, roughness: cowCoat.roughness });
  coat.userData.cowCoatVariant = variant;
  cowCoatMaterials[variant] = coat;
  return coat;
}

const gestureKind = { ear: 1, tail: 2, blink: 3, chew: 4 };

function bentHorn(parent, material, piece) {
  const [top, bottom] = piece.radii;
  const [radial, vertical] = piece.segments;
  const [sweep, curve, tip] = piece.bend;
  const geometry = new THREE.CylinderGeometry(top, bottom, piece.height, radial, vertical);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i);
    const t = (y + piece.height / 2) / piece.height;
    positions.setXYZ(i, positions.getX(i) + (sweep * t + curve * t * t), y, positions.getZ(i) + tip * t * t);
  }
  geometry.computeVertexNormals();
  geometry.userData.temporaryCowHorn = true;
  const horn = new THREE.Mesh(geometry, material);
  horn.position.set(...piece.at);
  parent.add(horn);
  return horn;
}

function actorPieces(parent, materials, pieces) {
  for (const piece of pieces) {
    const material = materials[piece.material];
    let part;
    switch (piece.primitive) {
      case 'bentHorn':
        part = bentHorn(parent, material, piece);
        break;
      case 'cylinder':
        part = cylinder(parent, material, piece.at, piece.radius, piece.height, piece.rotation);
        break;
      case 'sphere':
        part =
          piece.sculpt === undefined
            ? sphere(parent, material, piece.at, piece.scale, piece.detail)
            : sculptedSphere(parent, material, piece.at, piece.scale, piece.sculpt, piece.detail);
        break;
    }
    if (piece.rotation) part.rotation.set(...piece.rotation);
    if (piece.gesture) {
      const { kind, pivot, side } = piece.gesture;
      Object.assign(part.userData, { gestureKind: gestureKind[kind], gesturePivot: pivot, gestureSide: side });
    }
  }
}

function actorGroup(parent, materials, pieces, pivot) {
  const group = new THREE.Group();
  group.position.set(...pivot);
  parent.add(group);
  actorPieces(group, materials, pieces);
  return group;
}
const animalGestureMaterials = new WeakMap();
function animalGestureMaterial(source) {
  if (animalGestureMaterials.has(source)) return animalGestureMaterials.get(source);
  const material = source.clone(),
    previous = source.onBeforeCompile;
  material.onBeforeCompile = (shader) => {
    previous?.call(material, shader);
    shader.vertexShader =
      'attribute vec2 animalGesturePart;\nattribute vec3 animalGesturePivot;\nattribute vec4 animalGesture;\n' +
      shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vec3 gestureOffset=transformed-animalGesturePivot;
      float gestureAngle=0.0;
      if(animalGesturePart.x>0.5&&animalGesturePart.x<1.5)gestureAngle=animalGesture.x*animalGesturePart.y;
      if(animalGesturePart.x>1.5&&animalGesturePart.x<2.5)gestureAngle=animalGesture.y;
      if(animalGesturePart.x>0.5&&animalGesturePart.x<2.5){
        float gc=cos(gestureAngle),gs=sin(gestureAngle);
        transformed=animalGesturePivot+vec3(gc*gestureOffset.x-gs*gestureOffset.y,gs*gestureOffset.x+gc*gestureOffset.y,gestureOffset.z);
      }
      if(animalGesturePart.x>2.5&&animalGesturePart.x<3.5)transformed.y=animalGesturePivot.y+gestureOffset.y*(1.0-animalGesture.z);
      if(animalGesturePart.x>3.5)transformed.y+=animalGesture.w;
    `,
    );
    shader.vertexShader = shader.vertexShader.replace(
      '#include <beginnormal_vertex>',
      `#include <beginnormal_vertex>
      float normalAngle=animalGesturePart.x>0.5&&animalGesturePart.x<1.5?animalGesture.x*animalGesturePart.y:animalGesturePart.x>1.5&&animalGesturePart.x<2.5?animalGesture.y:0.0;
      float nc=cos(normalAngle),ns=sin(normalAngle);
      objectNormal.xy=mat2(nc,ns,-ns,nc)*objectNormal.xy;
    `,
    );
  };
  material.customProgramCacheKey = () => source.customProgramCacheKey() + '|animal-gestures-v1';
  addMaterialPatch(material, { name: 'animalGesture' });
  material.defaultAttributeValues = { animalGesture: [0, 0, 0, 0] };
  animalGestureMaterials.set(source, material);
  return material;
}
// Only the instance gesture buffer belongs to the level. Cached static buffers
// remain shared; no geometry or material is created while a frame is updated.
export function createAnimalGestureDepthMaterial() {
  const source = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }),
    material = animalGestureMaterial(source);
  source.dispose();
  return material;
}
export function createAnimalGestureGeometry(source, count) {
  const geometry = new THREE.BufferGeometry();
  geometry.index = source.index;
  for (const [name, attribute] of Object.entries(source.attributes)) geometry.setAttribute(name, attribute);
  geometry.boundingBox = source.boundingBox;
  geometry.boundingSphere = source.boundingSphere;
  geometry.setAttribute(
    'animalGesture',
    new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage),
  );
  geometry.userData.animalGestureWrapper = true;
  return geometry;
}

function bakeArticulatedAnimal(animal, legs, head, size) {
  animal.userData.animalRig = true;
  head.userData.animalRig = true;
  for (const limb of legs) limb.userData.animalRig = true;
  animal.scale.setScalar(size);
  for (const limb of legs) animal.remove(limb);
  animal.remove(head);
  const articulated = bakeModel(animal);
  const headPivot = head.position.clone().multiplyScalar(size);
  head.position.set(0, 0, 0);
  head.scale.setScalar(size);
  for (const part of [...bakeModel(head).children]) {
    part.name = 'head';
    part.position.copy(headPivot);
    part.userData = {
      headPart: true,
      pivot: headPivot.toArray(),
      grazeDrop: actorMotion.livestock.clips.graze.drop * size,
    };
    articulated.add(part);
  }
  for (let limbIndex = 0; limbIndex < legs.length; limbIndex++) {
    const limb = legs[limbIndex],
      pivot = limb.position.clone().multiplyScalar(size);
    limb.position.set(0, 0, 0);
    limb.scale.setScalar(size);
    for (const part of [...bakeModel(limb).children]) {
      part.name = `leg-${limbIndex}`;
      part.position.copy(pivot);
      part.userData = { limbIndex, pivot: pivot.toArray() };
      articulated.add(part);
    }
  }
  articulated.userData.articulated = true;
  return articulated;
}

export function createAnimal(type = 'sheep') {
  const key = `animal:${type}`;
  if (modelCache.has(key)) return modelCache.get(key).clone();
  const materials = { ...createMaterials() };
  const recipe = type === 'cow' ? actorAssets.cow : actorAssets.sheep;
  const animal = new THREE.Group();
  animal.name = recipe.name;
  if (type === 'cow') {
    materials.coat = createCowCoatMaterial();
    for (const [key, color] of Object.entries(recipe.materials)) {
      materials[key] = new THREE.MeshStandardMaterial({
        color,
        roughness: cowCoat.roughness,
        map: materials.cream.map,
      });
    }
  }
  actorPieces(animal, materials, recipe.torso);
  const head = actorGroup(animal, materials, recipe.head.pieces, recipe.head.pivot);
  const legs = recipe.legs.pivots.map((pivot) => actorGroup(animal, materials, recipe.legs.pieces, pivot));
  // Head and limbs retain shared batches and animate around their local pivots.
  const articulated = bakeArticulatedAnimal(animal, legs, head, recipe.scale);
  head.traverse((part) => {
    if (part.geometry?.userData.temporaryCowHorn) part.geometry.dispose();
  });
  modelCache.set(key, articulated);
  return articulated.clone();
}

export function createDrone() {
  const materials = createMaterials();
  const recipe = actorAssets.drone;
  const drone = new THREE.Group();
  drone.name = recipe.name;
  actorPieces(drone, materials, recipe.body);
  const propellers = recipe.propeller.pivots.map((pivot, index) => {
    actorPieces(drone, materials, [recipe.arms[index]]);
    return actorGroup(drone, materials, recipe.propeller.pieces, pivot);
  });
  drone.userData.parts = { propellers };
  return drone;
}

export function createTree(variant = 0, maturity = 0) {
  const asset = scenery.tree;
  variant = Math.abs(Math.floor(variant)) % asset.materialVariants.length;
  const tier = Math.max(0, Math.min(2, Math.round(maturity)));
  const key = `tree:${variant}:${tier}`;
  if (modelCache.has(key)) return cloneTree(modelCache.get(key));
  const m = createMaterials(),
    tree = new THREE.Group();
  tree.name = 'clay tree';
  const wood = new THREE.Mesh(createTreeWood(variant), m.treeWood);
  wood.name = 'tree-wood';
  wood.userData.treeWidth = 1;

  wood.castShadow = wood.receiveShadow = true;
  tree.add(wood);
  tree.userData.forks = wood.geometry.userData.forks;
  const tips = wood.geometry.userData.tips,
    up = new THREE.Vector3(0, 1, 0);
  const leaf = m[asset.materialVariants[variant]];
  // Three overlapping central crowns avoid a single ball on a pole. Peripheral
  // crowns sit on branch tips, with seeded size variation at the same radius.
  const positions = [...asset.centralCrowns, ...tips, ...asset.extraCrowns];
  const canopy = positions.slice(0, asset.crownCount[tier]).map((position, i) => {
    const radial = Math.hypot(position[0], position[2]);
    const jitter = 1 + asset.jitter * Math.sin(i * 4.71 + variant * 1.93);
    const size = (asset.radius - asset.radialTaper * Math.min(1, radial / asset.maxTaperRadius)) * jitter;
    const [y, yVariation, z, zVariation] = asset.stretch;
    return [
      position,
      [size, size * (y + yVariation * Math.sin(i + variant)), size * (z + zVariation * Math.cos(i * 2))],
    ];
  });
  const foliage = new THREE.Group();
  for (const [position, scale] of canopy) sculptedSphere(foliage, leaf, position, scale, asset.sculpt, asset.detail);
  for (let i = 0; i < canopy.length * asset.marksPerCrown; i++) {
    const [center, scale] = canopy[i % canopy.length],
      a = i * 2.399963 + variant * 0.27;
    const ny = i % 2 ? 0.3 : -0.25,
      ring = Math.sqrt(1 - ny * ny);
    const nx = Math.cos(a) * ring,
      nz = Math.sin(a) * ring;
    const sculpt = 1 + asset.sculpt * Math.sin(nx * 4.1 + nz * 2.8) * Math.cos(ny * 3.7 - nz * 1.3);
    const normal = new THREE.Vector3(nx / scale[0], ny / scale[1], nz / scale[2]).normalize();
    const mark = mesh(
      foliage,
      'SphereGeometry',
      asset.markGeometry,
      leaf,
      [
        center[0] + nx * scale[0] * sculpt * 0.92,
        center[1] + ny * scale[1] * sculpt * 0.92,
        center[2] + nz * scale[2] * sculpt * 0.92,
      ],
      asset.markSize,
    );
    mark.quaternion.setFromUnitVectors(up, normal);
  }
  const bakedFoliage = bakeModel(foliage).children[0];
  bakedFoliage.name = 'tree-foliage';
  bakedFoliage.userData.crownProfile = canopy.map(([position, scale]) => ({
    position,
    radial: Math.hypot(position[0], position[2]),
    size: scale[0],
  }));
  tree.add(bakedFoliage);
  modelCache.set(key, tree);
  return cloneTree(tree);
}

function cloneTree(template) {
  const tree = template.clone(),
    wood = tree.getObjectByName('tree-wood');
  // A standalone tree owns its width uniform. Shared-material onBeforeRender
  // updates can be skipped by Three's uniform cache between consecutive draws.
  // Scenery batching disposes these private materials and uses treeWood again.
  wood.material = wood.material.clone();
  configureTreeMaterial(wood.material);
  wood.userData.ownedMaterial = true;
  return tree;
}

export function createBarn() {
  if (modelCache.has('barn')) return modelCache.get('barn').clone();
  const m = createMaterials();
  const asset = scenery.barn;
  const material = asset.materials;
  const barn = new THREE.Group();
  const reflect = ([x, y, z], side) => [x * side, y, z];
  box(barn, m[material.walls], asset.walls[0].position, asset.walls[0].size);
  box(barn, m[material.floor], asset.floor.position, asset.floor.size);
  for (const side of [-1, 1])
    for (const wall of asset.walls.slice(1)) box(barn, m[material.walls], reflect(wall.position, side), wall.size);
  const roof = mesh(
    barn,
    'CylinderGeometry',
    asset.roof.parameters,
    m[material.roof],
    asset.roof.position,
    asset.roof.size,
  );
  roof.rotation.x = asset.roof.pitch;
  for (const side of [-1, 1]) {
    for (const trim of asset.sideTrim) box(barn, m[material.trim], reflect(trim.position, side), trim.size);
    const door = new THREE.Group();
    door.position.set(...reflect(asset.door.pivot, side));
    door.rotation.y = side * asset.door.yaw;
    barn.add(door);
    const { board, brace, knob } = asset.door;
    box(door, m[material.board], reflect(board.position, side), board.size);
    const diagonal = box(door, m[material.trim], reflect(brace.position, side), brace.size);
    diagonal.rotation.z = side * brace.roll;
    sphere(door, m[material.knob], reflect(knob.position, side), knob.size, knob.detail);
  }
  const [lintel, ...windowTrim] = asset.frontTrim;
  box(barn, m[material.trim], lintel.position, lintel.size);
  box(barn, m[material.window], asset.window.position, asset.window.size);
  for (const trim of windowTrim) box(barn, m[material.trim], trim.position, trim.size);
  cylinder(barn, m[material.chimney], asset.chimney.position, asset.chimney.radius, asset.chimney.height);
  return cachedModel('barn', barn);
}

export function createFence(length = 4) {
  const m = createMaterials();
  const { span, post, rail, materials } = scenery.fence;
  const fence = new THREE.Group();
  const sections = Math.max(1, Math.ceil(length / span));
  for (let i = 0; i <= sections; i++) {
    const x = -length / 2 + (i * length) / sections;
    cylinder(fence, m[materials.post], [x, post.centerY, 0], post.radius, post.height);
    sphere(fence, m[materials.post], [x, post.capPosition, 0], post.capSize, post.capDetail);
  }
  for (const y of rail.heights)
    box(fence, m[materials.rails], [0, y, 0], [length + rail.overhang, rail.height, rail.depth]);
  // Length varies with procedural worlds. The renderer owns and disposes
  // these merged meshes, keeping the persistent model cache bounded.
  return bakeModel(fence);
}

export function createBridge(width = 2.2, length = 4.5, supportHeight = null) {
  const m = createMaterials();
  const { deck, bolt, post, rail: rails, materials } = scenery.bridge;
  const bridge = new THREE.Group();
  const planks = Math.ceil(length / deck.spacing),
    ownedPlanks = [];
  for (let i = 0; i < planks; i++) {
    const z = -length / 2 + ((i + 0.5) * length) / planks;
    const y = supportHeight
      ? supportHeight(0, z) - deck.thickness
      : Math.sin(((i + 0.5) / planks) * Math.PI) * deck.rise;
    const plank = box(
      bridge,
      m[materials.deck[i % materials.deck.length]],
      [0, y + deck.thickness / 2, z],
      [width, deck.thickness, length / planks - deck.gap],
    );
    if (supportHeight) {
      // Rolling a box narrows its horizontal footprint and pulls its upper
      // corners away from support. Drape only elevation, retaining the shared
      // physical deck width and each board's original UVs/thickness.
      const geometry = new THREE.BoxGeometry(
        width,
        deck.thickness,
        length / planks - deck.gap,
        Math.ceil(width / deck.drapeSpacing),
        1,
        1,
      );
      const position = geometry.attributes.position,
        normal = geometry.attributes.normal,
        step = 0.025;
      for (let vertex = 0; vertex < position.count; vertex++) {
        const x = position.getX(vertex),
          along = z + position.getZ(vertex),
          side = normal.getY(vertex);
        position.setY(vertex, supportHeight(x, along) + position.getY(vertex) - deck.thickness / 2);
        if (side) {
          const dx = (supportHeight(x + step, along) - supportHeight(x - step, along)) / (step * 2);
          const dz = (supportHeight(x, along + step) - supportHeight(x, along - step)) / (step * 2);
          const size = Math.hypot(dx, 1, dz);
          normal.setXYZ(vertex, (-side * dx) / size, side / size, (-side * dz) / size);
        }
      }
      ownedPlanks.push(geometry);
      plank.geometry = geometry;
      plank.position.set(0, 0, z);
      plank.scale.setScalar(1);
    }
    [-1, 1].forEach((s) =>
      sphere(
        bridge,
        m[materials.bolt],
        [
          s * (width / 2 - bolt.inset),
          supportHeight
            ? supportHeight(s * (width / 2 - bolt.inset), z) + bolt.clearance
            : y + (deck.thickness + bolt.clearance),
          z,
        ],
        bolt.size,
        bolt.detail,
      ),
    );
  }
  [-1, 1].forEach((side) => {
    for (let i = 0; i < post.count; i++) {
      const x = (side * width) / 2,
        z = -length / 2 + (i * length) / (post.count - 1);
      cylinder(
        bridge,
        m[materials.post],
        [x, supportHeight ? supportHeight(x, z) + post.supportedY : post.flatY, z],
        post.radius,
        post.height,
      );
    }
    if (!supportHeight) {
      box(
        bridge,
        m[materials.upperRail],
        [(side * width) / 2, rails.upper.flatY, 0],
        [...rails.upper.size, length + rails.flatOverhang],
      );
      box(
        bridge,
        m[materials.lowerRail],
        [(side * width) / 2, rails.lower.flatY, 0],
        [...rails.lower.size, length + rails.flatOverhang],
      );
      return;
    }
    const sections = Math.ceil(length / rails.drapeSpacing),
      x = (side * width) / 2;
    for (let i = 0; i < sections; i++)
      for (const upper of [true, false]) {
        const start = -length / 2 + (i * length) / sections;
        const end = -length / 2 + ((i + 1) * length) / sections;
        const profile = upper ? rails.upper : rails.lower;
        const height = profile.supportedY;
        const firstY = supportHeight(x, start) + height,
          lastY = supportHeight(x, end) + height;
        const delta = new THREE.Vector3(0, lastY - firstY, end - start);
        const rail = box(
          bridge,
          m[upper ? materials.upperRail : materials.lowerRail],
          [x, (firstY + lastY) / 2, (start + end) / 2],
          [...profile.size, delta.length() + rails.jointOverlap],
        );
        rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), delta.normalize());
      }
  });
  const baked = bakeModel(bridge);
  ownedPlanks.forEach((geometry) => geometry.dispose());
  return baked;
}

export function createFlowerPatch(seed = 0, count = 5) {
  const asset = scenery.flowers;
  seed = Number.isFinite(seed) ? Math.abs(Math.floor(seed)) % asset.typeCount : 0;
  count = Number.isFinite(count) ? Math.max(1, Math.min(12, Math.floor(count))) : 5;
  const key = `flowers:${seed}:${count}`;
  if (modelCache.has(key)) return modelCache.get(key).clone();
  const m = createMaterials();
  const patch = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const angle = i * 2.39996 + seed;
    const radius = Math.sqrt(i / count) * asset.radius;
    const flower = new THREE.Group();
    flower.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    patch.add(flower);
    const h = asset.stem.height + ((i * 7 + seed) % asset.stem.radiiCount) * asset.stem.heightStep;
    cylinder(flower, m[asset.stemMaterial], [0, h / 2, 0], asset.stem.radius, h);
    const petalMat = m[asset.petal.materials[(i + seed) % asset.petal.materials.length]];
    for (let p = 0; p < asset.petal.count; p++) {
      const a = (p * Math.PI * 2) / asset.petal.count;
      sphere(
        flower,
        petalMat,
        [Math.cos(a) * asset.petal.radius, h, Math.sin(a) * asset.petal.radius],
        asset.petal.size,
        asset.petal.detail,
      );
    }
    sphere(flower, m[asset.center.material], [0, h + asset.center.offset, 0], asset.center.size, asset.center.detail);
  }
  return cachedModel(key, patch);
}

export function createBush(variant = 0) {
  const asset = scenery.bush;
  variant = Math.abs(Math.floor(variant)) % asset.materialVariants.length;
  const model = getModelAsset('meadow-bush');
  const key = `${model ? 'gltf-bush' : 'bush'}:${variant}`;
  if (modelCache.has(key)) return modelCache.get(key).clone();
  const m = createMaterials();
  const bush = new THREE.Group();
  const leaf = m[asset.materialVariants[variant]];
  if (model) {
    model.scene.updateMatrixWorld(true);
    const materialParts = [
      ['BushBark', m[asset.stem.material]],
      [`BushLeaves${variant}`, leaf],
    ];
    for (const [name, material] of materialParts) {
      const source = getModelNode(model, name);
      const piece = new THREE.Mesh(source.geometry, material);
      piece.applyMatrix4(source.matrixWorld);
      bush.add(piece);
    }
    return cachedModel(key, bush);
  }
  const { stem, leaves } = asset;
  cylinder(bush, m[stem.material], stem.position, stem.radius, stem.height);
  for (const mound of asset.mounds) sculptedSphere(bush, leaf, mound.position, mound.size, asset.moundSculpt);
  for (let i = 0; i < leaves.count; i++) {
    const angle = (i * Math.PI) / 2 + variant * leaves.phase;
    const leafForm = sculptedSphere(
      bush,
      leaf,
      [
        Math.cos(angle) * leaves.reach[0],
        leaves.height + (i % 2) * leaves.alternateRise,
        Math.sin(angle) * leaves.reach[1],
      ],
      leaves.size,
      leaves.sculpt,
    );
    leafForm.rotation.y = angle;
  }
  return cachedModel(key, bush);
}
