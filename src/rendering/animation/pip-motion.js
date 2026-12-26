import { Matrix4, Quaternion, Vector3 } from 'three';
import motion from '../../assets/actors/dog-motion.json' with { type: 'json' };
import rigSource from '../../assets/actors/dog-rig.json' with { type: 'json' };
import settings from '../../config/gameplay.json' with { type: 'json' };
import { CONFIG_CONTRACTS } from '../../config/contracts.js';
import { resolveConfig } from '../../config/resolve.js';
import { createEars, swingEars } from './dog-ears.js';
import { createGaze, gazeYaw, updateGaze } from './dog-gaze.js';

const GAMEPLAY = resolveConfig(settings, 'gameplay', CONFIG_CONTRACTS.gameplay);
export const DOG_SOCIAL_RADIUS = GAMEPLAY.simulation.dogSocialRadius;
export const BUDDY_BODY_SCALE = GAMEPLAY.simulation.buddyBodyScale;
const { clips, idle, rig: rest, turn: turning, tips, reach, contactRecovery } = motion;
const { stand, sit: sitPose, playBow, lie, scratch: scratchPose, roll: rollPose, walk, gallop, bark } = clips;

// Animation reads authoritative movement in world units/second; only joint-local
// transforms are written. Feet and torso share a +Z-forward, ground-level frame.
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const mix = (a, b, w) => a + (b - a) * w;
const smooth = (x) => {
  const u = clamp(x);
  return u * u * (3 - 2 * u);
};
const follow = (value, target, dt, tau) => mix(value, target, -Math.expm1(-dt / tau));
const STAND = -1,
  SIT = 0,
  BOW = 1,
  LIE = 2,
  SCRATCH = 3,
  ROLL = 4;
const idleClips = [sitPose, playBow, lie, scratchPose, rollPose];
const poseBlend = idle.poseBlend;
const moveBlend = stand.blend;
const tau = Math.PI * 2;
// The reach the gait curves were drawn for.
const gaitReach = -rigSource.leg.lower.pivot[1] - rigSource.leg.paw.pivot[1];
const strideLengthAt = (run) => mix(walk.stride, gallop.stride, run);
const stanceAt = (run) => mix(walk.stance, gallop.stance, run);
const bounceAt = (s, beat) => s.effort * (walk.bounce * Math.cos(2 * beat) + s.run * gallop.bounce * Math.sin(beat));
const rockAt = (s, beat) => gallop.rockPitch * s.run * Math.sin(beat);

export function createPipMotionState(puppy = false, random = null) {
  return {
    puppy,
    time: 0,
    previous: null,
    speed: 0,
    localSpeed: 0,
    turnRate: 0,
    tailTurnRate: 0,
    // Yaw rate of the drawn dog, with the turn into a play bow.
    spin: 0,
    look: createGaze(),
    ears: createEars(),
    // The time since the last pose, for the parts that swing.
    frameTime: 0,
    calm: false,
    stride: 0,
    effort: 0,
    run: 0,
    idle: 0,
    poseIndex: STAND,
    poseWeights: idleClips.map(() => 0),
    blendFrom: idleClips.map(() => 0),
    blendTime: moveBlend,
    poseTime: 0,
    poseDuration: 0,
    bowReturn: STAND,
    bowYaw: 0,
    idleWeight: 0,
    nearAnimal: false,
    nearbyAnimals: new Set(),
    random,
    randomSeed: puppy ? 0x84e1752d : 0x9e3779b9,
    bark: 0,
    barkTime: 0,
    barking: false,
  };
}

function idleRandom(state) {
  if (state.random) return state.random();
  let seed = state.randomSeed;
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  state.randomSeed = seed >>> 0;
  return state.randomSeed / 0x100000000;
}

function startPose(state, pose, bowReturn = STAND) {
  for (let i = 0; i < state.poseWeights.length; i++) state.blendFrom[i] = state.poseWeights[i];
  state.poseIndex = pose;
  state.blendTime = 0;
  state.poseTime = 0;
  state.poseDuration = 0;
  state.bowReturn = bowReturn;
  if (pose === STAND) return;
  const clip = idleClips[pose];
  const [min, max] = clip.hold;
  state.poseDuration = clip.duration * (state.puppy ? idle.puppyHoldScale : 1) * mix(min, max, idleRandom(state));
}

