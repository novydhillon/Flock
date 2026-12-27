import motion from '../../assets/actors/livestock-motion.json' with { type: 'json' };
import { animalGaitSpeed } from './animal-turn.js';

const { sampleRate, clips, skinned } = motion.livestock;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const smooth = (value, low, high) => {
  const t = clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
};
const turnBetween = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/**
 * The gait of one skinned animal: which legs-pattern it uses, how far through the stride it is and how it leans and
 * bends. It reads simulation values and writes only `state.gait`, so it never changes where an animal goes.
 *
 * `state.gait` holds the live values and `state.gait.step`, a copy taken `sampleRate` times a second. The legs, bob
 * and roll read the copy, which gives the stop-motion cadence. `scale` is the animal's drawn size: a larger animal
 * covers the same ground with fewer strides.
 */
export function updateGait(state, animal, heading, dt, index, scale = 1) {
  const config = skinned[animal.type],
    gait = (state.gait ??= {
      phase: (index * clips.walk.phasePerAnimal) / (2 * Math.PI),
      blend: 0,
      moving: 0,
      pace: 0,
      lean: 0,
      turn: 0,
      travel: 0,
      clock: 0,
      heading,
      step: { phase: 0, blend: 0, moving: 0, travel: 0, sweep: 0 },
    });
  if (!(dt > 0) || !Number.isFinite(dt)) return gait;
  const { gaits, stride, lean, bend } = config,
    ground = Math.hypot(animal.vx || 0, animal.vz || 0) / scale,
    // Turning on the spot steps at a walk without going anywhere.
    speed = animalGaitSpeed({ vx: animal.vx || 0, vz: animal.vz || 0 }, state.turnSpeed || 0) / scale,
    ease = (rate) => 1 - Math.exp(-dt * rate);
  let target = 0;
  for (let i = 1; i < gaits.length; i++)
    target += smooth(ground, gaits[i].from - stride.blendWidth / 2, gaits[i].from + stride.blendWidth / 2);
  if (animal.wander?.bolting) target = gaits.length - 1;
  gait.blend += (target - gait.blend) * ease(stride.blendRate);
  gait.moving += (smooth(speed, 0.05, 0.4) - gait.moving) * ease(stride.easeRate);
  const length = stride.base + stride.perSpeed * speed;
  gait.phase = (gait.phase + (speed / length) * dt) % 1;
  // The ground covered in one stride: less than its length while part of the stepping only turns the animal.
  gait.travel = ground * (length / Math.max(speed, 1e-6));
  gait.lean += (clamp((ground - gait.pace) * lean.perSpeed, -lean.max, lean.max) - gait.lean) * ease(stride.easeRate);
  gait.pace += (ground - gait.pace) * ease(4);
  const rate = clamp(turnBetween(gait.heading, heading) / dt, -bend.max, bend.max);
  gait.turn += (rate - gait.turn) * ease(bend.rate);
  gait.heading = heading;
  gait.clock += dt;
  if (gait.clock >= 1 / sampleRate || !gait.sampled) {
    gait.clock %= 1 / sampleRate;
    gait.sampled = true;
    const { step } = gait;
    step.phase = gait.phase;
    step.blend = gait.blend;
    step.moving = gait.moving;
    step.travel = gait.travel;
    // Seconds a stride lasts times the turn rate: how far a planted foot sweeps round the body.
    step.sweep = speed > 0.05 ? gait.turn * (length / speed) : 0;
  }
  return gait;
}

/** Which model variant an animal is: seeded per level, stable while the herd moves and is culled. */
export function livestockVariant(type, seed, id) {
  let value = seed ^ 0x57_4f_4f_4c;
  for (const char of String(id)) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  value = Math.imul(value ^ (value >>> 16), 0x85ebca6b);
  value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35);
  return ((value ^ (value >>> 16)) >>> 0) % skinned[type].variants.length;
}
