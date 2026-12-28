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
