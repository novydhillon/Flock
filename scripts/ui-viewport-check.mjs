#!/usr/bin/env node
// Opens each main screen in Chrome at a matrix of landscape phone, tablet and desktop viewports, saves a
// screenshot of each and reports layout faults. See scripts/README.md ("UI viewport check").
import { iconMarkup } from '../src/ui/icons.js';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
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
import {
  IGNORED,
  TOLERANCE_PX,
  SCREENS,
  VIEWPORTS,
  analyzeLayout,
  collectLayoutFacts,
  formatReport,
  viewportByName,
} from './lib/layout-rules.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function pick(value, valid, label) {
  const names = value.split(',').map((name) => name.trim());
  const unknown = names.filter((name) => !valid.includes(name));
  if (!names.length || unknown.length)
    throw Error(`Unknown ${label}: ${unknown.join(', ') || value}. Valid: ${valid.join(', ')}`);
  return names;
}

export function parseArgs(argv) {
  const args = {
    screens: [...SCREENS],
    viewports: VIEWPORTS.map((viewport) => viewport.name),
    url: undefined,
    chrome: undefined,
    out: join(tmpdir(), `flock-ui-viewport-${Date.now()}`),
    help: false,
    list: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (key === '--help' || key === '--list') {
      args[key.slice(2)] = true;
      continue;
    }
    if (
      !['--screens', '--viewports', '--url', '--chrome', '--out'].includes(key) ||
      !argv[i + 1] ||
      argv[i + 1].startsWith('--')
    )
      throw Error(`Invalid argument: ${key}`);
    const value = argv[++i];
    if (key === '--screens') args.screens = pick(value, SCREENS, 'screen');
    else if (key === '--viewports')
      args.viewports = pick(
        value,
        VIEWPORTS.map((viewport) => viewport.name),
        'viewport',
      );
    else args[key.slice(2)] = value;
  }
  const outputRelative = relative(root, resolve(args.out));
  if (
    !outputRelative ||
    (outputRelative !== '..' && !outputRelative.startsWith(`..${sep}`) && !isAbsolute(outputRelative))
  )
    throw Error('--out must be a folder outside the repository');
  // Keep the matrix and screen order whatever order the caller typed.
  args.screens = SCREENS.filter((screen) => args.screens.includes(screen));
  args.viewports = VIEWPORTS.map((viewport) => viewport.name).filter((name) => args.viewports.includes(name));
  return args;
}

/** 0: clean. 1: layout findings. 2: the tool could not run, whatever was captured before that. */
export function exitCodeFor({ results = [], error } = {}) {
  if (error) return 2;
  return results.some((result) => result.findings.length) ? 1 : 0;
}

export function listMatrix() {
  const lines = ['Screens: ' + SCREENS.join(', '), '', 'Viewports (CSS size @ device pixel ratio):'];
  for (const v of VIEWPORTS) {
    const insets = v.insets ? ` insets l${v.insets.left} r${v.insets.right} b${v.insets.bottom}` : '';
    lines.push(`  ${v.name}: ${v.width}x${v.height} @${v.dpr}${insets} (${v.note})`);
  }
  lines.push('', 'Skipped on purpose:');
  for (const entry of IGNORED) lines.push(`  ${entry.selector}: ${entry.reason}`);
  return lines.join('\n');
}

const exists = (selector) => `!!document.querySelector(${JSON.stringify(selector)})`;
const visibleNow = (selector) =>
  `(() => { const e = document.querySelector(${JSON.stringify(selector)}); return !!e && !e.classList.contains('hidden') && !!e.offsetParent; })()`;
const KEYS = { right: { key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, nativeVirtualKeyCode: 39 } };

