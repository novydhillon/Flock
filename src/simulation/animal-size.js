import { CONFIG_CONTRACTS } from '../config/contracts.js';
import settings from '../config/gameplay.json' with { type: 'json' };
import { resolveConfig } from '../config/resolve.js';
const GAMEPLAY = resolveConfig(settings, 'gameplay', CONFIG_CONTRACTS.gameplay);
/** Discrete herd variation shared by rendering and physical clearance. */
export const COW_SCALES = Object.freeze([1, 13 / 12, 7 / 6, 1.25]);
export const SPECIES_SIZE = Object.freeze({ sheep: 1.75, cow: 1.5 });
function cowScale(animal) {
  if (animal?.type !== 'cow' || !Number.isFinite(animal.scale)) return 1;
  return COW_SCALES.reduce(
    (best, scale) => (Math.abs(scale - animal.scale) < Math.abs(best - animal.scale) ? scale : best),
    1,
  );
}
export const animalScale = (animal) => (SPECIES_SIZE[animal?.type] ?? 1) * cowScale(animal);
// Clearance permits the owner-approved squeeze; drawn dimensions stay fixed.
export const CLEARANCE_FRACTION = 0.9;
export const animalRadius = (animal) =>
  animal?.type === 'cow'
    ? GAMEPLAY.body.cowRadius * animalScale(animal) * CLEARANCE_FRACTION
    : GAMEPLAY.body.sheepRadius * SPECIES_SIZE.sheep * CLEARANCE_FRACTION;

// Social room uses drawn envelopes; collision clearance stays squeeze-capable.
export const comfortableDistance = (a, b) =>
  ((animalRadius(a) + animalRadius(b)) / CLEARANCE_FRACTION) * (1 + GAMEPLAY.simulation.comfortableGap);

export function movingHeading(animal, previous, travel, dt, dx = animal.vx, dz = animal.vz) {
  const heading = previous ?? 0;
  if (travel < GAMEPLAY.simulation.turnMinimumSpeed * dt || Math.hypot(dx, dz) < 1e-6) return heading;
  const target = Math.atan2(dx, dz);
  const delta = Math.atan2(Math.sin(target - heading), Math.cos(target - heading));
  const limit = travel / (animalRadius(animal) * GAMEPLAY.simulation.turnRadiusFactor);
  return heading + Math.max(-limit, Math.min(limit, delta));
}

export const HERD_SPAWN_REACH = GAMEPLAY.simulation.spawnReach;
export const HERD_SPAWN_SEARCH_REACH = GAMEPLAY.simulation.spawnSearchReach;
