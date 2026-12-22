import { createLevel } from '../world/world.js';
import { MAX_LEVEL_INDEX } from '../simulation/delivery.js';

// The mechanics a player has to be taught, each with the test that says a generated meadow uses it. The first
// meadow that passes the test is where the mechanic is introduced, so a tip about it is shown there and nowhere
// else. Deriving that meadow from the generator (rather than keeping a list of numbers) means a generator change
// moves the tip with it.
export const MECHANICS = Object.freeze({
  // Moving, herding and barking: every meadow needs them, so they are introduced on the first one.
  basics: () => true,
  // More than one trail to the pen, so the player has to choose.
  'split-trail': (level) => level.routes.length > 1,
  // A gate the dog opens and closes itself, by touching a switch panel beside it.
  gate: (level) => level.gates.some((gate) => gate.operable),
});

const firstMeadows = new Map();

/** The 0-based index of the first meadow that uses `mechanic`, or null when no meadow in the campaign does. */
export function firstMeadowWith(mechanic) {
  const uses = MECHANICS[mechanic];
  if (!uses) throw new Error(`Unknown mechanic: ${mechanic}`);
  if (!firstMeadows.has(mechanic)) {
    let found = null;
    for (let index = 0; index <= MAX_LEVEL_INDEX && found === null; index++)
      if (uses(createLevel(index))) found = index;
    firstMeadows.set(mechanic, found);
  }
  return firstMeadows.get(mechanic);
}

/**
 * The mechanics to teach on this meadow: those introduced here that the player has not yet got past. A meadow
 * counts as got past once it is completed, so replaying a finished meadow stays quiet.
 */
export function mechanicsToTeach(level, profile) {
  if (profile?.completedLevels?.includes(level.index)) return [];
  return Object.keys(MECHANICS).filter((mechanic) => firstMeadowWith(mechanic) === level.index);
}
