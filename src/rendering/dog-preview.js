import * as THREE from 'three';
import staging from '../assets/actors/dog-preview.json' with { type: 'json' };
import motion from '../assets/actors/dog-motion.json' with { type: 'json' };
import { createDogModel, loadDogModels } from './border-collie.js';
import { applyDogPose, createPipMotionState, updatePipPose } from './animation/pip-motion.js';
import { createWebGPURenderer } from './game-renderer.js';

const { preview } = motion;

function removeDog(actor) {
  actor.mesh.removeFromParent();
  actor.mesh.traverse((part) => {
    if (part.userData.ownedGeometry) part.geometry.dispose();
    if (part.userData.ownedMaterial) part.material.dispose();
    if (part.isSkinnedMesh) part.skeleton.dispose();
  });
}

// Previews own their rigs and never step the live meadow or its dogs.
export function mountDogPreview(
  container,
  { solo = false, suspended = false, onDispose = () => {}, createRenderer = createWebGPURenderer } = {},
) {
  const win = container.ownerDocument.defaultView;
  const noPreview = {
    show() {},
    dispose() {},
    attach() {
      return false;
    },
    async prepare() {
      return false;
    },
  };
  if (!win?.navigator?.gpu && !win?.WebGL2RenderingContext) return noPreview;
  let renderer;
  try {
    // No `canvas` option: three then owns the canvas, and disposing the WebGL 2 backend loses its
    // context. With a supplied canvas it keeps the context alive, leaking one per closed preview.
    renderer = createRenderer({ alpha: true, antialias: true });
  } catch {
    return noPreview;
  }
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  renderer.setPixelRatio(Math.min(win.devicePixelRatio || 1, 1.5));

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera();
  // Stand at head height and tilt slightly down to frame the full dog.
  camera.position.set(...staging.camera.position);
  camera.lookAt(...staging.camera.target);
  const sun = new THREE.DirectionalLight(staging.sun.color, staging.sun.intensity);
  sun.position.set(...staging.sun.position);
  scene.add(new THREE.HemisphereLight(staging.ambient.sky, staging.ambient.ground, staging.ambient.intensity), sun);
  const shadowGeo = new THREE.CircleGeometry(...staging.shadow.circle);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: staging.shadow.color,
    transparent: true,
    opacity: staging.shadow.opacity,
  });

  const reduceMotion = win.matchMedia('(prefers-reduced-motion: reduce)');
  const actors = new Map();
  let requested = [];
  let outgoing = null;
  let requestId;
  let previousTime = null;
  let disposed = false;
  let needsRender = true;
  let reduced = reduceMotion.matches;
  let width = 0;
  let height = 0;
  let cameraSpan = 3;
  let selectionVersion = 0;

  function createActor(dog) {
    const mesh = createDogModel(dog, { variant: 'preview' });
    mesh.scale.setScalar(mesh.userData.suggestedScale);
    mesh.userData.motion.random = Math.random;
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.scale.set(staging.shadow.width * mesh.scale.x, 1, staging.shadow.length * mesh.scale.x);
    scene.add(mesh, shadow);
    return { mesh, shadow, x: 0, target: 0, heading: preview.startingHeading };
  }

  function release(actor) {
    removeDog(actor);
    actor.shadow.removeFromParent();
  }

  function layout() {
    const nextWidth = container.clientWidth;
    const nextHeight = container.clientHeight;
    if (!nextWidth || !nextHeight) return false;
    const ratio = nextWidth / nextHeight;
    cameraSpan = Math.max(
      solo ? staging.camera.minimumSoloSpan : staging.camera.minimumCrewSpan,
      staging.camera.spanPerAspectRatio * ratio,
    );
    camera.left = -cameraSpan / 2;
    camera.right = cameraSpan / 2;
    camera.top = cameraSpan / ratio / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    if (width !== nextWidth || height !== nextHeight) {
      width = nextWidth;
      height = nextHeight;
      renderer.setSize(width, height, false);
      needsRender = true;
    }
    return true;
  }

  function frame(now) {
    requestId = win.requestAnimationFrame(frame);
    if (!suspended) draw(now);
  }

  function draw(now) {
    if (!ready || container.ownerDocument.hidden || (previousTime !== null && now - previousTime < 31)) return;
    const dt = previousTime === null ? 1 / 30 : Math.min(0.05, (now - previousTime) / 1000);
    previousTime = now;
    if (reduced !== reduceMotion.matches) {
      reduced = reduceMotion.matches;
      needsRender = true;
    }
    if (!layout() || (reduced && !needsRender && !outgoing)) return;
    if (outgoing && (reduceMotion.matches || outgoing.x > cameraSpan / 2 + preview.offscreenMargin)) {
      release(outgoing);
      outgoing = null;
      syncActors(true);
      if (!requested.length) container.classList.remove('dog-preview-active');
    }
    for (const actor of outgoing ? [...actors.values(), outgoing] : actors.values()) {
      const { mesh, shadow } = actor;
      const departing = actor === outgoing;
      // Finish the standing blend before the first exit step or turn.
      const standingUp = departing && mesh.userData.motion.idleWeight > 0;
      const oldX = actor.x;
      if (!standingUp) {
        actor.x = departing
          ? actor.x + preview.walkOnSpeed * dt
          : reduced
            ? actor.target
            : Math.min(actor.target, actor.x + preview.walkOnSpeed * dt);
      }
      const vx = (actor.x - oldX) / dt;
      const facing = Math.atan2(-actor.x, camera.position.z);
      const standingHeading = Math.max(
        -preview.standingYawLimit,
        Math.min(preview.standingYawLimit, facing + preview.standingHeadingBias),
      );
      const movingHeading = Math.PI / 2;
      const wanted = vx > preview.walkHeadingThreshold && !reduceMotion.matches ? movingHeading : standingHeading;
      if (reduced) actor.heading = standingHeading;
      else if (!standingUp) actor.heading += (wanted - actor.heading) * (1 - Math.exp(-dt * preview.turnSmoothing));
      mesh.position.x = shadow.position.x = actor.x;
      mesh.rotation.y = actor.heading;
      shadow.rotation.y = actor.heading;
      if (reduced) {
        mesh.userData.motion = createPipMotionState(mesh.userData.motion.puppy, Math.random);
        mesh.userData.parts.legs.forEach((leg) => {
          leg.planted = false;
          leg.liftOff = null;
        });
        applyDogPose(mesh);
        mesh.userData.parts.head.rotation.y += facing - actor.heading;
      } else {
        updatePipPose(
          mesh,
          {
            x: actor.x,
            z: 0,
            vx,
            vz: 0,
            heading: actor.heading,
            nearAnimal: true,
            bowHeading: facing,
            suppressIdlePoses: departing,
            rollsOver: preview.rollsOver,
          },
          dt,
        );
        const motion = mesh.userData.motion;
        mesh.rotation.y += motion.bowYaw;
        if (motion.effort < 0.1 && motion.poseWeights[3] + motion.poseWeights[4] < 0.01)
          mesh.userData.parts.head.rotation.y += facing - actor.heading - motion.bowYaw;
      }
    }
    renderer.render(scene, camera);
    needsRender = false;
  }

  const keyFor = ({ id, catalogId, model, coat }) => JSON.stringify([id, catalogId ?? model, coat]);
  function syncActors(entering = false) {
    if (outgoing) return;
    requested.forEach((dog, i) => {
      const key = keyFor(dog);
      const target = (i - (requested.length - 1) / 2) * preview.crewSpacing;
      const actor = actors.get(key) ?? createActor(dog);
      actor.target = target;
      if (!solo) actor.x = target;
      else if (entering && !reduceMotion.matches) actor.x = -cameraSpan / 2 - preview.offscreenMargin;
      actors.set(key, actor);
    });
  }

  function showLoaded(dogs) {
    needsRender = true;
    const initial = requested.length === 0;
    requested = dogs;
    const nextKeys = new Set(dogs.map(keyFor));
    for (const [key, actor] of actors) {
      if (nextKeys.has(key)) continue;
      actors.delete(key);
      if (solo && !reduceMotion.matches) outgoing = actor;
      else release(actor);
    }
    syncActors(solo && !initial);
    container.classList.toggle('dog-preview-active', dogs.length > 0 || Boolean(outgoing));
    previousTime = null;
    draw(win.performance.now());
  }

  function clearActors() {
    actors.forEach(release);
    actors.clear();
    if (outgoing) release(outgoing);
    outgoing = null;
    requested = [];
    container.classList.remove('dog-preview-active');
  }

  function show(dogs) {
    if (disposed) return;
    const selection = ++selectionVersion;
    const pending = loadDogModels(dogs, 'preview');
    if (!pending) {
      showLoaded(dogs);
      return;
    }
    if (outgoing) requested = [];
    pending.then(
      () => {
        if (!disposed && selection === selectionVersion) showLoaded(dogs);
      },
      () => {
        if (!disposed && selection === selectionVersion) clearActors();
      },
    );
  }

  container.append(canvas);
  // Either backend reports a lost device or context here; the stage falls back to its portrait.
  renderer.onDeviceLost = dispose;
  // WebGPURenderer starts asynchronously and cannot draw before then. A preview that fails to
  // start disposes itself, as a lost device does.
  let ready = false;
  const initialized = Promise.resolve()
    .then(() => renderer.init())
    .then(
      () => {
        ready = !disposed;
      },
      () => dispose(),
    );
  if (!suspended) requestId = win.requestAnimationFrame(frame);
  function dispose() {
    if (disposed) return;
    disposed = true;
    win.cancelAnimationFrame(requestId);
    clearActors();
    shadowGeo.dispose();
    shadowMat.dispose();
    // WebGPURenderer.dispose is async and waits for init, so a failed start would reject here.
    Promise.resolve(renderer.dispose()).catch(() => {});
    canvas.remove();
    onDispose();
  }
  return {
    show,
    dispose,
    async prepare(dogs) {
      await Promise.all([initialized, loadDogModels(dogs, 'preview')]);
      if (disposed) return false;
      show(dogs);
      return true;
    },
    attach(target) {
      if (disposed) return false;
      container.classList.remove('dog-preview-active');
      container = target;
      if (suspended) requestId = win.requestAnimationFrame(frame);
      suspended = false;
      container.append(canvas);
      container.classList.toggle('dog-preview-active', requested.length > 0);
      previousTime = null;
      needsRender = true;
      draw(win.performance.now());
      return true;
    },
  };
}
