import { mountLandscapeViewport } from '../ui/landscape-viewport.js';
import '../ui/tokens.css';
import '../ui/loading.css';
import { createLoading } from '../ui/loading.js';
const hosted = mountLandscapeViewport();
const loading = hosted ? null : createLoading();
// Import errors also leave a usable recovery surface, even without the game code.
async function boot() {
  try {
    loading.stage('Loading meadow essentials…');
    const [{ initializeMeadow }, { default: modelUrls, deferred, slots }, { loadModelAssets }] = await Promise.all([
      import('./main.js'),
      import('virtual:flock-model-assets'),
      import('../rendering/model-assets.js'),
    ]);
    loading.stage('Loading 3D models…');
    await loadModelAssets(modelUrls, undefined, deferred, slots);
    await initializeMeadow(loading);
  } catch (error) {
    loading.fail(error);
    console.error(error);
  }
}
if (!hosted) void boot();
