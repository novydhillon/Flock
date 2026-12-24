import motion from '../../assets/actors/wildlife-motion.json' with { type: 'json' };
import { canOccupy } from '../../world/world.js';
import { createWeatherState } from '../weather/weather.js';

const { hop: birdHop, peck, forage, takeoff, flight, landing } = motion.bird.clips;
const { hop: rabbitHop } = motion.rabbit.clips;
const { scurry } = motion.squirrel.clips;
const { walk } = motion.quadruped.clips;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Same result as `distance(a, b) < r`: the hypotenuse is never shorter than
// either leg, so most far-away threats are rejected without the square root.
const closerThan = (a, b, r) => {
  const dx = a.x - b.x,
    dz = a.z - b.z;
  return Math.abs(dx) < r && Math.abs(dz) < r && Math.hypot(dx, dz) < r;
};
const NO_THREATS = [];
const probe = { x: 0, z: 0 };
const seeded = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};

/** A reproducible, area-scaled budget keeps meadow fauna varied and bounded. */
export function wildlifePopulation(level, weather = createWeatherState(level)) {
  // Weather stays fixed for the whole level: storm fauna never spawns.
  if (weather.kind === 'storm' || weather.storm) return { squirrel: 0, rabbit: 0, bird: 0, butterfly: 0 };
  const area = (level.bounds.maxX - level.bounds.minX) * (level.bounds.maxZ - level.bounds.minZ);
  const random = seeded((level.seed || 42) ^ 0x57494c44);
  const scale = clamp(area / 3600, 0.55, 2.4);
  const count = (base, cap) => Math.min(cap, Math.max(1, Math.round(base * scale * (0.78 + random() * 0.44))));
  return {
    squirrel: count(2, 7),
    rabbit: count(2, 8),
    bird: Math.min(6, Math.max(2, Math.round(3 * scale))),
    butterfly: Math.min(8, Math.max(0, Math.round(5 * scale))),
  };
}

function routeDistance(level, p) {
  let closest = Infinity;
  for (const road of level.roads || []) {
    const points = road.points || [road.from, road.to];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        dx = b.x - a.x,
        dz = b.z - a.z;
      const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      closest = Math.min(closest, Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t));
    }
  }
  return closest;
}

const occupancyVariants = new WeakMap();
function wildlifeOccupancyLevel(level, margin) {
  let variants = occupancyVariants.get(level);
  if (!variants) {
    variants = new Map();
    occupancyVariants.set(level, variants);
  }
  let open = variants.get(margin);
  if (
    !open ||
    open.sourceRivers !== level.rivers ||
    open.sourceObstacles !== level.obstacles ||
    open.sourceFenceSegments !== level.fenceSegments ||
    open.targetType !== level.target?.type
  ) {
    const b = level.bounds;
    const solidSegments = (level.fenceSegments || []).filter(
      (segment) =>
        segment.kind === 'wall' ||
        segment.kind === 'stone' ||
        segment.material === 'stone' ||
        (segment.kind === 'target' && level.target?.type === 'barn'),
    );
    open = {
      ...level,
      sourceRivers: level.rivers,
      sourceObstacles: level.obstacles,
      sourceFenceSegments: level.fenceSegments,
      targetType: level.target?.type,
      fenceSegments: solidSegments,
      bounds: {
        minX: b.minX - margin - 1,
        maxX: b.maxX + margin + 1,
        minZ: b.minZ - margin - 1,
        maxZ: b.maxZ + margin + 1,
      },
    };
    variants.set(margin, open);
  }
  return open;
}

/** Ground wildlife can cross ordinary fences and roads. Its spawn search also
 * keeps starts well clear of the route and nearby robots. */
export function wildlifeGroundPositionSafe(level, p, margin = 0.45) {
  const b = level.bounds;
  return (
    p.x >= b.minX - margin &&
    p.x <= b.maxX + margin &&
    p.z >= b.minZ - margin &&
    p.z <= b.maxZ + margin &&
    canOccupy(wildlifeOccupancyLevel(level, margin), p.x, p.z, 0.4)
  );
}
export function wildlifePositionSafe(level, p, threats = [], margin = 0.45) {
  return (
    routeDistance(level, p) > 5.5 &&
    wildlifeGroundPositionSafe(level, p, margin) &&
    threats.every((threat) => distance(p, threat) > 8)
  );
}

