#!/usr/bin/env node
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, isAbsolute, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  closeChrome,
  closeProcess,
  findChrome,
  gameReady,
  launchChrome,
  sleep,
  startVite,
  waitFor,
} from './lib/chrome-session.mjs';

export { gameReady };

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const software = (renderer) => /SwiftShader|llvmpipe|fallback adapter/i.test(renderer);

// Runs in the page. The game canvas holds a WebGPU context on the default backend, where
// getContext('webgl2') returns null, so the GPU is then named from a matching WebGPU adapter.
export async function describeRenderer({ document, navigator }) {
  const backend = document.querySelector('#qa-renderer-backend')?.textContent || 'unknown backend';
  const gl = document.querySelector('#world').getContext('webgl2');
  if (gl) {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return `${backend}: ${ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)}`;
  }
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw Error('No WebGL 2 context or WebGPU adapter');
  const { vendor, architecture, device, description } = adapter.info ?? {};
  const name = [vendor, architecture, device, description].filter(Boolean).join(' ') || 'unnamed adapter';
  return `${backend}: ${name}${adapter.info?.isFallbackAdapter ? ' (fallback adapter)' : ''}`;
}

export function parseArgs(argv) {
  const args = {
    levels: [1, 24, 38],
    seconds: 20,
    url: undefined,
    chrome: undefined,
    out: join(tmpdir(), `flock-frame-baseline-${Date.now()}.json`),
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (key === '--help') {
      args.help = true;
      continue;
    }
    if (
      !['--levels', '--seconds', '--url', '--chrome', '--out'].includes(key) ||
      !argv[i + 1] ||
      argv[i + 1].startsWith('--')
    )
      throw Error(`Invalid argument: ${key}`);
    const value = argv[++i];
    if (key === '--levels') {
      args.levels = value.split(',').map(Number);
      if (!args.levels.length || args.levels.some((n) => !Number.isInteger(n) || n < 1 || n > 100))
        throw Error('Levels must be public numbers 1–100');
    } else if (key === '--seconds') {
      args.seconds = Number(value);
      if (!Number.isFinite(args.seconds) || args.seconds <= 0) throw Error('--seconds must be positive and finite');
    } else args[key.slice(2)] = value;
  }
  const outputRelative = relative(root, resolve(args.out));
  if (
    !outputRelative ||
    (outputRelative !== '..' && !outputRelative.startsWith(`..${sep}`) && !isAbsolute(outputRelative))
  )
    throw Error('--out must be outside the repository');
  return args;
}