// How to reach each screen from the landing page and back, through the real UI. The results screen has no
// button, so it uses the development QA panel to put the flock in the pen and then walks the dog there.
function screenSteps(page) {
  const { click, until } = page;
  const closeModal = async () => {
    await click('#close');
    await until(`!${visibleNow('#modal')}`, 'the dialog to close');
  };
  const openModal = async (selector, ready, label) => {
    await click(selector);
    await until(`${visibleNow('#modal')} && ${ready}`, label);
    await sleep(300);
  };
  return {
    landing: { enter: async () => {}, leave: async () => {} },
    kennel: {
      enter: () => openModal('#wallet', `!!document.querySelector('#kennel-content')?.children.length`, 'the kennel'),
      leave: closeModal,
    },
    meadows: {
      enter: () => openModal('#choose-meadow', exists('[data-meadow-grid]'), 'the meadow selector'),
      leave: closeModal,
    },
    party: {
      enter: () => openModal('#play', exists('#party-content button.primary'), 'the party picker'),
      leave: closeModal,
    },
    hud: {
      enter: async () => {
        await openModal('#play', exists('#party-content button.primary'), 'the party picker');
        await click('#party-content button.primary');
        await until(
          `${visibleNow('#controls')} && !${visibleNow('#modal')} && ${visibleNow('#mission')}`,
          'the meadow to start',
        );
        // The level banner fades out by itself. The first cue of the tutorial waits for the player to move, so it is
        // still showing; the screenshots and findings include it.
        await until(`!${visibleNow('#level-introduction')}`, 'the level banner to fade').catch(() => {});
        await until(visibleNow('#tip'), 'the first tip cue');
        await sleep(300);
      },
      leave: async () => {},
    },
    // The controls card that Help opens. It replaces the cue in the same slot and is left by tapping Help again.
    controls: {
      needs: 'hud',
      enter: async () => {
        await click('#toggle-tip');
        await until(`${visibleNow('#controls-card')} && !${visibleNow('#tip')}`, 'the controls card');
        await sleep(300);
      },
      leave: async () => {
        await click('#toggle-tip');
        await until(`!${visibleNow('#controls-card')}`, 'the controls card to close');
      },
    },
    pause: {
      needs: 'hud',
      enter: () => openModal('#pause', exists('#resume'), 'the pause menu'),
      leave: async () => {
        await click('#resume');
        await until(`!${visibleNow('#modal')}`, 'the pause menu to close');
      },
    },
    // Reached from the pause menu, and left by its own close button, which backs out to the pause menu.
    reset: {
      needs: 'hud',
      enter: async () => {
        await openModal('#pause', exists('#resume'), 'the pause menu');
        await click('#restart-game-menu');
        await until(`${visibleNow('#modal')} && ${exists('#confirm-reset')}`, 'the restart confirmation');
        await sleep(300);
      },
      leave: async () => {
        await click('#close');
        await until(exists('#resume'), 'the pause menu to return');
        await click('#close');
        await until(`!${visibleNow('#modal')}`, 'the pause menu to close');
      },
    },
    results: {
      enter: async () => {
        await click('#qa-toggle');
        await until(`document.querySelector('#qa-status')?.textContent.includes('frozen while editing')`, 'QA');
        // Tutorial meadow: Pip starts west of the pen and the pen lies due east. Read the pen from the export.
        // The export is a file download; deny downloads so nothing lands in the player's Downloads folder.
        await page.send('Browser.setDownloadBehavior', { behavior: 'deny' });
        await page.evaluate(
          `window.__flockLayoutBlob = null; const make = URL.createObjectURL.bind(URL); URL.createObjectURL = (b) => ((window.__flockLayoutBlob = b), make(b)); document.querySelector('#qa-export').click()`,
        );
        const scenario = JSON.parse(
          await page.evaluate(`(async () => (await window.__flockLayoutBlob?.text()) ?? '')()`),
        );
        const { x, z } = scenario.level.target;
        const ids = await page.evaluate(`[...document.querySelectorAll('#qa-animal option')].map((o) => o.value)`);
        for (const [index, id] of ids.entries()) {
          const angle = (index / ids.length) * Math.PI * 2;
          await page.evaluate(
            `(() => { const s = document.querySelector('#qa-animal'); s.value = ${JSON.stringify(id)}; s.dispatchEvent(new Event('change'));
              document.querySelector('#qa-x').value = ${x + Math.cos(angle)}; document.querySelector('#qa-z').value = ${z + Math.sin(angle)};
              document.querySelector('#qa-override').checked = true; document.querySelector('#qa-move').requestSubmit(); })()`,
          );
          await sleep(100);
        }
        await click('#qa-resume');
        await page.evaluate(`document.activeElement?.blur()`);
        await page.send('Input.dispatchKeyEvent', { type: 'keyDown', ...KEYS.right });
        try {
          await until(`${visibleNow('#modal')} && ${exists('#next')}`, 'the results screen');
        } finally {
          await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...KEYS.right });
        }
        await sleep(500);
      },
      leave: async () => {},
    },
  };
}

