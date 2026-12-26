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
const swing = () => ({ angle: point(), rate: point() });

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

const smooth = (x) => {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
};

const turnBy = (vector) => {
  const size = Math.hypot(...vector);
  return new Quaternion().setFromAxisAngle(new Vector3(...vector).divideScalar(size), size);
};
const placeOf = ({ from, by, root, tip }) => ({ from, by, root: turnBy(root), tip: turnBy(tip) });
const leftSide = placeOf(spring.rollover.leftSide);
const leftBack = placeOf(spring.rollover.leftBack);
const rightBack = placeOf(spring.rollover.rightBack);

function lay(ear, tip, place, roll) {
  const weight = smooth((roll - place.from) / (place.by - place.from));
  if (weight === 0) return;
  ear.quaternion.slerp(place.root, weight);
  tip.quaternion.slerp(place.tip, weight);
}

// The ground leaves the ears of a dog on its side or back no room to hang, so there each has a fixed place, clear of
// the skull and the floor. Every rollover goes over the left side, where that ear lies along the head. On the back
// both fall open to the sides. The springs move the ears before and after.
function layEars([left, right], [leftTip, rightTip], roll) {
  lay(left, leftTip, leftSide, roll);
  lay(left, leftTip, leftBack, roll);
  lay(right, rightTip, rightBack, roll);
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
 * `spin` is the yaw rate of the whole dog and `ahead` its speed, in the dog's own size. `roll` is how far
 * the dog has rolled over, from 0 to 1.
 */
export function swingEars(state, { rig, head, ears, earTips }, spin, ahead, roll, calm, dt) {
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
  layEars(ears, earTips, roll);
}
