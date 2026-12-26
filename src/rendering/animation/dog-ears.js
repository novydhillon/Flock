import { Quaternion, Vector3 } from 'three';
import motion from '../../assets/actors/dog-motion.json' with { type: 'json' };

const { ears: spring } = motion;
const STEP = 1 / 240;
const SOFTEN = 0.035;
// A longer frame is a pause or a stall, and says nothing about how the head moved.
const LONGEST_FRAME = 0.1;

const point = () => ({ x: 0, y: 0, z: 0 });
const store = (to, { x, y, z }) => {
  to.x = x;
  to.y = y;
  to.z = z;
};
const swing = () => ({ angle: point(), rate: point(), pushed: { x: 0, y: 0, z: 0, w: 1 } });

export const createEars = () => ({
  // Frames of history: a speed needs two poses of the head.
  known: 0,
  facing: { x: 0, y: 0, z: 0, w: 1 },
  turn: point(),
  sides: [0, 1].map(() => ({
    base: point(),
    speed: point(),
    felt: point(),
    turnFelt: point(),
    root: swing(),
    tip: swing(),
  })),
});

const mix = (a, b, w) => a + (b - a) * w;
const down = new Vector3(0, -1, 0);
const facing = new Quaternion();
const toHead = new Quaternion();
const change = new Quaternion();
const sag = new Vector3();
const turn = new Vector3();
const twist = new Vector3();
const base = new Vector3();
const speed = new Vector3();
const pull = new Vector3();
const along = new Vector3();
const rootPush = new Vector3();
const tipPush = new Vector3();
const axis = new Vector3();
const rootAngle = new Vector3();
const tipAngle = new Vector3();

/** The angular acceleration that a pull on the ear and a turn of the head give a bone pointing along `along`. */
function pushOn(out, reach) {
  out.crossVectors(along, pull).multiplyScalar(reach);
  // The ear stays behind when the head turns. A turn about the bone itself does not bend it.
  axis.copy(twist).addScaledVector(along, -twist.dot(along));
  return out.addScaledVector(axis, -spring.turn);
}

const axes = ['x', 'y', 'z'];

function step(bone, push, carried, { frequency, damping }, calm, dt) {
  const stiffness = frequency * frequency;
  const drag = 2 * (calm ? 1 : damping) * frequency;
  for (const key of axes) {
    const force = push[key] - stiffness * bone.angle[key] - drag * bone.rate[key] - carried[key];
    bone.rate[key] += force * dt;
    bone.angle[key] += bone.rate[key] * dt;
  }
}

const still = Object.freeze(point());
const before = new Vector3();

// Close to `x` while it is small, and never past the limit.
const soft = (x, limit) => limit * Math.tanh(x / limit);

function bend(bone, angle, limit) {
  const size = angle.length();
  if (size < 1e-9) return bone.quaternion.identity();
  return bone.quaternion.setFromAxisAngle(angle.divideScalar(size), soft(size, limit));
}

// The skull lies inwards of a tip that folds down, and below and behind it. About each axis it stops the root
// of that ear on its way there, and leaves the tip what is left of the way.
function restOnSkull(root, tip, side) {
  for (let i = 0; i < 3; i++) {
    const towards = i ? -side : 1;
    const limit = spring.skull[i];
    const near = towards * root.getComponent(i);
    const stopped = near > 0 ? soft(near, limit) : near;
    const reach = stopped + towards * tip.getComponent(i);
    root.setComponent(i, towards * stopped);
    if (reach > 0) tip.setComponent(i, towards * (soft(reach, limit) - stopped));
  }
}

// The head's motion reaches the ears through soft skin. This also spreads a jolt over the same time at any frame rate.
function drag(to, from, now, share, dt) {
  for (const key of axes) {
    const rate = (mix(from[key], now[key], share) - to[key]) / SOFTEN;
    pull[key] = rate;
    to[key] += rate * dt;
  }
}

