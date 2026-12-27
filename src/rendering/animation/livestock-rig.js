import { Matrix4, Quaternion, Vector3 } from 'three';
import motion from '../../assets/actors/livestock-motion.json' with { type: 'json' };
import { grazingAngle } from './grazing.js';

const { clips, skinned } = motion.livestock;
const TAU = Math.PI * 2;
/** Texels of one bone in the bone texture: the three rows of an affine matrix. */
export const BONE_TEXELS = 3;
const LEGS = ['FL', 'FR', 'BL', 'BR'];
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const mix = (a, b, t) => a + (b - a) * t;
const wave = (cycles) => Math.sin(cycles * TAU);

const X = new Vector3(1, 0, 0),
  Z = new Vector3(0, 0, 1),
  ONE = new Vector3(1, 1, 1),
  turn = new Quaternion(),
  tilt = new Quaternion(),
  hip = new Vector3(),
  knee = new Vector3(),
  foot = new Vector3(),
  reach = new Vector3();

// Angle of a leg link from straight down towards the front, in the animal's side view.
const linkAngle = (vector) => Math.atan2(vector.z, -vector.y);

/**
 * Reads the ADR 0005 skeleton from a loaded model. Bones have neutral rest axes, so a bone is its parent, its offset
 * and its joint. `flockBoneEnd` gives the end of the last bone in a chain and `flockBoneAxis` the hinge of an eyelid.
 */
export function createLivestockRig(type, skeleton) {
  const { bones } = skeleton,
    index = new Map(bones.map((bone, i) => [bone.name, i])),
    joints = skeleton.boneInverses.map((inverse) => new Vector3().setFromMatrixPosition(inverse).negate()),
    order = [],
    visit = (i) => {
      order.push(i);
      for (const child of bones[i].children) if (index.has(child.name)) visit(index.get(child.name));
    };
  visit(index.get('Root'));
  const legs = LEGS.map((name) => {
    const upper = index.get(name + 'Upper'),
      lower = index.get(name + 'Lower'),
      end = joints[lower].clone().add(new Vector3(...bones[lower].userData.flockBoneEnd)),
      thigh = joints[lower].clone().sub(joints[upper]),
      shin = end.clone().sub(joints[lower]),
      whole = end.clone().sub(joints[upper]);
    return {
      upper,
      lower,
      parent: index.get(bones[upper].parent.name),
      offset: joints[upper].clone().sub(joints[index.get(bones[upper].parent.name)]),
      rest: end,
      thigh: thigh.length(),
      shin: shin.length(),
      thighAngle: linkAngle(thigh),
      shinAngle: linkAngle(shin),
      // Knees bend forward and hocks bend back, whichever way they already lean at rest.
      bends: Math.sign(linkAngle(thigh) - linkAngle(whole)) || 1,
    };
  });
  const legBones = new Set(legs.flatMap(({ upper, lower }) => [upper, lower]));
  return {
    type,
    count: bones.length,
    index,
    joints,
    legs,
    // Everything but the legs, parents first. The legs follow the feet instead.
    chain: order
      .filter((i) => !legBones.has(i))
      .map((i) => {
        const parent = index.get(bones[i].parent?.name) ?? -1,
          axis = bones[i].userData.flockBoneAxis;
        return {
          bone: i,
          name: bones[i].name,
          parent,
          offset: joints[i].clone().sub(parent < 0 ? new Vector3() : joints[parent]),
          axis: axis && new Vector3(...axis).normalize(),
          // The pose: turns about X, Y and Z, and a shift from the rest offset.
          x: 0,
          y: 0,
          z: 0,
          shift: new Vector3(),
        };
      }),
    world: bones.map(() => new Matrix4()),
    turns: bones.map(() => new Quaternion()),
  };
}

/** Where a foot is in its stride: `along` from +0.5 (planted ahead) to -0.5 (behind), and `lift` 0 to 1. */
export function footCycle(phase, duty) {
  const at = ((phase % 1) + 1) % 1;
  if (at < duty) return { along: 0.5 - at / duty, lift: 0 };
  const swing = (at - duty) / (1 - duty);
  return { along: swing * swing * (3 - 2 * swing) - 0.5, lift: Math.sin(Math.PI * swing) };
}

