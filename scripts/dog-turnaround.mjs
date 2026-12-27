#!/usr/bin/env node
// Photographs dog models in Chrome through the game's own renderer, shaders and pose code,
// to compare with a turnaround sheet and to look for skinning tears. See scripts/README.md.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { POSES, SHEET_VIEWS, VIEWS } from './lib/dog-views.mjs';
import { choose, pictureOptions, takePhotos } from './lib/model-photos.mjs';

const USAGE = `Usage: node scripts/dog-turnaround.mjs --out DIR [options]
  --out DIR          folder outside the repository for the PNG files
  --dogs LIST        kennel ids (default pip,buddy)
  --variants LIST    preview,gameplay (default both)
  --views LIST       ${Object.keys(VIEWS).join(',')} (default the six sheet views)
  --poses LIST       ${Object.keys(POSES).join(',')} (default stand)
  --coat ID          an alternate coat from src/assets/actors/dog-rig.json
  --size PX          picture height (default 700)
  --webgl            use the WebGL 2 backend
  --url URL          a running development server (default: start local Vite)
  --chrome PATH      Chrome to use`;

export function readOptions(argv) {
  const { values } = parseArgs({
    args: argv,
    options: {
      out: { type: 'string' },
      dogs: { type: 'string', default: 'pip,buddy' },
      variants: { type: 'string', default: 'preview,gameplay' },
      views: { type: 'string', default: SHEET_VIEWS.join(',') },
      poses: { type: 'string', default: 'stand' },
      coat: { type: 'string' },
      size: { type: 'string', default: '700' },
      webgl: { type: 'boolean', default: false },
      url: { type: 'string' },
      chrome: { type: 'string' },
      help: { type: 'boolean', default: false },
    },
  });
  if (values.help) return { help: true };
  return {
    ...pictureOptions(values),
    dogs: values.dogs.split(',').filter(Boolean),
    variants: choose(values.variants, ['preview', 'gameplay'], 'variant'),
    views: choose(values.views, Object.keys(VIEWS), 'view'),
    poses: choose(values.poses, Object.keys(POSES), 'pose'),
    coat: values.coat,
  };
}

const photograph = (options) =>
  takePhotos({
    ...options,
    stage: 'dog-stage.js',
    draw: 'drawDog',
    shots: options.dogs.flatMap((dog) =>
      options.variants.flatMap((variant) =>
        options.poses.flatMap((pose) =>
          options.views.map((view) => ({
            name: [dog, variant, pose, view, options.coat].filter(Boolean).join('-'),
            request: { dog, variant, view, pose, coat: options.coat, size: options.size },
          })),
        ),
      ),
    ),
  });

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const options = readOptions(process.argv.slice(2));
    if (options.help) console.log(USAGE);
    else await photograph(options);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
