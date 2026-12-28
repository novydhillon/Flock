import { CONFIG_CONTRACTS } from '../config/contracts.js';
import { deliveryResult, advanceDeliveryCountdown, completeDelivery } from './delivery.js';
export { deliveryCountdownSeconds, deliveryScore } from './delivery.js';
export { defaultProfile, validateProfile, applyLevelReward, loadProfile, saveProfile } from '../progression/profile.js';
import settings from '../config/gameplay.json' with { type: 'json' };
import { resolveConfig } from '../config/resolve.js';
const GAMEPLAY = resolveConfig(settings, 'gameplay', CONFIG_CONTRACTS.gameplay);
import { companionState, companionAssist } from './companions/companion-herd.js';
import { roamSavedAnimals } from './saved-roaming.js';
export { stepSavedRoaming } from './saved-roaming.js';
import { animalRadius, comfortableDistance, movingHeading } from './animal-size.js';
import { idleDogInput } from './idle-dog.js';
import { temperament, familiarNeighbor, updateRelaxation, unattendedBrowse } from './herd-behavior.js';
import { UPGRADE_CATALOG, purchaseUpgrade, upgradeEffects } from '../progression/progression.js';
import {
  createLevel,
  canOccupy,
  moveBody,
  openingSteer,
  hasClearGroundPath,
  hasClearPlayerSignal,
  containsTarget,
  targetLocalPoint,
  targetFootprint,
} from '../world/world.js';
import { flockGroups, updateBuddy } from './companions/buddy.js';
import { canGrazeAt } from '../rendering/animation/grazing.js';
import { turnToward } from './navigation/buddy-navigation.js';
import { bridgeCrossing } from './navigation/bridge-crossing.js';
import { yieldAtOpening, chokeApproach } from './navigation/chokepoints.js';
import { nextWanderOpportunity, evaluateWanderOpportunity, prepareWanderCohort } from './wandering.js';
import { updateGateContacts } from './gates.js';
export { UPGRADE_CATALOG, purchaseUpgrade, createLevel, canOccupy };

/** Renderer-independent flock behaviour. Buddy follows flock travel;
 * the drone holds the main herd when Pip leaves. Pip admits deliveries. */
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const normal = (x, z) => {
  const length = Math.hypot(x, z);
  return length > 0.0001 ? { x: x / length, z: z / length } : { x: 0, z: 0 };
};
const centerOf = (group) =>
  group.reduce((sum, a) => ({ x: sum.x + a.x / group.length, z: sum.z + a.z / group.length }), { x: 0, z: 0 });

// Each animal owns a bounded resting patch and an independent clock. Brief
// browsing steps alternate with long quiet periods, so resting never depends on
// the previous herd travel heading or Buddy's current perimeter direction.
function restingTarget(level, animal, position, tight = false) {
  const state = animal.buddyRest;
  if (!state || state.home !== position) {
    animal.buddyRest = { home: position, cycle: 0, next: level.time + 20 + ((animal.id * 7) % 17) };
  }
  const rest = animal.buddyRest;
  if (level.time >= rest.next) {
    rest.cycle++;
    rest.next = level.time + 24 + ((animal.id * 11 + rest.cycle * 5) % 19);
    delete rest.target;
  }
  if (!rest.target) {
    const angle = animal.id * 2.399963 + rest.cycle * 1.618;
    const reach = rest.cycle === 0 ? 0.45 : 0.6;
    for (let attempt = 0; attempt < 8; attempt++) {
      const facing = angle + (attempt * Math.PI) / 4;
      const candidate = { x: position.x + Math.sin(facing) * reach, z: position.z + Math.cos(facing) * reach };
      // Do not leave dry safe ground or browse into another animal's room.
      const browsable =
        canGrazeAt(level, candidate) &&
        canOccupy(level, candidate.x, candidate.z, animalRadius(animal)) &&
        hasClearGroundPath(level, animal, candidate, animalRadius(animal)) &&
        level.animals.every(
          (other) =>
            other.id === animal.id ||
            distance(candidate, other.buddyRest?.target || other) >=
              (tight ? animalRadius(animal) + animalRadius(other) + 0.35 : comfortableDistance(animal, other)),
        );
      if (browsable) {
        rest.target = candidate;
        break;
      }
    }
    rest.target ||= { x: animal.x, z: animal.z };
  }
  return rest.target;
}

// A flying helper must not apply a signal through a solid bank, rail or tree.
function clearSignal(level, a, b, radius = 0.15) {
  return hasClearGroundPath(level, a, b, radius);
}