function blendGait(gaits, blend) {
  const low = Math.min(Math.floor(blend), gaits.length - 1),
    high = Math.min(low + 1, gaits.length - 1),
    share = blend - low,
    value = (key) => mix(gaits[low][key], gaits[high][key], share);
  return { low: gaits[low], high: gaits[high], share, value };
}

function turnBone(rig, part) {
  const quaternion = rig.turns[part.bone];
  if (part.axis) quaternion.setFromAxisAngle(part.axis, part.x);
  else {
    // Yaw first, then pitch, then roll, as the head turned on the recipe models.
    const { x, y, z } = part;
    const cx = Math.cos(x / 2),
      cy = Math.cos(y / 2),
      cz = Math.cos(z / 2),
      sx = Math.sin(x / 2),
      sy = Math.sin(y / 2),
      sz = Math.sin(z / 2);
    quaternion.set(
      sx * cy * cz + cx * sy * sz,
      cx * sy * cz - sx * cy * sz,
      cx * cy * sz - sx * sy * cz,
      cx * cy * cz + sx * sy * sz,
    );
  }
  const world = rig.world[part.bone];
  reach.copy(part.offset).add(part.shift);
  world.compose(reach, quaternion, ONE);
  if (part.parent >= 0) world.premultiply(rig.world[part.parent]);
}

// Bends a leg's two links so that its hoof lands on the target. A target out of reach pulls the shoulder or hip
// towards it, hidden in the wool, instead of leaving the hoof behind.
function placeLeg(rig, leg) {
  hip.copy(leg.offset).applyMatrix4(rig.world[leg.parent]);
  reach.subVectors(foot, hip);
  const distance = Math.max(reach.length(), 1e-6),
    limit = (leg.thigh + leg.shin) * 0.9995;
  if (distance > limit) hip.addScaledVector(reach, (distance - limit) / distance);
  const span = clamp(distance, Math.abs(leg.thigh - leg.shin) + 1e-4, limit),
    down = Math.hypot(reach.x, reach.y),
    sideways = Math.atan2(reach.x, -reach.y),
    toFoot = Math.atan2(reach.z, down),
    open = Math.acos(clamp((leg.thigh ** 2 + span ** 2 - leg.shin ** 2) / (2 * leg.thigh * span), -1, 1)),
    thighAngle = toFoot + leg.bends * open;
  tilt.setFromAxisAngle(Z, sideways);
  turn.setFromAxisAngle(X, leg.thighAngle - thighAngle).premultiply(tilt);
  rig.world[leg.upper].compose(hip, turn, ONE);
  knee
    .set(0, -Math.cos(thighAngle) * leg.thigh, Math.sin(thighAngle) * leg.thigh)
    .applyQuaternion(tilt)
    .add(hip);
  reach.subVectors(foot, knee).applyQuaternion(tilt.invert());
  tilt.invert();
  turn.setFromAxisAngle(X, leg.shinAngle - Math.atan2(reach.z, -reach.y)).premultiply(tilt);
  rig.world[leg.lower].compose(knee, turn, ONE);
}

/**
 * Poses one animal and writes its skinning matrices to `out` from `offset`, three rows of four numbers per bone.
 * `state` is the pose state that `updateGait`, `updateGrazing` and `updateHerdPose` keep. No allocation per call
 * beyond the small foot-cycle results.
 */
