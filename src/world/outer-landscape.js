import { TREE_FOOTPRINT, ROCK_FOOTPRINT, solidObjectsOverlap } from './solid-footprints.js';
import settings from '../config/presentation.json' with { type: 'json' };
import { CONFIG_CONTRACTS } from '../config/contracts.js';
import { resolveConfig } from '../config/resolve.js';
import { groundHeight, TERRAIN } from './terrain.js';

const config = resolveConfig(settings, 'presentation', CONFIG_CONTRACTS.presentation);
export const OUTER = config.outerLandscape;

export const smooth = (v) => {
  const t = Math.max(0, Math.min(1, v));
  return t * t * (3 - 2 * t);
};

const quintic = (t) => t * t * t * (t * (t * 6 - 15) + 10);

const cameraSlope = config.camera.positionY / (config.camera.positionOffsetZ - config.camera.lookOffsetZ);

function hash2D(ix, iz, seed) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth C2 value noise in [0, 1] with no allocations. */
function noise2D(x, z, seed) {
  const ix = Math.floor(x),
    iz = Math.floor(z);
  const fx = quintic(x - ix),
    fz = quintic(z - iz);
  const a = hash2D(ix, iz, seed);
  const b = hash2D(ix + 1, iz, seed);
  const c = hash2D(ix, iz + 1, seed);
  const d = hash2D(ix + 1, iz + 1, seed);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

/** Softened ridged noise in [0, 1] with rounded crests so slopes never fold. */
function softRidge(n) {
  const d = 2 * n - 1;
  return 1 - Math.sqrt(d * d + 0.04) / Math.sqrt(1.04);
}

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function segmentDistance(x, z, a, b) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a.x - t * dx, z - a.z - t * dz);
}

// Widest reach of a tree's crown from its trunk, at scale 1. Trees stand at least this far (scaled) from the fence, or
// a side crown would hang over the field and hide animals.
export const TREE_CROWN_RADIUS = 1.6;

const cache = new WeakMap();

function mixSeed(seed) {
  let s = seed >>> 0;
  s ^= s >>> 16;
  s = Math.imul(s, 0x85ebca6b);
  s ^= s >>> 13;
  s = Math.imul(s, 0xc2b2ae35);
  return (s ^ (s >>> 16)) >>> 0;
}

/** How far a cliff's line swings back (or, below zero, forward) at `along`: its bays and corners. */
export const cliffWobble = (cliff, along) =>
  Math.sin(along * 0.27 + cliff.phase) * 1.85 + Math.sin(along * 0.62 + cliff.phase * 1.9) * 0.8;

function buildSections(level, routeDistance) {
  const random = makeRng(mixSeed((level.seed ^ 0x62617265) >>> 0));
  // 15% per-level roll: all other levels remain strictly green outside the field.
  const enabled = random() < OUTER.bareLevelChance;
  const b = level.bounds;
  const sectionWidth = 28;
  const sections = [];
  const bareSections = [];

  const addSide = (side, start, end) => {
    const span = end - start;
    if (span <= 4) return;
    const count = Math.max(1, Math.round(span / sectionWidth));
    const step = span / count;
    for (let i = 0; i < count; i++) {
      const segStart = start + i * step;
      const segEnd = segStart + step;
      const bare = enabled && random() < OUTER.bareSectionChance;
      const id = `${side}-${i}`;
      if (!bare) {
        sections.push({ id, side, bare: false, material: 'grass' });
        continue;
      }
      const material = random() < 0.5 ? 'dirt' : 'rock';
      // Sized so foot, vertical face and green hill above the lip all fit on 956x440 screens
      // while keeping cliff blocks and rubble clear of the fence line.
      const height = 4.0 + random() * 2.6;
      const halfLength = 4.5 + random() * 5.5;
      const nearest = 4.2 + random() * 1.8;
      // Steepness 74–84 degrees at mid-face: peak smoothstep slope = 1.5 * height / run.
      const run = height / (2.7 + random() * 2.4);
      const alongPos = segStart + (0.28 + random() * 0.44) * step;
      const phase = random() * Math.PI * 2;

      // A turned cliff brings one of its ends closer to the fence, by its half length times the turn. Stand it far
      // enough back that the bays of its foot and the loose blocks still clear the fence there.
      const setbackFor = (turn) => Math.max(nearest, OUTER.cliffFenceClearance + halfLength * Math.abs(turn));
      let cx, cz, nx, nz, setback;
      if (side === 'N') {
        const yaw = (random() - 0.5) * 0.45;
        nx = Math.sin(yaw);
        nz = Math.cos(yaw);
        setback = setbackFor(nx);
        cx = alongPos;
        cz = b.minZ - setback;
      } else if (side === 'W') {
        // Turn east/west cliffs strongly south-east/south-west so the camera sees the face clearly.
        const angle = 0.65 + random() * 0.4;
        nx = Math.cos(angle);
        nz = Math.sin(angle);
        setback = setbackFor(nz);
        cx = b.minX - setback;
        cz = alongPos;
      } else {
        const angle = 0.65 + random() * 0.4;
        nx = -Math.cos(angle);
        nz = Math.sin(angle);
        setback = setbackFor(nz);
        cx = b.maxX + setback;
        cz = alongPos;
      }

      const tx = -nz,
        tz = nx;
      // A river or road keeps its valley: no cliff where one passes the middle or any other part of its line.
      const blocked = [-1, -0.5, 0, 0.5, 1].some(
        (part) => routeDistance(cx + tx * halfLength * part, cz + tz * halfLength * part) < (part ? 0 : 3),
      );
      if (blocked) {
        sections.push({ id, side, bare: false, material: 'grass' });
        continue;
      }

      const backReach = run + (material === 'dirt' ? 42 : 18);
      const pad = halfLength + backReach + 8;
      const entry = {
        id,
        side,
        bare: true,
        material,
        cx,
        cz,
        nx,
        nz,
        tx,
        tz,
        height,
        halfLength,
        setback,
        run,
        phase,
        minX: cx - pad,
        maxX: cx + pad,
        minZ: cz - pad,
        maxZ: cz + pad,
      };
      sections.push(entry);
      bareSections.push(entry);
    }
  };

  addSide('N', b.minX - 8, b.maxX + 8);
  addSide('W', b.minZ + 6, b.maxZ - 6);
  addSide('E', b.minZ + 6, b.maxZ - 6);
  return { enabled, sections, bareSections };
}

