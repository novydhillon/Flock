// Shared by the tools that drive the game in a real Chrome over the DevTools protocol
// (frame-baseline.mjs, ui-viewport-check.mjs): finding Chrome, starting local Vite, a CDP client and cleanup.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { acquireChromeSlot } from './chrome-slots.mjs';

const chromeSlots = new WeakMap();

export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// Runs in the page. The Play button and QA toggle exist and are visible under the loading overlay,
// but the overlay makes them inert and swallows every click until its reveal ends and it removes itself.
export function gameReady({ document, window }) {
  if (!document || !window) return false;
  const frame = document.getElementById('landscape-game');
  if (frame) return gameReady({ document: frame.contentDocument, window: frame.contentWindow });
  return (
    !document.getElementById('loading') &&
    !!window.flockFrameProfile &&
    !!document.querySelector('#qa-toggle') &&
    !!document.querySelector('#play')?.offsetParent
  );
}

// Evaluate trusted capture expressions in the game's realm, including its QA globals.
// Non-game pages (such as the dog photograph stage) keep the top-level realm.
export function gameExpression(expression) {
  return `(document.getElementById('landscape-game')?.contentWindow || window).eval(${JSON.stringify(expression)})`;
}

export function findChrome(explicit) {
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

export async function waitFor(check, label, describe) {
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

export async function connect(url) {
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
      const response = await send('Runtime.evaluate', {
        expression: gameExpression(expression),
        returnByValue: true,
        awaitPromise: true,
      });
      if (response.exceptionDetails)
        throw Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text);
      return response.result?.value;
    },
  };
}

export async function closeProcess(child) {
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

/** Starts the repository's own Vite on a free port and waits until it answers. Returns { url, process }. */
export async function startVite(root) {
  const port = await freePort();
  const url = `http://127.0.0.1:${port}`;
  let launchError;
  const server = spawn(
    process.execPath,
    [join(root, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    { cwd: root, stdio: 'ignore', windowsHide: true },
  );
  server.on('error', (error) => {
    launchError = error;
  });
  try {
    await waitFor(async () => {
      if (launchError) throw launchError;
      if (server.exitCode !== null) throw Error('Vite exited');
      try {
        return (await fetch(url)).ok;
      } catch {
        return false;
      }
    }, 'Vite');
  } catch (error) {
    await closeProcess(server);
    throw error;
  }
  return { url, process: server };
}

/**
 * Starts Chrome with a throwaway profile folder and connects to its first page.
 * `windowSize` is "width,height" for the real window. Returns { browser, client }.
 */
export async function launchChrome(
  { chrome, profile, windowSize = '1440,900' },
  {
    acquire = acquireChromeSlot,
    spawn: spawnBrowser = spawn,
    wait = waitFor,
    fetchPages = async (port) => (await fetch(`http://127.0.0.1:${port}/json/list`)).json(),
    connectClient = connect,
  } = {},
) {
  const slot = await acquire();
  let launchError;
  let browser;
  try {
    browser = spawnBrowser(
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
        `--window-size=${windowSize}`,
        'about:blank',
      ],
      { stdio: 'ignore', windowsHide: true },
    );
    chromeSlots.set(browser, slot);
    browser.once('exit', () => {
      Promise.resolve(slot.release()).catch((error) => console.error(error.message));
    });
    browser.on('error', (error) => {
      launchError = error;
    });
    slot.setBrowserPid(browser.pid);
    const port = await wait(async () => {
      if (launchError) throw launchError;
      if (browser.exitCode !== null) throw Error('Chrome exited');
      try {
        return (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
      } catch {
        return false;
      }
    }, 'Chrome debugging port');
    const pages = await fetchPages(port);
    const client = await connectClient(pages.find((page) => page.type === 'page').webSocketDebuggerUrl);
    return { browser, client };
  } catch (error) {
    await closeProcess(browser);
    if (!browser?.pid || browser.exitCode !== null || browser.signalCode !== null) await slot.release();
    throw error;
  }
}

/** Asks Chrome to quit, then makes sure the process is gone. Safe to call with nothing started. */
export async function closeChrome({ browser, client }) {
  if (client) {
    try {
      await client.send('Browser.close');
    } catch {
      /* Chrome may close the socket first. */
    }
    client.ws.close();
  }
  await closeProcess(browser);
  if (browser && (browser.exitCode !== null || browser.signalCode !== null)) await chromeSlots.get(browser)?.release();
}
