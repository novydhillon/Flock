import assert from 'node:assert/strict';
import { createLevel, stepSimulation, stepSavedRoaming } from '../../src/simulation/simulation.js';
import { roamSavedAnimals } from '../../src/simulation/saved-roaming.js';
import { targetFootprint, targetWorldPoint, containsTarget } from '../../src/world/world.js';
import { animalRadius } from '../../src/simulation/animal-size.js';

export function deliverPen(index, seed = 200, count) {
  const level = createLevel(index, seed);
  if (count !== undefined) level.animals = level.animals.slice(0, count);
  const shape = targetFootprint(level.target);
  Object.assign(level.dog, targetWorldPoint(level.target, -shape.halfLength + 2, 0));
  let time = 0;
  for (const animal of level.animals) {
    Object.assign(animal, targetWorldPoint(level.target, -shape.halfLength + animalRadius(animal) + 0.02, 0), {
      vx: 0,
      vz: 0,
    });
    stepSimulation(level, level.dog, {}, 1 / 60);
    assert.ok(animal.saved, `admitted ${animal.id}`);
    for (let frame = 0; frame < 19; frame++) {
      time += 1 / 60;
      roamSavedAnimals(level, 1 / 60, time);
      confined(level);
    }
  }
  assert.equal(level.result.saved, level.animals.length);
  return level;
}
export function confined(level) {
  for (const animal of level.animals)
    if (animal.saved)
      assert.ok(
        containsTarget(level.target, animal, animalRadius(animal)),
        `level ${level.index + 1}, animal ${animal.id} escaped`,
      );
}
export function overlap(level) {
  let maximum = 0,
    pairs = 0;
  for (let i = 0; i < level.animals.length; i++)
    for (const b of level.animals.slice(i + 1)) {
      const a = level.animals[i];
      const depth = animalRadius(a) + animalRadius(b) - Math.hypot(a.x - b.x, a.z - b.z);
      maximum = Math.max(maximum, depth);
      if (depth > 0.05) pairs++;
    }
  return { maximum, pairs };
}
export function settlePen(level, seconds = 75) {
  for (let frame = 0; frame < seconds * 60; frame++) {
    stepSavedRoaming(level, 1 / 60);
    confined(level);
  }
}
