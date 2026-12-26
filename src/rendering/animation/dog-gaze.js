import motion from '../../assets/actors/dog-motion.json' with { type: 'json' };
import rigSource from '../../assets/actors/dog-rig.json' with { type: 'json' };

const { gaze } = motion;
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

export const createGaze = () => ({
  animal: null,
  watching: false,
  leaning: false,
  side: 0,
  farTime: 0,
  attention: 0,
  head: { angle: 0, rate: 0 },
  chest: { angle: 0, rate: 0 },
  headYaw: 0,
  chestYaw: 0,
});

const gapTo = (animal, { x, z }) => Math.hypot(animal.x - x, animal.z - z);

/**
 * The nearest animal still to be herded within range, or undefined. The dog stays with the one it watches until
 * another is clearly nearer, so that two animals at the same distance don't make it look to and fro.
 */
export function nearestAnimal(look, animals, dog) {
  let watched, nearest;
  let nearestGap = Infinity;
  for (let i = 0; i < animals.length; i++) {
    const animal = animals[i];
    if (animal.saved) continue;
    const gap = gapTo(animal, dog);
    if (gap > gaze.range) continue;
    if ((animal.id ?? i) === look.animal) watched = animal;
    if (gap < nearestGap) {
      nearest = animal;
      nearestGap = gap;
    }
  }
  if (watched && nearestGap > gaze.switchRatio * gapTo(watched, dog)) return watched;
  look.animal = nearest ? (nearest.id ?? animals.indexOf(nearest)) : null;
  return nearest;
}

// Critically damped, so it starts and stops softly. The step is exact at any frame rate.
function ease(turn, goal, limit, frequency, dt) {
  const away = turn.angle - goal;
  const push = turn.rate + frequency * away;
  const keep = Math.exp(-frequency * dt);
  turn.angle = goal + (away + push * dt) * keep;
  turn.rate = (turn.rate - frequency * push * dt) * keep;
  if (Math.abs(turn.angle) > limit) {
    turn.angle = clamp(turn.angle, -limit, limit);
    turn.rate = 0;
  }
}

/**
 * Turn the head towards `lookAt`, at most `headLimit` from the chest. The chest helps with a part of the
 * rest, and only when the animal stays well past that limit. Behind the dog it gives up and looks ahead,
 * so that an animal straight behind can't swing the head from one side to the other.
 *
 * `facing` is the way the drawn body points. `headFree` and `chestFree` (0 to 1) hand the bones over to the poses that move them.
 */
export function updateGaze(look, { x, z, lookAt }, facing, scale, headFree, chestFree, dt) {
  const neck = rigSource.head.pivot[2] * scale;
  const dx = (lookAt?.x ?? 0) - x - neck * Math.sin(facing);
  const dz = (lookAt?.z ?? 0) - z - neck * Math.cos(facing);
  const bearing = lookAt ? wrap(Math.atan2(dx, dz) - facing) : 0;
  const away = Math.abs(bearing);
  look.watching = Boolean(lookAt) && away < (look.watching ? gaze.loseAngle : gaze.noticeAngle);

  const side = Math.sign(bearing);
  const far = look.watching && away > (look.leaning ? gaze.chestRelease : gaze.chestStart) && chestFree > 0;
  const stays = far && side === look.side;
  look.side = side;
  look.farTime = stays ? look.farTime + dt : 0;
  look.leaning = stays && (look.leaning || look.farTime >= gaze.chestDelay);
  const excess = look.leaning ? side * clamp(away - gaze.headLimit, 0, gaze.chestLimit) : 0;
  ease(look.chest, excess, gaze.chestLimit, gaze.chestFrequency, dt);
  look.chestYaw = look.chest.angle * chestFree;

  const goal = look.watching ? clamp(bearing - look.chestYaw, -gaze.headLimit, gaze.headLimit) : 0;
  ease(look.head, goal, gaze.headLimit, gaze.headFrequency, dt);
  look.headYaw = look.head.angle * headFree;
  look.attention += ((look.watching ? headFree : 0) - look.attention) * -Math.expm1(-dt * gaze.headFrequency);
}

/** The head's yaw from the chest: at the animal, or into a turn of the body when it watches none. */
export const gazeYaw = (look, turnYaw) =>
  clamp(look.headYaw + turnYaw * (1 - look.attention), -gaze.headLimit, gaze.headLimit);
