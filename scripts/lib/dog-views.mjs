// The camera views and frozen poses of scripts/dog-turnaround.mjs, in game space: +Y up, +Z forward.

/** `from` is the camera direction, `span` the picture height in metres. */
export const VIEWS = {
  front: { from: [0, 0, 1], target: [0, 0.8, 0], span: 1.8 },
  back: { from: [0, 0, -1], target: [0, 0.8, 0], span: 1.8 },
  left: { from: [-1, 0, 0], target: [0, 0.8, -0.07], span: 1.8, aspect: 1.35 },
  right: { from: [1, 0, 0], target: [0, 0.8, -0.07], span: 1.8, aspect: 1.35 },
  top: { from: [0, 1, 0], target: [0, 0.8, -0.07], span: 1.8, aspect: 1.35 },
  isometric: { from: [0.75, 0.55, 1.1], target: [0, 0.78, 0], span: 2 },
  face: { from: [0.35, 0.12, 1.1], target: [0, 1.18, 0.65], span: 1 },
  under: { from: [0.8, -0.9, 0.6], target: [0, 0.6, 0], span: 2.2 },
};

export const SHEET_VIEWS = ['front', 'back', 'left', 'right', 'top', 'isometric'];

const run = (stride) => ({ effort: 1, run: 1, speed: 6, localSpeed: 6, stride, time: 0.2 });

/** Motion state for each frozen moment. `weights` are sit, play bow, lie, scratch and roll. */
export const POSES = {
  stand: {},
  walk: { effort: 1, run: 0, speed: 1.2, localSpeed: 1.2, stride: 0.2, time: 0.2 },
  gallop: run(0.05),
  gather: run(0.6),
  turn: { ...run(0.35), turnRate: 4 },
  sit: { weights: [1], idleWeight: 1 },
  lie: { weights: [0, 0, 1], idleWeight: 1 },
  bow: { weights: [0, 1], idleWeight: 1, time: 0.3 },
  scratch: { weights: [0, 0, 0, 1], idleWeight: 1, time: 0.07 },
  rolling: { weights: [0, 0, 0, 0, 0.5], idleWeight: 0.5 },
  roll: { weights: [0, 0, 0, 0, 1], idleWeight: 1, time: 0.3 },
  bark: { bark: 1, barking: true },
  look: { look: { attention: 1, headYaw: 0.785, chestYaw: 0.436 } },
};
