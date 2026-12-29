import { CONFIG_CONTRACTS } from '../config/contracts.js';
import { animalRadius, movingHeading } from './animal-size.js';
import { updateRelaxation } from './herd-behavior.js';
import {
  targetFootprint,
  targetLocalPoint,
  targetWorldPoint,
  moveBody,
  canOccupy,
  hasClearGroundPath,
  containsTarget,
} from '../world/world.js';
import settings from '../config/gameplay.json' with { type: 'json' };
import { resolveConfig } from '../config/resolve.js';
const GAMEPLAY = resolveConfig(settings, 'gameplay', CONFIG_CONTRACTS.gameplay);

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function clearBodyPath(start, goal, animal, saved, margin) {
  const dx = goal.x - start.x,
    dz = goal.z - start.z,
    lengthSquared = dx * dx + dz * dz;
  return saved.every((other) => {
    if (other === animal) return true;
    const t = lengthSquared ? clamp(((other.x - start.x) * dx + (other.z - start.z) * dz) / lengthSquared, 0, 1) : 0;
    return (
      Math.hypot(other.x - start.x - t * dx, other.z - start.z - t * dz) >=
      animalRadius(animal) + animalRadius(other) + margin
    );
  });
}

// Reserve the next shelf from the back corners inward on admission, using the
// incoming body's diameter. Filling edges toward the centerline avoids
// cross-traffic in front of the doorway so later arrivals enter without jamming.
function arrivalPlace(level, animal) {
  const radius = animalRadius(animal),
    extent = targetFootprint(level.target).halfLength;
  const diameter = 2 * radius + 0.25,
    width = 2 * extent - 1.4;
  const packing = (level.savedPacking ||= { left: 0, right: width, row: 0, height: 0, flip: false });
  if (packing.left + diameter > packing.right) {
    packing.row += packing.height;
    packing.left = 0;
    packing.right = width;
    packing.height = 0;
  }
  const forward = extent - 0.7 - packing.row - diameter / 2;
  let lateral;
  if (packing.flip) {
    lateral = -extent + 0.7 + packing.right - diameter / 2;
    packing.right -= diameter;
  } else {
    lateral = -extent + 0.7 + packing.left + diameter / 2;
    packing.left += diameter;
  }
  packing.flip = !packing.flip;
  packing.height = Math.max(packing.height, diameter);
  return { forward, lateral, point: targetWorldPoint(level.target, forward, lateral) };
}

// One short out-and-back browse per four-second slot. Only an asleep animal
// is selected; a blocked attempt waits for its next slot instead of searching.
function browseRestingAnimal(level, animal, saved, index, dt, time) {
  const slot = Math.floor(time / 4);
  if (level.savedBrowseTurn?.slot !== slot)
    level.savedBrowseTurn = { slot, index: slot % saved.length, claimed: false };
  const turn = level.savedBrowseTurn;
  if (!animal.savedBrowse && !turn.claimed && turn.index === index && animal.savedBrowseSlot !== slot) {
    animal.savedBrowseSlot = slot;
    const angle = animal.id * 2.399963229728653 + slot;
    const start = { x: animal.x, z: animal.z };
    for (let direction = 0; direction < 8; direction++) {
      const heading = angle + (direction * Math.PI) / 4;
      const goal = { x: start.x + Math.sin(heading) * 0.08, z: start.z + Math.cos(heading) * 0.08 };
      const radius = animalRadius(animal);
      // Reserve the whole tiny segment, including the return, against bodies.
      const clear = clearBodyPath(start, goal, animal, saved, 0.005);
      if (
        clear &&
        containsTarget(level.target, goal, radius) &&
        canOccupy(level, goal.x, goal.z, radius) &&
        hasClearGroundPath(level, start, goal, radius)
      ) {
        animal.savedBrowse = { start, goal, returning: false };
        turn.claimed = true;
        break;
      }
    }
    if (!turn.claimed) turn.index = (index + 1) % saved.length;
  }
  const browse = animal.savedBrowse;
  animal.vx = animal.vz = 0;
  if (!browse) return;
  const goal = browse.returning ? browse.start : browse.goal;
  const d = distance(animal, goal),
    travel = Math.min(d, 0.12 * dt);
  const point =
    d > 1e-9
      ? { x: animal.x + ((goal.x - animal.x) * travel) / d, z: animal.z + ((goal.z - animal.z) * travel) / d }
      : goal;
  const radius = animalRadius(animal);
  if (
    !saved.every((other) => other === animal || distance(point, other) >= radius + animalRadius(other) + 0.005) ||
    !containsTarget(level.target, point, radius) ||
    !canOccupy(level, point.x, point.z, radius) ||
    !hasClearGroundPath(level, animal, point, radius)
  ) {
    delete animal.savedBrowse;
    return;
  }
  animal.vx = (point.x - animal.x) / dt;
  animal.vz = (point.z - animal.z) / dt;
  animal.x = point.x;
  animal.z = point.z;
  if (d <= travel + 1e-9) {
    if (!browse.returning) browse.returning = true;
    else delete animal.savedBrowse;
  }
  if (!browse.returning) animal.heading = movingHeading(animal, animal.heading, travel, dt);
}

