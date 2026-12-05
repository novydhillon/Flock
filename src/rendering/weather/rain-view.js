import asset from '../../assets/environment/rain.json' with { type: 'json' };
import * as THREE from 'three';

const SCREEN_MARGIN = asset.screenMargin;

/** Camera-local rain curtain. Its spawn and wrap bounds are outside the viewport. */
export class RainView {
  constructor(scene) {
    this.root = new THREE.Group();
    this.root.name = 'Visible rain';
    scene.add(this.root);
    this.geometry = new THREE.BufferGeometry();
    // This foreground weather curtain must not disappear behind distant terrain.
    this.material = new THREE.LineBasicMaterial(asset.material);
    this.lines = new THREE.LineSegments(this.geometry, this.material);
    this.lines.frustumCulled = false;
    this.lines.renderOrder = 20;
    this.root.add(this.lines);
    this.randomState = 8029;
    this.positions = new Float32Array(0);
    this.drops = [];
    this.active = 0;
    this.fallbackCamera = new THREE.OrthographicCamera(-30, 30, 20, -20, 0.1, 180);
    this.fallbackCamera.position.set(0, 36, 29);
    this.fallbackCamera.lookAt(0, 0, -2);
    this.velocity = new THREE.Vector3();
    this.origin = new THREE.Vector3();
    this.projectedVelocity = new THREE.Vector3();
    this.start = new THREE.Vector3();
    this.end = new THREE.Vector3();
  }
  random() {
    this.randomState = (Math.imul(this.randomState, 1664525) + 1013904223) >>> 0;
    return this.randomState / 4294967296;
  }
  resize(count) {
    if (count === this.active) return;
    this.active = count;
    this.positions = new Float32Array(count * 6);
    // Seed the whole curtain immediately; subsequent drops enter only beyond the top.
    this.drops = Array.from({ length: count }, () => ({
      x: (this.random() * 2 - 1) * SCREEN_MARGIN,
      y: (this.random() * 2 - 1) * SCREEN_MARGIN,
    }));
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setDrawRange(0, count * 2);
  }
  update(dt, { weather = {}, camera = this.fallbackCamera, paused = false } = {}) {
    const kind = weather.kind || weather.type;
    const intensity = Math.max(0, Math.min(1, weather.rainIntensity ?? weather.intensity ?? 0));
    const tier =
      kind === 'storm' || weather.severity >= 0.78
        ? 'storm'
        : kind === 'heavy-rain' || intensity >= 0.68
          ? 'heavy'
          : kind === 'rain' && intensity > 0.02
            ? 'light'
            : null;
    const profile = asset.tiers[tier];
    this.resize(profile?.count ?? 0);
    if (!this.active) return;
    this.material.opacity = profile.opacity;
    const step = paused ? 0 : Math.min(0.1, Math.max(0, Number(dt) || 0));
    const requestedWind = Math.max(-8, Math.min(8, weather.windIntensity ?? weather.wind ?? 0));
    const { speed, length } = profile;
    // Storm wind is visibly slanted even with the normalized 0..1 weather input.
    const wind =
      tier === 'storm'
        ? (requestedWind < 0 ? -1 : 1) *
          Math.max(asset.stormMinimumWind, Math.abs(requestedWind) * asset.stormWindScale)
        : requestedWind * asset.windScale;
    const velocity = this.velocity.set(wind, -speed, 0);
    camera.updateMatrixWorld(true);
    const origin = this.origin.set(0, 0, 0).unproject(camera);
    const projectedVelocity = this.projectedVelocity.copy(origin).add(velocity).project(camera);
    for (let i = 0; i < this.active; i++) {
      const drop = this.drops[i];
      drop.x += projectedVelocity.x * step;
      drop.y += projectedVelocity.y * step;
      if (drop.y < -SCREEN_MARGIN) {
        // Keep overshoot so timing remains evenly distributed between frames.
        drop.y += SCREEN_MARGIN * 2;
        drop.x = (this.random() * 2 - 1) * SCREEN_MARGIN;
      }
      if (drop.x > SCREEN_MARGIN) drop.x -= SCREEN_MARGIN * 2;
      if (drop.x < -SCREEN_MARGIN) drop.x += SCREEN_MARGIN * 2;
      const start = this.start.set(drop.x, drop.y, 0).unproject(camera);
      const end = this.end.copy(start).addScaledVector(velocity, length / speed);
      start.toArray(this.positions, i * 6);
      end.toArray(this.positions, i * 6 + 3);
    }
    this.geometry.attributes.position.needsUpdate = true;
  }
  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.root.removeFromParent();
  }
}