function descriptor(level) {
  let result = cache.get(level);
  if (result) return result;
  const routes = [...level.roads, ...level.rivers].map((route) => ({
    radius: route.width / 2 + OUTER.corridorShoulder,
    segments: route.points.slice(1).map((b, i) => ({ a: route.points[i], b })),
  }));
  const bins = new Map(),
    cell = 16;
  for (const route of routes)
    for (const { a, b } of route.segments) {
      const pad = route.radius + OUTER.corridorBlend;
      for (
        let iz = Math.floor((Math.min(a.z, b.z) - pad) / cell);
        iz <= Math.floor((Math.max(a.z, b.z) + pad) / cell);
        iz++
      )
        for (
          let ix = Math.floor((Math.min(a.x, b.x) - pad) / cell);
          ix <= Math.floor((Math.max(a.x, b.x) + pad) / cell);
          ix++
        ) {
          const key = ix + ',' + iz;
          if (!bins.has(key)) bins.set(key, []);
          bins.get(key).push({ a, b, radius: route.radius });
        }
    }
  const routeDistance = (x, z) => {
    let clearance = Infinity;
    for (const { a, b, radius } of bins.get(Math.floor(x / 16) + ',' + Math.floor(z / 16)) || [])
      clearance = Math.min(clearance, segmentDistance(x, z, a, b) - radius);
    return clearance;
  };
  const s = (level.seed ^ 0x6f757465) >>> 0;
  const hillSections = buildSections(level, routeDistance);
  result = { bins, seed: s, routeDistance, hillSections };
  cache.set(level, result);
  return result;
}

export function outerCorridorDistance(level, x, z) {
  return descriptor(level).routeDistance(x, z);
}

/** Countable, deterministic exterior hill-section partition for a level. */
export function outerHillSections(level) {
  if (!level) return { enabled: false, sections: [], bareSections: [] };
  return descriptor(level).hillSections;
}

/** Where an earth face starts and ends at `along`, as shares of the cliff's run from foot (0) to top (1). The two lines
 * close in on each other towards both ends, so the bare earth tapers off into the grass.
 */
export function earthBand(c, along) {
  const taper = smooth((Math.abs(along) / c.halfLength - 0.4) / 0.42) * 0.5;
  return { foot: 0.08 + taper, lip: 0.92 - taper };
}

/** Rock cliffs hold a sharp full-height foot (0) and lip (1) across most of their span, then tuck
 * smoothly into the flanking grass at the extreme outer ends instead of terminating as a blunt rectangle.
 */
function rockBand(c, along) {
  const taper = smooth((Math.abs(along) / c.halfLength - 0.72) / 0.28) * 0.5;
  return { foot: taper, lip: 1 - taper };
}

/** Longest side of a ground square on an earth cliff in metres, before its corners move onto the cliff's lines. */
const CLIFF_SQUARE = 0.35;

/** Points spread over every earth face and the ground right beside it: the ground cells that hold one need the finest
 * squares, `side` metres being the longest side of a cell. Returns how many pieces per side that takes.
 */
export const cliffFacePieces = (side) => 2 ** Math.ceil(Math.log2(side / CLIFF_SQUARE));
export function earthFacePoints(level) {
  const points = [];
  for (const c of descriptor(level).hillSections.bareSections) {
    if (c.material !== 'dirt') continue;
    for (let along = -c.halfLength; along <= c.halfLength; along += 0.3) {
      const { foot, lip } = earthBand(c, along);
      if (lip <= foot) continue;
      const beside = 2 * CLIFF_SQUARE;
      for (let across = beside - foot * c.run; across >= -lip * c.run - beside; across -= 0.3) {
        const out = across - cliffWobble(c, along);
        points.push([c.cx + c.tx * along + c.nx * out, c.cz + c.tz * along + c.nz * out]);
      }
    }
  }
  return points;
}

