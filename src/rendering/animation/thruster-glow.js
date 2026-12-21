import * as THREE from 'three';
import legacy from '../../assets/actors/legacy-robot-effects.json' with { type: 'json' };

import { addMaterialPatch, registerShared } from '../tsl/patch-registry.js';

const glow = legacy.groundGlow;

/** Shade the receiving surface itself: no hovering planes or extra lights. */
export class ThrusterGroundGlow {
  constructor() {
    this.centers = { value: Array.from({ length: 4 }, () => new THREE.Vector3(...glow.hiddenCenter)) };
    this.buddyCenters = { value: Array.from({ length: 4 }, () => new THREE.Vector3(...glow.hiddenCenter)) };
    this.buddyRadius = { value: glow.buddyRadius };
    this.radius = { value: glow.radius };
    this.strength = { value: glow.strength };
    this.tint = { value: new THREE.Color(glow.color) };
  }
  install(material) {
    const baseKey = material.customProgramCacheKey();
    material.customProgramCacheKey = () => baseKey + '|pip-ground-glow-v3';
    // One shared name: the game has a single glow, so a second instance would replace the first.
    registerShared('thrusterGlow', this);
    addMaterialPatch(material, {
      name: 'thrusterGlow',
      source: 'thrusterGlow',
      heightFalloff: glow.heightFalloff,
      gradeFalloff: glow.gradeFalloff,
    });
    material.needsUpdate = true;
    return material;
  }
  update(pip, heightAt, buddy = null) {
    this.radius.value = glow.radius * pip.scale.x;
    pip.userData.parts.pods.forEach((pod, i) => {
      const center = this.centers.value[i];
      center.copy(pod);
      pip.localToWorld(center);
      center.y = heightAt(center.x, center.z);
    });
    this.buddyRadius.value = glow.radius * (buddy?.scale.x || glow.buddyDefaultScale);
    this.buddyCenters.value.forEach((center, i) => {
      if (!buddy) {
        center.set(...glow.hiddenCenter);
        return;
      }
      center.copy(buddy.userData.parts.pods[i]);
      buddy.localToWorld(center);
      center.y = heightAt(center.x, center.z);
    });
  }
}