function nextIdlePose(state, rollsOver = true) {
  if (state.poseIndex === SCRATCH) return SIT;
  if (state.poseIndex === BOW && state.bowReturn !== STAND) return state.bowReturn;
  const poses = rollsOver ? [SIT, LIE, ROLL] : [SIT, LIE];
  if (state.nearAnimal) poses.push(BOW);
  if (state.poseIndex === SIT) poses.push(SCRATCH);
  const choices = poses.filter((pose) => pose !== state.poseIndex);
  return choices[Math.floor(idleRandom(state) * choices.length)];
}

function updateIdle(state, sample, dt, activity) {
  const nearbyAnimals = sample.nearbyAnimals;
  const nearAnimal = nearbyAnimals ? nearbyAnimals.length > 0 : sample.nearAnimal === true;
  const arrived = nearbyAnimals
    ? nearbyAnimals.some((id) => !state.nearbyAnimals.has(id))
    : nearAnimal && !state.nearAnimal;
  state.nearAnimal = nearAnimal;
  state.nearbyAnimals.clear();
  if (nearbyAnimals) {
    for (const id of nearbyAnimals) state.nearbyAnimals.add(id);
  }
  const pose = state.poseIndex;
  if (activity > 0.12 || sample.barking || sample.suppressIdlePoses) {
    state.idle = 0;
    if (pose !== STAND) startPose(state, STAND);
  } else if (pose === STAND) {
    if (state.blendTime >= moveBlend) state.idle += dt;
    if (state.idle > (state.puppy ? idle.puppyDelay : idle.adultDelay))
      startPose(state, state.puppy && nearAnimal && idleRandom(state) < idle.arrivalBowChance ? BOW : SIT);
  } else if (pose === BOW && !nearAnimal) {
    startPose(state, nextIdlePose(state, sample.rollsOver));
  } else if (arrived && (pose === SIT || pose === LIE) && state.poseWeights[SCRATCH] === 0) {
    if (idleRandom(state) < idle.arrivalBowChance) startPose(state, BOW, pose === SIT ? LIE : SIT);
  }

  const duration = state.poseIndex === STAND ? moveBlend : poseBlend;
  if (state.blendTime < duration) {
    const previousTime = state.blendTime;
    state.blendTime = Math.min(previousTime + dt, duration);
    const weight = smooth(state.blendTime / duration);
    state.idleWeight = 0;
    for (let i = 0; i < state.poseWeights.length; i++) {
      state.poseWeights[i] = mix(state.blendFrom[i], i === state.poseIndex ? 1 : 0, weight);
      state.idleWeight += state.poseWeights[i];
    }
    dt -= state.blendTime - previousTime;
  }
  if (state.poseIndex === STAND) return;
  state.poseTime += dt;
  if (state.poseTime >= state.poseDuration) startPose(state, nextIdlePose(state, sample.rollsOver));
}

