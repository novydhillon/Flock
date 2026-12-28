// Run the same scripted player against two local source trees with bounded CPU concurrency.
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const [baseSrc, outDir, levels = '5,10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,100', jobs = '4'] =
  process.argv.slice(2);
if (
  !baseSrc ||
  !outDir ||
  !Number.isInteger(+jobs) ||
  +jobs < 1 ||
  +jobs > 8 ||
  levels.split(',').some((n) => !Number.isInteger(+n) || +n < 1 || +n > 100)
)
  throw Error('Usage: node scripts/compare-chokepoints.mjs <base-src> <out-dir> [levels] [jobs=4, max 8]');
if (new Set(levels.split(',')).size !== levels.split(',').length) throw Error('Duplicate levels');
await mkdir(outDir, { recursive: true });
const children = new Set();
const tasks = levels.split(',').flatMap((level) => ['base', 'result'].map((mode) => ({ level, mode })));
async function worker() {
  for (let task; (task = tasks.shift()); ) {
    const { level, mode } = task;
    const child = spawn(
      process.execPath,
      ['scripts/measure-chokepoints.mjs', level, 'default', mode === 'base' ? baseSrc : 'src'],
      { windowsHide: true },
    );
    children.add(child);
    let stdout = '',
      stderr = '';
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));
    const code = await new Promise((resolve, reject) => {
      child.on('error', reject);
      child.on('close', resolve);
    });
    children.delete(child);
    await writeFile(resolve(outDir, `${mode}-${level}.jsonl`), stdout);
    await writeFile(resolve(outDir, `${mode}-${level}.err`), stderr);
    if (code !== 0) throw Error(`${mode} level ${level}: exit ${code}: ${stderr}`);
    console.log(`${mode} ${level}: ${stdout.trim()}`);
  }
}
try {
  await Promise.all(Array.from({ length: +jobs }, worker));
} catch (error) {
  for (const child of children) child.kill();
  throw error;
}