/** Landing checks include the full river footprint, even where gameplay permits
 * bridge traversal. Birds forage on dry ground, never on a water surface. */
export function birdLandingPositionSafe(level, p, threats = [], occupancy = wildlifeGroundPositionSafe) {
  if (!occupancy(level, p, 0)) return false;
  for (const threat of threats) if (closerThan(p, threat, 12)) return false;
  for (const river of level.rivers || []) {
    for (let i = 1; i < river.points.length; i++) {
      const a = river.points[i - 1],
        b = river.points[i],
        dx = b.x - a.x,
        dz = b.z - a.z;
      const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      if (Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t) < river.width / 2 + 0.5) return false;
    }
  }
  return true;
}

const smooth = (t) => t * t * (3 - 2 * t);
function birdRandom(level, bird) {
  bird.birdSeed =
    (Math.imul(
      bird.birdSeed ?? (level.seed || 42) ^ 0x42495244 ^ Math.imul((bird.slot || 0) + 1, 1013904223),
      1664525,
    ) +
      1013904223) >>>
    0;
  return bird.birdSeed / 4294967296;
}
function birdTakeoff(level, bird) {
  bird.birdState = 'takeoff';
  bird.birdStateTime = 0;
  bird.altitude = Math.max(bird.altitude || 0, bird.hopHeight || 0);
  bird.takeoffAltitude = bird.altitude;
  bird.cruiseAltitude = Math.max(
    bird.altitude,
    flight.cruiseAltitude + birdRandom(level, bird) * flight.altitudeJitter,
  );
  bird.flightRemaining = flight.duration + birdRandom(level, bird) * flight.durationJitter;
  bird.landingX = bird.landingZ = undefined;
  bird.hopElapsed = undefined;
  bird.hopHeight = 0;
  bird.peckElapsed = undefined;
  bird.peck = 0;
}
function birdForage(level, bird) {
  bird.birdState = 'forage';
  bird.birdStateTime = 0;
  bird.altitude = 0;
  bird.forageRemaining = forage.duration + birdRandom(level, bird) * forage.durationJitter;
  bird.gestureWait = forage.gestureDelay + birdRandom(level, bird) * forage.gestureJitter;
  bird.hopHeight = 0;
  bird.peck = 0;
  bird.hopElapsed = bird.peckElapsed = undefined;
  bird.landingX = bird.landingZ = undefined;
}
function birdFlightMove(level, bird, dt, dx, dz, speed) {
  const b = level.bounds;
  if (bird.x < b.minX + 2 || bird.x > b.maxX - 2 || bird.z < b.minZ + 2 || bird.z > b.maxZ - 2) {
    dx += ((b.minX + b.maxX) / 2 - bird.x) * 0.5;
    dz += ((b.minZ + b.maxZ) / 2 - bird.z) * 0.5;
  }
  if (Math.hypot(dx, dz) < 0.01) {
    dx = Math.sin(bird.heading || 0);
    dz = Math.cos(bird.heading || 0);
  }
  const desired = Math.atan2(dx, dz),
    heading = bird.heading || 0;
  const turn = Math.atan2(Math.sin(desired - heading), Math.cos(desired - heading));
  bird.heading = heading + clamp(turn, -dt * 4.5, dt * 4.5);
  bird.x = clamp(bird.x + Math.sin(bird.heading) * speed * dt, b.minX + 0.6, b.maxX - 0.6);
  bird.z = clamp(bird.z + Math.cos(bird.heading) * speed * dt, b.minZ + 0.6, b.maxZ - 0.6);
}
function birdLandingSite(level, bird, threats, occupancy) {
  // Failed searches leave the bird flying and defer the next bounded search.
  for (let i = 0; i < 24; i++) {
    const angle = (bird.heading || 0) + (birdRandom(level, bird) - 0.5) * 1.8,
      radius = 2.5 + birdRandom(level, bird) * 6;
    const p = { x: bird.x + Math.sin(angle) * radius, z: bird.z + Math.cos(angle) * radius };
    let safe = birdLandingPositionSafe(level, p, threats, occupancy);
    const steps = Math.ceil(radius / 0.5);
    for (let j = 1; j < steps && safe; j++)
      safe = birdLandingPositionSafe(
        level,
        { x: bird.x + ((p.x - bird.x) * j) / steps, z: bird.z + ((p.z - bird.z) * j) / steps },
        threats,
        occupancy,
      );
    if (safe) return p;
  }
  return null;
}
/** A foraging bird stands still between hops, so a position that already passed
 * keeps passing until the level geometry or the bird moves. */
