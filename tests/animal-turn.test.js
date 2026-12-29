import test from 'node:test';
import assert from 'node:assert/strict';
import { updateAnimalTurn, animalGaitSpeed } from '../src/rendering/animation/animal-turn.js';
import { movingHeading } from '../src/simulation/animal-size.js';
for (const [type, seconds] of [
  ['sheep', 0.5],
  ['cow', 0.75],
]) {
  test(`${type} moving quarter turn timing and stationary hold at multiple frame rates`, () => {
    for (const fps of [30, 60, 120]) {
      const pose = { rotation: { y: 0 }, userData: {} },
        animal = { type, heading: Math.PI / 2, vx: 5, vz: 0 };
      const frames = seconds * fps;
      for (let i = 0; i < Math.floor(frames); i++) {
        const before = pose.rotation.y;
        updateAnimalTurn(pose, animal, 1 / fps);
        assert.ok(pose.rotation.y - before <= Math.PI / 2 / seconds / fps + 1e-12);
        assert.ok(animalGaitSpeed(animal, pose.userData.turnSpeed) > 0);
      }
      if (frames % 1) updateAnimalTurn(pose, animal, (frames % 1) / fps);
      assert.ok(Math.abs(pose.rotation.y - Math.PI / 2) < 1e-10);
      updateAnimalTurn(pose, animal, 1 / fps);
      assert.equal(animalGaitSpeed(animal, pose.userData.turnSpeed), 5);
      animal.vx = 0;
      animal.heading += 1;
      const held = pose.rotation.y;
      updateAnimalTurn(pose, animal, 1 / fps);
      assert.equal(pose.rotation.y, held);
      assert.equal(animalGaitSpeed(animal, 10), 0);
    }
  });
}
test('shortest wraparound, pause and moving gait', () => {
  const pose = { rotation: { y: Math.PI - 0.1 }, userData: {} },
    animal = { type: 'sheep', heading: -Math.PI + 0.1, vx: 5, vz: 0 };
  updateAnimalTurn(pose, animal, 0.1);
  assert.ok(Math.abs(pose.rotation.y - (Math.PI + 0.1)) < 1e-10);
  const frozen = structuredClone(pose);
  updateAnimalTurn(pose, animal, 0);
  assert.deepEqual(pose, frozen);
  assert.equal(animalGaitSpeed({ ...animal, vx: 3, vz: 4 }, 1), 5);
});

test('movingHeading does not snap toward 0 when velocity is zeroed after blocked travel', () => {
  const animal = { type: 'sheep', vx: 0, vz: 0 };
  assert.equal(
    movingHeading(animal, Math.PI / 2, 0.2, 0.05),
    Math.PI / 2,
    'zero velocity preserves previous heading instead of turning toward 0',
  );
  // Sliding south (dz < 0) with zeroed vx/vz turns toward Math.PI, never toward 0.
  const slid = movingHeading(animal, Math.PI / 2, 0.2, 0.05, 0, -0.2);
  assert.ok(slid > Math.PI / 2, `actual displacement turns toward PI, got ${slid}`);
});