export function updatePipMotion(state, sample, dt, modelScale = state.puppy ? BUDDY_BODY_SCALE : 1, hasChest = false) {
  if (!(dt > 0) || !Number.isFinite(dt)) return state;
  const { x, z, heading = Math.PI / 2 } = sample;
  const speed = Math.hypot(sample.vx || 0, sample.vz || 0);
  const prev = state.previous;
  if (prev && Math.hypot(x - prev.x, z - prev.z) > 3) {
    const { random, randomSeed } = state;
    Object.assign(state, createPipMotionState(state.puppy, random), { randomSeed });
    state.previous = { x, z, heading };
    return state;
  }
  const delta = heading - (prev?.heading ?? heading);
  const rate = Math.atan2(Math.sin(delta), Math.cos(delta)) / dt;
  state.turnRate = follow(state.turnRate, clamp(rate, -9, 9), dt, 0.075);
  state.tailTurnRate = follow(state.tailTurnRate, state.turnRate, dt, tips.tailTurnLag);
  state.speed = follow(state.speed, speed, dt, 0.085);
  const pivotSpeed = Math.abs(state.turnRate) * turning.pivotStrideRate;
  // Keep up with the first accelerating step, then ease back to idle on release.
  const gaitSpeed = Math.max(speed, state.speed);
  state.localSpeed = gaitSpeed / modelScale;
  const activity = state.localSpeed + pivotSpeed;
  // A dog reaches its speed in one step of the simulation. The gait opens up over a moment instead,
  // while the planted paws hold their place, or every paw would jump to a new spot.
  const gather = (value, target) => (target - value > 1e-3 ? follow(value, target, dt, stand.gather) : target);
  state.effort = gather(state.effort, smooth(activity / 0.65));
  const runSpeed = GAMEPLAY.simulation.dogSpeed * (state.puppy ? GAMEPLAY.simulation.buddySpeedFraction : 1);
  state.run = gather(state.run, smooth((gaitSpeed / runSpeed - gallop.blendStart) / gallop.blendSpan));
  // World stride length grows from a four-beat walk into a gathered gallop.
  const strideLength = strideLengthAt(state.run);
  state.stride = (state.stride + (dt * activity) / strideLength) % 1;
  state.time += dt;
  updateIdle(state, sample, dt, activity);
  const bowHeading = sample.bowHeading;
  const deltaToAnimal = Number.isFinite(bowHeading) ? bowHeading - heading : state.bowYaw;
  const facing = Math.atan2(Math.sin(deltaToAnimal), Math.cos(deltaToAnimal));
  const visualTurn = state.poseWeights[BOW] > 0 ? facing * smooth(state.poseWeights[BOW] * playBow.aimGain) : 0;
  // Aim the visual rig without rotating the simulation body or steering input.
  const visualDelta = visualTurn - state.bowYaw;
  const bowTurn = Math.atan2(Math.sin(visualDelta), Math.cos(visualDelta)) * -Math.expm1(-dt / playBow.aimSmoothing);
  state.bowYaw += bowTurn;
  state.spin = state.turnRate + bowTurn / dt;
  state.frameTime = dt;
  state.calm = sample.calm === true;
  // A bow, a scratch and a rollover place the head themselves. The chest bends only over standing or walking legs.
  const [, bow, , scratch, roll] = state.poseWeights;
  const chestFree = !hasChest || state.calm ? 0 : (1 - Math.min(1, state.idleWeight)) * (1 - state.run);
  updateGaze(
    state.look,
    sample,
    heading + state.bowYaw,
    modelScale,
    1 - Math.min(1, bow + scratch + roll),
    chestFree,
    dt,
  );
  if (sample.barking && !state.barking) state.barkTime = 0;
  if (sample.barking) state.barkTime += dt;
  state.barking = Boolean(sample.barking);
  const jaw = sample.barking ? bark.jawBias + bark.jawAmplitude * Math.sin(state.barkTime * bark.frequency) : 0;
  state.bark = follow(state.bark, jaw, dt, bark.smoothing);
  state.previous ??= {};
  state.previous.x = x;
  state.previous.z = z;
  state.previous.heading = heading;
  return state;
}

const target = new Vector3();
const inverse = new Quaternion();
const tuckedPaw = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), rollPose.pawPitch);
const hip = new Vector3();
const rootInverse = new Matrix4();
const localMatrix = new Matrix4();
const boneMatrix = new Matrix4();

// The height row of each bone's skinning matrix, reused between frames.
const heightRows = [];

// The preview sculpts have about 20,000 vertices. Only heights matter here, so this skins one
// coordinate instead of calling `getVertexPosition`, which builds whole matrices per vertex.
function lowestSkinHeight(skin, vertices, toDog) {
  const { position, skinIndex, skinWeight } = skin.geometry.attributes;
  const { bones, boneInverses } = skin.skeleton;
  toDog.multiply(skin.bindMatrixInverse);
  bones.forEach((bone, i) => {
    const e = boneMatrix
      .multiplyMatrices(toDog, bone.matrixWorld)
      .multiply(boneInverses[i])
      .multiply(skin.bindMatrix).elements;
    const row = (heightRows[i] ??= new Float64Array(4));
    row[0] = e[1];
    row[1] = e[5];
    row[2] = e[9];
    row[3] = e[13];
  });
  let lowest = Infinity;
  for (const i of vertices) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    let height = 0;
    for (let slot = 0; slot < 4; slot++) {
      const weight = skinWeight.getComponent(i, slot);
      if (weight === 0) continue;
      const row = heightRows[skinIndex.getComponent(i, slot)];
      height += weight * (row[0] * x + row[1] * y + row[2] * z + row[3]);
    }
    if (height < lowest) lowest = height;
  }
  return lowest;
}