function foragePositionSafe(level, bird, occupancy) {
  const c = bird.forageCheck;
  if (
    c &&
    c.x === bird.x &&
    c.z === bird.z &&
    c.level === level &&
    c.occupancy === occupancy &&
    c.rivers === level.rivers &&
    c.obstacles === level.obstacles &&
    c.obstacleCount === level.obstacles?.length &&
    c.fenceSegments === level.fenceSegments &&
    c.targetType === level.target?.type
  )
    return true;
  if (!birdLandingPositionSafe(level, bird, NO_THREATS, occupancy)) return false;
  bird.forageCheck = {
    x: bird.x,
    z: bird.z,
    level,
    occupancy,
    rivers: level.rivers,
    obstacles: level.obstacles,
    obstacleCount: level.obstacles?.length,
    fenceSegments: level.fenceSegments,
    targetType: level.target?.type,
  };
  return true;
}
function stepBird(level, bird, dt, threats, weather, occupancy) {
  if (!bird.birdState) birdForage(level, bird);
  bird.altitude ??= bird.birdState === 'forage' ? 0 : 3;
  bird.birdStateTime = (bird.birdStateTime || 0) + dt;
  const oldX = bird.x,
    oldZ = bird.z,
    severity = clamp(Number(weather?.severity) || 0, 0, 1);
  if (severity >= 0.64) bird.sheltering = true;
  else if (severity < 0.52) bird.sheltering = false;
  let dx = 0,
    dz = 0,
    flee = false;
  for (const threat of threats) {
    if (!closerThan(bird, threat, 10)) continue;
    const d = distance(bird, threat);
    flee = true;
    dx += ((bird.x - threat.x) / Math.max(0.1, d)) * (10 - d);
    dz += ((bird.z - threat.z) / Math.max(0.1, d)) * (10 - d);
  }
  if (flee) {
    bird.alertTimer = 1.15;
    bird.clearTime = 0;
    bird.shelter = Math.max(0, (bird.shelter || 0) - dt * 3.5);
    bird.hidden = false;
    if (bird.birdState === 'forage' || bird.birdState === 'landing') birdTakeoff(level, bird);
  } else {
    bird.alertTimer = Math.max(0, (bird.alertTimer || 0) - dt);
    bird.clearTime = (bird.clearTime || 0) + dt;
    bird.shelter = clamp((bird.shelter || 0) + dt * (bird.sheltering ? 0.32 : -0.48), 0, 1);
    if (bird.sheltering) {
      const point = shelterPoint(level, bird);
      dx = point.x - bird.x;
      dz = point.z - bird.z;
      if (bird.birdState === 'forage' || bird.birdState === 'landing') birdTakeoff(level, bird);
    }
  }
  bird.fleeing = flee;
  bird.alert = flee || bird.alertTimer > 0;
  bird.hidden = bird.shelter >= 0.995 && !flee;
  if (bird.birdState === 'forage') {
    if (!foragePositionSafe(level, bird, occupancy) || (bird.forageRemaining -= dt) <= 0) birdTakeoff(level, bird);
    else if (bird.hopElapsed !== undefined) {
      bird.hopElapsed += dt;
      const t = clamp(bird.hopElapsed / birdHop.duration, 0, 1);
      bird.x = bird.hopStartX + (bird.hopX - bird.hopStartX) * t;
      bird.z = bird.hopStartZ + (bird.hopZ - bird.hopStartZ) * t;
      bird.hopHeight = Math.sin(t * Math.PI) * birdHop.lift;
      if (t === 1) {
        bird.hopElapsed = undefined;
        bird.hopHeight = 0;
        bird.gestureWait = birdHop.recovery + birdRandom(level, bird) * birdHop.recoveryJitter;
      }
    } else if (bird.peckElapsed !== undefined) {
      bird.peckElapsed += dt;
      const t = clamp(bird.peckElapsed / peck.duration, 0, 1);
      bird.peck = Math.sin(t * Math.PI) ** peck.exponent;
      if (t === 1) {
        bird.peckElapsed = undefined;
        bird.peck = 0;
        bird.gestureWait = peck.recovery + birdRandom(level, bird) * peck.recoveryJitter;
      }
    } else if ((bird.gestureWait -= dt) <= 0) {
      if (birdRandom(level, bird) < 0.4) {
        const heading = (bird.heading || 0) + (birdRandom(level, bird) - 0.5) * 2,
          length = 0.45 + birdRandom(level, bird) * 0.55;
        const p = { x: bird.x + Math.sin(heading) * length, z: bird.z + Math.cos(heading) * length };
        // Sample the entire short hop so it cannot cross a narrow wet/solid strip.
        let safe = true;
        for (let i = 1; i <= 5 && safe; i++)
          safe = birdLandingPositionSafe(
            level,
            { x: bird.x + ((p.x - bird.x) * i) / 5, z: bird.z + ((p.z - bird.z) * i) / 5 },
            threats,
            occupancy,
          );
        if (safe) {
          bird.hopStartX = bird.x;
          bird.hopStartZ = bird.z;
          bird.hopX = p.x;
          bird.hopZ = p.z;
          bird.hopElapsed = 0;
          bird.heading = heading;
        } else bird.gestureWait = 0.6;
      } else bird.peckElapsed = 0;
    }
  }
  if (bird.birdState === 'takeoff') {
    const t = clamp(bird.birdStateTime / takeoff.duration, 0, 1);
    bird.altitude = bird.takeoffAltitude + (bird.cruiseAltitude - bird.takeoffAltitude) * smooth(t);
    birdFlightMove(level, bird, dt, dx, dz, takeoff.initialSpeed + t * takeoff.speedGain);
    if (t === 1) {
      bird.birdState = 'flight';
      bird.birdStateTime = 0;
    }
  } else if (bird.birdState === 'flight') {
    bird.altitude += ((bird.cruiseAltitude || 3) - bird.altitude) * Math.min(1, dt * flight.altitudeRate);
    bird.courseRemaining = (bird.courseRemaining || 0) - dt;
    if (bird.courseRemaining <= 0) {
      bird.course = (bird.heading || 0) + (birdRandom(level, bird) - 0.5) * 1.8;
      bird.courseRemaining = 1 + birdRandom(level, bird) * 2;
    }
    if (!flee && !bird.sheltering) {
      dx = Math.sin(bird.course);
      dz = Math.cos(bird.course);
    }
    birdFlightMove(level, bird, dt, dx, dz, flee ? 5.2 : 3.2);
    bird.flightRemaining = (bird.flightRemaining ?? 4) - dt;
    bird.landingRetry = Math.max(0, (bird.landingRetry || 0) - dt);
    if (!flee && !bird.sheltering && bird.clearTime >= 2.5 && bird.flightRemaining <= 0 && bird.landingRetry === 0) {
      const point = birdLandingSite(level, bird, threats, occupancy);
      bird.landingRetry = 1.5;
      if (point) {
        bird.birdState = 'landing';
        bird.birdStateTime = 0;
        bird.landingX = point.x;
        bird.landingZ = point.z;
        bird.landingStartX = bird.x;
        bird.landingStartZ = bird.z;
        bird.landingAltitude = bird.altitude;
        bird.landingDuration = Math.max(
          landing.minDuration,
          (distance(bird, point) * landing.distanceTimeScale) / landing.approachSpeed,
        );
      }
    }
  } else if (bird.birdState === 'landing') {
    if (!birdLandingPositionSafe(level, { x: bird.landingX, z: bird.landingZ }, threats, occupancy))
      birdTakeoff(level, bird);
    else {
      const t = clamp(bird.birdStateTime / bird.landingDuration, 0, 1),
        travel = 1 - (1 - t) ** landing.travelExponent;
      const desired = Math.atan2(bird.landingX - bird.landingStartX, bird.landingZ - bird.landingStartZ),
        turn = Math.atan2(Math.sin(desired - bird.heading), Math.cos(desired - bird.heading));
      bird.heading += clamp(turn, -dt * 4.5, dt * 4.5);
      bird.x = bird.landingStartX + (bird.landingX - bird.landingStartX) * travel;
      bird.z = bird.landingStartZ + (bird.landingZ - bird.landingStartZ) * travel;
      bird.altitude = bird.landingAltitude * (1 - smooth(t));
      if (t === 1) birdForage(level, bird);
    }
  }
  bird.moving = Math.hypot(bird.x - oldX, bird.z - oldZ) > 0.001;
  return bird;
}