/** Points along the foot and sharp lip of rock cliffs so edge cells align cleanly without saw-tooth green triangles. */
export function rockEdgePoints(level) {
  const points = [];
  for (const c of descriptor(level).hillSections.bareSections) {
    if (c.material !== 'rock') continue;
    for (let along = -c.halfLength; along <= c.halfLength; along += 0.4) {
      const { foot, lip } = rockBand(c, along);
      if (lip <= foot) continue;
      const wobble = cliffWobble(c, along);
      for (const share of [foot, lip]) {
        const out = -share * c.run - wobble;
        points.push([c.cx + c.tx * along + c.nx * out, c.cz + c.tz * along + c.nz * out]);
      }
    }
  }
  return points;
}

/** Where a ground vertex (x, z) on or right beside an earth face belongs: on the nearest of a few lines that run parallel
 * to the cliff, the first along its foot and the last along its lip (`edge`). Without this the square grid cuts across
 * the cliff and both edges come out jagged. Null for a vertex that keeps its place.
 */
export function alignToCliff(level, x, z) {
  for (const c of descriptor(level).hillSections.bareSections) {
    if (x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) continue;
    const rx = x - c.cx,
      rz = z - c.cz,
      along = rx * c.tx + rz * c.tz;
    if (Math.abs(along) >= c.halfLength) continue;
    const { foot, lip } = c.material === 'rock' ? rockBand(c, along) : earthBand(c, along);
    if (lip - foot < 0.05) continue;
    // The same number of lines along the whole cliff: where one started or ended, triangles would fold over.
    const gaps = Math.max(1, Math.floor((0.84 * c.run) / (1.2 * CLIFF_SQUARE)));
    // The edge lines come first: of each side of a square that crosses one, the nearer end goes onto it. That is any
    // vertex within half of what one side can cover. The rest of the face follows its nearest inner line.
    const squareSize = c.material === 'rock' ? 0.56 : CLIFF_SQUARE;
    const isNear = (share) => {
      const { by, gx, gz } = lineOffset(c, share, x, z);
      return Math.abs(by) <= (squareSize * Math.max(Math.abs(gx), Math.abs(gz))) / 2;
    };
    const up = -(rx * c.nx + rz * c.nz + cliffWobble(c, along)) / c.run;
    const share = (up - foot) / (lip - foot);
    let line = share < 0.5 ? 0 : 1;
    const edge = isNear(line);
    if (!edge) {
      if (c.material === 'rock') continue;
      if (share < 0 || share > 1 || gaps < 2) continue;
      line = Math.max(1, Math.min(gaps - 1, Math.round(share * gaps))) / gaps;
    }
    // Straight towards the line, by the shortest way, or the vertex would slide sideways where the line bends. The line
    // is curved, so close in on it.
    const place = { x, z, edge };
    for (let step = 0; step < 4; step++) {
      const { by, gx, gz } = lineOffset(c, line, place.x, place.z);
      const size = gx * gx + gz * gz;
      place.x -= (gx * by) / size;
      place.z -= (gz * by) / size;
    }
    return place;
  }
  return null;
}

/** How far (x, z) lies in front of one of an earth face's lines (`share` 0 is its foot, 1 its lip), and the direction
 * (gx, gz) in which that grows.
 */
function lineOffset(c, share, x, z) {
  const rx = x - c.cx,
    rz = z - c.cz,
    along = rx * c.tx + rz * c.tz;
  const bend = (at) => {
    const { foot, lip } = c.material === 'rock' ? rockBand(c, at) : earthBand(c, at);
    return cliffWobble(c, at) + (foot + (lip - foot) * share) * c.run;
  };
  const turn = (bend(along + 0.05) - bend(along - 0.05)) / 0.1;
  return { by: rx * c.nx + rz * c.nz + bend(along), gx: c.nx + turn * c.tx, gz: c.nz + turn * c.tz };
}

/** Dirt rolls onto its grassy top with a broad zero-slope brow. Stone ends abruptly at its lip. */
export function cliffRise(material, up) {
  if (material !== 'dirt') return Math.max(0, Math.min(1, up));
  return smooth(up);
}

