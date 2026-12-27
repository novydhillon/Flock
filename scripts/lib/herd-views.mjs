// The camera views and frozen poses of scripts/herd-turnaround.mjs, in game space: +Y up, +Z forward.

/** `from` is the camera direction, `span` the picture height in metres. */
export const VIEWS = {
  front: { from: [0, 0, 1], target: [0, 0.5, 0], span: 1.25 },
  back: { from: [0, 0, -1], target: [0, 0.5, 0], span: 1.25 },
  left: { from: [1, 0, 0], target: [0, 0.5, 0.08], span: 1.25, aspect: 1.25 },
  right: { from: [-1, 0, 0], target: [0, 0.5, 0.08], span: 1.25, aspect: 1.25 },
  top: { from: [0, 1, 0], target: [0, 0.5, 0.08], span: 1.25, aspect: 1.25 },
  isometric: { from: [0.75, 0.55, 1.1], target: [0, 0.48, 0.05], span: 1.4 },
  face: { from: [0.45, 0.15, 1.1], target: [0, 0.76, 0.4], span: 0.65 },
};

// A cow is larger than the sheep that the views above frame, and carries its head further forward.
const COW = 1.68;
const COW_FACE = { ...VIEWS.face, target: [0, 1.12, 0.85], span: 1.15 };

/** The view that frames a species. */
export function viewOf(type, name) {
  if (type !== 'cow') return VIEWS[name];
  if (name === 'face') return COW_FACE;
  const { target, span, ...view } = VIEWS[name];
  return { ...view, target: target.map((value) => value * COW), span: span * COW };
}

export const SHEET_VIEWS = Object.keys(VIEWS).slice(0, 6);

/**
 * `speed` in m/s, `turning` in rad/s and `phase` (the point in the stride) set the gait. `state` is the pose state
 * that grazing and herd reactions would leave behind. `bolting` forces the run.
 */
export const POSES = {
  stand: {},
  walk: { speed: 0.9, phase: 0.1 },
  stride: { speed: 0.9, phase: 0.6 },
  trot: { speed: 2.6, phase: 0.2 },
  run: { speed: 4, phase: 0.05, bolting: true },
  gather: { speed: 4, phase: 0.55, bolting: true },
  turn: { speed: 1.2, phase: 0.3, turning: 1.8 },
  pivot: { turning: 2.4, phase: 0.3 },
  start: { speed: 2.2, phase: 0.2, seconds: 0.2 },
  graze: { state: { graze: 1 } },
  chew: { state: { graze: 1, herdPose: { chew: 0.014 } } },
  notice: { state: { herdPose: { weightShift: 0.035, headLift: 0.02, headYaw: 0.2 } } },
  alert: { state: { herdPose: { headLift: 0.055, headYaw: 0.38 } } },
  ear: { state: { herdPose: { ear: 0.23 } } },
  tail: { state: { herdPose: { tail: 0.22 } } },
  blink: { state: { herdPose: { blink: 0.94 } } },
};