function movePlayer(level, dog, input, dt, effects) {
  const tuning = GAMEPLAY.simulation;
  const x = Number(input.x) || 0;
  const z = Number(input.z ?? input.y) || 0;
  const length = Math.hypot(x, z);
  const magnitude = Number.isFinite(length) ? Math.min(1, length) : 0;
  let dx = 0,
    dz = 0;
  if (magnitude > 0) {
    const target = Math.atan2(x, z);
    const speed = Math.hypot(dog.vx || 0, dog.vz || 0);
    const running = Math.min(1, speed / Math.max(0.01, tuning.dogSpeed));
    const rate = tuning.dogPivotRate + (tuning.dogRunTurnRate - tuning.dogPivotRate) * running;
    dog.heading = turnToward(dog.heading ?? target, target, rate * (effects.turnMultiplier ?? 1), dt);
    // Small stick deflections can pivot a resting dog. A running dog keeps
    // moving into a sharp turn while it sheds speed and comes around.
    const requested = magnitude * (tuning.dogSpeed + effects.speedBoost);
    const aligned = Math.max(dog.trainingEffects ? 0.2 : 0, Math.cos(target - dog.heading));
    if (aligned === 1) {
      // Once facing the stick, use its direction directly to avoid lateral drift.
      dx = (x / length) * requested * dt;
      dz = (z / length) * requested * dt;
    } else {
      const travel = Math.min(requested, Math.max(requested * aligned, speed - tuning.dogTurnBraking * dt)) * dt;
      dx = Math.sin(dog.heading) * travel;
      dz = Math.cos(dog.heading) * travel;
    }
  }
  dog.heading ??= 0;
  const oldX = dog.x,
    oldZ = dog.z;
  const collision = moveBody(level, dog, dx, dz, tuning.dogRadius);
  dog.vx = (dog.x - oldX) / dt;
  dog.vz = (dog.z - oldZ) / dt;
  return collision;
}