function evalCliff(c, x, z) {
  if (x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) return null;
  const rx = x - c.cx,
    rz = z - c.cz;
  const along = rx * c.tx + rz * c.tz;
  const absAlong = Math.abs(along);
  const across = rx * c.nx + rz * c.nz + cliffWobble(c, along);
  if (across >= 6.5) return null;
  const isDirt = c.material === 'dirt';
  // Widen a dirt headland behind its lip into a broad flat/rounded hill without pushing a steep wall
  // out in front of the cliff ends toward the fence. Rock cliffs end their height and sharp lip
  // together where the stone tapers into the flanking grass, leaving no sharp grass-green step.
  const behind = Math.max(0, -across);
  const behindSpread = isDirt ? smooth((behind - c.run * 0.4) / 3.2) : 0;
  const farSpread = isDirt ? smooth((behind - c.run * 0.5) / 10) * 10 : 0;
  const bodyCore = isDirt ? c.halfLength * (0.78 + 0.45 * behindSpread) + farSpread * 0.25 : c.halfLength * 0.65;
  const bodyHalf = isDirt ? bodyCore + 8 + 6 * behindSpread + farSpread * 0.75 : c.halfLength * 1.02;
  if (absAlong >= bodyHalf) return null;
  const faceFade = absAlong < c.halfLength ? 1 - smooth((absAlong - c.halfLength * 0.5) / (c.halfLength * 0.5)) : 0;
  const bodyEndFade = 1 - smooth((absAlong - bodyCore) / (bodyHalf - bodyCore));
  if (bodyEndFade <= 0 && faceFade <= 0) return null;
  const up = -across / c.run;
  const stoneEnd = isDirt ? 0 : smooth((absAlong / c.halfLength - 0.72) / 0.28);
  const step = isDirt ? cliffRise('dirt', up) : cliffRise('rock', up) * (1 - stoneEnd) + smooth(up) * stoneEnd;
  const backFade = isDirt ? 1 - smooth((-across - c.run - 14) / 28) : 1 - smooth((-across - c.run - 3.5) / 14);
  const topDepth = Math.max(0, -across - c.run);
  const crown = isDirt ? 0.36 * Math.sin(Math.PI * Math.min(1, topDepth / 18)) * bodyEndFade * backFade : 0;
  const lift = (c.height * step + crown) * bodyEndFade * backFade;
  // How far inside the bare earth/rock this point lies; below zero it is grass. Just above zero on
  // the lines the mesh is aligned to (see alignToCliff): the shader's edge follows them cleanly,
  // while tapering the small bias to zero at the pinched tips removes any protruding brown nib.
  let inside = -1;
  if (faceFade > 0) {
    if (isDirt) {
      const { foot, lip } = earthBand(c, along);
      inside = Math.min(up - foot, lip - up) + 0.04 * smooth((lip - foot) / 0.15);
    } else {
      const { foot, lip } = rockBand(c, along);
      inside = Math.min(up - foot, lip - up);
    }
  }
  // Separate face occupancy mask for scenery exclusion (covers both dirt and rock cliff faces).
  const cliffFace = faceFade * smooth((1.4 - across) / 1.0) * (1 - smooth((-across - c.run - 0.6) / 1.0));
  // A level base under the face makes elevation contours parallel to its lip and foot, then blends
  // gently forward over 6 m into the surrounding meadow so no pleated green step forms in front of the foot.
  const frontFade = smooth((6.0 - across) / 6.0);
  const body = bodyEndFade * backFade * frontFade;
  const faceDistance = Math.hypot(Math.max(0, absAlong - c.halfLength * 0.9), Math.max(0, across, -across - c.run));
  return { lift, inside, cliffFace, body, faceDistance };
}

const NO_CLIFF = Object.freeze({ bare: -1, face: 0, rock: -1 });

/** `bare` is above zero on bare cliff earth and below it on grass; `face` (0 to 1) keeps scenery off the whole face.
 * On all-green levels, on the south side and away from cliffs there is no bare earth.
 */
export function outerCliffSurface(level, x, z) {
  if (!level) return NO_CLIFF;
  const b = level.bounds;
  if (z > b.maxZ && x >= b.minX && x <= b.maxX) return NO_CLIFF;
  const { bareSections } = descriptor(level).hillSections;
  let { bare, face, rock } = NO_CLIFF;
  for (const c of bareSections) {
    const res = evalCliff(c, x, z);
    if (!res) continue;
    bare = Math.max(bare, res.inside);
    face = Math.max(face, res.cliffFace);
    if (c.material === 'rock') rock = Math.max(rock, res.inside);
  }
  return { bare: Math.min(1, bare), face, rock };
}

/** True where something of `radius` would touch an earth cliff's face: nothing may stand in it or stick out of it. */
function touchesEarthCliff(level, x, z, radius) {
  return descriptor(level).hillSections.bareSections.some((c) => {
    if (c.material !== 'dirt') return false;
    const rx = x - c.cx,
      rz = z - c.cz,
      along = rx * c.tx + rz * c.tz;
    if (Math.abs(along) > c.halfLength + radius) return false;
    const across = rx * c.nx + rz * c.nz + cliffWobble(c, along);
    return across < radius && across > -c.run - radius;
  });
}

/** True when a ground cell (centre x, z; half diagonal `pad`) touches the steep ground of any cliff. */
export function nearOuterCliff(level, x, z, pad) {
  return descriptor(level).hillSections.bareSections.some((c) => {
    if (x + pad < c.minX || x - pad > c.maxX || z + pad < c.minZ || z - pad > c.maxZ) return false;
    const rx = x - c.cx,
      rz = z - c.cz;
    if (Math.abs(rx * c.tx + rz * c.tz) > c.halfLength + pad) return false;
    const across = rx * c.nx + rz * c.nz;
    return across <= 3.5 + pad && across >= -c.run - 3.5 - pad;
  });
}

