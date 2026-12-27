import { mkdirSync, mkdtempSync, rmSync, readdirSync, writeFileSync, utimesSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { acquireChromeSlot, chromeLimit } from '../scripts/lib/chrome-slots.mjs';
import { EventEmitter } from 'node:events';

import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { launchChrome, closeChrome } from '../scripts/lib/chrome-session.mjs';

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
    const browser = fakeBrowser();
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
    if (mode === 'exit') browser.kill();
    else await closeChrome(session);
    assert.deepEqual(readdirSync(f.directory), []);
  }
});

function fakeBrowser() {
  return Object.assign(new EventEmitter(), {
    pid: 202,
    exitCode: null,
    signalCode: null,
    kill() {
      this.exitCode = 0;
      this.emit('exit', 0);
      return true;
    },
  });
}

function failFs(t, operation, code, when, count = Infinity) {
  const original = fs[operation];
  let calls = 0;
  fs[operation] = (...args) => {
    if (when(...args) && calls++ < count) throw Object.assign(Error(`simulated ${code}`), { code });
    return original(...args);
  };
  syncBuiltinESMExports();
  t.after(() => {
    fs[operation] = original;
    syncBuiltinESMExports();
  });
}

for (const code of ['EPERM', 'EACCES', 'EBUSY']) {
  for (const operation of ['readdirSync', 'readFileSync', 'unlinkSync', 'renameSync', 'rmdirSync']) {
    test(`${operation} ${code} waits and preserves code in timeout`, async (t) => {
      const f = setup(t, { alive: () => false });
      const path = recordPath(f.directory);
      writeFileSync(path, JSON.stringify({ pid: 999 }));
      utimesSync(path, new Date(0), new Date(0));
      // rename needs an available slot; all other operations exercise reclamation.
      if (operation === 'renameSync') rmSync(join(f.directory, '0'), { recursive: true });
      failFs(
        t,
        operation,
        code,
        (target) => operation === 'renameSync' || String(target).startsWith(join(f.directory, '0')),
      );
      await assert.rejects(f.acquire(), new RegExp(`Timed out.*${code}.*FLOCK_MAX_CHROME=1`));
      if (operation === 'readFileSync') assert.equal(fs.existsSync(path), true);
    });
  }
  test(`transient scan ${code} retries and succeeds`, async (t) => {
    const f = setup(t);
    failFs(t, 'readdirSync', code, (path) => path === join(f.directory, '0'), 1);
    const lease = await f.acquire();
    lease.release();
    assert.deepEqual(readdirSync(f.directory), []);
  });
}

test('non-parse read errors never reclaim an old live record', async (t) => {
  const f = setup(t);
  const path = recordPath(f.directory);
  writeFileSync(path, JSON.stringify({ pid: 101 }));
  utimesSync(path, new Date(0), new Date(0));
  failFs(t, 'readFileSync', 'EIO', (target) => target === path);
  await assert.rejects(f.acquire(), { code: 'EIO' });
  assert.equal(fs.existsSync(path), true);
});

for (const failure of ['error event', 'wait', 'connect']) {
  test(`failed launch via ${failure} empties slot directory`, async (t) => {
    const f = setup(t);
    const browser = fakeBrowser();
    const options = {
      acquire: () => f.acquire(),
      spawn: () => {
        if (failure === 'error event') {
          // A real failed spawn has a negative exit code, cannot be killed and never emits 'exit'.
          browser.kill = () => false;
          queueMicrotask(() => {
            browser.pid = undefined;
            browser.exitCode = -4058;
            browser.emit('error', Error('async spawn failed'));
          });
        }
        return browser;
      },
      wait: async (check) => {
        if (failure === 'error event') {
          await Promise.resolve();
          return check();
        }
        if (failure === 'wait') throw Error('wait failed');
        return '1234';
      },
      fetchPages: async () => [{ type: 'page', webSocketDebuggerUrl: 'unused' }],
      connectClient: async () => {
        throw Error('connect failed');
      },
    };
    await assert.rejects(launchChrome({ chrome: 'unused', profile: 'unused' }, options), /failed/);
    assert.deepEqual(readdirSync(f.directory), []);
  });
}

for (const failure of [false, true]) {
  test(`hung browser retains slot after ${failure ? 'launch failure' : 'close'} timeout`, async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const f = setup(t);
    const browser = fakeBrowser();
    browser.kill = () => false;
    const launching = launchChrome(
      { chrome: 'unused', profile: 'unused' },
      {
        acquire: () => f.acquire(),
        spawn: () => browser,
        wait: async () => {
          if (failure) throw Error('wait failed');
          return '1234';
        },
        fetchPages: async () => [{ type: 'page', webSocketDebuggerUrl: 'unused' }],
        connectClient: async () => ({ send: async () => {}, ws: { close() {} } }),
      },
    );
    const closing = failure ? assert.rejects(launching, /wait failed/) : closeChrome(await launching);
    // Let launch/close enter closeProcess and install its timer.
    await new Promise((resolve) => setImmediate(resolve));
    t.mock.timers.tick(5000);
    await closing;
    assert.equal(readdirSync(f.directory).length, 1);
    browser.exitCode = 0;
    browser.emit('exit', 0);
    assert.deepEqual(readdirSync(f.directory), []);
  });
}

test('release retries transient removal errors', async (t) => {
  const f = setup(t);
  const lease = await f.acquire();
  failFs(t, 'unlinkSync', 'EBUSY', (path) => String(path).startsWith(join(f.directory, '0')), 1);
  await lease.release();
  assert.deepEqual(readdirSync(f.directory), []);
});
