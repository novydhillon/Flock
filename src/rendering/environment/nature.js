import { getModelAsset, getModelNode } from '../model-assets.js';
import * as THREE from 'three';
import rigs from '../../assets/actors/wildlife-rigs.json' with { type: 'json' };
import motion from '../../assets/actors/wildlife-motion.json' with { type: 'json' };
import { terrainHeight, terrainNormal } from '../../world/world.js';
import { createWeatherState, stepWeather, weatherForLevel } from '../weather/weather.js';
import { wildlifePopulation, wildlifePositionSafe, stepWildlife } from './wildlife.js';
import { wildlifeParts, wildlifeBodyGeometry, birdWingGeometry } from './wildlife-models.js';
import { RainView } from '../weather/rain-view.js';
const { birdWing, butterfly } = rigs;
const { wingFlap, peck, takeoff, flight: flightPose, landing: landingPose } = motion.bird.clips;
const { hop } = motion.rabbit.clips;
const { flutter } = motion.butterfly.clips;
const { scurry } = motion.squirrel.clips;
const { walk } = motion.quadruped.clips;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function seeded(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export { weatherForLevel, stepWildlife, wildlifePositionSafe as safeWildlifePosition };
const pawParts = Object.fromEntries(
  Object.entries(wildlifeParts).map(([kind, parts]) => [kind, parts.filter((part) => part.part === 'paw')]),
);

function mirroredWing(source) {
  const geometry = source.clone().scale(-1, 1, 1);
  const index = geometry.index;
  const count = index?.count ?? geometry.attributes.position.count;
  const indices = [];
  for (let i = 0; i < count; i += 3) {
    indices.push(index?.getX(i) ?? i, index?.getX(i + 2) ?? i + 2, index?.getX(i + 1) ?? i + 1);
  }
  geometry.setIndex(indices);
  const tangents = geometry.getAttribute('tangent');
  if (tangents) for (let i = 0; i < tangents.count; i++) tangents.setW(i, -tangents.getW(i));
  return geometry;
}

/** Wildlife is instanced by anatomical part so even the detailed ground fauna
 * costs a fixed handful of draws. Weather state is shared with the atmosphere. */
export class MeadowNature {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'Meadow nature';
    scene.add(this.root);
    this.resources = new Set();
    this.time = 0;
    this.wildlife = [];
    this.batches = {};
    this.batchList = [];
    this.threats = [];
    this.transform = new THREE.Object3D();
    this.birdRoot = new THREE.Matrix4();
    this.birdFeetRoot = new THREE.Matrix4();
    this.partMatrix = new THREE.Matrix4();
  }
  own(r) {
    this.resources.add(r);
    return r;
  }
  clear() {
    this.root.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
    });
    this.root.clear();
    this.resources.forEach((r) => r.dispose());
    this.resources.clear();
    this.rainView?.dispose();
    this.rainView = null;
    this.wildlife = [];
    this.batches = {};
    this.batchList = [];
    this.precipitation = null;
  }
  batch(name, geo, mat, count) {
    const m = new THREE.InstancedMesh(geo, mat, count);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = true;
    this.root.add(m);
    this.batches[name] = m;
    this.batchList.push(m);
    return m;
  }
  setLevel(level) {
    this.clear();
    this.level = level;
    this.time = 0;
    this.weather = createWeatherState(level);
    const rand = seeded((level.seed || 42) + 71053),
      b = level.bounds,
      w = b.maxX - b.minX,
      d = b.maxZ - b.minZ,
      threats = [level.dog || level.spawn, ...(level.animals || [])].filter(Boolean);
    const sphere = this.own(new THREE.SphereGeometry(1, ...rigs.sphereSegments));
    const counts = wildlifePopulation(level);
    const kinds = ['butterfly', 'bird', 'squirrel', 'rabbit'];
    for (const kind of kinds) {
      const count = counts[kind] || 0;
      if (!count) continue;
      for (let i = 0; i < count; i++) {
        let p = null;
        for (let attempt = 0; attempt < 240; attempt++) {
          const route = (level.roads || []).flatMap((r) => r.points || [r.from, r.to]).filter(Boolean),
            anchor = attempt < 120 && route.length ? route[Math.floor(rand() * route.length)] : null,
            ang = rand() * Math.PI * 2,
            off = 8 + rand() * 13,
            candidate = anchor
              ? { x: anchor.x + Math.cos(ang) * off, z: anchor.z + Math.sin(ang) * off }
              : { x: b.minX + 2 + rand() * (w - 4), z: b.minZ + 2 + rand() * (d - 4) };
          if (wildlifePositionSafe(level, candidate, threats, 0.5)) {
            p = candidate;
            break;
          }
        }
        this.wildlife.push({
          kind,
          slot: i,
          x: p?.x ?? 0,
          z: p?.z ?? 0,
          homeX: p?.x ?? 0,
          homeZ: p?.z ?? 0,
          phase: rand() * Math.PI * 2,
          heading: rand() * Math.PI * 2,
          visible: !!p,
          gait: 0,
          hidden: false,
          hideTimer: 0,
        });
      }
    }
    if (counts.bird) {
      const parts = wildlifeParts.bird,
        body = this.batch(
          'birdBody',
          sphere,
          this.own(new THREE.MeshStandardMaterial({ roughness: rigs.roughness })),
          counts.bird * parts.length,
        );
      for (let i = 0; i < counts.bird; i++)
        for (let j = 0; j < parts.length; j++) body.setColorAt(i * parts.length + j, new THREE.Color(parts[j].color));
      this.batch(
        'birdWing',
        this.own(birdWingGeometry()),
        this.own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rigs.roughness })),
        counts.bird * 2,
      );
    }
    this.butterflyModel = null;
    if (counts.butterfly) {
      const model = getModelAsset('butterfly');
      if (model) {
        const body = getModelNode(model, 'ButterflyBody');
        const wing = getModelNode(model, 'ButterflyWing');
        const hinge = getModelNode(model, 'WingHinge');
        const clip = model.animations.find(({ name }) => name === 'Flutter');
        const track = clip.tracks.find(({ name }) => name === `${hinge.name}.quaternion`);
        this.butterflyModel = { body, wing, hinge, duration: clip.duration, flap: track.createInterpolant() };
      }
      this.batch(
        'butterflyBody',
        this.butterflyModel?.body.geometry ?? sphere,
        this.own(
          this.butterflyModel?.body.material.clone() ??
            new THREE.MeshStandardMaterial({ color: butterfly.body.color, roughness: butterfly.roughness }),
        ),
        counts.butterfly,
      );
      const wingModel = this.butterflyModel?.wing;
      const wingMaterial = this.own(
        wingModel?.material.clone() ?? new THREE.MeshStandardMaterial({ roughness: butterfly.roughness }),
      );
      const wings = this.batch(
        'butterflyWing',
        wingModel?.geometry ?? sphere,
        wingMaterial,
        wingModel ? counts.butterfly : counts.butterfly * 2,
      );
      const leftWings =
        wingModel &&
        this.batch('butterflyWingLeft', this.own(mirroredWing(wingModel.geometry)), wingMaterial, counts.butterfly);
      // Shuffle once per meadow on a separate stream so colors do not alter wildlife placement.
      const palette = [...butterfly.colors];
      const colorRandom = seeded((level.seed ?? 42) ^ 0x42555454);
      for (let i = palette.length - 1; i > 0; i--) {
        const j = Math.floor(colorRandom() * (i + 1));
        [palette[i], palette[j]] = [palette[j], palette[i]];
      }
      const tint = new THREE.Color();
      for (let i = 0; i < counts.butterfly; i++) {
        tint.set(palette[i % palette.length]);
        if (leftWings) {
          leftWings.setColorAt(i, tint);
          wings.setColorAt(i, tint);
        } else {
          wings.setColorAt(i * 2, tint);
          wings.setColorAt(i * 2 + 1, tint);
        }
      }
      wings.instanceColor.needsUpdate = true;
      if (leftWings) leftWings.instanceColor.needsUpdate = true;
    }
    for (const kind of ['squirrel', 'rabbit']) {
      const count = counts[kind] || 0;
      if (!count) continue;
      this.batch(
        `${kind}Body`,
        this.own(wildlifeBodyGeometry(kind)),
        this.own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rigs.roughness })),
        count,
      );
      const pawColor = wildlifeParts[kind].find((part) => part.part === 'paw').color;
      this.batch(
        `${kind}Paw`,
        sphere,
        this.own(new THREE.MeshStandardMaterial({ color: pawColor, roughness: rigs.roughness })),
        count * pawParts[kind].length,
      );
    }
    this.rainView = new RainView(this.root);
    this.update(0, { dog: level.dog || level.spawn, animals: level.animals });
  }
  pose(batch, i, x, y, z, sx, sy, sz, heading = 0, roll = 0, pitch = 0) {
    const t = this.transform;
    t.position.set(x, y, z);
    t.rotation.set(pitch, heading, roll);
    t.scale.set(sx, sy, sz);
    t.updateMatrix();
    batch.setMatrixAt(i, t.matrix);
  }
  hideParts(a) {
    if (a.kind === 'bird' || a.kind === 'butterfly') {
      const stride = a.kind === 'bird' ? wildlifeParts.bird.length : 1;
      for (let k = 0; k < stride; k++)
        this.pose(this.batches[`${a.kind}Body`], a.slot * stride + k, 0, -100, 0, 0, 0, 0);
      if (a.kind === 'butterfly' && this.butterflyModel) {
        this.pose(this.batches.butterflyWing, a.slot, 0, -100, 0, 0, 0, 0);
        this.pose(this.batches.butterflyWingLeft, a.slot, 0, -100, 0, 0, 0, 0);
      } else {
        for (let k = 0; k < 2; k++) this.pose(this.batches[`${a.kind}Wing`], a.slot * 2 + k, 0, -100, 0, 0, 0, 0);
      }
    } else {
      this.pose(this.batches[`${a.kind}Body`], a.slot, 0, -100, 0, 0, 0, 0);
      const stride = pawParts[a.kind].length;
      for (let k = 0; k < stride; k++)
        this.pose(this.batches[`${a.kind}Paw`], a.slot * stride + k, 0, -100, 0, 0, 0, 0);
    }
  }
  poseBird(a, now) {
    const state = a.birdState || 'forage',
      visibility = Math.max(0.06, 1 - (a.shelter || 0) * 0.94),
      landing = state === 'landing' ? clamp((a.birdStateTime || 0) / a.landingDuration, 0, 1) : 0;
    const flight =
      state === 'forage'
        ? 0
        : state === 'takeoff'
          ? clamp((a.birdStateTime || 0) / takeoff.spreadTime, 0, 1)
          : state === 'landing'
            ? clamp((1 - landing) * landingPose.foldRate, 0, 1)
            : 1;
    const y = terrainHeight(this.level, a.x, a.z) + (a.altitude || 0) + (a.hopHeight || 0),
      pitch =
        state === 'forage'
          ? (a.peck || 0) * peck.pitch
          : state === 'takeoff'
            ? takeoff.pitch * flight
            : state === 'landing'
              ? landingPose.pitch * flight
              : flightPose.pitch;
    const t = this.transform;
    t.position.set(a.x, y, a.z);
    t.rotation.set(0, a.heading || 0, 0);
    if (this.level.terrain?.enabled && flight === 0) {
      const normal = terrainNormal(this.level, a.x, a.z);
      const sine = Math.sin(a.heading || 0),
        cosine = Math.cos(a.heading || 0);
      const rightGrade = -(normal.x * cosine - normal.z * sine) / normal.y;
      const forwardGrade = -(normal.x * sine + normal.z * cosine) / normal.y;
      t.rotation.order = 'YXZ';
      t.rotation.x = -Math.atan(forwardGrade);
      t.rotation.z = Math.atan(rightGrade);
    }
    t.scale.setScalar(visibility);
    t.updateMatrix();
    this.birdFeetRoot.copy(t.matrix);
    // Local pitch follows heading; feet keep their support while the body pecks.
    t.position.set(0, 0, 0);
    t.rotation.set(pitch, 0, 0);
    t.scale.setScalar(1);
    t.updateMatrix();
    this.birdRoot.multiplyMatrices(this.birdFeetRoot, t.matrix);
    const parts = wildlifeParts.bird;
    for (let j = 0; j < parts.length; j++) {
      const p = parts[j];
      t.position.set(...p.at);
      t.rotation.set(p.tilt || 0, 0, 0);
      t.scale.set(...p.scale);
      t.updateMatrix();
      this.partMatrix.multiplyMatrices(
        p.part === 'foot' || p.part === 'leg' ? this.birdFeetRoot : this.birdRoot,
        t.matrix,
      );
      this.batches.birdBody.setMatrixAt(a.slot * parts.length + j, this.partMatrix);
    }
    for (let j = 0; j < 2; j++) {
      const side = j ? 1 : -1,
        flap = wingFlap.bias + Math.sin(now * wingFlap.frequency + a.phase) * wingFlap.amplitude;
      // Geometry begins at its shoulder. Mirrored, bounded hinge rotations lift
      // both tips together and fold them back along the body on dry ground.
      const [wingX, wingY, wingZ] = birdWing.pivot;
      t.position.set(side * wingX, wingY, wingZ);
      t.rotation.set(
        0,
        side * (1 - flight) * wingFlap.foldYaw,
        (j ? 0 : Math.PI) + side * ((1 - flight) * wingFlap.foldRoll + flight * flap),
      );
      t.scale.setScalar(1);
      t.updateMatrix();
      this.partMatrix.multiplyMatrices(this.birdRoot, t.matrix);
      this.batches.birdWing.setMatrixAt(a.slot * 2 + j, this.partMatrix);
    }
  }
  /** Refills one buffer each frame; stepWildlife only reads it. */
  collectThreats(dog, animals) {
    const threats = this.threats;
    threats.length = 0;
    if (dog) threats.push(dog);
    for (const animal of animals) if (animal) threats.push(animal);
    for (const helper of this.level.helpers || []) if (helper) threats.push(helper);
    return threats;
  }
  update(dt, { dog, animals = [], camera, paused = false } = {}) {
    if (!this.level) return;
    dt = paused ? 0 : clamp(Number(dt) || 0, 0, 0.1);
    this.time += dt;
    stepWeather(this.weather, dt);
    const now = this.time,
      threats = this.collectThreats(dog, animals);
    for (const a of this.wildlife) {
      stepWildlife(this.level, a, dt, threats, now, this.weather);
      if (!a.visible || a.hidden) {
        this.hideParts(a);
        continue;
      }
      if (a.kind === 'bird') {
        this.poseBird(a, now);
        continue;
      }
      const flying = a.kind === 'butterfly',
        squirrel = a.kind === 'squirrel',
        rabbit = a.kind === 'rabbit';
      const gaitPhase = (((a.gait || 0) % 1) + 1) % 1,
        airborne = gaitPhase < hop.airborneFraction,
        hopHeight =
          rabbit && a.moving && airborne
            ? Math.sin((gaitPhase / hop.airborneFraction) * Math.PI) * hop.height
            : squirrel && a.moving
              ? Math.abs(Math.sin(gaitPhase * Math.PI * 2)) * scurry.bounce
              : 0,
        visibility = Math.max(0.06, 1 - (a.shelter || 0) * 0.94),
        groundY = terrainHeight(this.level, a.x, a.z),
        y =
          (squirrel ? scurry.baseHeight : rabbit ? hop.baseHeight : flying ? flutter.baseHeight : 1) +
          groundY +
          (flying ? Math.sin(now * flutter.bobFrequency + a.phase) * flutter.bobAmplitude : hopHeight) +
          (a.alert ? 0.08 : 0);
      if (squirrel || rabbit) {
        const crouch = rabbit && !airborne ? hop.crouch : 1,
          hopPitch = rabbit && airborne ? hop.pitch * Math.sin((gaitPhase / hop.airborneFraction) * Math.PI) : 0;
        const bodyRoll = squirrel && a.moving ? Math.sin(gaitPhase * Math.PI * 2) * scurry.roll : 0;
        this.pose(
          this.batches[`${a.kind}Body`],
          a.slot,
          a.x,
          y,
          a.z,
          visibility,
          visibility * crouch,
          visibility,
          a.heading,
          bodyRoll,
          hopPitch,
        );
        const paws = pawParts[a.kind];
        for (let j = 0; j < paws.length; j++) {
          const p = paws[j],
            gait = a.moving
              ? rabbit && airborne
                ? Math.sin((gaitPhase / hop.airborneFraction) * Math.PI) * hop.pawLift
                : Math.sin(gaitPhase * Math.PI * 2 + walk.phase[j]) * walk.pawLift
              : 0,
            localX = p.at[0] * visibility,
            localZ = p.at[2] * visibility,
            x = a.x + Math.cos(a.heading) * localX + Math.sin(a.heading) * localZ,
            z = a.z - Math.sin(a.heading) * localX + Math.cos(a.heading) * localZ;
          this.pose(
            this.batches[`${a.kind}Paw`],
            a.slot * paws.length + j,
            x,
            y + p.at[1] * visibility + gait + terrainHeight(this.level, x, z) - groundY,
            z,
            p.scale[0] * visibility,
            p.scale[1] * visibility,
            p.scale[2] * visibility,
            a.heading,
          );
        }
      } else {
        const model = this.butterflyModel;
        const body = model?.body.scale;
        const wing = model?.wing.scale;
        const hinge = model?.hinge.position;
        this.pose(
          this.batches[`${a.kind}Body`],
          a.slot,
          a.x,
          y,
          a.z,
          (body?.x ?? butterfly.body.scale[0] * butterfly.scale) * visibility,
          (body?.y ?? butterfly.body.scale[1] * butterfly.scale) * visibility,
          (body?.z ?? butterfly.body.scale[2] * butterfly.scale) * visibility,
          a.heading,
        );
        let flap;
        if (model) {
          const elapsed = now + (a.phase * model.duration) / (2 * Math.PI);
          const rotation = model.flap.evaluate(((elapsed % model.duration) + model.duration) % model.duration);
          flap = 2 * Math.atan2(rotation[2], rotation[3]);
        } else {
          flap = flutter.flapBias + Math.sin(now * flutter.flapFrequency + a.phase) * flutter.flapAmplitude;
        }
        const wingLength = (wing?.x ?? butterfly.wing.scale[0] * butterfly.scale) * visibility;
        const wingOffset = (model?.wing.position.x ?? butterfly.wing.scale[0] * butterfly.scale) * visibility;
        const hingeX = (hinge?.x ?? butterfly.wing.pivot[0] * butterfly.scale) * visibility;
        const hingeY = y + (hinge?.y ?? butterfly.wing.pivot[1] * butterfly.scale) * visibility;
        const hingeZ = (hinge?.z ?? butterfly.wing.pivot[2] * butterfly.scale) * visibility;
        const reach = hingeX + Math.cos(flap) * wingOffset;
        const yawX = Math.cos(a.heading);
        const yawZ = -Math.sin(a.heading);
        for (let side = 0; side < 2; side++) {
          const sign = side === 0 ? -1 : 1;
          // Rotate each wing about its inner edge in body space, then apply flight heading.
          this.pose(
            model && side === 0 ? this.batches.butterflyWingLeft : this.batches.butterflyWing,
            model ? a.slot : a.slot * 2 + side,
            a.x + sign * yawX * reach - yawZ * hingeZ,
            hingeY + Math.sin(flap) * wingOffset,
            a.z + sign * yawZ * reach + yawX * hingeZ,
            wingLength,
            (wing?.y ?? butterfly.wing.scale[1] * butterfly.scale) * visibility,
            (wing?.z ?? butterfly.wing.scale[2] * butterfly.scale) * visibility,
            a.heading,
            sign * flap,
          );
        }
      }
    }
    for (const m of this.batchList) m.instanceMatrix.needsUpdate = true;
    this.rainView?.update(dt, { weather: this.weather, camera, paused });
  }
  dispose() {
    this.clear();
    this.scene.remove(this.root);
    this.level = null;
  }
}