export function formatReport(results) {
  const n = (value) => (value == null ? 'n/a' : value.toFixed(2));
  const lines = [
    '| Level | Frames | FPS | Sim mean / p95 ms | Scene mean / p95 ms | Render mean / p95 ms | CPU mean / p95 ms | Draw calls | Triangles | GPU mean / p95 ms |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ];
  for (const result of results) {
    const f = result.summary.fields;
    const pair = (key) => `${n(f[key].mean)} / ${n(f[key].p95)}`;
    lines.push(
      `| ${result.level} | ${result.summary.frames} | ${n(result.fps)} | ${pair('simMs')} | ${pair('sceneMs')} | ${pair('renderMs')} | ${pair('cpuMs')} | ${n(f.drawCalls.mean)} | ${n(f.triangles.mean)} | ${pair('gpuMs')} |`,
    );
  }
  for (const renderer of new Set(results.map((r) => r.renderer))) {
    lines.push(`\nRenderer: ${renderer}`);
    if (software(renderer)) lines.push('\nWARNING: SOFTWARE RENDERING — baseline numbers are INVALID.');
  }
  return lines.join('\n');
}

async function capture(args) {
  // Room for every frame of the capture, however fast the display refreshes (the overlay's window is 600).
  const windowSize = Math.ceil(args.seconds * 400);
  const chrome = findChrome(args.chrome);
  const profile = await mkdtemp(join(tmpdir(), 'flock-baseline-chrome-'));
  let vite,
    session = {};
  try {
    let url = args.url;
    if (!url) {
      vite = await startVite(root);
      url = vite.url;
    }
    session = await launchChrome({ chrome, profile });
    const { client } = session;
    const { send, evaluate } = client;
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await send('Page.bringToFront');
    await send('Runtime.enable');
    const results = [];
    for (const level of args.levels) {
      await send('Page.navigate', { url });
      await waitFor(
        () => evaluate(`(${gameReady})({ document, window })`),
        'the game to finish loading (QA hooks and the Play button)',
      );
      await evaluate(`document.querySelector('#qa-toggle').click()`);
      await waitFor(
        () => evaluate(`document.querySelector('#qa-status').textContent.includes('frozen while editing')`),
        'QA session',
        async () =>
          `${await evaluate(`JSON.stringify({status: document.querySelector('#qa-status')?.textContent, panelHidden: document.querySelector('#qa-panel')?.hidden, title: document.title, hidden: document.hidden, visible: document.visibilityState, focus: document.hasFocus(), loading: document.querySelector('#loading')?.className, body: document.body.className})`)}; page errors: ${client.pageErrors.slice(-3).join(' | ') || 'none'}`,
      );
      await evaluate(
        `document.querySelector('#qa-level').value = ${JSON.stringify(String(level))}; document.querySelector('#qa-jump').requestSubmit()`,
      );
      await waitFor(
        () => evaluate(`document.querySelector('#qa-status').textContent === 'Paused at public level ${level}.'`),
        'level jump',
      );
      await evaluate(`document.querySelector('#qa-resume').click(); document.activeElement?.blur()`);
      await sleep(3000);
      const renderer = await evaluate(`(${describeRenderer})({ document, navigator })`);
      if (software(renderer))
        process.stderr.write(`WARNING: SOFTWARE RENDERING (${renderer}); baseline numbers are INVALID.\n`);
      // Keep every frame of the capture, however fast the display refreshes.
      await evaluate(`window.flockFrameProfile.reset(); window.flockFrameProfile.start({ windowSize: ${windowSize} })`);
      const startedAt = Date.now();
      const deadline = startedAt + args.seconds * 1000;
      let step = 0;
      while (Date.now() < deadline) {
        const [key, code, windowsVirtualKeyCode] = [
          ['ArrowRight', 'ArrowRight', 39],
          ['ArrowDown', 'ArrowDown', 40],
          ['ArrowLeft', 'ArrowLeft', 37],
          ['ArrowUp', 'ArrowUp', 38],
        ][step++ % 4];
        const params = { key, code, windowsVirtualKeyCode, nativeVirtualKeyCode: windowsVirtualKeyCode };
        await send('Input.dispatchKeyEvent', { type: 'keyDown', ...params });
        await sleep(Math.max(0, Math.min(2000, deadline - Date.now())));
        await send('Input.dispatchKeyEvent', { type: 'keyUp', ...params });
      }
      const summary = await evaluate('window.flockFrameProfile.stop(); window.flockFrameProfile.summary()');
      if (!summary.frames) throw Error(`No frame samples for level ${level}`);
      const fps = summary.frames / ((Date.now() - startedAt) / 1000);
      results.push({ level, renderer, validHardware: !software(renderer), fps, summary });
    }
    await writeFile(
      args.out,
      JSON.stringify(
        {
          capturedAt: new Date().toISOString(),
          url,
          seconds: args.seconds,
          warmupSeconds: 3,
          viewport: [1440, 900],
          path: 'right/down/left/up, 2 seconds each',
          windowSize,
          results,
        },
        null,
        2,
      ) + '\n',
    );
    process.stdout.write(formatReport(results) + `\n\nJSON: ${args.out}\n`);
  } finally {
    await closeChrome(session);
    await closeProcess(vite?.process);
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const args = parseArgs(process.argv.slice(2));
    if (args.help)
      console.log(
        'Usage: node scripts/frame-baseline.mjs [--chrome PATH] [--url QA_URL] [--levels 1,24,38] [--seconds 20] [--out FILE]\nDefaults: levels 1, 24 (storm), 38 (largest generated boundary area); launches local Vite when --url is absent. Node 22+ and installed Chrome required. Headful capture; software/headless numbers are invalid. Add ?forceWebGL=1 to a development QA_URL to measure the WebGL 2 backend.',
      );
    else await capture(args);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
