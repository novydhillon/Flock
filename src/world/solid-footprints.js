// Ground radii per render scale; crowns and gameplay clearance remain caller-owned.
// Inside the fence `canOccupy` already keeps obstacles further apart than these footprints.
export const TREE_FOOTPRINT = 0.75;
export const ROCK_FOOTPRINT = 1.03;
export const INTERIOR_TREE_SCALE = 1.45;

export function solidObjectsOverlap(a, radiusA, b, radiusB) {
  return Math.hypot(a.x - b.x, a.z - b.z) < radiusA + radiusB;
}