// The thresholds leave ordinary wind and light rain populated. Small
// invertebrates retreat first, followed by squirrels, birds, then rabbits.
const shelterThreshold = { butterfly: 0.54, squirrel: 0.58, bird: 0.64, rabbit: 0.76 };
function shelterPoint(level, animal) {
  let nearest = null,
    nearestDistance = 18;
  for (const tree of level.obstacles || []) {
    const d = distance(animal, tree);
    if (d >= nearestDistance || d < 0.01) continue;
    const clearance = tree.radius + 0.85,
      awayX = (animal.x - tree.x) / d,
      awayZ = (animal.z - tree.z) / d;
    const candidate = { x: tree.x + awayX * clearance, z: tree.z + awayZ * clearance };
    if (wildlifeGroundPositionSafe(level, candidate, 0.2)) {
      nearest = candidate;
      nearestDistance = d;
    }
  }
  return nearest || { x: animal.homeX, z: animal.homeZ };
}
function randomizeWaypoint(animal) {
  const random = seeded(animal.randomSeed || (Math.floor((animal.phase || 0) * 1e6) ^ animal.slot || 1) >>> 0);
  animal.randomSeed = Math.floor(random() * 4294967295) || 1;
  const angle = random() * Math.PI * 2,
    radius = 3 + random() * 8;
  animal.waypointX = animal.homeX + Math.cos(angle) * radius;
  animal.waypointZ = animal.homeZ + Math.sin(angle) * radius;
  animal.waitTimer = 0;
}