/** Sight-line elevation ceiling at (x, z) south of the play field.
 * Uses the lowest play-edge ground near x so south mounds and props never hide
 * the fence, field, dog or livestock from the fixed orthographic camera.
 */
export function southSightCeiling(level, x, z, radius = 0) {
  const b = level.bounds;
  const south = z - b.maxZ;
  if (south <= 0) return Infinity;
  const clampX = (px) => Math.max(b.minX, Math.min(b.maxX, px));
  let edgeGround = groundHeight(level, clampX(x), b.maxZ);
  if (radius > 0) {
    edgeGround = Math.min(
      edgeGround,
      groundHeight(level, clampX(x - radius), b.maxZ),
      groundHeight(level, clampX(x + radius), b.maxZ),
    );
  }
  return edgeGround + cameraSlope * south - OUTER.sightMargin;
}

/** Presentation-only outer hill relief.
 * Zero throughout level.bounds (protecting box and polygon fields alike),
 * with a zero-slope join at the fence, green hills with spurs/bays/receding ridges
 * on N/E/W, localized 70–85 degree cliffs only inside rolled bare sections,
 * and low green rolling mounds on S.
 */
function landscapeLift(level, x, z, base, includeCliffs = true) {
  if (!level) return 0;
  const b = level.bounds;
  const dx = Math.max(b.minX - x, x - b.maxX, 0);
  const north = Math.max(b.minZ - z, 0);
  const south = Math.max(z - b.maxZ, 0);
  if (dx <= 0 && north <= 0 && south <= 0) return 0;

  const support = base ?? groundHeight(level, x, z);
  const maxHeight = OUTER.heightMultiplier * TERRAIN.maximumRelief;
  const room = Math.max(0, maxHeight - support);
  if (room <= 0) return 0;

  const desc = descriptor(level);
  const valley = smooth(desc.routeDistance(x, z) / OUTER.corridorBlend);
  if (valley <= 0) return 0;

  const { seed } = desc;
  const invLen = 1 / OUTER.ridgeLength;

  // Domain warp bends ridge lines into organic arcs instead of axis-aligned waves.
  const warpX = (noise2D(x * invLen * 0.72, z * invLen * 0.72, seed ^ 0x1357) - 0.5) * 14;
  const warpZ = (noise2D(x * invLen * 0.72 + 19.3, z * invLen * 0.72 - 11.7, seed ^ 0x2468) - 0.5) * 14;
  const wx = x + warpX;
  const wz = z + warpZ;

  // Rotate octaves to eliminate lattice alignment.
  const r1x = (wx * 0.8 - wz * 0.6) * invLen;
  const r1z = (wx * 0.6 + wz * 0.8) * invLen;
  const r2x = (wx * 0.92 + wz * 0.39) * invLen * 1.65;
  const r2z = (-wx * 0.39 + wz * 0.92) * invLen * 1.65;
  const r3x = (wx * 0.45 - wz * 0.89) * invLen * 0.58;
  const r3z = (wx * 0.89 + wz * 0.45) * invLen * 0.58;

  const primaryMound = smooth((noise2D(r1x, r1z, seed ^ 0x3579) - 0.24) / 0.62);
  const primarySpine = softRidge(noise2D(r1x * 1.05 + 3.1, r1z * 1.05 - 2.4, seed ^ 0x3579));
  const detailKnoll = noise2D(r2x, r2z, seed ^ 0x468a);
  const bayMask = smooth((noise2D(r3x, r3z, seed ^ 0x579b) - 0.24) / 0.48);

  // Foreground hills and spurs rise starting beyond a narrow fence verge.
  const dist = Math.hypot(dx, Math.max(north, south));
  const nearJoin = smooth((dist - 1.2) / OUTER.joinMetres);
  const spurProfile = 0.52 * primarySpine + 0.48 * primaryMound;
  const spurShape = spurProfile * (0.12 + 0.88 * bayMask) * (0.8 + 0.26 * detailKnoll);
  const nearLift = nearJoin * Math.min(1, spurShape) * maxHeight * 0.62;

  // Back range rises behind bays and spurs so receding ridgelines reach up to 3x maximumRelief.
  const backJoin = smooth((dist - 7) / (OUTER.joinMetres * 2.2));
  const backRidge = softRidge(noise2D(r1x * 0.72 + 7.1, r1z * 0.72 - 4.3, seed ^ 0x68ac));
  const massif = 0.55 + 0.45 * noise2D(r3x * 0.85 - 3.7, r3z * 0.85 + 8.2, seed ^ 0x79bd);
  const backLift = backJoin * Math.min(1, backRidge * massif * 1.38) * maxHeight;

  const baseOf = (c) => {
    const bases = (desc.cliffBases ??= new Map());
    if (!bases.has(c)) {
      // Sample the underlying hill at the cliff's foot center so leveling removes side-to-side tilt
      // without building an artificial green step in front of the foot.
      const across = -cliffWobble(c, 0);
      const px = c.cx + c.nx * across,
        pz = c.cz + c.nz * across;
      const baseAtFoot = groundHeight(level, px, pz);
      bases.set(c, baseAtFoot + landscapeLift(level, px, pz, baseAtFoot, false));
    }
    return bases.get(c);
  };

  const greenLift = nearLift + backLift - (nearLift * backLift) / maxHeight;
  let cliffLift = 0;
  let bodyUnion = 0;
  let bodyWeightSum = 0;
  let bodyBaseSum = 0;
  let faceUnion = 0;
  let faceWeightSum = 0;
  let faceLiftSum = 0;
  if (includeCliffs && desc.hillSections.bareSections.length && !(south > 0 && dx <= 0)) {
    const faceSafe = smooth((dist - 1.4) / 1.8);
    const wingSafe = smooth((dist - 1.4) / 3.8);
    if (faceSafe > 0) {
      for (const c of desc.hillSections.bareSections) {
        const res = evalCliff(c, x, z);
        if (!res) continue;
        const safe = wingSafe + (faceSafe - wingSafe) * (1 - smooth(res.faceDistance / 3.0));
        const scaledLift = res.lift * safe;
        if (scaledLift > cliffLift) cliffLift = scaledLift;
        const w = res.body * safe;
        const baseElev = baseOf(c);
        if (w > 0) {
          bodyUnion = 1 - (1 - bodyUnion) * (1 - w);
          bodyWeightSum += w;
          bodyBaseSum += w * baseElev;
        }
        const facePrior = (1 - smooth(res.faceDistance / 2)) * res.body;
        if (facePrior > 0) {
          // A neighbouring headland may merge behind this cliff, but cannot fill in its exposed wall;
          // overlapping faces blend smoothly by weight rather than switching winner-take-all.
          const ownLift = greenLift + (baseElev - support - greenLift) * w + scaledLift;
          faceUnion = 1 - (1 - faceUnion) * (1 - facePrior);
          faceWeightSum += facePrior;
          faceLiftSum += facePrior * ownLift;
        }
      }
    }
  }

  const bodyCorrection = bodyWeightSum > 0 ? (bodyBaseSum / bodyWeightSum - support - greenLift) * bodyUnion : 0;
  let rawLift = greenLift + bodyCorrection + cliffLift;
  if (faceWeightSum > 0) {
    rawLift += (faceLiftSum / faceWeightSum - rawLift) * faceUnion;
  }
  const highLift = Math.min(room, Math.max(0, rawLift));

  // South foreground gets soft, scattered green mounds strictly below the camera sight line.
  // An irregular mound mask and gradual setback keep wide flat bays so no ditch parallels the fence.
  if (south > 0) {
    const southJoin = smooth((south - 3.0) / 16);
    const moundMask = smooth((noise2D(wx * invLen * 0.85 + 2.7, wz * invLen * 0.85 - 4.1, seed ^ 0x8ace) - 0.4) / 0.44);
    const rawSouth = southJoin * moundMask * (0.65 + 0.35 * detailKnoll) * OUTER.southMaxHeight;
    const slopeCap = OUTER.southSlopeLimit * Math.max(0, south - 3.0);
    const sightCap = Math.max(0, southSightCeiling(level, x, z) - support);
    const southLift = Math.min(rawSouth, slopeCap, sightCap);
    if (dx <= 0) return southLift * valley;
    const cornerBlend = smooth((dx - 2) / 14);
    return (southLift + (highLift - southLift) * cornerBlend) * valley;
  }

  return highLift * valley;
}

