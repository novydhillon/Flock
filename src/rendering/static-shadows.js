import * as THREE from 'three';
import { addMaterialPatch, getShared, hasShared, registerShared } from './tsl/patch-registry.js';

const installedMaterials = new WeakSet();

function movingEnvironmentPart(object, root) {
  for (let part = object; part && part !== root; part = part.parent) {
    if (part.name === 'gate-panel' || part.userData.dynamicShadow) return true;
  }
  return false;
}

/** One immutable, world-space depth bake per level. The ordinary sun map is
 * reserved for moving actors/panels after capture. Map size stays bounded even
 * on the largest meadow; camera travel never changes its projection or pixels.
 */
export class StaticShadows {
  constructor({ depthBias = 0.005, normalBias = 0.03 } = {}) {
    if (!Number.isFinite(depthBias) || depthBias < 0 || depthBias > 0.05)
      throw new RangeError('static shadow depth bias must be from0 to.05 world units');
    this.depthBias = depthBias;
    this.normalBias = normalBias;
    // One holder set for the page's lifetime: node materials bind these objects
    // when their graph is built, so a replacement level resets them in place.
    this.uniforms = hasShared('bakedShadowUniforms')
      ? getShared('bakedShadowUniforms')
      : {
          bakedShadowEnabled: { value: 0 },
          bakedShadowMap: { value: null },
          bakedShadowMatrix: { value: new THREE.Matrix4() },
          bakedShadowBias: { value: 0 },
          bakedShadowOffset: { value: new THREE.Vector3() },
        };
    this.uniforms.bakedShadowEnabled.value = 0;
    this.uniforms.bakedShadowMap.value = null;
    this.uniforms.bakedShadowMatrix.value.identity();
    this.uniforms.bakedShadowBias.value = 0;
    this.uniforms.bakedShadowOffset.value.set(0, 0, 0);
    registerShared('bakedShadowUniforms', this.uniforms);
    this.light = null;
    this.staticCasters = new Set();
    this.bakes = 0;
  }

  install(material) {
    if (
      !material ||
      !(material.isMeshStandardMaterial || material.isMeshPhongMaterial || material.isMeshLambertMaterial)
    )
      return;
    if (installedMaterials.has(material)) return;
    installedMaterials.add(material);
    // Every receiver reads the page-lifetime holders, so cached programs follow a replacement level.
    addMaterialPatch(material, { name: 'staticShadow', uniforms: 'bakedShadowUniforms' });
    // Registered by installFlockNodeMaterials when the renderer is created.
    if (hasShared('bakedShadowContext')) material.contextNode = getShared('bakedShadowContext');
    const cacheKey = material.customProgramCacheKey;
    material.customProgramCacheKey = function () {
      return cacheKey.call(this) + ':static-shadow-bake-v2';
    };
    material.needsUpdate = true;
  }

  prepare(scene, terrain) {
    const capture = (object) => {
      if (!object.isMesh || !object.castShadow || movingEnvironmentPart(object, terrain)) return;
      object.userData.bakedStaticShadow = true;
      this.staticCasters.add(object);
    };
    terrain.traverse(capture);
    scene.traverse((object) => {
      // RiverDetails owns fixed rocks under the water-effects root, separate
      // from terrain. Explicit tags include these without capturing wildlife.
      if (object.userData.staticEnvironment) capture(object);
      if (!object.isMesh || !object.receiveShadow) return;
      for (const material of Array.isArray(object.material) ? object.material : [object.material])
        this.install(material);
    });
  }