const bodies = new WeakMap();

// All vertices but those of ears with two bones.
function bodyVertices({ geometry, skeleton }) {
  if (bodies.has(geometry)) return bodies.get(geometry);
  const { position, skinIndex, skinWeight } = geometry.attributes;
  const swings = skeleton.bones.some(({ name }) => name === 'EarLeftTip');
  const onEar = skeleton.bones.map(({ name }) => swings && name.startsWith('Ear'));
  const body = [];
  for (let i = 0; i < position.count; i++) {
    let held = 0;
    for (let slot = 0; slot < 4; slot++)
      if (onEar[skinIndex.getComponent(i, slot)]) held += skinWeight.getComponent(i, slot);
    if (held <= 0.5) body.push(i);
  }
  const vertices = Uint32Array.from(body);
  bodies.set(geometry, vertices);
  return vertices;
}

// During a rollover the support transfers from paws to shoulder and back.
// Use the lowest sculpted vertex in the dog's own frame for this brief action.
// Ears that can bend carry nothing, or one that hangs lowest for a moment would hoist the whole dog.
function groundRoll(dog, rig) {
  const skin = dog.userData.skin;
  if (skin) {
    dog.updateWorldMatrix(true, false);
    dog.updateMatrixWorld(true);
    const toDog = localMatrix.copy(dog.matrixWorld).invert().multiply(skin.matrixWorld);
    rig.position.y -= lowestSkinHeight(skin, bodyVertices(skin), toDog);
    return;
  }
  rig.updateWorldMatrix(true, true);
  rootInverse.copy(dog.matrixWorld).invert();
  let lowest = Infinity;
  rig.traverse((joint) => {
    if (!joint.isMesh) return;
    const e = localMatrix.multiplyMatrices(rootInverse, joint.matrixWorld).elements;
    const p = joint.geometry.attributes.position;
    for (let i = 0; i < p.count; i++)
      lowest = Math.min(lowest, e[1] * p.getX(i) + e[5] * p.getY(i) + e[9] * p.getZ(i) + e[13]);
  });
  rig.position.y -= lowest;
}

// Keep a loaded paw at touchdown while the torso accelerates or changes heading.
// Carry the placement correction out through swing so lift-off stays continuous.
function holdContact(leg, motion, scale, inStance, swing) {
  const foot = leg.target;
  const weight = inStance ? 1 : 1 - smooth(swing);
  // The fore paws settle first as the dog comes to a halt, so that two paws always carry it.
  const settled =
    leg.liftOff == null && motion.effort < (leg.fore ? contactRecovery.settleFore : contactRecovery.settleHind);
  const resting = settled && leg.release.lengthSq() * weight * weight < 1e-8;
  if (!motion.previous || resting || motion.time === 0 || motion.idleWeight > 0.01) {
    leg.planted = false;
    leg.liftOff = null;
    leg.release.set(0, 0);
    return;
  }
  const { x, z, heading } = motion.previous;
  const sin = Math.sin(heading),
    cos = Math.cos(heading);
  if (settled) {
    // Step back under the body instead of snapping there.
    if (!leg.planted) {
      const px = foot.x + leg.release.x * weight,
        pz = foot.z + leg.release.y * weight;
      leg.anchor.set(x + (px * cos + pz * sin) * scale, z + (pz * cos - px * sin) * scale);
    }
    leg.liftOff = motion.time;
  }
  if (leg.liftOff != null && motion.time - leg.liftOff >= contactRecovery.duration) leg.liftOff = null;
  if (inStance && !leg.planted && leg.liftOff == null) {
    leg.anchor.set(x + (foot.x * cos + foot.z * sin) * scale, z + (foot.z * cos - foot.x * sin) * scale);
  }
  if (inStance || leg.liftOff != null) {
    const dx = (leg.anchor.x - x) / scale,
      dz = (leg.anchor.y - z) / scale;
    leg.release.set(dx * cos - dz * sin - foot.x, dx * sin + dz * cos - foot.z);
    // A sudden direction change can consume the stance allowance mid-step.
    // Lift from the world anchor and converge on the moving gait target. A paw left behind has less
    // allowance, because it still has the rest of its stance to travel back.
    const { stanceAllowance, trailAllowance } = contactRecovery;
    if (leg.planted && (leg.release.lengthSq() > stanceAllowance ** 2 || leg.release.y < -trailAllowance))
      leg.liftOff = leg.contactTime;
    if (leg.liftOff != null) {
      const progress = clamp((motion.time - leg.liftOff) / contactRecovery.duration);
      const carry = 1 - smooth(progress);
      foot.x += carry * leg.release.x;
      foot.z += carry * leg.release.y;
      // A paw that is nearly in place already only shuffles.
      const height = contactRecovery.lift * Math.min(1, leg.release.length() / contactRecovery.trailAllowance);
      foot.y += height * Math.sin(Math.PI * progress) ** 2;
      leg.release.set(0, 0);
      leg.planted = false;
      return;
    }
    leg.contactTime = motion.time;
  }
  foot.x += leg.release.x * weight;
  foot.z += leg.release.y * weight;
  leg.planted = inStance;
}