// Delivered animals keep gently milling inside the pen while the recovery
// countdown runs. Their moving target is expressed in pen-local coordinates,
// so rotated goals have the same clearance and the open entrance stays closed
// to saved bodies. Settled browsing is staggered and clearance-checked.
export function roamSavedAnimals(level, dt, phaseTime, includeEnclosed = false) {
  if (dt <= 0) return;
  const shape = targetFootprint(level.target);
  const eligible = (a) => a.saved || (includeEnclosed && a.enclosedTarget === level.target);
  const saved = level.animals.filter(eligible);
  const smallest = Math.min(...saved.map(animalRadius));
  const packed = level.target.restingPlaces?.length === level.animals.length;
  for (const [index, animal] of saved.entries()) {
    // A blocked arrival gets at most one local retry per reservation epoch.
    // Between retries, only nearby crowd changes wake the steering work.
    const epoch = Math.floor((phaseTime + ((animal.id * 7) % 19)) / GAMEPLAY.saved.reservationSeconds);
    const sleeping = animal.savedRest;
    let retryReservation =
      animal.arrivalRest &&
      animal.arrivalRest.epoch !== epoch &&
      (packed
        ? distance(animal, animal.arrivalRest.point) > 0.12
        : animal.arrivalRest.forward < -(shape.halfLength - animalRadius(animal) - 0.48) * 0.25);
    if (packed && retryReservation) {
      animal.arrivalRest.epoch = epoch;
      // A blocked sleeper has no useful steering work until its route clears.
      retryReservation = clearBodyPath(animal, animal.arrivalRest.point, animal, saved, 0.04);
    }
    if (
      (!retryReservation || animal.savedBrowse) &&
      sleeping &&
      sleeping.length === saved.length &&
      sleeping.every(
        (p, i) =>
          p.id === saved[i].id &&
          (p.id === animal.id ||
            saved[i].savedBrowse ||
            distance(p, saved[i]) < 0.005 ||
            (distance(animal, p) > animalRadius(animal) + animalRadius(saved[i]) + 1 &&
              distance(animal, saved[i]) > animalRadius(animal) + animalRadius(saved[i]) + 1)),
      )
    ) {
      browseRestingAnimal(level, animal, saved, index, dt, phaseTime);
      updateRelaxation(level, animal, 0, dt, undefined, phaseTime);
      continue;
    }
    delete animal.savedBrowse;
    delete animal.savedRest;
    const radius = animalRadius(animal);
    const local = targetLocalPoint(level.target, animal);
    const phase = animal.roamPhase ?? animal.id * 2.399963229728653;
    animal.roamPhase = phase;
    const halfForward = shape.halfLength - radius - 0.48;
    const halfLateral = shape.halfWidth - radius - 0.24;
    // Reserve a quiet patch of available floor, with a long pause before
    // browsing to another patch. Reservations keep arrivals from converging
    // on a shared oscillator and favor space beyond the doorway.
    if (packed) {
      animal.arrivalRest ||= { ...arrivalPlace(level, animal), epoch };
      animal.arrivalRest.epoch = epoch;
    } else if (!animal.arrivalRest || animal.arrivalRest.epoch !== epoch) {
      let best = null,
        bestScore = -Infinity,
        deep = null,
        deepScore = -Infinity;
      // Sample at the smallest radius: a diameter grid can miss free deeper
      // patches between occupied places, leaving a sparse herd at the doorway.
      const spacing = Math.min(GAMEPLAY.saved.patchSpacing, smallest),
        forwardStart = -halfForward;
      for (let forward = forwardStart; forward <= halfForward; forward += spacing)
        for (let lateral = -halfLateral; lateral <= halfLateral; lateral += spacing) {
          const point = targetWorldPoint(level.target, forward, lateral);
          if (!canOccupy(level, point.x, point.z, radius) || !hasClearGroundPath(level, animal, point, radius))
            continue;
          let clearance = Infinity,
            actualClearance = Infinity;
          for (const other of level.animals) {
            if (other === animal || !eligible(other)) continue;
            actualClearance = Math.min(actualClearance, distance(point, other) - radius - animalRadius(other));
            const reserved = other.arrivalRest?.point || other;
            clearance = Math.min(clearance, distance(point, reserved) - radius - animalRadius(other));
          }
          const score =
            Math.min(3, clearance) +
            forward * 0.025 -
            distance(point, animal) * 0.025 +
            Math.sin(phase + forward + lateral + epoch) * 0.04;
          // Keep the doorway free whenever a deeper patch can fit this body.
          if (forward >= -halfForward * 0.25 && actualClearance >= 0 && score > deepScore) {
            deepScore = score;
            deep = { point, forward, lateral, epoch };
          }
          if (score > bestScore) {
            bestScore = score;
            best = { point, forward, lateral, epoch };
          }
        }
      // Overflow sleepers only retry at reservation intervals. Without a newly
      // clear deeper patch, leave an already stationary animal undisturbed.
      if (sleeping && retryReservation && !deep) {
        animal.arrivalRest.epoch = epoch;
        animal.savedRest = sleeping;
        updateRelaxation(level, animal, 0, dt, undefined, phaseTime);
        continue;
      }
      animal.arrivalRest = deep ||
        best || {
          point: { x: animal.x, z: animal.z },
          forward: local.forward,
          lateral: local.lateral,
          epoch,
        };
    }
    const goal = animal.arrivalRest;
    const arrived = Math.hypot(goal.forward - local.forward, goal.lateral - local.lateral) < (packed ? 0.02 : 0.12);
    let vx = arrived ? 0 : (goal.forward - local.forward) * 0.65;
    let vz = arrived ? 0 : (goal.lateral - local.lateral) * 0.65;
    for (const other of level.animals) {
      if (other === animal || !eligible(other)) continue;
      const dx = animal.x - other.x,
        dz = animal.z - other.z,
        d = Math.hypot(dx, dz);
      const separation = radius + animalRadius(other) + (packed ? 0.04 : 0.35);
      if (d > 1e-4 && d < separation) {
        const force = ((separation - d) / d) * 2.5;
        vx += (dx * shape.forward.x + dz * shape.forward.z) * force;
        vz += (dx * shape.side.x + dz * shape.side.z) * force;
      }
    }
    // The entrance is open to incoming flock. Saved animals turn inward before
    // reaching that opening, while still accepting arrivals at the full
    // physical admission boundary.
    const entranceEdge = -shape.halfLength + radius;
    if (local.forward < entranceEdge + 0.45) vx += (entranceEdge + 0.45 - local.forward) * 1.2;
    // Convert the local steering vector to world space, then cap its gentle
    // drift. The contracted target footprint below prevents any route through
    // the open doorway.
    const f = shape.forward,
      s = shape.side;
    let wx = f.x * vx + s.x * vz,
      wz = f.z * vx + s.z * vz;
    const speed = Math.hypot(wx, wz);
    if (speed > GAMEPLAY.saved.maximumSpeed) {
      wx *= GAMEPLAY.saved.maximumSpeed / speed;
      wz *= GAMEPLAY.saved.maximumSpeed / speed;
    }
    const before = { x: animal.x, z: animal.z };
    moveBody(level, animal, wx * dt, wz * dt, radius);
    const crowdEnergy = (point) =>
      level.animals.reduce(
        (sum, other) =>
          other === animal || !eligible(other)
            ? sum
            : sum + Math.max(0, radius + animalRadius(other) + 0.04 - distance(point, other)) ** 2,
        0,
      );
    const priorEnergy = crowdEnergy(before);
    // A crowded admission may already overlap several arrivals. Reducing total
    // penetration permits a physical untangling step even if one individual
    // gap briefly shrinks; a clear start can never create a fresh overlap.
    if (
      crowdEnergy(animal) > priorEnergy + 1e-10 ||
      !(canOccupy(level, animal.x, animal.z, radius) && containsTarget(level.target, animal, radius))
    ) {
      animal.x = before.x;
      animal.z = before.z;
      // A clear animal can still have its social steering pressed into a wall.
      // Take an equally clear step toward its reservation instead of freezing.
      let best = before,
        energy = priorEnergy,
        goalDistance = distance(before, goal.point);
      for (let direction = 0; direction < 16; direction++) {
        const travel = Math.min(0.45, GAMEPLAY.saved.maximumSpeed) * dt;
        const angle = (direction * Math.PI) / 8,
          p = { x: before.x + Math.sin(angle) * travel, z: before.z + Math.cos(angle) * travel };
        if (
          !canOccupy(level, p.x, p.z, radius) ||
          !containsTarget(level.target, p, radius) ||
          !hasClearGroundPath(level, before, p, radius)
        )
          continue;
        const candidate = crowdEnergy(p);
        const remaining = distance(p, goal.point);
        if (candidate < energy - 1e-10 || (Math.abs(candidate - energy) <= 1e-10 && remaining < goalDistance)) {
          best = p;
          energy = candidate;
          goalDistance = remaining;
        }
      }
      animal.x = best.x;
      animal.z = best.z;
    }
    if (distance(animal, before) < 1e-7 || (speed < 0.02 && priorEnergy === 0)) {
      animal.savedRest = saved.map((a) => ({ id: a.id, x: a.x, z: a.z }));
    }
    animal.vx = (animal.x - before.x) / dt;
    animal.vz = (animal.z - before.z) / dt;
    animal.alert = 0;
    updateRelaxation(level, animal, 0, dt, undefined, phaseTime);
    animal.heading = movingHeading(
      animal,
      animal.heading,
      distance(animal, before),
      dt,
      animal.x - before.x,
      animal.z - before.z,
    );
  }
}

/** Advance only the decorative, saved-animal pen roaming. Safe to call after
 * completion: it does not touch result, reward, timer, dog, or unsaved animals. */
export function stepSavedRoaming(level, dt = 1 / 60) {
  dt = clamp(Number(dt) || 0, 0, GAMEPLAY.simulation.maximumStepSeconds);
  if (level.completed && dt > 0) {
    level.savedRoamTime = (level.savedRoamTime ?? (level.time || 0)) + dt;
    roamSavedAnimals(level, dt, level.savedRoamTime);
  }
}