async function applyViewport(page, viewport) {
  const { send } = page;
  const mobile = !viewport.desktop;
  await send('Emulation.setDeviceMetricsOverride', {
    width: viewport.width,
    height: viewport.height,
    deviceScaleFactor: viewport.dpr,
    mobile,
    ...(mobile && { screenOrientation: { type: 'landscapePrimary', angle: 90 } }),
  });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 });
  const insets = viewport.insets ?? { top: 0, left: 0, right: 0, bottom: 0 };
  if (page.insetsSupported)
    try {
      await send('Emulation.setSafeAreaInsetsOverride', { insets });
    } catch {
      page.insetsSupported = false;
    }
  await page.until(
    `innerWidth === ${viewport.width} && innerHeight === ${viewport.height}`,
    `the page to resize to ${viewport.width}x${viewport.height}`,
  );
  // Two painted frames after the resize let media queries, container sizes and the canvas settle.
  await page.evaluate(`new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))`);
  await sleep(250);
}

async function capture(args) {
  const chrome = findChrome(args.chrome);
  const profile = await mkdtemp(join(tmpdir(), 'flock-viewport-chrome-'));
  let vite;
  let session = {};
  try {
    let url = args.url;
    if (!url) {
      vite = await startVite(root);
      url = vite.url;
    }
    session = await launchChrome({ chrome, profile });
    const { client } = session;
    const page = {
      send: client.send,
      evaluate: client.evaluate,
      insetsSupported: true,
      click: (selector) => client.evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`),
      until: (expression, label) => waitFor(() => client.evaluate(expression), label),
    };
    await client.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await client.send('Page.bringToFront');
    await client.send('Runtime.enable');
    await applyViewport(page, viewportByName('desktop-1440x900'));
    await client.send('Page.navigate', { url });
    await waitFor(
      () => client.evaluate(`(${gameReady})({ document, window })`),
      'the game to finish loading (QA hooks and the Play button)',
    );
    await mkdir(args.out, { recursive: true });

    const steps = screenSteps(page);
    const results = [];
    // Each screen is reached once and then resized through the matrix, so the page loads only once.
    const entered = new Set();
    for (const screen of args.screens) {
      const needs = steps[screen].needs;
      if (needs && !entered.has(needs)) {
        await steps[needs].enter();
        entered.add(needs);
      }
      await steps[screen].enter();
      entered.add(screen);
      for (const name of args.viewports) {
        const viewport = viewportByName(name);
        await applyViewport(page, viewport);
        // A stable toast fixture survives the whole resize matrix, alongside the real cue/card.
        await client.evaluate(`(() => {
          const toast = document.getElementById('toast');
          const show = ${JSON.stringify(['hud', 'controls'])}.includes(${JSON.stringify(screen)});
          if (show) {
            document.getElementById('toast-label').textContent = 'Session save only';
            document.getElementById('toast-icon').innerHTML = ${JSON.stringify(iconMarkup('alert'))};
            document.getElementById('toast-detail').textContent = '';
          }
          toast.classList.toggle('hidden', !show);
        })()`);
        const facts = await client.evaluate(
          `(${collectLayoutFacts})({ document, window, ignored: ${JSON.stringify(IGNORED)}, tolerance: ${TOLERANCE_PX} })`,
        );
        const shot = join(args.out, `${screen}-${name}.png`);
        const { data } = await client.send('Page.captureScreenshot', {
          format: 'png',
          clip: { x: 0, y: 0, width: viewport.width, height: viewport.height, scale: 1 / viewport.dpr },
        });
        await writeFile(shot, Buffer.from(data, 'base64'));
        results.push({ screen, viewport: name, screenshot: shot, findings: analyzeLayout(facts) });
      }
      await steps[screen].leave();
    }
    const report = { capturedAt: new Date().toISOString(), url, insetsSupported: page.insetsSupported, results };
    await writeFile(join(args.out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    return report;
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
        'Usage: node scripts/ui-viewport-check.mjs [--screens landing,kennel,...] [--viewports phone-568x320,...] [--url DEV_URL] [--chrome PATH] [--out DIR] [--list]\nOpens each main screen in Chrome at every viewport in the matrix (default: all), saves screenshots to --out (default: a temporary folder) and reports clipped, off-screen and overlapping controls, small touch targets, small text and vertical overflow. Exit 0: clean. Exit 1: findings. Exit 2: the tool could not run. Needs a development or QA build (--url) or starts local Vite; uses a temporary Chrome profile. Emulation does not replace real-phone checks.',
      );
    else if (args.list) console.log(listMatrix());
    else {
      const report = await capture(args);
      console.log(formatReport(report.results, report));
      console.log(`\nScreenshots and report.json: ${args.out}`);
      process.exitCode = exitCodeFor({ results: report.results });
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = exitCodeFor({ error });
  }
}
