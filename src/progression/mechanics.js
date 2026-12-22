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

// One scan serves every mechanic: meadows are generated in order, once each, and a mechanic's first meadow is
// recorded the moment a meadow uses it. Generating a meadow costs a few milliseconds on a desktop, so the scan is
// done in steps (`scanNextMeadow`) while the landing screen is idle, and a meadow that is started sooner finishes
// only what it needs, never past its own index: only earlier meadows can make it "not the first".
const firstMeadows = new Map();
let scanned = 0;

/** Generates the next meadow in the scan. Returns true while there is more to scan (a mechanic still unplaced). */
export function scanNextMeadow() {
  if (scanned > MAX_LEVEL_INDEX || firstMeadows.size === Object.keys(MECHANICS).length) return false;
  const level = createLevel(scanned);
  for (const [mechanic, uses] of Object.entries(MECHANICS))
    if (!firstMeadows.has(mechanic) && uses(level)) firstMeadows.set(mechanic, scanned);
  scanned++;
  return scanned <= MAX_LEVEL_INDEX && firstMeadows.size < Object.keys(MECHANICS).length;
}

/** The 0-based index of the first meadow that uses `mechanic`, or null when no meadow in the campaign does. */
export function firstMeadowWith(mechanic) {
  if (!MECHANICS[mechanic]) throw new Error(`Unknown mechanic: ${mechanic}`);
  while (!firstMeadows.has(mechanic) && scanNextMeadow());
  return firstMeadows.get(mechanic) ?? null;
}

/**
 * The mechanics to teach on this meadow: those introduced here that the player has not yet got past. A meadow
 * counts as got past once it is completed, so replaying a finished meadow stays quiet. A mechanic the meadow does
 * not use is skipped without scanning anything.
 */
export function mechanicsToTeach(level, profile) {
  if (profile?.completedLevels?.includes(level.index)) return [];
  return Object.entries(MECHANICS)
    .filter(([mechanic, uses]) => {
      if (!uses(level)) return false;
      while (!firstMeadows.has(mechanic) && scanned <= level.index) scanNextMeadow();
      return firstMeadows.get(mechanic) === level.index;
    })
    .map(([mechanic]) => mechanic);
}
