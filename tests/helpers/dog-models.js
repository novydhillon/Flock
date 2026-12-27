import { loadBakedModels } from './baked-models.js';

/** Bakes the committed dog exports and loads them into the game's model cache. */
export const loadBakedDogs = () => loadBakedModels((id) => id.startsWith('dog-'));
