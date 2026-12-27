// Runs in the page for scripts/herd-turnaround.mjs: draws one herd animal through the game's own
// renderer, bone texture and pose code.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import staging from '../../src/assets/actors/dog-preview.json' with { type: 'json' };
import { livestockVariant, updateGait } from '../../src/rendering/animation/livestock-gait.js';
import { backendName, createWebGPURenderer } from '../../src/rendering/game-renderer.js';
import { createLivestockHerd } from '../../src/rendering/livestock-herd.js';
import { loadModelAssets } from '../../src/rendering/model-assets.js';
import { POSES, viewOf } from './herd-views.mjs';

const STEP = 1 / 60;
let renderer;
let urls;

export async function openStage({ forceWebGL = false } = {}) {
  ({ default: urls } = await import('virtual:flock-model-assets'));
  renderer = createWebGPURenderer({ antialias: true, forceWebGL });
  renderer.setPixelRatio(1);
  await renderer.init();
  document.body.replaceChildren(renderer.domElement);
  return backendName(renderer);
}

function poseState(type, { speed = 0, turning = 0, phase, bolting, seconds = 3, state = {} }) {
  const animal = { type, vx: 0, vz: speed, wander: bolting ? { bolting } : null },
    result = { ...state, turnSpeed: Math.abs(turning) };
  let heading = 0;
  updateGait(result, animal, heading, STEP, 0);
  for (let time = 0; time < seconds; time += STEP) updateGait(result, animal, (heading += turning * STEP), STEP, 0);
  if (phase !== undefined) result.gait.step.phase = phase;
  return result;
}

/** One picture as a PNG data URL. `variant` numbers the species' variants from 0. */
export async function drawAnimal({ type, variant, view, pose, size }) {
  if (!urls[type]) throw new Error(`"${type}" has no gameplay model in art/catalog.json.`);
  await loadModelAssets({ [type]: urls[type] }, new GLTFLoader());
  let id = 0;
  while (livestockVariant(type, 1, id) !== variant) if (id++ > 1000) throw new Error(`No variant ${variant}.`);
  const herd = createLivestockHerd(type, { seed: 1, animals: [{ id }] }, [0]);
  const body = new THREE.Object3D();
  Object.assign(body.userData, poseState(type, POSES[pose]));
  body.updateMatrix();
  herd.write([0], [body]);

  const { from, target, span, aspect = 1 } = viewOf(type, view);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#a9b0b4');
  const sun = new THREE.DirectionalLight(staging.sun.color, staging.sun.intensity);
  sun.position.set(...staging.sun.position);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.1, far: 30 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshStandardMaterial({ color: '#8f9a80' }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(
    herd.mesh,
    ground,
    sun,
    new THREE.HemisphereLight(staging.ambient.sky, staging.ambient.ground, staging.ambient.intensity),
  );
  const camera = new THREE.OrthographicCamera((-span * aspect) / 2, (span * aspect) / 2, span / 2, -span / 2, 0.1, 30);
  const look = new THREE.Vector3(...target);
  camera.position
    .set(...from)
    .setLength(8)
    .add(look);
  // Seen from above, the sheet points the nose to the right.
  if (view === 'top') camera.up.set(1, 0, 0);
  camera.lookAt(look);
  renderer.shadowMap.enabled = true;
  renderer.setSize(Math.round(size * aspect), size);
  renderer.render(scene, camera);
  const picture = renderer.domElement.toDataURL('image/png');
  herd.mesh.dispose();
  ground.geometry.dispose();
  ground.material.dispose();
  sun.dispose();
  return picture;
}