export function poseLivestock(rig, state, index, out, offset) {
  const config = skinned[rig.type],
    { gait } = state,
    { step } = gait,
    herd = state.herdPose ?? {},
    cycle = blendGait(config.gaits, step.blend),
    moving = step.moving,
    still = 1 - gait.moving,
    time = state.herdPoseTime ?? 0,
    personal = index * 0.37,
    feeding = grazingAngle(state, index) / clips.graze.pitch,
    alert = clamp((herd.headLift || 0) / clips.alert.headLift, 0, 1),
    bend = (share) => gait.turn * share,
    beat = step.phase,
    { rest, alert: attention, graze, gestures, bend: bends } = config;

  for (const part of rig.chain) {
    part.x = part.y = part.z = 0;
    part.shift.set(0, 0, 0);
    switch (part.name) {
      case 'Body': {
        const breath = wave(time * rest.breath + personal),
          settle = wave(time * rest.settle + personal * 2) * still * (1 - feeding);
        part.shift.set(
          settle * rest.settleShift,
          breath * rest.breathHeight * still +
            moving * (cycle.value('bob') * bodyBob(cycle, beat) - cycle.value('drop')),
          0,
        );
        part.x =
          gait.lean +
          (herd.weightShift || 0) +
          feeding * graze.bodyPitch +
          moving * cycle.value('pitch') * wave(beat + 0.12) +
          breath * rest.breathPitch * still;
        part.z = settle * rest.settleRoll + moving * cycle.value('roll') * wave(beat);
        break;
      }
      case 'Chest':
        part.x = feeding * graze.chestPitch;
        part.y = bend(bends.chest);
        part.shift.y = -feeding * graze.chestDrop;
        break;
      case 'Neck':
        part.x = feeding * graze.neckPitch - (herd.headLift || 0) * attention.neckLift + nod(cycle, beat) * moving;
        part.y = bend(bends.neck) + (herd.headYaw || 0) * attention.neckShare;
        part.shift.set(0, feeding * graze.neckReach * 0.4, feeding * graze.neckReach);
        break;
      case 'Head':
        part.x =
          feeding * graze.headPitch + (herd.headLift || 0) * attention.headLevel - nod(cycle, beat) * moving * 0.6;
        part.y = (herd.headYaw || 0) * (1 - attention.neckShare) + bend(bends.neck) * 0.4;
        break;
      case 'Jaw':
        part.x = Math.abs(herd.chew || 0) * gestures.jaw;
        part.y = (herd.chew || 0) * gestures.grind;
        break;
      case 'EarL':
      case 'EarR': {
        const side = part.name === 'EarL' ? 1 : -1;
        part.y = side * (cycle.value('ears') * moving * gestures.earBack - alert * attention.ears);
        part.z = side * ((herd.ear || 0) * gestures.earRoll + alert * attention.ears * 0.5);
        break;
      }
      case 'LidL':
      case 'LidR':
        part.x = ((herd.blink || 0) / clips.blink.amplitude) * gestures.lid;
        break;
      case 'Tail1':
        part.x = cycle.value('tail') * moving;
        part.y = (herd.tail || 0) * gestures.tailYaw - bend(bends.tail);
        break;
      case 'Tail2':
        part.x = cycle.value('tail') * moving * 0.4;
        part.y = (herd.tail || 0) * gestures.tailTip;
        break;
    }
    turnBone(rig, part);
  }

  const duty = cycle.value('duty'),
    lift = cycle.value('lift'),
    // A foot moves back under the body as fast as the ground goes by, so it stays where it was put down.
    travel = Math.min(step.travel * duty, config.stride.maxReach * 2);
  rig.legs.forEach((leg, number) => {
    const first = footCycle(beat - cycle.low.offsets[number], duty),
      second = footCycle(beat - cycle.high.offsets[number], duty),
      along = mix(first.along, second.along, cycle.share) * moving,
      swept = clamp(step.sweep * duty, -0.7, 0.7) * along;
    foot.set(
      leg.rest.x + leg.rest.z * swept,
      // A slanted leg stands on the toe or the heel, so the ankle is a little higher.
      mix(first.lift, second.lift, cycle.share) * lift * moving + Math.abs(along) * travel * config.stride.toe,
      leg.rest.z + along * travel - leg.rest.x * swept,
    );
    placeLeg(rig, leg);
  });

  for (let bone = 0; bone < rig.count; bone++) {
    const e = rig.world[bone].elements,
      { x, y, z } = rig.joints[bone];
    for (let row = 0; row < 3; row++) {
      const at = offset + (bone * BONE_TEXELS + row) * 4;
      out[at] = e[row];
      out[at + 1] = e[row + 4];
      out[at + 2] = e[row + 8];
      out[at + 3] = e[row + 12] - (e[row] * x + e[row + 4] * y + e[row + 8] * z);
    }
  }
}

// Walking and trotting rise twice a stride; the bounding run rises once, after the hind feet push off.
const bodyBob = ({ low, high, share }, beat) => {
  const rises = (gait) => (gait.pitch ? wave(beat - 0.1) : wave(beat * 2 + 0.15));
  return mix(rises(low), rises(high), share);
};
const nod = ({ low, high, share, value }, beat) =>
  value('nod') * mix(wave(beat * (low.pitch ? 1 : 2)), wave(beat * (high.pitch ? 1 : 2)), share);
