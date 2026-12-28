import test from 'node:test';
import assert from 'node:assert/strict';
import { createLevel, targetFootprint, targetWorldPoint } from '../src/world/world.js';
import { roamSavedAnimals } from '../src/simulation/saved-roaming.js';
import { animalRadius } from '../src/simulation/animal-size.js';

test('rest reservations find spaces between the former coarse patches', () => {
  const level = createLevel(7, 200);
  const animal = { ...level.animals[0], type: 'sheep', saved: true, ...level.target };
  const radius = animalRadius(animal),
    shape = targetFootprint(level.target);
  const hf = shape.halfLength - radius - 0.48,
    hl = shape.halfWidth - radius - 0.24;
  const blockers = [];
  for (let f = -hf; f <= hf; f += 2.3)
    for (let l = -hl; l <= hl; l += 2.3)
      blockers.push({ ...animal, id: blockers.length + 100, ...targetWorldPoint(level.target, f, l) });
  level.animals = [animal, ...blockers];
  roamSavedAnimals(level, 1 / 60, 0);
  const clearance = Math.min(
    ...blockers.map((b) => Math.hypot(animal.arrivalRest.point.x - b.x, animal.arrivalRest.point.z - b.z) - radius * 2),
  );
  assert.ok(clearance > -0.8, `reservation clearance ${clearance}`);
});

test('a crowded deep floor can reserve the front overflow strip', () => {
  const level = createLevel(7, 200);
  const animal = { ...level.animals[0], type: 'sheep', saved: true, ...level.target };
  const radius = animalRadius(animal),
    shape = targetFootprint(level.target);
  const hf = shape.halfLength - radius - 0.48,
    hl = shape.halfWidth - radius - 0.24;
  const blockers = [];
  for (let f = -hf * 0.25; f <= hf; f += radius)
    for (let l = -hl; l <= hl; l += radius)
      blockers.push({ ...animal, id: blockers.length + 100, ...targetWorldPoint(level.target, f, l) });
  level.animals = [animal, ...blockers];
  roamSavedAnimals(level, 1 / 60, 0);
  assert.ok(animal.arrivalRest.forward < -hf * 0.25, `overflow patch forward ${animal.arrivalRest.forward}`);
});