function plantLeg(leg, x, y, z, rig, fold, scratch, scratchBeat) {
  target.set(x, y, z).sub(rig.position).applyQuaternion(inverse).sub(leg.upper.position);
  // During a roll the paws curl towards the chest and travel with the body.
  target.x = mix(target.x, leg.side * rollPose.pawOut, fold);
  target.y = mix(target.y, rollPose.pawDrop, fold);
  target.z = mix(target.z, leg.fore ? rollPose.foreReach : rollPose.hindReach, fold);
  if (!leg.fore && leg.side > 0) {
    target.y = mix(target.y, scratchPose.pawUp + scratchPose.pawUpAmplitude * scratchBeat, scratch);
    target.z = mix(target.z, scratchPose.pawForward + scratchPose.pawForwardAmplitude * scratchBeat, scratch);
    target.x += scratch * scratchPose.pawOut;
  }
  const down = Math.hypot(target.x, target.y);
  const distance = Math.max(0.025, easeReach(Math.hypot(down, target.z), leg.upperLength + leg.lowerLength));
  // Two equal links: reverse the elbow bend on hind legs so the stifle leads.
  const bend = (leg.fore ? 1 : -1) * Math.acos(clamp(distance / (2 * leg.upperLength), -1, 1));
  leg.upper.rotation.order = 'ZXY';
  leg.upper.rotation.z = Math.atan2(target.x, -target.y);
  leg.upper.rotation.x = -Math.atan2(target.z, down) + bend;
  leg.lower.rotation.x = -2 * bend;
  leg.paw.quaternion
    .copy(rig.quaternion)
    .multiply(leg.upper.quaternion)
    .multiply(leg.lower.quaternion)
    .invert()
    .slerp(tuckedPaw, fold);
}

// Lateral-sequence walk (hind then fore); gallop gathers the hind pair
// and extends the fore pair, retaining a small left/right lead.
function phaseOffset(leg, run) {
  const left = leg.side < 0;
  const walkOffset = (left ? 0 : walk.rightOffset) + (leg.fore ? walk.foreOffset : 0);
  const gallopOffset = (leg.fore ? gallop.foreOffset : 0) + (left ? 0 : gallop.rightOffset);
  const phaseDelta = gallopOffset - walkOffset;
  return walkOffset + run * (phaseDelta - Math.round(phaseDelta));
}

// Shorten the inside stride on arcs. A pivot sends the inside feet backwards.
function strideRatioOf(leg, s, activity) {
  const travel = s.localSpeed - leg.side * turning.insideStride * s.turnRate;
  return clamp(travel / activity, -1, 1.4);
}

// A leg with links that fit its sculpt has less reach than the gait needs. As in a real dog,
// the shoulder blade or hip slides over the ribs towards the paw to make up for it.
function hipSlide(leg, ahead, effort) {
  const stretch = clamp(ahead / reach.fullStretch, -1, 1);
  return (gaitReach - leg.upperLength - leg.lowerLength) * effort * stretch * (1.5 - 0.5 * stretch * stretch);
}