function swingEar(side, tip, spin, share, calm, dt) {
  if (calm) pull.set(0, 0, 0);
  else {
    drag(side.felt, side.speed, speed, share, dt);
    pull.x += spin * side.felt.z;
    pull.z -= spin * side.felt.x;
  }
  // The dog starts and stops far harder than a real one, so ease the hardest pulls off.
  pull.multiplyScalar(-1 / (1 + pull.length() / spring.maxPull));
  pull.applyQuaternion(toHead).add(sag);

  pushOn(rootPush, spring.root.reach, along.copy(tip.position).normalize());
  const end = tip.userData.flockBoneEnd;
  if (end) along.fromArray(end).normalize();
  pushOn(tipPush, spring.tip.reach, along);
  before.copy(side.root.rate);
  step(side.root, rootPush, still, spring.root, calm, dt);
  // The root carries the tip with it, which lags behind in turn.
  before.sub(side.root.rate).multiplyScalar(-spring.whip / dt);
  step(side.tip, tipPush, before, spring.tip, calm, dt);
}

/**
 * Two hinged, sprung bones per ear that the head drags along. All they feel is the head: how it turns,
 * how its ears speed up in any direction (a sprint, a halt, a corner, the bounce of the gait), and which
 * way is down for it. On a still head they come to rest, so nothing here moves an ear by itself.
 *
 * `spin` is the yaw rate of the whole dog and `ahead` its speed, in the dog's own size.
 */
export function swingEars(state, { rig, head, ears, earTips }, spin, ahead, calm, dt) {
  if (dt > 0) {
    facing.copy(rig.quaternion).multiply(head.quaternion);
    toHead.copy(facing).invert();
    // An ear is firm enough to hold its shape in a slight tilt, and gives way as the head tips over.
    sag.copy(down).applyQuaternion(toHead).sub(down);
    sag.multiplyScalar(spring.gravity * Math.min(1, sag.length()));

    change.copy(state.facing).invert().premultiply(facing);
    if (change.w < 0) change.set(-change.x, -change.y, -change.z, -change.w);
    turn.set(change.x, change.y, change.z).multiplyScalar(2 / dt);
    turn.y += spin;
    turn.applyQuaternion(toHead);

    const stalled = dt > LONGEST_FRAME;
    const time = Math.min(dt, 4 * LONGEST_FRAME);
    const steps = Math.ceil(time / STEP - 1e-6);
    for (let i = 0; i < 2; i++) {
      const side = state.sides[i];
      base.copy(ears[i].position).applyQuaternion(head.quaternion).add(head.position);
      base.applyQuaternion(rig.quaternion).add(rig.position);
      speed.copy(base).sub(side.base).divideScalar(dt);
      speed.x += spin * base.z;
      speed.z += ahead - spin * base.x;
      if (state.known < 2 || stalled) {
        // Without a history there is nothing to compare with, so start from this speed.
        store(side.speed, speed);
        store(side.felt, speed);
        store(side.turnFelt, turn);
        store(state.turn, turn);
      }
      for (let n = 1; n <= steps; n++) {
        const share = n / steps;
        if (calm) twist.set(0, 0, 0);
        else {
          drag(side.turnFelt, state.turn, turn, share, time / steps);
          twist.copy(pull).clampLength(0, spring.maxTurn);
        }
        swingEar(side, earTips[i], spin, share, calm, time / steps);
      }
      store(side.base, base);
      store(side.speed, speed);
    }
    store(state.facing, facing);
    state.facing.w = facing.w;
    store(state.turn, turn);
    state.known = stalled ? 1 : Math.min(2, state.known + 1);
  }
  for (let i = 0; i < 2; i++) {
    const end = earTips[i].userData.flockBoneEnd;
    rootAngle.copy(state.sides[i].root.angle);
    tipAngle.copy(state.sides[i].tip.angle);
    if (end?.[1] < 0) restOnSkull(rootAngle, tipAngle, i ? 1 : -1);
    bend(ears[i], rootAngle, spring.root.limit);
    bend(earTips[i], tipAngle, spring.tip.limit);
  }
}

const sorted = new WeakMap();
const BONES = [
  ['EarLeft', 'EarLeftTip'],
  ['EarRight', 'EarRightTip'],
];

/**
 * The vertices that can carry the dog, and for each side the points that the ear's root and tip hold, in the
 * frame of that bone. An ear without a tip bone can't bend out of the way, so its vertices carry the dog too.
 */
