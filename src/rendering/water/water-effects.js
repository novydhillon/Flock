import asset from '../../assets/environment/water.json' with { type: 'json' };
import { TERRAIN } from '../../world/terrain.js';
import * as THREE from 'three';
import { meadowSurfaceHeight } from '../terrain-view.js';
import { canOccupy, terrainHeight, groundHeight, poolingSite, GROUND_SURFACE_OFFSET } from '../../world/world.js';
import { deliveryCountdownSeconds } from '../../simulation/delivery.js';
import { RiverDetails } from './river-details.js';
import { WaterVegetation } from './water-vegetation.js';
import { HorizontalPoolGeometry } from './pool-geometry.js';

const { flow, puddle: puddleAsset, splash, wetness } = asset;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// Sun's small baseline cloud/wind values preserve the accepted water color.
export function waterWeatherActivity(weather = {}) {
  return clamp(
    (clamp((weather.cloudCoverage ?? 0.22) - 0.22) / 0.63) * 0.3 +
      clamp(1 - (weather.daylight ?? 1)) * 0.2 +
      (weather.type === 'rain' ? clamp(weather.rainIntensity ?? weather.intensity ?? 0) : 0) * 0.35 +
      clamp(weather.severity ?? 0) * 0.4 +
      clamp((weather.windIntensity ?? 0.12) - 0.12) * 0.05,
  );
}
// Travel at 2m/s allows for herding below the cow/sheep maximum speeds, then
// includes the actual arrival countdown. This is a visual pacing estimate, not a timer.
export function puddleGrowthSeconds(level) {
  const journey = Math.max(0, ...(level.routes || []).map((r) => (Number.isFinite(r.length) ? r.length : 0)));
  return clamp(journey / 2 + deliveryCountdownSeconds(level), 45, 240);
}
function puddleRoll(seed, salt) {
  let n = ((seed || 0) ^ Math.imul(salt, 0x9e3779b9)) >>> 0;
  n = Math.imul(n ^ (n >>> 16), 0x21f0aaad);
  n = Math.imul(n ^ (n >>> 15), 0x735a2d97);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
}
const flat = (p) => (p?.position ? { x: p.position.x, z: p.position.z } : p);
const GRASS_WET = new THREE.Color(wetness.grassColor),
  PATH_WET = new THREE.Color(wetness.pathColor);
function segmentDistance(p, a, b) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
}
function safePuddleSite(level, p) {
  if (!canOccupy(level, p.x, p.z, 0.4)) return false;
  // Rolling puddles sit at the bare-ground waterline, below road overlays.
  // Reject the shoulder as well so covered geometry cannot trigger splashes.
  if (
    level.terrain?.enabled &&
    (level.roads || []).some((road) =>
      road.points.some((a, i) => i && segmentDistance(p, road.points[i - 1], a) < road.width / 2 + 0.7),
    )
  )
    return false;
  for (const river of level.rivers || []) {
    if (river.points.some((a, i) => i && segmentDistance(p, river.points[i - 1], a) < river.width / 2 + 0.8))
      return false;
    for (const b of river.bridges || []) {
      const dx = p.x - b.x,
        dz = p.z - b.z,
        along = dx * Math.sin(b.heading) + dz * Math.cos(b.heading),
        across = dx * Math.cos(b.heading) - dz * Math.sin(b.heading);
      if (Math.abs(along) < b.length / 2 + 0.45 && Math.abs(across) < b.width / 2 + 0.45) return false;
    }
  }
  return true;
}

