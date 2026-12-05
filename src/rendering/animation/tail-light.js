import legacy from '../../assets/actors/legacy-robot-effects.json' with { type: 'json' };

/** Set one dog's dedicated tail light from simulation-time bark state. */
export function setTailLightBarking(dogOrParts, barking) {
  const parts = dogOrParts?.userData?.parts || dogOrParts;
  const material = parts?.tailLight?.material;
  if (!material) return false;
  const { color, emissive, intensity } = barking ? legacy.tailLight.bark : legacy.tailLight.idle;
  if (material.color?.set) material.color.set(color);
  if (material.emissive?.set) material.emissive.set(emissive);
  material.emissiveIntensity = intensity;
  return true;
}