export function sortSkin({ geometry, skeleton, bindMatrix }) {
  if (sorted.has(geometry)) return sorted.get(geometry);
  const { position, skinIndex, skinWeight } = geometry.attributes;
  const names = skeleton.bones.map(({ name }) => name);
  const bones = names.includes('EarLeftTip') ? BONES : [];
  const body = [];
  const ears = bones.map((parts) => parts.map(() => []));
  for (let i = 0; i < position.count; i++) {
    const weight = Object.fromEntries(names.map((name) => [name, 0]));
    for (let slot = 0; slot < 4; slot++)
      weight[names[skinIndex.getComponent(i, slot)]] += skinWeight.getComponent(i, slot);
    const side = bones.findIndex(([root, tip]) => weight[root] + weight[tip] > 0.5);
    if (side < 0) {
      body.push(i);
      continue;
    }
    const [root, tip] = bones[side];
    const part = weight[tip] > weight[root] ? 1 : 0;
    arm.fromBufferAttribute(position, i).applyMatrix4(bindMatrix);
    arm.applyMatrix4(skeleton.boneInverses[names.indexOf(bones[side][part])]);
    ears[side][part].push(arm.x, arm.y, arm.z);
  }
  const parts = {
    body: Uint32Array.from(body),
    ears: ears.map((parts) => parts.map((points) => Float32Array.from(points))),
  };
  sorted.set(geometry, parts);
  return parts;
}

const unbent = new Quaternion();
const bent = new Quaternion();
const headAt = new Vector3();
const hinge = new Vector3();
const outward = new Vector3();
const arm = new Vector3();
const bone = new Quaternion();
const lift = new Quaternion();
const carrier = new Quaternion();

// The smallest turn outwards, about a level axis through the hinge, that takes every point of the bone off the floor.
function turnOffFloor(out, points) {
  let angle = 0;
  // Raising one edge of an ear can lower the other, so look again.
  for (let pass = 0; pass < 3; pass++) {
    const turned = angle;
    for (let i = 0; i < points.length; i += 3) {
      arm.fromArray(points, i).applyQuaternion(bone);
      const ahead = arm.x * outward.x + arm.z * outward.z;
      const reach = Math.hypot(ahead, arm.y);
      const rise = Math.atan2(arm.y, ahead);
      if (hinge.y + reach * Math.sin(rise + turned) >= 0) continue;
      angle = Math.max(angle, Math.asin(Math.min(1, -hinge.y / reach)) - rise);
    }
    if (angle === turned) break;
  }
  return out.setFromAxisAngle(axis.set(-outward.z, 0, outward.x), angle);
}

// `pushed` is how far the floor still holds the bone away from where its springs want it. Starting from there, and
// not from the springs, keeps the ear on one side instead of flipping it over from frame to frame.
function giveWay(joint, pushed, points, dt) {
  bent.copy(pushed).rotateTowards(unbent, spring.release * dt);
  joint.quaternion.premultiply(bent);
  if (points) {
    bone.copy(carrier).multiply(joint.quaternion);
    turnOffFloor(lift, points);
    // From the dog's frame to the frame of the bone that carries this one.
    lift.multiply(carrier).premultiply(change.copy(carrier).invert());
    bent.premultiply(lift).normalize();
    joint.quaternion.premultiply(lift);
  }
  store(pushed, bent);
  pushed.w = bent.w;
}

/**
 * Bends the ears of a dog on its back or side out of the floor, and lets them go back once they are clear of it.
 * `points` are the ears of `sortSkin`, or null for a dog that stands, sits or lies.
 */
export function layEarsOnFloor(state, { rig, head, ears, earTips }, points, dt) {
  facing.copy(rig.quaternion).multiply(head.quaternion);
  headAt.copy(head.position).applyQuaternion(rig.quaternion).add(rig.position);
  for (let i = 0; i < 2; i++) {
    const { root, tip } = state.sides[i];
    carrier.copy(facing);
    hinge.copy(ears[i].position).applyQuaternion(carrier);
    // Away from the skull.
    outward.set(hinge.x, 0, hinge.z).normalize();
    hinge.add(headAt);
    giveWay(ears[i], root.pushed, points?.[i][0], dt);
    carrier.multiply(ears[i].quaternion);
    hinge.add(arm.copy(earTips[i].position).applyQuaternion(carrier));
    giveWay(earTips[i], tip.pushed, points?.[i][1], dt);
  }
}
