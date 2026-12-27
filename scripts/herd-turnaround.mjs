#!/usr/bin/env node
// Photographs herd animals in Chrome through the game's own renderer, bone texture and pose code,
// to compare with the species' sheets and to look for skinning tears. See scripts/README.md.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { POSES, SHEET_VIEWS, VIEWS } from './lib/herd-views.mjs';
import { choose, pictureOptions, takePhotos } from './lib/model-photos.mjs';
import motion from '../src/assets/actors/livestock-motion.json' with { type: 'json' };

const { skinned } = motion.livestock;
const USAGE = `Usage: node scripts/herd-turnaround.mjs --out DIR [options]
  --out DIR          folder outside the repository for the PNG files
  --type NAME        ${Object.keys(skinned).join(',')} (default sheep)
  --variants LIST    variant numbers from 0 (default all)
  --views LIST       ${Object.keys(VIEWS).join(',')} (default the six sheet views)
  --poses LIST       ${Object.keys(POSES).join(',')} (default stand)
  --size PX          picture height (default 700)
  --webgl            use the WebGL 2 backend
  --url URL          a running development server (default: start local Vite)
  --chrome PATH      Chrome to use`;

export function readOptions(argv) {
  const { values } = parseArgs({
    args: argv,
    options: {
      out: { type: 'string' },
      type: { type: 'string', default: 'sheep' },
      variants: { type: 'string' },
      views: { type: 'string', default: SHEET_VIEWS.join(',') },
      poses: { type: 'string', default: 'stand' },
      size: { type: 'string', default: '700' },
      webgl: { type: 'boolean', default: false },
      url: { type: 'string' },
      chrome: { type: 'string' },
      help: { type: 'boolean', default: false },
    },
  });
  if (values.help) return { help: true };
  const [type] = choose(values.type, Object.keys(skinned), 'type');
  const variants = skinned[type].variants.map((_, i) => String(i));
  return {
    ...pictureOptions(values),
    type,
    variants: choose(values.variants ?? variants.join(','), variants, 'variant').map(Number),
    views: choose(values.views, Object.keys(VIEWS), 'view'),
    poses: choose(values.poses, Object.keys(POSES), 'pose'),
  };
}

const photograph = ({ type, variants, poses, views, size, ...options }) =>
  takePhotos({
    ...options,
    stage: 'herd-stage.js',
    draw: 'drawAnimal',
    shots: variants.flatMap((variant) =>
      poses.flatMap((pose) =>
        views.map((view) => ({
          name: [type, variant, pose, view].join('-'),
          request: { type, variant, pose, view, size },
        })),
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