// How far the body rides below its usual height, `ride`, so that every paw stays within easy reach for its
// whole stance. A stance reaches furthest at touchdown and lift-off, so only those two moments
// count. They depend on the gait and not on the current phase, which keeps the body level: lowering
// it frame by frame for whichever leg runs out would jerk every knee.
function gaitCrouch(legs, s, ride, lean, backLength, activity) {
  const stance = stanceAt(s.run);
  const placement = (strideLengthAt(s.run) * stance * s.effort) / 2;
  let crouch = 0;
  for (const leg of legs) {
    const { x, z } = leg.upper.position;
    const restZ = leg.restZ * backLength;
    const ahead = placement * Math.abs(strideRatioOf(leg, s, activity));
    // A turned chest carries its shoulder away from the paw.
    const along = ahead - hipSlide(leg, ahead, s.effort) + Math.abs(z - restZ);
    const across =
      Math.abs((placement * restZ * s.turnRate) / activity) +
      Math.abs(x) * (1 - Math.cos(lean)) +
      Math.abs(x - leg.restX);
    const span = reach.stance * (leg.upperLength + leg.lowerLength);
    const height = Math.sqrt(Math.max(0, span * span - along * along - across * across));
    const touchdown = -phaseOffset(leg, s.run);
    for (let end = 0; end < 2; end++) {
      const beat = (touchdown + end * stance) * tau;
      const hipHeight = ride - rest.footHeight + bounceAt(s, beat) - z * Math.sin(rockAt(s, beat)) + x * Math.sin(lean);
      crouch = Math.max(crouch, hipHeight - height);
    }
  }
  return crouch;
}

// The knee of a straight leg turns infinitely fast as its paw comes closer, so a paw that is
// swinging out of reach eases towards full length instead of stopping dead at it.
function easeReach(distance, length) {
  const start = reach.straighten * length;
  const room = (reach.straight - reach.straighten) * length;
  return distance > start ? start - room * Math.expm1((start - distance) / room) : distance;
}

const early = (weight) => weight * (2 - weight);

// The tip repeats the wag of the root a moment later and swings a little wider. A delay in time,
// not in frames, looks the same at any frame rate. A tail with a tip is a long brush, so near the
// floor its root lifts and its tip curls up until it rests there.
function poseTailTip(tail, tip, s, beat, wag, frequency, amplitude) {
  const [seated, , lay, scratch] = s.poseWeights;
  // Early on the way down and late on the way up, or the brush dips into the floor between poses.
  const sit = early(seated + scratch),
    down = early(lay);
  const lateWag = Math.sin(Math.max(0, s.time - tips.tailDelay) * frequency);
  const turnLag = clamp((s.tailTurnRate - s.turnRate) / turning.normalizedRate, -1, 1);
  tail.rotation.x += sitPose.tailLift * sit + lie.tailLift * down;
  tip.rotation.set(
    sitPose.tailTipPitch * sit + lie.tailTipPitch * down + tips.tailBounce * s.effort * Math.sin(beat - tips.tailPhase),
    amplitude * (tips.tailSwing * lateWag - wag) + turnLag * turning.tailYaw,
    0,
  );
}

const chestTurn = new Quaternion();
const tailBend = new Quaternion();
const sideways = new Vector3(1, 0, 0);
// Models without a chest bone can't bend their back.
const unbent = { pitch: 0, chestPitch: 0, headDrop: 0, tailPitch: 0, tailTipPitch: 0 };

const carry = (position, pivot) => {
  position.z -= pivot;
  position.applyQuaternion(chestTurn);
  position.z += pivot;
};

// Swing the head and the shoulders round with the chest. The paws stay where the gait puts them.
function turnChest(chest, yaw, pitch, head, legs, backLength) {
  if (!chest) return;
  chest.rotation.set(pitch, yaw, 0);
  const pivot = chest.position.z * backLength;
  chestTurn.setFromEuler(chest.rotation);
  for (const { fore, upper, restX, restZ } of legs)
    if (fore) carry(upper.position.set(restX, 0, restZ * backLength), pivot);
  carry(head.position, pivot);
  head.quaternion.premultiply(chestTurn);
}

