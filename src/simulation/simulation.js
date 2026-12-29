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
import { animalRadius, comfortableDistance, movingHeading, CLEARANCE_FRACTION } from './animal-size.js';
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
import { yieldAtOpening, chokeApproach, APPROACH_DEPTH, QUEUE_WIDTH } from './navigation/chokepoints.js';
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
    const reach = GAMEPLAY.simulation.holdBrowseReach;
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

function captureAnimal(level, animal) {
  animal.enclosedTarget = level.target;
  animal.alert = 0;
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
  delete animal.browseMoving;
  delete animal.ordinaryAnticipation;
  delete animal.ordinaryAttentionHeading;
  delete animal.initialStanding;
  delete animal.buddyRest;
  level.unattendedBrowse?.delete(animal.id);
}

function canReachDestinationAnimal(level, dog, animal) {
  if (clearSignal(level, dog, animal)) return true;
  const entrance = targetFootprint(level.target).entrance;
  return clearSignal(level, dog, entrance) && clearSignal(level, entrance, animal);
}

function admitAnimal(level, animal, events) {
  captureAnimal(level, animal);
  animal.saved = true;
  animal.vx = 0;
  animal.vz = 0;
  events.push({ type: 'animalSaved', id: animal.id, animalType: animal.type });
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
  for (const animal of level.animals) {
    if (
      !animal.saved &&
      (animal.enclosedTarget === level.target || containsTarget(level.target, animal, animalRadius(animal)))
    ) {
      captureAnimal(level, animal);
    }
  }
  roamSavedAnimals(level, dt, level.time, true);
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
    const anyPlayerSignal = members.some((a) => playerSignals.get(a.id).active);
    const motion = { center, forward, drive: retainedDrive, pressure: pressureSpeed, anyPlayerSignal };
    nextTravel.push({ ids, forward, drive: retainedDrive });
    flockMotion.set(index, motion);
    for (const animal of group) flockMembership.set(animal.id, index);
  });
  level.flockTravel = nextTravel;
  const browseGround = { ...level, obstacles: [] };
  const spacingSqueeze = new Map();
  for (let i = 0; i < active.length; i++) {
    const animal = active[i],
      old = snapshot[i];
    const physicalRadius = animalRadius(animal),
      traits = temperament(level, animal);
    if (animal.enclosedTarget === level.target) {
      // Captured bodies use the same inward reservations as delivered bodies,
      // while credit still requires Pip's attendance and companion permission.
      const held = buddy.holds?.has(animal.id) || (companions.hold && companions.memberIds.has(animal.id));
      if (
        playerAtDestination &&
        (!held || playerSignals.get(animal.id).active) &&
        containsTarget(level.target, animal, physicalRadius) &&
        canReachDestinationAnimal(level, dog, animal)
      ) {
        admitAnimal(level, animal, events);
      }
      continue;
    }
    const playerSignal = playerSignals.get(animal.id);
    const dogActivelyHerding = playerSignal.active;
    const flockInfo = flockMotion.get(flockMembership.get(animal.id));
    const flockPressured = Boolean(flockInfo?.anyPlayerSignal) || (flockInfo?.pressure || 0) > 0.03;
    const carrying =
      !dogActivelyHerding && !flockPressured && Boolean(animal.herdCarry) && level.time < animal.herdCarry.until;
    const buddyActivelyHerding = buddy.memberIds.has(animal.id);
    const helperActivelyHerding = (!companions.hold && companions.memberIds.has(animal.id)) || buddyActivelyHerding;
    const herded = dogActivelyHerding || flockPressured || carrying || helperActivelyHerding;
    const bridgeIntent = bridgeCrossing(level, animal, old, herded);
    const crossing = bridgeIntent?.finished ? null : bridgeIntent;
    if (bridgeIntent?.finished && companions.hold && companions.memberIds.has(animal.id)) {
      companions.state.positions[animal.id] = { x: old.x, z: old.z };
      const heldPositions = [...companions.memberIds].map((id) => companions.state.positions[id]).filter(Boolean);
      if (heldPositions.length) companions.state.anchor = centerOf(heldPositions);
    }
    const local = targetLocalPoint(level.target, old),
      shape = targetFootprint(level.target);
    const openingAssistance = herded || Boolean(crossing);
    const approach = openingAssistance ? chokeApproach(level, old, physicalRadius) : null;
    const insideTarget =
      Math.abs(local.forward) < shape.halfLength + physicalRadius &&
      Math.abs(local.lateral) < shape.halfWidth + physicalRadius;
    const entranceOutside = -shape.halfLength - local.forward;
    const atEntrance =
      !insideTarget &&
      entranceOutside >= -physicalRadius &&
      entranceOutside <= GAMEPLAY.simulation.openingFunnelDistance &&
      Math.abs(local.lateral) <= shape.openingWidth / 2 + 3;
    const funnel = Math.max(0.01, GAMEPLAY.simulation.openingFunnelDistance);
    const ramp = (d) => clamp(1 - Math.max(0, d - funnel * 0.25) / (funnel * 0.75), 0, 1);
    // Preserve packing inside constrained spaces after herding stops. Only
    // approach assistance is conditional; spreading here can eject bodies.
    let squeeze = Boolean(crossing) || insideTarget ? 1 : 0;
    if (squeeze < 1 && approach) squeeze = Math.max(squeeze, ramp(Math.max(0, approach.outside)));
    if (openingAssistance && squeeze < 1 && atEntrance) squeeze = Math.max(squeeze, ramp(Math.max(0, entranceOutside)));
    let posRelax = squeeze;
    if (posRelax < 1) {
      for (const g of level.gates || []) {
        if (!openingAssistance) continue;
        if (g.operable && !g.open) continue;
        const gf = { x: Math.sin(g.heading), z: Math.cos(g.heading) };
        const gu = Math.abs((old.x - g.x) * gf.x + (old.z - g.z) * gf.z);
        const gv = Math.abs((old.x - g.x) * gf.z - (old.z - g.z) * gf.x);
        if (gu <= APPROACH_DEPTH + 4 && gv <= g.width / 2 + 3)
          posRelax = Math.max(posRelax, clamp(1 - Math.max(0, gu - 4) / APPROACH_DEPTH, 0, 1));
      }
      for (const r of level.rivers || [])
        for (const b of r.bridges) {
          if (b.width >= QUEUE_WIDTH) continue;
          const bf = { x: Math.sin(b.heading), z: Math.cos(b.heading) };
          const bu = Math.abs((old.x - b.x) * bf.x + (old.z - b.z) * bf.z) - b.length / 2;
          const bv = Math.abs((old.x - b.x) * bf.z - (old.z - b.z) * bf.x);
          if (bu <= 0 && bv <= b.width / 2) {
            posRelax = 1;
            break;
          }
          if (
            openingAssistance &&
            GAMEPLAY.simulation.openingFunnelDistance > 0 &&
            bu >= -1.5 &&
            bu <= funnel &&
            bv <= b.width / 2 + 6
          ) {
            const flat = funnel / 3;
            posRelax = Math.max(posRelax, clamp(1 - Math.max(0, bu - flat) / (funnel - flat), 0, 1));
          }
        }
    }
    spacingSqueeze.set(animal.id, posRelax);
    const compressed = squeeze >= 0.5;
    let crowded = false;
    let sx = 0,
      sz = 0,
      csx = 0,
      csz = 0,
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
      if (d < tight && d > 0.01) {
        const force = (tight - d) / d;
        sx += dx * force;
        sz += dz * force;
      }
      if (d < separation && d > 0.01 && separation > tight) {
        const excess = Math.min(separation - d, separation - tight);
        const force = excess / d;
        csx += dx * force;
        csz += dz * force;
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
    const comfortStrength =
      dogActivelyHerding || flockPressured || carrying
        ? GAMEPLAY.simulation.comfortSeparationStrength
        : Math.max(GAMEPLAY.simulation.comfortSeparationStrength, GAMEPLAY.simulation.restComfortSeparationStrength);
    let desiredX = sx * separationStrength + csx * comfortStrength,
      desiredZ = sz * separationStrength + csz * comfortStrength;
    if (dogActivelyHerding || flockPressured || helperActivelyHerding || crossing) {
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
      const heldPositions = Object.values(attendingHerd.containment.positions);
      if (heldPositions.length) attendingHerd.containment.anchor = centerOf(heldPositions);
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
    if (opportunity !== null && !socialDog && !carrying && !flockPressured && pressure < 0.03) {
      const center = companions.centroid || centerOf(snapshot);
      const candidate = evaluateWanderOpportunity(
        level,
        animal,
        opportunity,
        center,
        dogActivelyHerding || flockPressured || helperActivelyHerding || holding || carrying || Boolean(crossing),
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
      const heldMap = buddyPosition ? attendingHerd?.containment?.positions : companions.state.positions;
      const heldPositions = heldMap ? Object.values(heldMap) : [];
      const posCenter = heldPositions.length
        ? centerOf(heldPositions)
        : flockMotion.get(flockMembership.get(animal.id)).center;
      const holdAnchor = (buddyPosition ? attendingHerd?.containment?.anchor : companions.state.anchor) || posCenter;
      const anchorX = (holdAnchor.x - posCenter.x) * GAMEPLAY.simulation.holdAnchorResponse;
      const anchorZ = (holdAnchor.z - posCenter.z) * GAMEPLAY.simulation.holdAnchorResponse;
      let spreading = false;
      const holdSx =
        sx * separationStrength + csx * Math.max(comfortStrength, GAMEPLAY.simulation.holdComfortSeparationStrength);
      const holdSz =
        sz * separationStrength + csz * Math.max(comfortStrength, GAMEPLAY.simulation.holdComfortSeparationStrength);
      if (crowded && Math.hypot(holdSx, holdSz) > 0.01) {
        // A captured holding patch must not preserve a temporary queue squeeze.
        // Follow the animal's physical spreading step, rather than pulling it
        // back into its crowded admission/arrival position.
        const candidate = {
          x: position.x + (holdSx + anchorX) * dt,
          z: position.z + (holdSz + anchorZ) * dt,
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
        desiredX = (d > 0.055 ? dx * 0.9 : 0) + sx * 0.35;
        desiredZ = (d > 0.055 ? dz * 0.9 : 0) + sz * 0.35;
        const speed = Math.hypot(desiredX, desiredZ);
        if (speed > 0.38) {
          desiredX *= 0.38 / speed;
          desiredZ *= 0.38 / speed;
        }
      } else {
        delete animal.buddyRest;
        desiredX = clamp((position.x - old.x) * 2.6 + sx * 0.35, -1.1, 1.1);
        desiredZ = clamp((position.z - old.z) * 2.6 + sz * 0.35, -1.1, 1.1);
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
        flockPressured ||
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
    animal.browseMoving = Boolean(browse && !browse.resting);
    if (browse) {
      desiredX = browse.x + sx * 0.3 + csx * comfortStrength;
      desiredZ = browse.z + sz * 0.3 + csz * comfortStrength;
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
      const remaining = clamp((carry.until - level.time) / carry.duration, 0, 1);
      const pace =
        carry.speed * (GAMEPLAY.simulation.carryEndFraction + (1 - GAMEPLAY.simulation.carryEndFraction) * remaining);
      const along = desiredX * carry.x + desiredZ * carry.z;
      if (along < pace) {
        desiredX += carry.x * (pace - along);
        desiredZ += carry.z * (pace - along);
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
        if (
          canOccupy(level, animal.x + dx, animal.z + dz, physicalRadius) &&
          (animal.enclosedTarget !== level.target ||
            containsTarget(level.target, { x: animal.x + dx, z: animal.z + dz }, physicalRadius))
        ) {
          moveBody(level, animal, dx, dz, physicalRadius);
          break;
        }
      }
    }
    const travel = Math.hypot(animal.x - old.x, animal.z - old.z);
    if (collision.blockedX) animal.vx = Math.abs(animal.x - old.x) < 1e-6 ? 0 : animal.vx * 0.45;
    if (collision.blockedZ) animal.vz = Math.abs(animal.z - old.z) < 1e-6 ? 0 : animal.vz * 0.45;
    animal.heading = movingHeading(animal, old.heading, travel, dt, animal.x - old.x, animal.z - old.z);
    if ((dogActivelyHerding || flockPressured) && travel > GAMEPLAY.simulation.turnMinimumSpeed * dt) {
      const speed = Math.hypot(animal.vx, animal.vz);
      const duration =
        GAMEPLAY.simulation.carrySeconds + effects.signalBoost * GAMEPLAY.simulation.carryInfluenceSeconds;
      let forward = normal((old.vx || 0) + animal.vx, (old.vz || 0) + animal.vz);
      if (Math.hypot(forward.x, forward.z) < 0.5) forward = normal(animal.vx, animal.vz);
      const pace = Math.min(
        speed,
        clamp(
          speed * GAMEPLAY.simulation.carrySpeedFraction,
          GAMEPLAY.simulation.carryMinimumSpeed,
          GAMEPLAY.simulation.carryMaximumSpeed,
        ),
      );
      if (pace >= GAMEPLAY.simulation.turnMinimumSpeed && Math.hypot(forward.x, forward.z) > 0.5)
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
      canReachDestinationAnimal(level, dog, animal)
    ) {
      admitAnimal(level, animal, events);
    } else if (animal.enclosedTarget === level.target) {
      captureAnimal(level, animal);
    }
  }
  // Resolve only short-range penetration after steering. Preserve the flock's
  // cohesion and shared travel rather than opposing them with a social force.
  const corrected = new Set();
  for (let pass = 0; pass < GAMEPLAY.simulation.spacingIterations; pass++) {
    let moved = 0;
    for (let i = 0; i < active.length; i++) {
      const a = active[i];
      if (a.saved || a.enclosedTarget === level.target) continue;
      for (let j = i + 1; j < active.length; j++) {
        const b = active[j];
        if (b.saved || b.enclosedTarget === level.target) continue;
        const pairSqueeze = Math.max(spacingSqueeze.get(a.id), spacingSqueeze.get(b.id));
        if (pairSqueeze >= 0.999) continue;
        const ra = animalRadius(a),
          rb = animalRadius(b);
        const fullMinimum = ((ra + rb) / CLEARANCE_FRACTION) * (1 + GAMEPLAY.simulation.movingGapFraction);
        const minimum = fullMinimum * (1 - pairSqueeze);
        const dx = b.x - a.x,
          dz = b.z - a.z,
          squared = dx * dx + dz * dz;
        if (squared >= minimum * minimum) continue;
        const d = Math.sqrt(squared),
          overlap = minimum - d;
        const nx = d > 1e-8 ? dx / d : Math.sin((a.id + b.id) * 2.399963),
          nz = d > 1e-8 ? dz / d : Math.cos((a.id + b.id) * 2.399963);
        const ax0 = a.x,
          az0 = a.z,
          bx0 = b.x,
          bz0 = b.z;
        moveBody(level, a, (-nx * overlap) / 2, (-nz * overlap) / 2, ra);
        moveBody(level, b, (nx * overlap) / 2, (nz * overlap) / 2, rb);
        moved = Math.max(moved, Math.hypot(a.x - ax0, a.z - az0), Math.hypot(b.x - bx0, b.z - bz0));
        corrected.add(i);
        corrected.add(j);
        if (a.enclosedTarget === level.target) {
          captureAnimal(level, a);
          break;
        }
        if (b.enclosedTarget === level.target) captureAnimal(level, b);
      }
    }
    if (moved < 1e-5) break;
  }
  for (const index of corrected) {
    const animal = active[index],
      old = snapshot[index];
    const dx = animal.x - old.x,
      dz = animal.z - old.z;
    animal.heading = movingHeading(animal, old.heading, Math.hypot(dx, dz), dt, dx, dz);
  }
  const remainingCohort = prepareWanderCohort(level);
  for (const animal of level.animals)
    if (!animal.saved && animal.wander && !remainingCohort.has(animal.id)) {
      animal.wanderHome = { x: animal.x, z: animal.z };
      delete animal.wander;
    }
  return completeDelivery(level, events, dogCollision);
}