function flowTexture() {
  const profile = flow.texture;
  const n = profile.size,
    data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4,
        u = x / (n - 1),
        v = y / (n - 1),
        tau = Math.PI * 2;
      // Integer periods tile without a flashing seam. Narrow pale crests leave
      // the river base visible between waves instead of tinting the entire ribbon.
      // Short, interleaved ripples bend and break across the current. All
      // frequencies are integer periods, including the moving gap modulation.
      const bend =
        profile.primaryBends[0] * Math.sin(u * tau * 2) + profile.primaryBends[1] * Math.sin((u * 3 + v * 2) * tau);
      const wave = Math.sin(tau * (v * profile.primaryPeriod + bend)),
        secondary = Math.sin(
          tau * (v * profile.secondaryPeriod - u * 3 + profile.secondaryBend * Math.sin((u + v) * tau * 2)),
        );
      const gaps = Math.pow(0.5 + 0.5 * Math.sin(tau * (u * 5 + v * 3)), 2);
      const fineGaps = 0.5 + 0.5 * Math.sin(tau * (u * 7 - v * 2));
      const crest = clamp(
        Math.pow(Math.max(0, wave), profile.crestPowers[0]) *
          (profile.gapRange[0] + profile.gapRange[1] * gaps) *
          profile.crestGains[0] +
          Math.pow(Math.max(0, secondary), profile.crestPowers[1]) * fineGaps * profile.crestGains[1],
      );
      const edge = Math.abs(u <= 0.5 ? u : u - 1),
        bank = 1 - clamp((edge - profile.bankStart) / profile.bankFade);
      data[i] = profile.color[0];
      data[i + 1] = profile.color[1];
      data[i + 2] = profile.color[2];
      data[i + 3] = Math.round(255 * crest * bank);
    }
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...profile.baseRepeat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

// Keep the rendered water's triangles and heights: sampling the analytic
// waterline on a different strip can put ripples below long sloping faces.
// Split long faces before assigning local UVs: a sweep triangle can have all
// three vertices on one bank, which would interpolate bank-faded alpha across
// the channel. New vertices retain the source plane, including bends and caps.
function flowGeometry(river, source) {
  const points = river.points.filter((p, i, all) => !i || Math.hypot(p.x - all[i - 1].x, p.z - all[i - 1].z) > 1e-6);
  if (points.length < 2) return source.clone();
  const sourcePositions = source.attributes.position,
    indices = source.index,
    vertices = [];
  // Grid cuts bound UV spans without recursively multiplying the ribbon's
  // very thin sweep triangles. Every new vertex stays on its source face.
  const slice = (polygons, axis) => {
    const result = [],
      cell = flow.uvLength / 2;
    for (const polygon of polygons) {
      const minimum = Math.min(...polygon.map((p) => p[axis])),
        maximum = Math.max(...polygon.map((p) => p[axis]));
      let active = polygon;
      for (let line = (Math.floor(minimum / cell) + 1) * cell; line < maximum; line += cell) {
        const low = [],
          high = [];
        for (let i = 0; i < active.length; i++) {
          const a = active[i],
            b = active[(i + 1) % active.length];
          if (a[axis] <= line) low.push(a);
          if (a[axis] >= line) high.push(a);
          if ((a[axis] < line && b[axis] > line) || (a[axis] > line && b[axis] < line)) {
            const hit = a.clone().lerp(b, (line - a[axis]) / (b[axis] - a[axis]));
            low.push(hit);
            high.push(hit);
          }
        }
        if (low.length >= 3) result.push(low);
        active = high;
      }
      if (active.length >= 3) result.push(active);
    }
    return result;
  };
  for (let i = 0; i < (indices?.count ?? sourcePositions.count); i += 3) {
    const triangle = [];
    for (let j = 0; j < 3; j++)
      triangle.push(new THREE.Vector3().fromBufferAttribute(sourcePositions, indices ? indices.getX(i + j) : i + j));
    for (const polygon of slice(slice([triangle], 'x'), 'z'))
      for (let j = 1; j < polygon.length - 1; j++)
        for (const p of [polygon[0], polygon[j], polygon[j + 1]]) vertices.push(p.x, p.y, p.z);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  const positions = geometry.attributes.position,
    uvs = [],
    width = river.width || flow.fallbackWidth;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      z = positions.getZ(i);
    let nearest = Infinity,
      along = 0,
      u = 0,
      v = 0;
    for (let j = 1; j < points.length; j++) {
      const a = points[j - 1],
        b = points[j],
        dx = b.x - a.x,
        dz = b.z - a.z,
        length = Math.hypot(dx, dz),
        t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (length * length)),
        ox = x - a.x - t * dx,
        oz = z - a.z - t * dz,
        distance = ox * ox + oz * oz;
      if (distance < nearest) {
        nearest = distance;
        u = (-dz * ox + dx * oz) / (length * width);
        v = (along + t * length) / flow.uvLength;
      }
      along += length;
    }
    uvs.push(u, v);
  }
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geometry;
}

