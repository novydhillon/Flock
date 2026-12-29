// Local, one-feature-at-a-time herd ablations through the unchanged measurement policy.
import { existsSync, readFileSync } from 'node:fs';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { resolve, relative, isAbsolute } from 'node:path';
const [
  outArg,
  levels = '5,10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,100',
  jobsArg = '4',
  variantsArg = 'candidate,no-squeeze,no-comfort,no-carry,no-wander',
] = process.argv.slice(2);
if (
  !outArg ||
  !Number.isInteger(+jobsArg) ||
  +jobsArg < 1 ||
  +jobsArg > 8 ||
  levels.split(',').some((n) => !Number.isInteger(+n) || +n < 1 || +n > 100)
)
  throw Error('Usage: node scripts/ablate-herd.mjs <output-dir> [levels] [jobs=4,max8] [variants]');
if (new Set(levels.split(',')).size !== levels.split(',').length) throw Error('Duplicate levels');
const out = resolve(outArg);
const outputRelative = relative(resolve('review-artifacts'), out);
if (!outputRelative || outputRelative.startsWith('..') || isAbsolute(outputRelative))
  throw Error('Output must be below review-artifacts');
const variants = variantsArg.split(',');
if (
  new Set(variants).size !== variants.length ||
  variants.some((v) => !['candidate', 'no-squeeze', 'no-comfort', 'no-carry', 'no-wander'].includes(v))
)
  throw Error('Unknown or duplicate variant');
await mkdir(out, { recursive: true });
for (const name of variants) {
  const src = resolve(out, name, 'src');
  if (existsSync(src)) continue;
  await cp('src', src, { recursive: true });
  const config = resolve(src, 'config/gameplay.json');
  const d = JSON.parse(await readFile(config, 'utf8'));
  if (name === 'no-comfort') {
    d.simulation.comfortableGap.value = 0;
    d.simulation.comfortSeparationStrength.value = 0;
  }
  if (name === 'no-carry') {
    d.simulation.carrySeconds.min = 0; // Diagnostic snapshot only; production requires at least ten seconds.
    d.simulation.carrySeconds.value = 0;
    d.simulation.carryInfluenceSeconds.value = 0;
  }
  if (name === 'no-wander') {
    d.wander.wanderChance.value = [0, 0, 0];
    d.wander.boltChance.value = [0, 0];
  }
  if (name === 'no-squeeze') {
    const file = resolve(src, 'simulation/animal-size.js');
    await writeFile(file, (await readFile(file, 'utf8')).replace('CLEARANCE_FRACTION = 0.9', 'CLEARANCE_FRACTION = 1'));
  }
  await writeFile(config, JSON.stringify(d, null, 2) + '\n');
}
const tasks = levels
  .split(',')
  .flatMap((level) => variants.map((name) => ({ name, level })))
  .filter(({ name, level }) => {
    try {
      const result = JSON.parse(readFileSync(resolve(out, `${name}-${level}.jsonl`), 'utf8'));
      return !(
        result.publicLevel === +level &&
        result.playerPolicy === 'rearmost-v1' &&
        Number.isFinite(result.saved) &&
        Number.isFinite(result.time)
      );
    } catch (error) {
      if (error.code === 'ENOENT' || error instanceof SyntaxError) return true;
      throw error;
    }
  });
const children = new Set();
async function worker() {
  for (let task; (task = tasks.shift()); ) {
    const { name, level } = task;
    const child = spawn(
      process.execPath,
      ['scripts/measure-chokepoints.mjs', level, 'default', resolve(out, name, 'src')],
      { windowsHide: true },
    );
    children.add(child);
    let stdout = '',
      stderr = '';
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));
    const code = await new Promise((ok, fail) => {
      child.on('error', fail);
      child.on('close', ok);
    });
    children.delete(child);
    await writeFile(resolve(out, `${name}-${level}.jsonl`), stdout);
    await writeFile(resolve(out, `${name}-${level}.err`), stderr);
    if (code !== 0) throw Error(`${name}/${level}: ${code}: ${stderr}`);
    console.log(`${name}/${level}: ${stdout.trim()}`);
  }
}
try {
  await Promise.all(Array.from({ length: +jobsArg }, worker));
} catch (e) {
  for (const child of children) child.kill();
  throw e;
}

const summaries = [];
for (const name of variants) {
  const cases = await Promise.all(
    levels.split(',').map(async (level) => JSON.parse(await readFile(resolve(out, `${name}-${level}.jsonl`), 'utf8'))),
  );
  const full = cases.filter((r) => r.saved === r.animals);
  summaries.push({
    name,
    levels: cases.length,
    saved: cases.reduce((n, r) => n + r.saved, 0),
    animals: cases.reduce((n, r) => n + r.animals, 0),
    fullDeliveries: full.length,
    countdownTimeouts: cases.filter((r) => r.completed && r.saved !== r.animals).length,
    caps: cases.filter((r) => !r.completed).length,
    meanFullSeconds: full.length ? full.reduce((n, r) => n + r.time, 0) / full.length : null,
    cases,
  });
}
await writeFile(
  resolve(out, 'summary.json'),
  JSON.stringify({ policy: 'rearmost-v1', seed: 'default', step: 0.05, cap: 600, summaries }, null, 2) + '\n',
);