// A dog on its back stretches its tail out along the floor. Bending each bone before it wags keeps the wag level there.
function layTail(tail, tip, { tailPitch, tailTipPitch }, flat) {
  tail.quaternion.multiply(tailBend.setFromAxisAngle(sideways, tailPitch * flat));
  tip.quaternion
    .premultiply(tailBend.invert())
    .multiply(tailBend.setFromAxisAngle(sideways, (tailPitch + tailTipPitch) * flat));
}

export function applyDogPose(dog) {
  const s = dog.userData.motion;
  const { rig, body, chest, head, jaw, tail, tailTip, ears, earTips, legs } = dog.userData.parts;
  const [seated, bow, lay, scratch, roll] = s.poseWeights;
  const sit = seated + scratch;
  const fold = smooth(roll / rollPose.foldThreshold);
  const beat = s.stride * tau,
    scratchBeat = Math.sin(s.time * scratchPose.frequency);
  const turn = clamp(s.turnRate / turning.normalizedRate, -1, 1);
  const lean = -turn * smooth(s.speed / turning.leanSpeed) * turning.leanAmount;
  // The back lengthens between hind push-off and fore touchdown.
  const extension = (1 + Math.cos(beat - tau * gallop.extensionPhase)) / 2;
  const backLength = 1 + s.run * mix(...gallop.backScale, extension);
  body.scale.z = backLength;
  tail.position.z = rigSource.tail.pivot[2] * backLength;
  const ride =
    rest.height -
    gallop.shoulderDrop * s.run -
    sit * sitPose.height -
    lay * lie.height -
    bow * playBow.height -
    rollPose.height * roll -
    rollPose.heightArc * Math.sin(Math.PI * roll) ** 2;
  rig.position.y = ride + bounceAt(s, beat);
  // Shorter hind legs can't raise the rump as far. Lowering the whole dog instead would bury its chest.
  const rump = (legs[2].upperLength + legs[2].lowerLength) / gaitReach;
  const pitch = sitPose.pitch * sit + playBow.pitch * rump * bow + rockAt(s, beat);
  const back = chest ? rollPose.back[s.puppy ? 'puppy' : 'adult'] : unbent;
  const flat = smooth((roll - rollPose.flatFrom) / (1 - rollPose.flatFrom));
  rig.rotation.set(pitch + back.pitch * flat, 0, lean + roll * Math.PI);
  head.position.set(
    rigSource.head.pivot[0],
    rigSource.head.pivot[1] -
      s.run * (gallop.headDrop + gallop.headDipExtension * extension) -
      roll * rollPose.headDrop -
      flat * back.headDrop -
      scratch * scratchPose.headDrop,
    rigSource.head.pivot[2] * backLength + gallop.headForward * s.run - scratch * scratchPose.headBack,
  );
  head.rotation.set(
    -pitch * rest.headPitchFollow +
      gallop.headPitch * s.run +
      bark.headPitch * s.bark +
      lie.headPitch * lay +
      rollPose.headPitch * fold +
      // The head keeps its angle to the floor.
      (back.pitch - back.chestPitch) * flat,
    gazeYaw(s.look, turn * turning.headYaw) + scratchPose.headYaw * scratch + rollPose.headYaw * roll,
    scratchPose.headRoll * scratch +
      idle.headSwayAmplitude * Math.sin(s.time * idle.headSwayFrequency) * (1 - s.effort),
  );
  for (const leg of legs) leg.upper.position.z = leg.restZ * backLength;
  turnChest(chest, s.look.chestYaw, back.chestPitch * flat, head, legs, backLength);
  jaw.rotation.x = rest.jawPitch + s.bark * bark.jawPitch + s.run * gallop.jawPitch;
  const wagFrequency = s.puppy ? idle.tailFrequency.puppy : idle.tailFrequency.adult;
  const wagAmplitude = s.puppy ? idle.tailAmplitude.puppy : idle.tailAmplitude.adult;
  const wag = Math.sin(s.time * wagFrequency);
  tail.rotation.set(
    rest.tailPitch +
      sitPose.tailPitch * sit +
      playBow.tailPitch * bow +
      gallop.tailPitch * s.run +
      playBow.tailFlair * wag * bow,
    wag * wagAmplitude + turn * turning.tailYaw,
    0,
  );
  // Only models with bones for the tips have these, so the other dogs pose as before.
  if (tailTip) {
    poseTailTip(tail, tailTip, s, beat, wag, wagFrequency, wagAmplitude);
    layTail(tail, tailTip, back, flat);
  }
  // One bone per ear can't swing, so it keeps to the beat of the gait.
  if (!earTips?.[0])
    ears.forEach((ear, i) => {
      ear.rotation.x =
        gallop.earPitch * s.run +
        rest.earBounce * s.effort * Math.sin(beat + i * rest.earPhase) +
        bark.earPitch * s.bark;
      ear.rotation.z = (i ? -1 : 1) * (playBow.earRoll * bow + rollPose.earRoll * fold);
    });

  inverse.copy(rig.quaternion).invert();
  const activity = Math.max(0.01, s.localSpeed + Math.abs(s.turnRate) * turning.pivotStrideRate);
  rig.position.y -= gaitCrouch(legs, s, ride, lean, backLength, activity);
  for (const leg of legs) {
    const phase = (s.stride + phaseOffset(leg, s.run) + 2) % 1;
    const stance = stanceAt(s.run);
    const swing = clamp((phase - stance) / (1 - stance));
    const strideRatio = strideRatioOf(leg, s, activity);
    const stanceTravel = strideLengthAt(s.run) * stance * s.effort;
    const placement = stanceTravel * (phase < stance ? 0.5 - phase / stance : smooth(swing) - 0.5);
    // Yaw sweeps the fore and hind hips sideways in opposite directions.
    const restZ = leg.restZ * backLength;
    const footX = leg.restX + (placement * restZ * s.turnRate) / activity;
    const arc = Math.sin(Math.PI * swing);
    // Follow through after lift-off, then reach past touchdown during swing. At a walk the paw leaves
    // and meets the ground at the speed of the ground, so its motion has no jolt at either moment.
    const followThrough =
      gallop.followThrough * Math.sin(tau * swing) * s.run * s.effort -
      stanceTravel * (1 / stance - 1) * swing * (1 - swing) * (1 - 2 * swing) * (1 - s.run);
    const poseReach = leg.fore
      ? sitPose.foreReach * sit + lie.foreReach * lay + playBow.foreReach * bow
      : sitPose.hindReach * sit + lie.hindReach * lay + playBow.hindReach * bow;
    const footZ = restZ + (placement + followThrough) * strideRatio + poseReach;
    const lift = arc * arc * s.effort * mix(walk.lift, leg.fore ? gallop.foreLift : gallop.hindLift, s.run);
    const foot = leg.target.set(
      footX + leg.side * (lie.stanceWidth * lay + sitPose.stanceWidth * sit),
      rest.footHeight + lift,
      footZ,
    );
    holdContact(leg, s, dog.scale.x, phase < stance, swing);
    leg.upper.position.z += hipSlide(leg, foot.z - leg.upper.position.z, s.effort);
    // A sudden change of speed or heading can still leave a planted paw further away than the
    // gait puts it. Lower the shoulders just enough to reach it, or the paw would skate.
    // The follow-through of a swinging paw may fall short instead, and so may a paw of a dog that
    // runs off out of a sit or lie, or a long stride would pull the body down.
    if (!fold) {
      hip.copy(leg.upper.position).applyQuaternion(rig.quaternion);
      const span = (reach.straighten * (leg.upperLength + leg.lowerLength)) ** 2;
      const along = foot.z - followThrough * strideRatio - poseReach * s.effort - hip.z;
      const vertical = Math.sqrt(Math.max(0, span - (foot.x - hip.x) ** 2 - along ** 2));
      rig.position.y -= Math.max(0, rig.position.y + hip.y - rest.footHeight - vertical);
    }
  }
  for (const leg of legs) {
    const { x, y, z } = leg.target;
    plantLeg(leg, x, y, z, rig, fold, scratch, scratchBeat);
  }
  if (earTips?.[0]) swingEars(s.ears, dog.userData.parts, s.spin, s.speed / dog.scale.x, roll, s.calm, s.frameTime);
  if (roll > 0) groundRoll(dog, rig);
  s.frameTime = 0;
}

export function updatePipPose(dog, sample, dt) {
  if (!(dt > 0) || !Number.isFinite(dt)) return;
  const { motion, parts } = dog.userData;
  updatePipMotion(motion, sample, dt, dog.scale.x, Boolean(parts.chest));
  applyDogPose(dog);
}
