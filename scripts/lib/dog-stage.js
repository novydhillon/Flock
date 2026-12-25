// Runs in the page for scripts/dog-turnaround.mjs: draws a dog through the game's own
// renderer, materials and pose code, from the views of a turnaround sheet.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import staging from '../../src/assets/actors/dog-preview.json' with { type: 'json' };
import { applyDogPose } from '../../src/rendering/animation/pip-motion.js';
import { createDogModel, loadDogModels } from '../../src/rendering/border-collie.js';
import { backendName, createWebGPURenderer } from '../../src/rendering/game-renderer.js';
import { loadModelAssets } from '../../src/rendering/model-assets.js';
import { POSES, VIEWS } from './dog-views.mjs';

let renderer;

export async function openStage({ forceWebGL = false } = {}) {
  const { default: urls, deferred } = await import('virtual:flock-model-assets');
  await loadModelAssets({}, new GLTFLoader(), { ...urls, ...deferred });
  renderer = createWebGPURenderer({ antialias: true, forceWebGL });
  renderer.setPixelRatio(1);
  await renderer.init();
  document.body.replaceChildren(renderer.domElement);
  return backendName(renderer);
}

/** One picture as a PNG data URL. `coat` picks an alternate saved coat. */
export async function drawDog({ dog, variant, view, pose, coat, size }) {
  const { from, target, span, aspect = 1 } = VIEWS[view];
  await loadDogModels([{ catalogId: dog }], variant);
  const actor = createDogModel({ catalogId: dog, coat }, { variant });
  const { weights = [], ...motion } = POSES[pose];
  Object.assign(actor.userData.motion, motion);
  actor.userData.motion.poseWeights.forEach((_, i, all) => (all[i] = weights[i] ?? 0));
  applyDogPose(actor);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#d8d8d8');
  const sun = new THREE.DirectionalLight(staging.sun.color, staging.sun.intensity);
  sun.position.set(...staging.sun.position);
  scene.add(
    actor,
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
  renderer.setSize(Math.round(size * aspect), size);
  renderer.render(scene, camera);
  const picture = renderer.domElement.toDataURL('image/png');
  actor.userData.skin.material.dispose();
  actor.userData.skin.skeleton.dispose();
  return picture;
}