  bake(renderer, scene, sun, terrain, coverage = null) {
    // installFlockNodeMaterials gives the renderer its depth-bake hook. Without
    // one, the static casters simply stay on the live sun shadow.
    const nodeBake = renderer.flockDepthBake;
    if (this.light || !nodeBake) return;
    scene.updateMatrixWorld(true);
    this.prepare(scene, terrain);
    // The bake owns the static casters from now on; a failed bake hands them back.
    this.enforceStaticCasters();
    // The light is never added to the scene: it only supplies the fitted camera.
    const light = new THREE.DirectionalLight(0xffffff, 0);
    this.light = light;
    const allBounds = new THREE.Box3().setFromObject(terrain);
    for (const object of this.staticCasters) allBounds.expandByObject(object);
    const bounds = coverage ? coverage.clone() : allBounds;
    if (coverage) {
      bounds.min.y = Math.max(bounds.min.y, allBounds.min.y);
      bounds.max.y = Math.min(bounds.max.y, allBounds.max.y);
    }
    const center = bounds.getCenter(new THREE.Vector3());
    const size = allBounds.getSize(new THREE.Vector3());
    const radius = Math.max(1, size.length() / 2 + 2);
    const direction = sun.position.clone().sub(sun.target.position).normalize();
    light.target.position.copy(center);
    light.position.copy(center).addScaledVector(direction, radius * 2 + 2);
    light.shadow.camera.near = 0.1;
    light.shadow.camera.far = radius * 4 + 4;
    light.shadow.camera.left = light.shadow.camera.bottom = -radius;
    light.shadow.camera.right = light.shadow.camera.top = radius;
    light.shadow.camera.coordinateSystem = renderer.coordinateSystem;
    light.shadow.camera.updateProjectionMatrix();
    light.updateMatrixWorld(true);
    light.target.updateMatrixWorld(true);
    light.shadow.updateMatrices(light);
    const lightBounds = bounds.clone().applyMatrix4(light.shadow.camera.matrixWorldInverse);
    // Keep upstream casters outside the visible box from clipping the light near plane.
    const allLightBounds = coverage
      ? allBounds.clone().applyMatrix4(light.shadow.camera.matrixWorldInverse)
      : lightBounds;
    Object.assign(light.shadow.camera, {
      left: lightBounds.min.x - 1,
      right: lightBounds.max.x + 1,
      bottom: lightBounds.min.y - 1,
      top: lightBounds.max.y + 1,
      near: Math.max(0.1, -Math.max(lightBounds.max.z, allLightBounds.max.z) - 1),
      far: -lightBounds.min.z + 1,
    });
    light.shadow.camera.updateProjectionMatrix();
    // Bias is specified in world units, then normalized to the fitted depth
    // interval. Reusing the live map's normalized bias would erase thin rails
    // on a large meadow, whose light depth interval is hundreds of metres.
    this.uniforms.bakedShadowBias.value = -this.depthBias / (light.shadow.camera.far - light.shadow.camera.near);
    this.bakeNode(nodeBake, { renderer, scene, light, direction });
  }

  async bakeNode(nodeBake, { renderer, scene, light, direction }) {
    let baked;
    try {
      baked = await nodeBake({
        renderer,
        scene,
        casters: this.staticCasters,
        camera: light.shadow.camera,
        isCurrent: () => this.light === light,
      });
    } catch (error) {
      // Leave the live shadow pass in charge of the static casters rather than
      // losing their shadows, and let a later bake retry.
      if (this.light === light) this.releaseStaticCasters();
      console.error('Static shadow bake failed; falling back to live shadows.', error);
      return;
    }
    // The level may have been replaced while pipelines compiled.
    if (this.light !== light) return baked.dispose();
    light.shadow.updateMatrices(light);
    this.bakes++;
    this.nodeBake = baked;
    this.uniforms.bakedShadowMatrix.value.copy(light.shadow.matrix);
    this.uniforms.bakedShadowOffset.value.copy(direction).multiplyScalar(this.normalBias);
    this.uniforms.bakedShadowMap.value = baked.texture;
    this.uniforms.bakedShadowEnabled.value = 1;
  }

  releaseStaticCasters() {
    for (const object of this.staticCasters) object.castShadow = true;
    this.staticCasters.clear();
    this.light = null;
  }

  enforceStaticCasters() {
    for (const object of this.staticCasters) object.castShadow = false;
  }

  dispose() {
    this.uniforms.bakedShadowEnabled.value = 0;
    this.uniforms.bakedShadowMap.value = null;
    this.nodeBake?.dispose();
    this.nodeBake = null;
    this.light?.shadow.dispose();
    this.light = null;
    this.staticCasters.clear();
  }
}