/** Bounded weather-driven river, wet-ground, puddle and splash scenery. */
export class WaterEffects {
  constructor(scene, { maxSplashes = 12, maxPuddles = 8 } = {}) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'Water and wetness effects';
    scene.add(this.root);
    this.maxSplashes = Math.max(0, maxSplashes | 0);
    this.maxPuddles = Math.max(0, maxPuddles | 0);
    this.elapsed = 0;
    this.wetness = 0;
    this.level = null;
    this.flowMap = flowTexture();
    this.flowMaterial = new THREE.MeshBasicMaterial({
      ...flow.material,
      map: this.flowMap,
      side: THREE.DoubleSide,
    });
    this.splashGeometry = new THREE.TorusGeometry(...splash.geometry);
    this.waterVegetation = [];
    this.riverDetails = [];
    this.waterActivity = 0;
    this.splashes = [];
    this.puddles = [];
    this.materialSnapshots = [];
    this.riverSnapshots = [];
    this.lastMoverPositions = new Map();
    this.lastSplashAt = new Map();
  }
  setLevel(
    level,
    { grassMaterials = [], pathMaterials = [], waterMaterial = null, terrain = null, rivers = [], weather = null } = {},
  ) {
    this.restoreMaterials();
    this.clearEffects();
    this.level = level;
    this.terrain = terrain;
    this.rivers = rivers;
    this.wetness = 0;
    this.elapsed = 0;
    this.puddleGrowthDuration = puddleGrowthSeconds(level);
    this.rainElapsed = 0;
    this.waterActivity = waterWeatherActivity(weather || {});
    this.lastMoverPositions.clear();
    this.lastSplashAt.clear();
    for (const [kind, materials] of [
      ['grass', grassMaterials],
      ['path', pathMaterials],
    ])
      for (const material of Array.isArray(materials) ? materials : [materials])
        if (material?.color) {
          this.materialSnapshots.push({ material, kind, color: material.color.clone(), roughness: material.roughness });
        }
    this.waterSnapshot = waterMaterial
      ? { material: waterMaterial, color: waterMaterial.color?.clone(), roughness: waterMaterial.roughness }
      : null;
    for (let riverIndex = 0; riverIndex < rivers.length; riverIndex++) {
      const river = rivers[riverIndex];
      if (!river?.mesh) continue;
      const mesh = river.mesh;
      const vegetation = new WaterVegetation(
        this.root,
        river,
        (level.seed ?? level.index ?? 0) ^ Math.imul(riverIndex + 1, 7919),
      );
      this.waterVegetation.push(vegetation);
      this.riverDetails.push(
        new RiverDetails(
          this.root,
          river,
          (level.seed ?? level.index ?? 0) ^ Math.imul(riverIndex + 1, 7919),
          vegetation.sites,
        ),
      );
      // The lightweight overlay has its own material and texture; it never replaces or disposes the game's source material.
      // Real rivers use local arc-length V; legacy point-free fixtures retain
      // source world UVs and advance their matching heading components.
      const map = this.flowMap.clone();
      map.repeat.set(...flow.texture.overlayRepeat);
      const material = this.flowMaterial.clone();
      material.map = map;
      material.userData.ownedFlowMap = map;
      const points = river.points,
        geometry = points?.length > 1 ? flowGeometry(river, mesh.geometry) : mesh.geometry.clone();
      const overlay = new THREE.Mesh(geometry, material);
      overlay.name = 'River flow';
      overlay.position.copy(mesh.position);
      overlay.position.y += flow.verticalOffset;
      overlay.rotation.copy(mesh.rotation);
      overlay.scale.copy(mesh.scale);
      overlay.frustumCulled = mesh.frustumCulled;
      overlay.userData.flow = {
        heading: river.heading || 0,
        speed: river.flowSpeed ?? flow.speed,
        localUV: Boolean(points?.length > 1),
      };
      this.root.add(overlay);
    }
    for (let i = 0; i < this.maxSplashes; i++) {
      const material = new THREE.MeshBasicMaterial(splash.material);
      const mesh = new THREE.Mesh(this.splashGeometry, material);
      mesh.visible = false;
      mesh.rotation.x = -Math.PI / 2;
      this.root.add(mesh);
      this.splashes.push({ mesh, material, age: 1 });
    }
    const puddleGeometry = new THREE.CircleGeometry(...puddleAsset.geometry);
    this.puddleResources = { geometry: puddleGeometry };
    const seed = level.seed ?? level.index ?? 0,
      initialCount = puddleRoll(seed, 71) < 0.5 ? 0 : 1 + Math.floor(puddleRoll(seed, 72) * 3);
    for (const site of this.findPuddleSites()) {
      const pool = level.terrain?.enabled
        ? new HorizontalPoolGeometry({ ...site, groundHeight: (x, z) => meadowSurfaceHeight(level, x, z) })
        : null;
      if (pool) {
        pool.setGrowth(1);
        if (!pool.drawRange.count) {
          pool.dispose();
          continue;
        }
      }
      const material = new THREE.MeshBasicMaterial({
        ...puddleAsset.material,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(pool || puddleGeometry, material);
      if (!pool) mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      mesh.position.set(
        site.x,
        site.height ?? terrainHeight(level, site.x, site.z) + puddleAsset.verticalOffset,
        site.z,
      );
      this.root.add(mesh);
      const puddle = {
        mesh,
        material,
        pool,
        depth: 0,
        site,
        initialDepth: this.puddles.length < initialCount ? 0.1 + puddleRoll(seed, 80 + this.puddles.length) * 0.1 : 0,
      };
      this.puddles.push(puddle);
      this.applyPuddleAppearance(puddle);
    }
    if (weather) {
      this.wetness =
        weather.kind === 'storm' ? 0.6 : weather.kind === 'heavy-rain' ? 0.35 : weather.type === 'rain' ? 0.03 : 0;
      for (const p of this.puddles) {
        p.depth = weather.type === 'rain' ? p.initialDepth : 0;
        this.applyPuddleAppearance(p);
      }
      this.applySurfaceWeather(weather);
    }
  }
  findPuddleSites() {
    const level = this.level,
      b = level.bounds,
      sites = [],
      w = b.maxX - b.minX,
      d = b.maxZ - b.minZ,
      seed = level.seed ?? level.index ?? 0;
    const add = (p, radius) => {
      const { x, z } = p;
      const pooling = poolingSite(level, x, z, radius);
      if (!pooling.eligible) return false;
      // Overlapping safety probes cover the whole final footprint, including
      // interior obstacles, before any growing mesh becomes visible.
      const footprint = Array.from({ length: 48 }, (_, j) => {
        const ring = 1 + Math.floor(j / 16),
          angle = ((j % 16) * Math.PI) / 8;
        return {
          x: x + (Math.cos(angle) * radius * ring) / 3,
          z: z + (Math.sin(angle) * radius * puddleAsset.flattening * ring) / 3,
        };
      });
      if (
        !safePuddleSite(level, p) ||
        footprint.some((edge) => !safePuddleSite(level, edge)) ||
        sites.some((s) => Math.hypot(s.x - x, s.z - z) < s.radius + radius + 0.3)
      )
        return false;
      // Eligibility remains physical. Set the shallow horizontal water plane
      // from the actual receiving mesh inside the pool ellipse, rather than a
      // smooth-field minimum that can sit beneath its two-metre triangles.
      let minimum = meadowSurfaceHeight(level, x, z);
      if (level.terrain?.enabled)
        for (let ring = 1; ring <= 8; ring++)
          for (let sector = 0; sector < 32; sector++) {
            const angle = (sector * Math.PI) / 16,
              distance = (radius * ring) / 8;
            minimum = Math.min(
              minimum,
              meadowSurfaceHeight(level, x + Math.cos(angle) * distance, z + Math.sin(angle) * distance * 0.62),
            );
          }
      sites.push({ ...p, radius, ...(level.terrain?.enabled ? { height: minimum + 0.008 } : {}) });
      return true;
    };
    const routes = (level.routes || []).filter((r) => r.points?.length > 1);
    // Allocate sites along the journey before filling unused space. A uniform
    // field distribution becomes invisible on large maps, especially in portrait.
    // Flat levels keep a first slot near spawn. Rolling spawns can be on hills;
    // the same eligibility rule applies there, with lowland fallback sites.
    for (let slot = 0; slot < this.maxPuddles && routes.length; slot++) {
      const route = routes[slot % routes.length],
        points = route.points;
      const lengths = points.slice(1).map((p, i) => Math.hypot(p.x - points[i].x, p.z - points[i].z)),
        total = lengths.reduce((a, v) => a + v, 0);
      const radius = 1.35 + puddleRoll(seed, 150 + slot) * 0.69,
        progress = slot / Math.max(1, this.maxPuddles - 1);
      for (let attempt = 0; attempt < (level.terrain?.enabled ? 196 : 35); attempt++) {
        let remaining =
            clamp(progress + (attempt < 7 ? 0 : (Math.ceil((attempt - 6) / 7) % 2 ? 1 : -1) * 0.035)) * total,
          index = 0;
        while (index < lengths.length - 1 && remaining > lengths[index]) remaining -= lengths[index++];
        const a = points[index],
          next = points[index + 1],
          length = lengths[index] || 1,
          t = clamp(remaining / length);
        const lateral =
          (level.terrain?.enabled ? [0, 5.5, -5.5, 6.5, -6.5, 8, -8] : [0, 2.5, -2.5, 4, -4, 6, -6])[attempt % 7] *
          (puddleRoll(seed, 200 + slot) < 0.5 ? -1 : 1);
        const p = {
          x: a.x + (next.x - a.x) * t - ((next.z - a.z) / length) * lateral,
          z: a.z + (next.z - a.z) * t + ((next.x - a.x) / length) * lateral,
        };
        if (add(p, radius)) break;
      }
    }
    // Stronger relief narrows the flat lowlands. A dense deterministic verge
    // pass fills the remaining journey slots before spending them off camera.
    if (level.terrain?.enabled)
      for (const route of routes)
        for (let segment = 1; segment < route.points.length && sites.length < this.maxPuddles; segment++) {
          const a = route.points[segment - 1],
            b = route.points[segment],
            dx = b.x - a.x,
            dz = b.z - a.z,
            length = Math.hypot(dx, dz);
          if (!length) continue;
          for (let along = 0; along < length && sites.length < this.maxPuddles; along += 1.5)
            for (const lateral of TERRAIN.poolSearchOffsets) {
              if (sites.length >= this.maxPuddles) break;
              add(
                {
                  x: a.x + (dx * along) / length - (dz * lateral) / length,
                  z: a.z + (dz * along) / length + (dx * lateral) / length,
                },
                1.35,
              );
            }
        }
    for (let i = 1; i < Math.max(100, this.maxPuddles * 80) && sites.length < this.maxPuddles; i++) {
      const x = b.minX + 2 + ((i * 0.61803398875) % 1) * Math.max(1, w - 4),
        z = b.minZ + 2 + ((i * 0.75487766625) % 1) * Math.max(1, d - 4);
      add({ x, z }, 1.35 + ((i * 37) % 70) / 100);
    }
    return sites;
  }
  applyPuddleAppearance(p) {
    // Area and opacity grow together; geometry never exceeds the validated footprint.
    const size = Math.sqrt(p.depth);
    if (p.pool) p.pool.setGrowth(p.depth);
    else p.mesh.scale.set(p.site.radius * size, p.site.radius * puddleAsset.flattening * size, 1);
    p.mesh.visible = p.depth > puddleAsset.visibilityDepth && (!p.pool || p.pool.drawRange.count > 0);
    p.material.opacity = p.mesh.visible ? puddleAsset.opacity[0] + p.depth * puddleAsset.opacity[1] : 0;
  }
  restoreMaterials() {
    for (const s of this.materialSnapshots) {
      s.material.color.copy(s.color);
      if (s.roughness !== undefined) s.material.roughness = s.roughness;
      s.color.dispose?.();
    }
    this.materialSnapshots = [];
    if (this.waterSnapshot) {
      const s = this.waterSnapshot;
      if (s.color && s.material.color) s.material.color.copy(s.color);
      if (s.roughness !== undefined) s.material.roughness = s.roughness;
      s.color?.dispose?.();
      this.waterSnapshot = null;
    }
  }
  clearEffects() {
    for (const vegetation of this.waterVegetation) vegetation.dispose();
    this.waterVegetation = [];
    for (const detail of this.riverDetails) detail.dispose();
    this.riverDetails = [];
    for (const e of this.splashes) {
      this.root.remove(e.mesh);
      e.material.dispose();
    }
    for (const e of this.puddles) {
      this.root.remove(e.mesh);
      e.material.dispose();
      e.pool?.dispose();
    }
    this.splashes = [];
    this.puddles = [];
    if (this.puddleResources) {
      this.puddleResources.geometry.dispose();
      this.puddleResources = null;
    }
    for (const child of [...this.root.children])
      if (child.name === 'River flow') {
        this.root.remove(child);
        child.material.userData.ownedFlowMap?.dispose();
        child.material.dispose();
        child.geometry.dispose();
      }
  }
  applySurfaceWeather(weather = {}) {
    const rain = weather.type === 'rain' ? clamp(weather.rainIntensity ?? weather.intensity ?? 0) : 0;
    for (const s of this.materialSnapshots) {
      const amount = this.wetness * (s.kind === 'grass' ? wetness.grassBlend : wetness.pathBlend);
      s.material.color.copy(s.color).lerp(s.kind === 'grass' ? GRASS_WET : PATH_WET, amount);
      if (s.roughness !== undefined)
        s.material.roughness = Math.max(
          wetness.surfaceMinRoughness,
          s.roughness - this.wetness * wetness.surfaceRoughnessReduction,
        );
    }
    if (this.waterSnapshot) {
      const s = this.waterSnapshot;
      if (s.material.color && s.color)
        s.material.color.copy(s.color).multiplyScalar(1 - this.waterActivity * wetness.waterTintReduction);
      if (s.roughness !== undefined)
        s.material.roughness = clamp(
          s.roughness - this.waterActivity * wetness.waterRoughnessReduction,
          wetness.waterMinRoughness,
          1,
        );
    }
  }
  update(dt, { weather = {}, movers = [], paused = false } = {}) {
    if (!this.level || paused || !(dt > 0)) return;
    dt = Math.min(dt, 0.1);
    this.elapsed += dt;
    this.waterActivity += (waterWeatherActivity(weather) - this.waterActivity) * (1 - Math.exp(-dt * 2));
    // Snap only the invisible tail so returning sun restores the exact baseline.
    if (this.waterActivity < 1e-7) this.waterActivity = 0;
    // Each wake advances with its own river's current, including the weather multiplier.
    const flowMultiplier = flow.sunMultiplier + this.waterActivity * flow.weatherMultiplier;
    for (let i = 0; i < this.riverDetails.length; i++) {
      const river = this.rivers[i];
      this.riverDetails[i].update(dt, this.waterActivity, (river.flowSpeed ?? flow.speed) * flowMultiplier);
    }
    const rain = weather.type === 'rain' ? clamp(weather.rainIntensity ?? weather.intensity ?? 0) : 0;
    this.wetness = clamp(this.wetness + rain * dt * 0.012 - dt * (weather.type === 'sun' ? 0.004 : 0.0012));
    this.applySurfaceWeather(weather);
    for (const overlay of this.root.children)
      if (overlay.userData.flow) {
        const f = overlay.userData.flow,
          map = overlay.material.map,
          speed = dt * f.speed * flowMultiplier;
        map.offset.x = (map.offset.x + (f.localUV ? 0 : Math.sin(f.heading)) * speed) % 1;
        map.offset.y = (map.offset.y + (f.localUV ? 1 : Math.cos(f.heading)) * speed) % 1;
        overlay.material.opacity =
          flow.opacity[0] + this.waterActivity * flow.opacity[1] + (weather.lightningFlash || 0) * flow.opacity[2];
      }
    // Any fixed rainy tier reaches full size within the expected level duration.
    // Intensity changes atmosphere density; it must not hide light-rain accumulation.
    if (rain > 0) this.rainElapsed += dt;
    for (const p of this.puddles) {
      p.depth =
        rain > 0
          ? clamp(p.initialDepth + ((1 - p.initialDepth) * this.rainElapsed) / this.puddleGrowthDuration)
          : clamp(p.depth - dt * (weather.type === 'sun' ? 0.006 : 0.0008));
      this.applyPuddleAppearance(p);
    }
    for (const mover of movers) {
      const pos = flat(mover);
      if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.z)) continue;
      const id = mover.id ?? mover.kind ?? 'mover',
        prev =
          flat(mover.previousPosition) ||
          (Number.isFinite(mover.previousX)
            ? { x: mover.previousX, z: mover.previousZ }
            : this.lastMoverPositions.get(id));
      const moved = prev && Math.hypot(pos.x - prev.x, pos.z - prev.z) > 0.008;
      const puddle = this.puddles.find(
        (p) =>
          p.mesh.visible &&
          (pos.x - p.site.x) ** 2 / p.site.radius ** 2 +
            (pos.z - p.site.z) ** 2 / (p.site.radius * puddleAsset.flattening) ** 2 <
            p.depth &&
          (!p.pool || p.pool.contains(pos.x - p.site.x, pos.z - p.site.z)),
      );
      if (
        moved &&
        puddle &&
        safePuddleSite(this.level, pos) &&
        this.elapsed - (this.lastSplashAt.get(id) || -10) > 0.22
      ) {
        this.spawnSplash(pos, puddle.pool ? puddle.site.height : undefined);
        this.lastSplashAt.set(id, this.elapsed);
      }
      this.lastMoverPositions.set(id, { x: pos.x, z: pos.z });
    }
    for (const s of this.splashes) {
      if (s.age >= 1) continue;
      s.age = Math.min(1, s.age + dt * splash.fadeRate);
      s.mesh.scale.setScalar(splash.baseScale + s.age * splash.scaleGain);
      s.mesh.position.y =
        (s.waterHeight ?? terrainHeight(this.level, s.mesh.position.x, s.mesh.position.z)) +
        splash.yOffset +
        s.age * splash.yTravel;
      s.material.opacity = splash.material.opacity * (1 - s.age);
      if (s.age >= 1) s.mesh.visible = false;
    }
  }
  spawnSplash(pos, waterHeight) {
    const s = this.splashes.find((v) => v.age >= 1);
    if (!s) return;
    s.age = 0;
    s.waterHeight = waterHeight;
    s.mesh.position.set(pos.x, (waterHeight ?? terrainHeight(this.level, pos.x, pos.z)) + splash.spawnYOffset, pos.z);
    s.mesh.scale.setScalar(splash.spawnScale);
    s.mesh.visible = true;
  }
  dispose() {
    this.restoreMaterials();
    this.clearEffects();
    this.root.removeFromParent();
    this.flowMap.dispose();
    this.flowMaterial.dispose();
    this.splashGeometry.dispose();
    this.level = null;
    this.scene = null;
  }
}