export function stepSimulation(level, dog, input = {}, dt = 1 / 60, upgrades = {}) {
  const trained = dog.trainingEffects;
  const effects = trained
    ? { ...trained, speedBoost: trained.maxSpeed - GAMEPLAY.simulation.dogSpeed, cohesionBoost: 0, helper: true }
    : upgradeEffects(upgrades, level.index + 1);
  dt = clamp(Number(dt) || 0, 0, GAMEPLAY.simulation.maximumStepSeconds);
  if (level.completed || dt <= 0) return deliveryResult(level);
  const expired = advanceDeliveryCountdown(level, dt);
  if (expired) return expired;
  level.time = (level.time || 0) + dt;
  const wanderCohort = prepareWanderCohort(level);
  roamSavedAnimals(level, dt, level.time);
  const events = [];
  const wanderInput = idleDogInput(level, dog, input, dt, GAMEPLAY.simulation, effects);
  const dogCollision = movePlayer(level, dog, wanderInput || input, dt, effects);
  level.dog = dog;
  const released = input.allowIdleWander && !input.bark && !input.x && !(input.z ?? input.y);
  const active = level.animals.filter((a) => !a.saved);
  const companions = companionState(level, active, effects, dt);
  const support = companionAssist(level, companions, dog, effects);
  const buddy = updateBuddy(level, active, effects, dt, events);
  events.push(...updateGateContacts(level, dog));
  const attendanceRange = level.target.radius + GAMEPLAY.simulation.admissionAttendance;
  const playerAtDestination = distance(dog, level.target) < attendanceRange;
  const restingDogs = [];
  if (released) {
    if (!playerAtDestination && !wanderInput && Math.hypot(dog.vx, dog.vz) < 0.1) restingDogs.push(dog);
    for (const helper of level.helpers) {
      if (
        helper.type === 'helper' &&
        helper.mode === 'standby' &&
        distance(helper, level.target) >= attendanceRange &&
        Math.hypot(helper.vx || 0, helper.vz || 0) < 0.1
      )
        restingDogs.push(helper);
    }
  }
  const radius =
    GAMEPLAY.simulation.signalRadius + effects.signalBoost + (input.bark ? GAMEPLAY.simulation.barkRadiusBoost : 0);
  const snapshot = active.map((a) => ({ ...a }));
  const visibility = (level.flockVisibility ||= new Map());
  const cells = new Map(snapshot.map((a) => [a.id, `${Math.floor(a.x * 5)},${Math.floor(a.z * 5)}`]));
  const visibleNeighbor = (a, b) => {
    const low = a.id < b.id ? a : b,
      high = a.id < b.id ? b : a;
    const key = `${low.id}:${high.id}`,
      position = `${cells.get(low.id)}:${cells.get(high.id)}`;
    const cached = visibility.get(key);
    if (cached?.position === position) return cached.clear;
    const clear = hasClearGroundPath(level, a, b, 0.15);
    visibility.set(key, { position, clear });
    return clear;
  };
  const playerSignals = new Map(
    snapshot.map((animal) => {
      const d = distance(animal, dog),
        active = !released && d < radius && hasClearPlayerSignal(level, animal, dog);
      const urgency = active
        ? Math.pow(1 - d / radius, GAMEPLAY.simulation.pressureExponent) * (input.bark ? effects.barkMultiplier : 1)
        : 0;
      const flee =
        d > 0.01
          ? normal(animal.x - dog.x, animal.z - dog.z)
          : normal(Math.sin(dog.heading || 0), Math.cos(dog.heading || 0));
      return [
        animal.id,
        {
          active,
          urgency,
          x: flee.x * urgency * GAMEPLAY.simulation.signalStrength,
          z: flee.z * urgency * GAMEPLAY.simulation.signalStrength,
        },
      ];
    }),
  );
  // Cohesion still stabilizes a connected flock, but cannot bridge a real
  // split. Reuse pair visibility so this adds no duplicate geometry queries.
  const flockMembership = new Map(),
    flockMotion = new Map();
  const previousTravel = level.flockTravel || [],
    nextTravel = [];
  flockGroups(level, snapshot, visibleNeighbor).forEach((group, index) => {
    const ordinary = group.filter((a) => !a.wander && !a.wanderHome);
    const members = ordinary.length ? ordinary : group,
      center = centerOf(members);
    let vx = 0,
      vz = 0,
      px = 0,
      pz = 0;
    for (const animal of members) {
      vx += (animal.vx || 0) / members.length;
      vz += (animal.vz || 0) / members.length;
      const pip = playerSignals.get(animal.id),
        help = buddy.forces.get(animal.id);
      px += (pip.x + (help?.x || 0)) / members.length;
      pz += (pip.z + (help?.z || 0)) / members.length;
    }
    const ids = group.map((a) => a.id),
      idSet = new Set(ids);
    const prior = previousTravel
      .map((v) => ({ v, count: v.ids.filter((id) => idSet.has(id)).length }))
      .sort((a, b) => b.count - a.count)[0];
    const speed = Math.hypot(vx, vz),
      pressureSpeed = Math.hypot(px, pz);
    const forward =
      speed > 0.28 ? normal(vx, vz) : pressureSpeed > 0.03 ? normal(px, pz) : prior?.count ? prior.v.forward : null;
    const drive = forward
      ? Math.max(
          speed > 0.28 ? vx * forward.x + vz * forward.z : 0,
          pressureSpeed > 0.03 ? (px * forward.x + pz * forward.z) * 0.65 : 0,
          0,
        )
      : 0;
    const retainedDrive = Math.max(drive, Math.min(1.2, (prior?.v.drive || 0) * Math.exp(-dt / 1.5)));
    const motion = { center, forward, drive: retainedDrive, pressure: pressureSpeed };
    nextTravel.push({ ids, forward, drive: retainedDrive });
    flockMotion.set(index, motion);
    for (const animal of group) flockMembership.set(animal.id, index);
  });
  level.flockTravel = nextTravel;
  const browseGround = { ...level, obstacles: [] };
  for (let i = 0; i < active.length; i++) {
    const animal = active[i],
      old = snapshot[i];
    const physicalRadius = animalRadius(animal),
      traits = temperament(level, animal);
    const bridgeIntent = bridgeCrossing(level, animal, old);
    const crossing = bridgeIntent?.finished ? null : bridgeIntent;
    if (bridgeIntent?.finished && companions.hold && companions.memberIds.has(animal.id)) {
      companions.state.positions[animal.id] = { x: old.x, z: old.z };
      companions.state.anchor = { x: old.x, z: old.z };
    }
    const local = targetLocalPoint(level.target, old),
      shape = targetFootprint(level.target);
    const funnel = GAMEPLAY.simulation.openingFunnelDistance;
    let squeeze =
      Boolean(crossing) ||
      (Math.abs(local.forward) < shape.halfLength + physicalRadius &&
        Math.abs(local.lateral) < shape.halfWidth + physicalRadius) ||
      Boolean(chokeApproach(level, old, physicalRadius))
        ? 1
        : 0;
    if (squeeze < 1 && funnel > 0) {
      const ramp = (d) => (d <= funnel * 0.5 ? 1 : d < funnel ? (funnel - d) / (funnel * 0.5) : 0);
      squeeze = Math.max(squeeze, ramp(Math.max(0, distance(old, level.target) - level.target.radius)));
      for (const g of level.gates || []) if (!g.operable || g.open) squeeze = Math.max(squeeze, ramp(distance(old, g)));
      for (const r of level.rivers || [])
        for (const b of r.bridges) squeeze = Math.max(squeeze, ramp(Math.max(0, distance(old, b) - b.length / 2)));
    }
    const compressed = squeeze >= 0.5;
    let crowded = false;
    let sx = 0,
      sz = 0,
      cx = 0,
      cz = 0,
      avx = 0,
      avz = 0,
      neighbors = 0,
      socialWeight = 0,
      preferred = 0,
      pressure = 0;
    for (const other of snapshot) {
      if (other.id === animal.id) continue;
      const dx = old.x - other.x,
        dz = old.z - other.z,
        d = Math.hypot(dx, dz);
      // Preserve social spacing for supported smaller body-radius settings;
      // default scaled livestock already exceed this floor.
      const tight = Math.max(animal.type === 'cow' ? 2.15 : 2, physicalRadius + animalRadius(other) + 0.35);
      const comfortable = comfortableDistance(animal, other);
      const separation = comfortable + (tight - comfortable) * squeeze;
      if (squeeze === 0 && d < separation - GAMEPLAY.simulation.spacingRecoveryTolerance) crowded = true;
      if (d < separation && d > 0.01) {
        const force = (separation - d) / d;
        sx += dx * force;
        sz += dz * force;
      }
      if (
        d < GAMEPLAY.simulation.neighborRadius &&
        flockMembership.get(old.id) === flockMembership.get(other.id) &&
        visibleNeighbor(old, other)
      ) {
        const weight = d < 6 && preferred < 2 && familiarNeighbor(level, animal, other) ? (preferred++, 1.12) : 1;
        cx += other.x * weight;
        cz += other.z * weight;
        socialWeight += weight;
        avx += other.vx;
        avz += other.vz;
        neighbors++;
      }
    }
    const cohesionDistance =
      GAMEPLAY.simulation.cohesionDistance +
      (GAMEPLAY.simulation.openingCohesionDistance - GAMEPLAY.simulation.cohesionDistance) * squeeze;
    const separationStrength =
      GAMEPLAY.simulation.separationStrength + (2.5 - GAMEPLAY.simulation.separationStrength) * squeeze;
    let desiredX = sx * separationStrength,
      desiredZ = sz * separationStrength;
    const playerSignal = playerSignals.get(animal.id);
    const dogActivelyHerding = playerSignal.active;
    const flockPressured = (flockMotion.get(flockMembership.get(animal.id))?.pressure || 0) > 0.03;
    const carrying =
      !dogActivelyHerding && !flockPressured && Boolean(animal.herdCarry) && level.time < animal.herdCarry.until;
    const buddyActivelyHerding = buddy.memberIds.has(animal.id);
    const helperActivelyHerding = (!companions.hold && companions.memberIds.has(animal.id)) || buddyActivelyHerding;
    if (dogActivelyHerding || helperActivelyHerding || crossing) {
      delete animal.wander;
      delete animal.wanderHome;
    }
    if (dogActivelyHerding) {
      const openScale =
        animal.type === 'cow'
          ? GAMEPLAY.simulation.cowSpeed / GAMEPLAY.simulation.openingCowSpeed
          : GAMEPLAY.simulation.sheepSpeed / GAMEPLAY.simulation.openingSheepSpeed;
      const paceScale = 1 + (openScale - 1) * (1 - squeeze);
      desiredX += playerSignal.x * traits.confidence * paceScale;
      desiredZ += playerSignal.z * traits.confidence * paceScale;
      pressure = playerSignal.urgency;
      animal.lastPlayerPressure = level.time;
    }
    if (buddyActivelyHerding) {
      const force = buddy.forces.get(animal.id);
      desiredX += force.x;
      desiredZ += force.z;
      pressure = Math.max(pressure, 0.45);
    }
    const buddyPosition = buddy.holds?.get(animal.id);
    const attendingHerd = buddy.herds?.get(animal.id) ?? level.buddyHerd;
    if (bridgeIntent?.finished && attendingHerd?.containment?.positions[animal.id]) {
      Object.assign(attendingHerd.containment.positions[animal.id], { x: old.x, z: old.z });
      // A completed crossing establishes a safe new holding area on this bank.
      attendingHerd.containment.anchor = { x: old.x, z: old.z };
    }
    const holding =
      !crossing &&
      !dogActivelyHerding &&
      pressure < 0.03 &&
      (Boolean(buddyPosition) || (companions.hold && companions.memberIds.has(animal.id)));
    // Crossings and active companion tasks retain priority over social visits.
    let socialDog;
    if (!crossing && !holding && !helperActivelyHerding) {
      let nearest = GAMEPLAY.simulation.dogSocialRadius;
      for (const restingDog of restingDogs) {
        const d = distance(old, restingDog);
        if (d < nearest && hasClearGroundPath(level, old, restingDog, physicalRadius)) {
          socialDog = restingDog;
          nearest = d;
        }
      }
    }
    if (socialDog) {
      delete animal.wander;
      delete animal.wanderHome;
    }
    const settle = () => {
      animal.wanderHome = { x: old.x, z: old.z };
      delete animal.wander;
    };
    if (animal.wander && (level.time >= animal.wander.until || !wanderCohort.has(animal.id))) settle();
    const opportunity = nextWanderOpportunity(level, animal, dt);
    if (opportunity !== null && !socialDog && pressure < 0.03) {
      const center = companions.centroid || centerOf(snapshot);
      const candidate = evaluateWanderOpportunity(
        level,
        animal,
        opportunity,
        center,
        dogActivelyHerding || helperActivelyHerding || holding || Boolean(crossing),
      );
      if (candidate) {
        if (!candidate.bolting) {
          candidate.departAt = level.time + 0.35;
          candidate.until += 0.35;
        }
        animal.wander = candidate;
      }
    }
    let wander = animal.wander;
    if (holding) {
      // Kill inherited forward velocity and alignment. Merely parking the drone
      // would leave the flock's old momentum/cohesion walking toward the goal.
      delete animal.herdCarry;
      const position = buddyPosition || companions.state.positions[animal.id];
      const holdCenter = flockMotion.get(flockMembership.get(animal.id)).center;
      const holdAnchor = (buddyPosition ? attendingHerd?.containment?.anchor : companions.state.anchor) || holdCenter;
      const anchorX = (holdAnchor.x - holdCenter.x) * 2.0;
      const anchorZ = (holdAnchor.z - holdCenter.z) * 2.0;
      let spreading = false;
      if (crowded && Math.hypot(sx, sz) > 0.01) {
        // A captured holding patch must not preserve a temporary queue squeeze.
        // Follow the animal's physical spreading step, rather than pulling it
        // back into its crowded admission/arrival position.
        const candidate = {
          x: position.x + (sx * GAMEPLAY.simulation.separationStrength + anchorX) * dt,
          z: position.z + (sz * GAMEPLAY.simulation.separationStrength + anchorZ) * dt,
        };
        if (
          canOccupy(level, candidate.x, candidate.z, physicalRadius) &&
          hasClearGroundPath(level, old, candidate, physicalRadius)
        ) {
          Object.assign(position, candidate);
          delete animal.buddyRest;
          spreading = true;
        }
      }
      if (buddyPosition) {
        const target = spreading ? position : restingTarget(level, animal, position, compressed);
        const dx = target.x - old.x,
          dz = target.z - old.z,
          d = Math.hypot(dx, dz);
        // Arrive fully and retain the individual facing during the quiet spell.
        // Separation still lets a crowded animal yield within its home patch.
        desiredX = (d > 0.055 ? dx * 0.9 : 0) + sx * 0.35 + anchorX;
        desiredZ = (d > 0.055 ? dz * 0.9 : 0) + sz * 0.35 + anchorZ;
        const speed = Math.hypot(desiredX, desiredZ);
        if (speed > 0.38) {
          desiredX *= 0.38 / speed;
          desiredZ *= 0.38 / speed;
        }
      } else {
        delete animal.buddyRest;
        desiredX = clamp((position.x - old.x) * 2.6 + sx * 0.35 + anchorX, -1.1, 1.1);
        desiredZ = clamp((position.z - old.z) * 2.6 + sz * 0.35 + anchorZ, -1.1, 1.1);
      }
    } else {
      delete animal.buddyRest;
      if (
        neighbors &&
        !wander &&
        !animal.wanderHome &&
        !(buddyActivelyHerding && attendingHerd?.retrieveId === animal.id)
      ) {
        const dx = cx / socialWeight - old.x,
          dz = cz / socialWeight - old.z,
          d = Math.hypot(dx, dz);
        const motion = flockMotion.get(flockMembership.get(animal.id)),
          forward = motion.forward;
        const leading = forward && (old.x - motion.center.x) * forward.x + (old.z - motion.center.z) * forward.z > 0.6;
        if (d > cohesionDistance) {
          const toward = normal(dx, dz),
            cohesion =
              Math.min(2.6, (d - cohesionDistance) * 0.36) *
              GAMEPLAY.simulation.cohesionStrength *
              (1 + effects.cohesionBoost) *
              traits.follow *
              (animal.type === 'cow' ? 0.96 : 1);
          let pullX = toward.x * cohesion,
            pullZ = toward.z * cohesion;
          // Leading animals may tuck in sideways, but cohesion cannot pull
          // them backward against their connected flock's established travel.
          const backward = leading ? Math.min(0, pullX * forward.x + pullZ * forward.z) : 0;
          if (backward) {
            pullX -= forward.x * backward;
            pullZ -= forward.z * backward;
          }
          desiredX += pullX;
          desiredZ += pullZ;
        }
        desiredX += (avx / neighbors) * GAMEPLAY.simulation.alignmentStrength;
        desiredZ += (avz / neighbors) * GAMEPLAY.simulation.alignmentStrength;
        if (leading && motion.drive > 0.03 && !dogActivelyHerding && !buddyActivelyHerding) {
          // Fill the front's missing forward motion; do not add a second
          // push on top of an animal already under direct dog pressure.
          const carry = Math.max(0, motion.drive - desiredX * forward.x - desiredZ * forward.z);
          desiredX += forward.x * carry;
          desiredZ += forward.z * carry;
          if (motion.pressure > 0.03)
            pressure = Math.max(pressure, Math.min(0.35, motion.pressure / GAMEPLAY.simulation.signalStrength));
        }
      }
      const assist = support.get(animal.id);
      if (
        assist &&
        canOccupy(level, old.x + assist.x * 0.7, old.z + assist.z * 0.7, physicalRadius) &&
        clearSignal(level, old, { x: old.x + assist.x, z: old.z + assist.z }, physicalRadius)
      ) {
        desiredX += assist.x;
        desiredZ += assist.z;
      }
      if (pressure < 0.03 && !carrying) {
        desiredX += Math.sin(level.time * 0.6 + animal.id * 2.1) * 0.12;
        desiredZ += Math.cos(level.time * 0.5 + animal.id * 1.7) * 0.12;
      }
      if (wander && !(wander.departAt > level.time + 1e-9)) {
        const dx = wander.x - old.x,
          dz = wander.z - old.z,
          d = Math.hypot(dx, dz);
        if (d > 0.35) {
          desiredX += (dx / d) * (wander.bolting ? 5.8 : 2.1);
          desiredZ += (dz / d) * (wander.bolting ? 5.8 : 2.1);
        } else {
          settle();
          wander = null;
        }
      }
      if (animal.wanderHome && !dogActivelyHerding && !helperActivelyHerding) {
        const home = animal.wanderHome,
          phase = animal.id * 2.39996;
        desiredX = (home.x + Math.sin(level.time * 0.24 + phase) * 1.4 - old.x) * 0.35 + sx * 0.2;
        desiredZ = (home.z + Math.cos(level.time * 0.19 + phase) * 1.4 - old.z) * 0.35 + sz * 0.2;
      }
    }
    // Browsing is separate from straggler schedules and is cancelled by any
    // active control/committed crossing. It replaces passive magnetic return.
    const watchingBuddy = level.helpers.some(
      (h) =>
        h.type === 'helper' &&
        h.mode !== 'standby' &&
        h.clusterIds?.includes(animal.id) &&
        distance(h, animal) < 12 &&
        hasClearGroundPath(browseGround, h, animal, 0.15),
    );
    const browse = unattendedBrowse(
      level,
      animal,
      carrying ||
        dogActivelyHerding ||
        helperActivelyHerding ||
        watchingBuddy ||
        Boolean(socialDog) ||
        holding ||
        Boolean(crossing) ||
        Boolean(wander) ||
        Boolean(animal.wanderHome) ||
        pressure > 0.03,
      dt,
    );
    if (browse) {
      desiredX = browse.x + sx * 0.3;
      desiredZ = browse.z + sz * 0.3;
    }
    let socialApproach;
    if (socialDog) {
      const dx = socialDog.x - old.x,
        dz = socialDog.z - old.z,
        gap = Math.hypot(dx, dz);
      const angle = animal.id * 2.39996;
      const toward = gap > 0.01 ? normal(dx, dz) : { x: Math.sin(angle), z: Math.cos(angle) };
      const { buddyBodyScale, dogRadius, dogSocialRadius } = GAMEPLAY.simulation;
      const dogScale = socialDog.model
        ? socialDog.model === 'buddy'
          ? buddyBodyScale
          : 1
        : socialDog === dog
          ? 1
          : buddyBodyScale;
      const boundary = Math.min(4 + physicalRadius, dogSocialRadius * 0.8);
      // Assign one inner, one middle and two outer places in each group of
      // four livestock IDs. Eligibility stays stable as the herd moves.
      const band = (animal.id + (level.seed ?? 0)) & 3;
      const fraction = (1 + Math.min(band, 2)) / 3;
      const space = Math.max(boundary * fraction * dogScale, dogRadius * dogScale + physicalRadius);
      const pace = clamp((gap - space) * 0.65, -0.85, socialDog === dog ? 0 : 0.65);
      socialApproach = { toward, remaining: Math.max(0, gap - space) };
      desiredX = toward.x * pace + sx * 0.65;
      desiredZ = toward.z * pace + sz * 0.65;
      // A packed outer row must not push the inner animals into the dog's space.
      if (gap <= space) {
        const inward = Math.max(0, desiredX * toward.x + desiredZ * toward.z - pace);
        desiredX -= toward.x * inward;
        desiredZ -= toward.z * inward;
      }
      pressure = 0;
    }
    const preparation = browse?.preparing
      ? browse
      : wander && !wander.bolting && wander.departAt > level.time + 1e-9
        ? {
            heading: Math.atan2(wander.x - old.x, wander.z - old.z),
            anticipation: clamp(1 - (wander.departAt - level.time) / 0.35, 0.01, 1),
          }
        : null;
    if (preparation) {
      desiredX = sx * 0.3;
      desiredZ = sz * 0.3;
      animal.ordinaryAnticipation = preparation.anticipation;
      animal.ordinaryAttentionHeading = preparation.heading;
    } else {
      delete animal.ordinaryAnticipation;
      delete animal.ordinaryAttentionHeading;
    }
    updateRelaxation(level, animal, pressure, dt, animal.heading);
    if (carrying && !holding && !crossing && !helperActivelyHerding) {
      const carry = animal.herdCarry;
      const motion = flockMotion.get(flockMembership.get(animal.id));
      const dir = neighbors && motion.pressure > 0.03 && motion.forward ? motion.forward : carry;
      const remaining = clamp((carry.until - level.time) / carry.duration, 0, 1);
      const pace =
        carry.speed * (GAMEPLAY.simulation.carryEndFraction + (1 - GAMEPLAY.simulation.carryEndFraction) * remaining);
      const along = desiredX * dir.x + desiredZ * dir.z;
      if (along < pace) {
        desiredX += dir.x * (pace - along);
        desiredZ += dir.z * (pace - along);
      }
      delete animal.wander;
      delete animal.wanderHome;
      const steer = openingSteer(level, animal, desiredX, desiredZ, physicalRadius);
      desiredX += steer.x;
      desiredZ += steer.z;
    }
    if ((pressure > 0.03 || carrying) && !crossing && !holding && !animal.wanderHome && !wander?.bolting) {
      // Queue at bridge mouths and open gates instead of surging and reversing.
      // Direct pressure or a departing animal's travel memory supplies intent.
      const help = buddyActivelyHerding ? buddy.forces.get(animal.id) : null;
      const intent = {
        x: (dogActivelyHerding ? playerSignal.x : carrying ? animal.herdCarry.x : 0) + (help?.x || 0),
        z: (dogActivelyHerding ? playerSignal.z : carrying ? animal.herdCarry.z : 0) + (help?.z || 0),
      };
      ({ x: desiredX, z: desiredZ } = yieldAtOpening(
        level,
        animal,
        old,
        snapshot,
        { x: desiredX, z: desiredZ },
        intent,
        { x: sx * 2.5, z: sz * 2.5 },
      ));
    } else delete animal.chokeYield;
    if (crossing) {
      const lateral = clamp(sx * crossing.forward.z - sz * crossing.forward.x, -0.7, 0.7);
      const speed =
        animal.type === 'cow' ? GAMEPLAY.simulation.crossingCowSpeed : GAMEPLAY.simulation.crossingSheepSpeed;
      desiredX = crossing.x * speed + crossing.forward.z * lateral * 0.5;
      desiredZ = crossing.z * speed - crossing.forward.x * lateral * 0.5;
      pressure = Math.max(pressure, 0.4);
    }
    if (pressure > 0.03 && !crossing) {
      const steer = openingSteer(level, animal, desiredX, desiredZ, physicalRadius);
      desiredX += steer.x;
      desiredZ += steer.z;
    }
    if (animal.initialStanding) {
      if (
        dogActivelyHerding ||
        helperActivelyHerding ||
        crossing ||
        level.time > GAMEPLAY.simulation.initialStandSeconds
      )
        delete animal.initialStanding;
      else desiredX = desiredZ = 0;
    }
    const openCap = animal.type === 'cow' ? GAMEPLAY.simulation.cowSpeed : GAMEPLAY.simulation.sheepSpeed;
    const openingCap =
      animal.type === 'cow' ? GAMEPLAY.simulation.openingCowSpeed : GAMEPLAY.simulation.openingSheepSpeed;
    const maxSpeed =
        animal.wanderHome && !holding
          ? GAMEPLAY.simulation.homeSpeed
          : wander?.bolting
            ? GAMEPLAY.simulation.boltSpeed
            : openCap + (openingCap - openCap) * squeeze,
      desiredSpeed = Math.hypot(desiredX, desiredZ);
    if (desiredSpeed > maxSpeed) {
      desiredX *= maxSpeed / desiredSpeed;
      desiredZ *= maxSpeed / desiredSpeed;
    }
    const smoothing =
      1 -
      Math.exp(
        -dt *
          (holding
            ? GAMEPLAY.simulation.holdResponse
            : animal.type === 'cow'
              ? GAMEPLAY.simulation.cowResponse
              : GAMEPLAY.simulation.sheepResponse),
      );
    animal.vx += (desiredX - animal.vx) * smoothing;
    animal.vz += (desiredZ - animal.vz) * smoothing;
    if (socialApproach) {
      // Limit inward travel after smoothing so momentum cannot cross the band's edge.
      const { toward, remaining } = socialApproach;
      const inwardSpeed = animal.vx * toward.x + animal.vz * toward.z;
      const excess = Math.max(0, inwardSpeed - remaining / dt);
      animal.vx -= toward.x * excess;
      animal.vz -= toward.z * excess;
    }
    const home = !holding && animal.wanderHome;
    const outsideHome = home && Math.hypot(animal.x + animal.vx * dt - home.x, animal.z + animal.vz * dt - home.z) > 3;
    const collision = moveBody(
      level,
      animal,
      outsideHome ? 0 : animal.vx * dt,
      outsideHome ? 0 : animal.vz * dt,
      physicalRadius,
    );
    if ((collision.blockedX || collision.blockedZ) && pressure > 0.03) {
      const forward = normal(animal.vx, animal.vz),
        travel = Math.min(0.24, Math.hypot(animal.vx, animal.vz) * dt);
      for (const angle of [Math.PI / 6, -Math.PI / 6, Math.PI / 3, -Math.PI / 3, Math.PI / 2, -Math.PI / 2]) {
        const dx = (forward.x * Math.cos(angle) - forward.z * Math.sin(angle)) * travel;
        const dz = (forward.x * Math.sin(angle) + forward.z * Math.cos(angle)) * travel;
        if (canOccupy(level, animal.x + dx, animal.z + dz, physicalRadius)) {
          moveBody(level, animal, dx, dz, physicalRadius);
          break;
        }
      }
    }
    const travel = Math.hypot(animal.x - old.x, animal.z - old.z);
    if (collision.blockedX) animal.vx = Math.abs(animal.x - old.x) < 1e-6 ? 0 : animal.vx * 0.45;
    if (collision.blockedZ) animal.vz = Math.abs(animal.z - old.z) < 1e-6 ? 0 : animal.vz * 0.45;
    animal.heading = movingHeading(animal, old.heading, travel, dt);
    if ((dogActivelyHerding || flockPressured) && travel > GAMEPLAY.simulation.turnMinimumSpeed * dt) {
      const speed = Math.hypot(animal.vx, animal.vz);
      const duration =
        GAMEPLAY.simulation.carrySeconds + effects.signalBoost * GAMEPLAY.simulation.carryInfluenceSeconds;
      const forward = normal((old.vx || 0) + animal.vx, (old.vz || 0) + animal.vz);
      const pace = Math.min(
        speed,
        clamp(
          speed * GAMEPLAY.simulation.carrySpeedFraction,
          GAMEPLAY.simulation.carryMinimumSpeed,
          GAMEPLAY.simulation.carryMaximumSpeed,
        ),
      );
      if (pace >= GAMEPLAY.simulation.turnMinimumSpeed)
        animal.herdCarry = { x: forward.x, z: forward.z, speed: pace, duration, until: level.time + duration };
    }
    animal.alert = pressure;
    animal.pushed = dogActivelyHerding || buddyActivelyHerding;
    // Admission uses the same attendance decision as companion herding. A
    // parked herd's residual movement must not deliver it while Pip is away.
    if (
      dt > 0 &&
      playerAtDestination &&
      !holding &&
      containsTarget(level.target, animal, physicalRadius) &&
      clearSignal(level, dog, animal)
    ) {
      animal.saved = true;
      animal.vx = 0;
      animal.vz = 0;
      delete animal.wander;
      delete animal.wanderHome;
      delete animal.nextWanderCheck;
      delete animal.wanderOpportunity;
      delete animal.buddyNavigation;
      delete animal.bridgeCrossing;
      delete animal.chokeYield;
      delete animal.lastBridge;
      delete animal.herdCarry;
      delete animal.pushed;
      events.push({ type: 'animalSaved', id: animal.id, animalType: animal.type });
    }
  }
  const remainingCohort = prepareWanderCohort(level);
  for (const animal of level.animals)
    if (!animal.saved && animal.wander && !remainingCohort.has(animal.id)) {
      animal.wanderHome = { x: animal.x, z: animal.z };
      delete animal.wander;
    }
  return completeDelivery(level, events, dogCollision);
}
