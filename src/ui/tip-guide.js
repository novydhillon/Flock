// Which tip cue to show, and when. It is fed what the player did each playing frame and never touches the DOM,
// the simulation or the clock: `dt` is gameplay time, so a pause, a dialog or a frozen tab adds nothing to a dwell.
//
// A cue is a step. It stays until the player does what it asks, or until `dwellSeconds` of play pass (the fallback
// for a player who cannot or will not do it). Whatever the player already did is remembered for the whole meadow, so
// a step they have already done is skipped instead of flashing up late.

/** The cues of the first meadow, in the order a new player needs them. */
export const BASICS = Object.freeze(['move', 'herd', 'bark']);

/** Play time spent pushing the flock before Herd counts as learnt: a brush against it is not herding. */
export const HERD_SECONDS = 1.5;

/** What a mechanic's tip asks for. A mechanic with no action here has no reliable one, so it only times out. */
const MECHANIC_CUES = Object.freeze({ 'split-trail': 'trail', gate: 'gate' });

/** The cue sequence for the mechanics to teach on a meadow (see `mechanicsToTeach`). */
export function cuesFor(mechanics) {
  return mechanics.flatMap((mechanic) => (mechanic === 'basics' ? BASICS : [MECHANIC_CUES[mechanic]])).filter(Boolean);
}

/**
 * @param {string[]} cues the steps to show, in order
 * @param {number} dwellSeconds how long a step waits for its action before giving way to the next
 */
export function createTipGuide(cues, dwellSeconds) {
  const done = new Set();
  let index = 0;
  let waited = 0;
  let pushing = 0;
  let dismissed = false;

  // Past every step whose action is already done.
  const settle = () => {
    while (index < cues.length && done.has(cues[index])) {
      index++;
      waited = 0;
    }
  };
  settle();

  return {
    /** The cue to show now, or null when there is none (finished, dismissed or nothing to teach). */
    current: () => (dismissed || index >= cues.length ? null : cues[index]),
    /**
     * One frame of play. `actions` names what the player did this frame: any of `move`, `bark`, `gate` and
     * `pushing` (the flock is being pushed; `HERD_SECONDS` of it add up to `herd`). Returns true when the cue
     * changed, so the caller only redraws then.
     */
    step(dt, actions = []) {
      const before = this.current();
      const seconds = Number.isFinite(dt) ? Math.max(0, dt) : 0;
      for (const action of actions) done.add(action);
      if (actions.includes('pushing') && (pushing += seconds) >= HERD_SECONDS) done.add('herd');
      if (index < cues.length && !done.has(cues[index])) {
        waited += seconds;
        if (waited >= dwellSeconds) done.add(cues[index]);
      }
      settle();
      return this.current() !== before;
    },
    /** The player closed the cue: no more cues on this meadow. */
    dismiss() {
      dismissed = true;
    },
  };
}
