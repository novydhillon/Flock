import { test } from 'node:test';
import assert from 'node:assert/strict';
import { launchChrome } from '../scripts/lib/chrome-session.mjs';

test('failed launch releases its slot', async () => {
  let released = false;
  await assert.rejects(
    launchChrome(
      { chrome: 'unused', profile: 'unused' },
      {
        acquire: async () => ({
          setBrowserPid() {},
          release() {
            released = true;
          },
        }),
        spawn() {
          throw Error('spawn failed');
        },
      },
    ),
    /spawn failed/,
  );
  assert.equal(released, true);
});

import { mkdirSync, mkdtempSync, rmSync, readdirSync, writeFileSync, utimesSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { acquireChromeSlot, chromeLimit } from '../scripts/lib/chrome-slots.mjs';
import { EventEmitter } from 'node:events';
import { closeChrome } from '../scripts/lib/chrome-session.mjs';

function recordPath(directory) {
  const slot = join(directory, '0');
  mkdirSync(slot, { recursive: true });
  return join(slot, readdirSync(slot)[0] || 'fixture.json');
}

function setup(t, overrides = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'flock-slots-test-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  let time = Date.now();
  const options = {
    directory,
    pid: 101,
    alive: () => true,
    now: () => time,
    sleep: async (ms) => {
      time += ms;
    },
    timeoutMs: 20,
    pollMs: 10,
    ...overrides,
  };
  return { directory, options, acquire: (extra = {}) => acquireChromeSlot({ ...options, ...extra }) };
}

test('acquire, record browser PID, and idempotent release', async (t) => {
  const f = setup(t);
  const lease = await f.acquire();
  lease.setBrowserPid(202);
  assert.deepEqual(JSON.parse(readFileSync(recordPath(f.directory))), { pid: 101, browserPid: 202 });
  lease.release();
  lease.release();
  assert.deepEqual(readdirSync(f.directory), []);
});

test('second acquisition waits for release', async (t) => {
  const f = setup(t);
  const first = await f.acquire();
  let waits = 0;
  const second = await f.acquire({
    sleep: async () => {
      waits++;
      first.release();
    },
  });
  assert.equal(waits, 1);
  second.release();
});

test('timeout names holder and configuration', async (t) => {
  const f = setup(t);
  const first = await f.acquire();
  await assert.rejects(f.acquire(), /PID 101.*FLOCK_MAX_CHROME=1/);
  first.release();
});

test('limit two permits two browsers', async (t) => {
  const f = setup(t, { limit: 2 });
  const a = await f.acquire(),
    b = await f.acquire();
  await assert.rejects(f.acquire(), /FLOCK_MAX_CHROME=2/);
  a.release();
  b.release();
});

for (const value of ['0', '-1', 'abc'])
  test(`invalid limit ${value} falls back to one`, async (t) => {
    assert.equal(chromeLimit(value), 1);
    const f = setup(t, { limit: chromeLimit(value) });
    const first = await f.acquire();
    await assert.rejects(f.acquire(), /FLOCK_MAX_CHROME=1/);
    first.release();
  });

test('dead owner reclaimed; live orphan browser holds slot', async (t) => {
  const f = setup(t, { alive: (pid) => pid === 202 });
  writeFileSync(recordPath(f.directory), JSON.stringify({ pid: 999, browserPid: 202 }));
  await assert.rejects(f.acquire(), /browser PID 202/);
  const lease = await f.acquire({ alive: () => false });
  lease.release();
});

for (const contents of ['', '{broken'])
  test(`unfinished record ${JSON.stringify(contents)} gets grace period`, async (t) => {
    const f = setup(t);
    const path = recordPath(f.directory);
    writeFileSync(path, contents);
    await assert.rejects(f.acquire(), /Timed out/);
    utimesSync(path, new Date(0), new Date(0));
    const lease = await f.acquire();
    lease.release();
  });

test('concurrent contenders never exceed limit', async (t) => {
  const f = setup(t, { limit: 2, sleep: () => new Promise((resolve) => setImmediate(resolve)), timeoutMs: 60000 });
  let active = 0,
    maximum = 0;
  await Promise.all(
    Array.from({ length: 20 }, async () => {
      const lease = await f.acquire();
      active++;
      maximum = Math.max(maximum, active);
      await new Promise((resolve) => setImmediate(resolve));
      active--;
      lease.release();
    }),
  );
  assert.equal(maximum, 2);
});

test('browser exit and close release slots', async (t) => {
  for (const mode of ['exit', 'close']) {
    const f = setup(t);
    const browser = Object.assign(new EventEmitter(), { pid: 202, exitCode: 0, signalCode: null });
    const session = await launchChrome(
      { chrome: 'unused', profile: 'unused' },
      {
        acquire: () => f.acquire(),
        spawn: () => browser,
        wait: async () => '1234',
        fetchPages: async () => [{ type: 'page', webSocketDebuggerUrl: 'unused' }],
        connectClient: async () => ({ send: async () => {}, ws: { close() {} } }),
      },
    );
    if (mode === 'exit') browser.emit('exit');
    else await closeChrome(session);
    assert.deepEqual(readdirSync(f.directory), []);
  }
});