/** Pausable, deterministic wander/alert/shelter motion. Fauna never pushes
 * flock members; regular fence lines and dry roads are traversable. */
export function stepWildlife(
  level,
  animal,
  dt,
  threats = [],
  time = 0,
  weather = level.weather,
  occupancy = wildlifeGroundPositionSafe,
) {
  // Keep the former sixth-argument occupancy hook working for existing callers.
  const legacyOccupancy = typeof weather === 'function';
  if (legacyOccupancy) {
    occupancy = weather;
    weather = level.weather;
  }
  if (!(dt > 0)) return animal;
  if (animal.kind === 'bird')
    return stepBird(
      level,
      animal,
      dt,
      threats,
      weather,
      legacyOccupancy ? (l, p) => occupancy(l, p.x, p.z, 0.4) : occupancy,
    );
  const oldX = animal.x,
    oldZ = animal.z;
  const severity = clamp(Number(weather?.severity) || 0, 0, 1);
  const threshold = shelterThreshold[animal.kind] ?? 0.64;
  if (severity >= threshold) animal.sheltering = true;
  else if (severity < threshold - 0.12) animal.sheltering = false;
  const threatRadius = animal.kind === 'bird' ? 10 : animal.kind === 'butterfly' ? 6 : 7.5;
  let flee = false,
    dx = 0,
    dz = 0;
  for (const threat of threats) {
    if (closerThan(animal, threat, threatRadius)) {
      const d = distance(animal, threat);
      flee = true;
      dx += ((animal.x - threat.x) / Math.max(0.1, d)) * (threatRadius - d);
      dz += ((animal.z - threat.z) / Math.max(0.1, d)) * (threatRadius - d);
    }
  }

  if (flee) {
    if (!animal.fleeing) {
      animal.homeX = animal.x;
      animal.homeZ = animal.z;
    }
    animal.waypointX = undefined;
    animal.waypointZ = undefined;
    animal.alertTimer = 1.15;
    animal.shelter = Math.max(0, (animal.shelter || 0) - dt * 3.5);
    animal.hidden = false;
    animal.shelterX = undefined;
  } else {
    animal.alertTimer = Math.max(0, (animal.alertTimer || 0) - dt);
    if (animal.sheltering) {
      if (animal.shelterX === undefined) {
        const point = shelterPoint(level, animal);
        animal.shelterX = point.x;
        animal.shelterZ = point.z;
      }
      animal.shelter = Math.min(1, (animal.shelter || 0) + dt * 0.32);
      dx = animal.shelterX - animal.x;
      dz = animal.shelterZ - animal.z;
    } else {
      animal.shelter = Math.max(0, (animal.shelter || 0) - dt * 0.48);
      animal.hidden = animal.shelter >= 0.995;
      if (animal.shelterX !== undefined && animal.shelter === 0) {
        animal.shelterX = undefined;
        animal.shelterZ = undefined;
        animal.waypointX = undefined;
      }
      if (animal.alertTimer > 0) {
        dx = dz = 0;
      } else if ((animal.waitTimer || 0) > 0) {
        animal.waitTimer = Math.max(0, animal.waitTimer - dt);
        dx = dz = 0;
      } else {
        if (animal.waypointX !== undefined && distance(animal, { x: animal.waypointX, z: animal.waypointZ }) < 0.45) {
          const random = seeded(animal.randomSeed || 1);
          animal.randomSeed = Math.floor(random() * 4294967295) || 1;
          animal.waypointX = undefined;
          animal.waypointZ = undefined;
          animal.waitTimer = 0.55 + random() * 2.1;
          dx = dz = 0;
        } else {
          if (animal.waypointX === undefined) randomizeWaypoint(animal);
          dx = animal.waypointX - animal.x;
          dz = animal.waypointZ - animal.z;
        }
      }
    }
  }

  let length = Math.hypot(dx, dz);
  if (flee && length < 0.01) {
    const angle = Number.isFinite(animal.heading) ? animal.heading : animal.phase || 0;
    dx = Math.sin(angle);
    dz = Math.cos(angle);
    length = 1;
  }
  const isRabbit = animal.kind === 'rabbit';
  const gaitPhase = (((animal.gait || 0) % 1) + 1) % 1;
  // Rabbits cover ground during the push/air phase, then visibly crouch to land.
  const airborne = !isRabbit || gaitPhase < rabbitHop.airborneFraction;
  let speed = flee
    ? animal.kind === 'bird'
      ? 5.2
      : isRabbit
        ? 4.2
        : 3.5
    : animal.kind === 'squirrel'
      ? 0.9
      : isRabbit
        ? 3.5
        : animal.kind === 'bird'
          ? 1.4
          : 0.8;
  if (animal.sheltering && !flee) speed = 0.95;
  const travel = length > 0.01 && airborne ? Math.min(length, dt * speed) : 0;
  if (travel) {
    const nx = animal.x + (dx / length) * travel,
      nz = animal.z + (dz / length) * travel;
    const valid = (x, z) => {
      probe.x = x;
      probe.z = z;
      return legacyOccupancy ? occupancy(level, x, z, 0.4) : occupancy(level, probe, 0.45);
    };
    if (animal.kind === 'bird' || valid(nx, nz)) {
      animal.x = nx;
      animal.z = nz;
    } else if (valid(nx, animal.z)) animal.x = nx;
    else if (valid(animal.x, nz)) animal.z = nz;
  }

  animal.moving = Math.hypot(animal.x - oldX, animal.z - oldZ) > 0.001;
  if (animal.moving) {
    animal.heading = Math.atan2(animal.x - oldX, animal.z - oldZ);
    animal.stuckTimer = 0;
  } else if (travel > 0.001) {
    animal.stuckTimer = (animal.stuckTimer || 0) + dt;
    if (animal.stuckTimer >= 1) {
      const b = level.bounds;
      animal.waypointX =
        animal.x > b.maxX - 0.2
          ? b.maxX - 1.2
          : animal.x < b.minX + 0.2
            ? b.minX + 1.2
            : clamp(animal.homeX, b.minX + 1.2, b.maxX - 1.2);
      animal.waypointZ =
        animal.z > b.maxZ - 0.2
          ? b.maxZ - 1.2
          : animal.z < b.minZ + 0.2
            ? b.minZ + 1.2
            : clamp(animal.homeZ, b.minZ + 1.2, b.maxZ - 1.2);
      animal.shelterX = undefined;
      animal.shelterZ = undefined;
      animal.stuckTimer = 0;
      animal.waitTimer = 0.2;
    }
  }
  animal.fleeing = flee;
  animal.alert = flee || animal.alertTimer > 0;
  animal.gait =
    (animal.gait || 0) +
    dt *
      (flee
        ? walk.fleeFrequency
        : isRabbit
          ? rabbitHop.frequency
          : animal.kind === 'squirrel'
            ? scurry.frequency
            : walk.driftFrequency);
  animal.hidden = animal.shelter >= 0.995 && !flee;
  return animal;
}
