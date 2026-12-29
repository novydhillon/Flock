import { CONFIG_CONTRACTS } from '../../config/contracts.js';
import { resolveConfig } from '../../config/resolve.js';
import { animalRadius } from '../../simulation/animal-size.js';
import settings from '../../config/gameplay.json' with { type: 'json' };
import motion from '../../assets/actors/livestock-motion.json' with { type: 'json' };

const GAMEPLAY = resolveConfig(settings, 'gameplay', CONFIG_CONTRACTS.gameplay);
const { turn } = motion.livestock.clips;

// Presentation only: physical movement and steering remain simulation-owned.
export function updateAnimalTurn(pose, animal, dt) {
  if (!(dt > 0) || !Number.isFinite(dt)) return;
  const target = animal.heading ?? Math.PI / 2;
  const delta = Math.atan2(Math.sin(target - pose.rotation.y), Math.cos(target - pose.rotation.y));
  const rate = animal.type === 'cow' ? turn.cowRate : turn.sheepRate;
  const speed = Math.hypot(animal.vx || 0, animal.vz || 0);
  const limit =
    speed < GAMEPLAY.simulation.turnMinimumSpeed
      ? 0
      : Math.min(rate * dt, (speed * dt) / (animalRadius(animal) * GAMEPLAY.simulation.turnRadiusFactor));
  const step = Math.max(-limit, Math.min(limit, delta));
  pose.rotation.y += step;
  pose.userData.turnSpeed = Math.abs(step) / dt;
}

export function animalGaitSpeed(animal) {
  // Hooves advance only with measured translation.
  return Math.hypot(animal.vx, animal.vz);
}
