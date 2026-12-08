import { defineConfig } from 'vite';
import { flockModelAssets } from './scripts/model-assets.mjs';
import { flockAssets } from './scripts/asset-pipeline.mjs';

// Only local development and the explicit development distribution include QA.
export default defineConfig(({ mode }) => ({
  plugins: [flockAssets(mode), flockModelAssets()],
  build: { minify: mode === 'qa' || mode === 'development' ? false : 'esbuild' },
  define: {
    __FLOCK_QA__: JSON.stringify(mode === 'development' || mode === 'qa'),
    __FLOCK_REQUIRE_MODEL_ASSETS__: 'true',
  },
}));
