#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, isAbsolute, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'node:net';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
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

// Runs in the page. The Play button and QA toggle exist and are visible under the loading overlay,
// but the overlay makes them inert and swallows every click until its reveal ends and it removes itself.
export function gameReady({ document, window }) {
  return (
    !document.getElementById('loading') &&
    !!window.flockFrameProfile &&
    !!document.querySelector('#qa-toggle') &&
    !!document.querySelector('#play')?.offsetParent
  );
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

function findChrome(explicit) {
  if (explicit) {
    if (!existsSync(explicit)) throw Error(`Chrome not found: ${explicit}`);
    return explicit;
  }
  const candidates =
    process.platform === 'win32'
      ? [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA]
          .filter(Boolean)
          .map((p) => join(p, 'Google/Chrome/Application/chrome.exe'))
      : process.platform === 'darwin'
        ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
        : ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  const chrome = candidates.find(existsSync);
  if (!chrome) throw Error('Chrome not found; pass --chrome <path>');
  return chrome;
}

async function waitFor(check, label, describe) {
  const deadline = Date.now() + 60000;
  while (Date.now() < deadline) {
    const result = await check();
    if (result) return result;
    await sleep(100);
  }
  const detail = describe ? await describe().catch(() => '') : '';
  throw Error(`Timed out waiting for ${label}${detail ? ` (page said: ${detail})` : ''}`);
}

async function freePort() {
  const server = createServer();
  await new Promise((done, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', done);
  });
  const port = server.address().port;
  await new Promise((done) => server.close(done));
  return port;
}

async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((done, reject) => {
    ws.addEventListener('open', done, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  let id = 0;
  const pending = new Map();
  const pageErrors = [];
  ws.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Runtime.exceptionThrown')
      pageErrors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error')
      pageErrors.push(message.params.args.map((arg) => arg.value ?? arg.description).join(' '));
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    clearTimeout(request.timeout);
    if (message.error) request.reject(Error(message.error.message));
    else request.done(message.result);
  });
  ws.addEventListener('close', () => {
    for (const request of pending.values()) {
      clearTimeout(request.timeout);
      request.reject(Error('Chrome disconnected'));
    }
    pending.clear();
  });
  const send = (method, params = {}) =>
    new Promise((done, reject) => {
      const requestId = ++id;
      const timeout = setTimeout(() => {
        pending.delete(requestId);
        reject(Error(`CDP timed out: ${method}`));
      }, 60000);
      pending.set(requestId, { done, reject, timeout });
      ws.send(JSON.stringify({ id: requestId, method, params }));
    });
  return {
    ws,
    send,
    pageErrors,
    async evaluate(expression) {
      const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (response.exceptionDetails)
        throw Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text);
      return response.result?.value;
    },
  };
}

async function closeProcess(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  await new Promise((done) => {
    const timeout = setTimeout(done, 5000);
    child.once('exit', () => {
      clearTimeout(timeout);
      done();
    });
    child.kill();
  });
}

async function capture(args) {
  // Room for every frame of the capture, however fast the display refreshes (the overlay's window is 600).
  const windowSize = Math.ceil(args.seconds * 400);
  const chrome = findChrome(args.chrome);
  const profile = await mkdtemp(join(tmpdir(), 'flock-baseline-chrome-'));
  let browser, server, client, launchError;
  try {
    let url = args.url;
    if (!url) {
      const port = await freePort();
      url = `http://127.0.0.1:${port}`;
      server = spawn(
        process.execPath,
        [join(root, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
        { cwd: root, stdio: 'ignore', windowsHide: true },
      );
      server.on('error', (error) => {
        launchError = error;
      });
      await waitFor(async () => {
        if (launchError) throw launchError;
        if (server.exitCode !== null) throw Error('Vite exited');
        try {
          return (await fetch(url)).ok;
        } catch {
          return false;
        }
      }, 'Vite');
    }
    browser = spawn(
      chrome,
      [
        '--remote-debugging-port=0',
        `--user-data-dir=${profile}`,
        '--no-first-run',
        '--no-default-browser-check',
        '--autoplay-policy=no-user-gesture-required',
        // A hidden or covered window would pause requestAnimationFrame and skew every number.
        '--disable-features=CalculateNativeWinOcclusion',
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding',
        '--disable-background-timer-throttling',
        '--window-size=1440,900',
        'about:blank',
      ],
      { stdio: 'ignore', windowsHide: true },
    );
    browser.on('error', (error) => {
      launchError = error;
    });
    const port = await waitFor(async () => {
      if (launchError) throw launchError;
      if (browser.exitCode !== null) throw Error('Chrome exited');
      try {
        return (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
      } catch {
        return false;
      }
    }, 'Chrome debugging port');
    const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    client = await connect(pages.find((page) => page.type === 'page').webSocketDebuggerUrl);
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
    if (client) {
      try {
        await client.send('Browser.close');
      } catch {
        /* Chrome may close the socket first. */
      }
      client.ws.close();
    }
    await closeProcess(browser);
    await closeProcess(server);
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