/** Presentation-only exterior relief; the physical support inside the fence is unchanged. */
export function outerLift(level, x, z, base) {
  return landscapeLift(level, x, z, base);
}

/** Presentation support only. Simulation must continue reading groundHeight. */
export function visibleGroundHeight(level, x, z) {
  const base = groundHeight(level, x, z);
  return base + outerLift(level, x, z, base);
}

function surfaceGrade(level, x, z) {
  return (
    Math.hypot(
      visibleGroundHeight(level, x + 0.12, z) - visibleGroundHeight(level, x - 0.12, z),
      visibleGroundHeight(level, x, z + 0.12) - visibleGroundHeight(level, x, z - 0.12),
    ) / 0.24
  );
}

/** Independently seeded clustered scenery concentrated in the camera-visible outer band. */
export function outerScenerySites(level) {
  const random = makeRng((level.seed ^ 0x7363656e) >>> 0);
  const b = level.bounds;
  const width = b.maxX - b.minX;
  const depth = b.maxZ - b.minZ;
  const reach = OUTER.sceneryReach;
  const sites = [];
  const counts = { tree: 0, bush: 0, rock: 0, flower: 0, grass: 0 };
  const limits = {
    tree: OUTER.treeBudget,
    bush: OUTER.bushBudget,
    rock: OUTER.rockBudget,
    flower: OUTER.flowerBudget,
    grass: OUTER.grassBudget,
  };
  const placedTrees = [];
  const treeMaxGrade = Math.tan((OUTER.treeMaxSlopeDegrees * Math.PI) / 180);

  const perimeterAnchor = (minSetback, maxSetback, bias = 1.45) => {
    const northLen = width + reach * 1.4;
    const southLen = width + reach * 1.1;
    const sideLen = depth + reach * 0.4;
    const total = northLen + southLen + 2 * sideLen;
    let pick = random() * total;
    const setback = minSetback + Math.pow(random(), bias) * (maxSetback - minSetback);
    if (pick < northLen) {
      return { x: b.minX - reach * 0.7 + random() * northLen, z: b.minZ - setback };
    }
    pick -= northLen;
    if (pick < southLen) {
      return { x: b.minX - reach * 0.55 + random() * southLen, z: b.maxZ + setback };
    }
    pick -= southLen;
    if (pick < sideLen) {
      return { x: b.minX - setback, z: b.minZ - reach * 0.2 + random() * sideLen };
    }
    return { x: b.maxX + setback, z: b.minZ - reach * 0.2 + random() * sideLen };
  };

  const tryPlace = (kind, x, z, scale, maxGrade, minFenceDist, minSpacing = 0) => {
    if (counts[kind] >= limits[kind]) return false;
    const fenceDist = Math.max(b.minX - x, x - b.maxX, b.minZ - z, z - b.maxZ);
    if (fenceDist < minFenceDist || fenceDist > reach) return false;
    const routeClearance = kind === 'grass' || kind === 'flower' ? 0.6 : 1.5;
    if (outerCorridorDistance(level, x, z) < routeClearance) return false;
    const grade = surfaceGrade(level, x, z);
    if (grade > maxGrade) return false;
    // The whole root area must be gentle, or a tree beside a steep drop still looks planted on a steep hill.
    if (kind === 'tree') {
      const reachOut = 1.2 * scale;
      const steep = [-1, 1].some(
        (side) =>
          surfaceGrade(level, x + side * reachOut, z) > maxGrade ||
          surfaceGrade(level, x, z + side * reachOut) > maxGrade,
      );
      if (steep) return false;
    }
    // Rocks keep off trunk bases, and trunk bases off each other. The site centre is enough for a rock: the small
    // sideways shift `outerRockPose` adds on a slope stays within the footprint's slack around the mesh.
    if (kind === 'tree' || kind === 'rock') {
      const radius = (kind === 'tree' ? TREE_FOOTPRINT : ROCK_FOOTPRINT) * scale;
      if (placedTrees.some((tree) => solidObjectsOverlap({ x, z }, radius, tree, TREE_FOOTPRINT * tree.scale)))
        return false;
    }
    if (kind === 'rock' && touchesEarthCliff(level, x, z, scale)) return false;
    // Trees, bushes and flowers never stand on bare cliff faces; trees and bushes
    // also stay out of the viewing corridor between a cliff face and the fence.
    if (kind === 'tree' || kind === 'bush' || kind === 'flower') {
      if (outerCliffSurface(level, x, z).face > 0.1) return false;
      if (kind === 'tree' || kind === 'bush') {
        for (const c of outerHillSections(level).bareSections) {
          const rx = x - c.cx,
            rz = z - c.cz;
          const along = Math.abs(rx * c.tx + rz * c.tz);
          const across = rx * c.nx + rz * c.nz;
          if (along <= c.halfLength + 1.8 && across >= -1.2 && across <= c.setback + 2.5) return false;
        }
      }
    }
    const height = visibleGroundHeight(level, x, z);

    // Keep south foreground props strictly below the sight line to the south edge.
    if (z > b.maxZ && x > b.minX - 3 && x < b.maxX + 3) {
      const top =
        kind === 'tree' ? 7.5 * scale : kind === 'bush' ? 2.2 * scale : kind === 'rock' ? 1.6 * scale : 0.6 * scale;
      const footprint = kind === 'tree' ? 2.5 * scale : 1;
      if (height + top > southSightCeiling(level, x, z, footprint)) return false;
    }

    if (minSpacing > 0 && kind === 'tree') {
      for (const t of placedTrees) {
        if (Math.hypot(t.x - x, t.z - z) < minSpacing) return false;
      }
      placedTrees.push({ x, z, scale });
    }

    counts[kind]++;
    sites.push({ x, z, height, kind, scale, heading: random() * Math.PI * 2, grade });
    return true;
  };

  // 1. Tree groves: clusters of varied sizes including big hero trees, plus nearby understory bushes.
  const groveAttempts = Math.max(70, Math.ceil((width + depth) * 0.5));
  for (let g = 0; g < groveAttempts && counts.tree < limits.tree; g++) {
    const anchor = perimeterAnchor(3.2, reach - 2, 1.55);
    const members = 2 + Math.floor(random() * 4);
    const radius = 4.5 + random() * 5.5;
    let placedInGrove = 0;
    for (let m = 0; m < members * 2 && placedInGrove < members && counts.tree < limits.tree; m++) {
      const a = random() * Math.PI * 2;
      const r = m === 0 ? 0 : Math.sqrt(random()) * radius;
      const scale = 0.95 + Math.pow(random(), 0.85) * 1.75;
      if (
        tryPlace(
          'tree',
          anchor.x + Math.cos(a) * r,
          anchor.z + Math.sin(a) * r,
          scale,
          treeMaxGrade,
          0.5 + TREE_CROWN_RADIUS * scale,
          2.8,
        )
      ) {
        placedInGrove++;
      }
    }
    if (placedInGrove > 0 && counts.bush < limits.bush) {
      const bushes = 1 + Math.floor(random() * 2);
      for (let k = 0; k < bushes; k++) {
        const a = random() * Math.PI * 2;
        const r = 2.2 + random() * (radius * 0.85);
        tryPlace('bush', anchor.x + Math.cos(a) * r, anchor.z + Math.sin(a) * r, 0.7 + random() * 0.8, 0.82, 2.2);
      }
    }
  }

  // 2. Standalone bush clumps along the fence verge and hill shoulders.
  const bushClumps = Math.max(24, Math.ceil((width + depth) * 0.16));
  for (let c = 0; c < bushClumps && counts.bush < limits.bush; c++) {
    const anchor = perimeterAnchor(2.4, reach * 0.8, 1.6);
    const members = 2 + Math.floor(random() * 3);
    for (let m = 0; m < members && counts.bush < limits.bush; m++) {
      const a = random() * Math.PI * 2;
      const r = random() * 3.8;
      tryPlace('bush', anchor.x + Math.cos(a) * r, anchor.z + Math.sin(a) * r, 0.65 + random() * 0.85, 0.82, 2.2);
    }
  }

  // 3. Dedicated boulders and rubble at the foot of every rock cliff face.
  for (const cliff of outerHillSections(level).bareSections) {
    if (cliff.material !== 'rock') continue;
    const rubbleCount = 6 + Math.floor(random() * 5);
    for (let m = 0; m < rubbleCount && counts.rock < limits.rock; m++) {
      const along = (random() - 0.5) * cliff.halfLength * 1.6;
      const footDist = 0.6 + random() * 3.2 - cliffWobble(cliff, along);
      const x = cliff.cx + cliff.tx * along + cliff.nx * footDist;
      const z = cliff.cz + cliff.tz * along + cliff.nz * footDist;
      const scale = m < 2 ? 0.95 + random() * 0.85 : 0.35 + random() * 0.55;
      tryPlace('rock', x, z, scale, 1.5, 1.8);
    }
  }

  // 4. General boulder and rock clusters across the visible outer band.
  const rockClusters = Math.max(44, Math.ceil((width + depth) * 0.28));
  for (let c = 0; c < rockClusters && counts.rock < limits.rock; c++) {
    const anchor = perimeterAnchor(2.5, reach * 0.9, 1.3);
    const members = 2 + Math.floor(random() * 4);
    for (let m = 0; m < members && counts.rock < limits.rock; m++) {
      const a = random() * Math.PI * 2;
      const r = m === 0 ? 0 : 1.0 + random() * 3.8;
      const scale = m === 0 ? 1.0 + random() * 1.1 : 0.55 + random() * 0.95;
      tryPlace('rock', anchor.x + Math.cos(a) * r, anchor.z + Math.sin(a) * r, scale, 2.2, 2.3);
    }
  }

  // 5. Flower patch clusters in meadow bays, fence verges and south mounds.
  const flowerClusters = Math.max(28, Math.ceil((width + depth) * 0.18));
  for (let c = 0; c < flowerClusters && counts.flower < limits.flower; c++) {
    const anchor = perimeterAnchor(2.0, reach * 0.72, 1.7);
    const members = 2 + Math.floor(random() * 3);
    for (let m = 0; m < members && counts.flower < limits.flower; m++) {
      const a = random() * Math.PI * 2;
      const r = random() * 3.5;
      tryPlace('flower', anchor.x + Math.cos(a) * r, anchor.z + Math.sin(a) * r, 0.8 + random() * 0.65, 0.65, 1.8);
    }
  }

  // 6. Lush grass tuft clusters throughout the visible band (a few on cliff ledges are fine).
  const grassClusters = Math.max(96, Math.ceil((width + depth) * 0.62));
  for (let c = 0; c < grassClusters && counts.grass < limits.grass; c++) {
    const anchor = perimeterAnchor(1.6, reach * 0.85, 1.55);
    const members = 4 + Math.floor(random() * 5);
    for (let m = 0; m < members && counts.grass < limits.grass; m++) {
      const a = random() * Math.PI * 2;
      const r = random() * 4.5;
      tryPlace('grass', anchor.x + Math.cos(a) * r, anchor.z + Math.sin(a) * r, 0.75 + random() * 0.7, 1.02, 1.5);
    }
  }

  return sites;
}
