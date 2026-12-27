import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  renameSync,
  readFileSync,
  writeFileSync,
  statSync,
  unlinkSync,
  rmdirSync,
} from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';

export function chromeLimit(value = process.env.FLOCK_MAX_CHROME) {
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : 1;
}
function pidAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code !== 'ESRCH';
  }
}
function removeRecord(directory, name) {
  // Unique record names ensure competing reapers cannot unlink a replacement lease.
  try {
    if (name) unlinkSync(join(directory, name));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  try {
    rmdirSync(directory);
  } catch (error) {
    if (!['ENOENT', 'ENOTEMPTY', 'EEXIST'].includes(error.code)) throw error;
  }
}
export async function acquireChromeSlot({
  directory = join(tmpdir(), 'flock-chrome-slots'),
  limit = chromeLimit(),
  pid = process.pid,
  alive = pidAlive,
  now = Date.now,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  // Longer than any one tool run, so a queued launch waits its turn.
  timeoutMs = 15 * 60_000,
  pollMs = 100,
  staleMs = 5000,
} = {}) {
  mkdirSync(directory, { recursive: true });
  const deadline = now() + timeoutMs;
  while (true) {
    const holders = [];
    for (let index = 0; index < limit; index++) {
      const slot = join(directory, String(index));
      try {
        const names = readdirSync(slot);
        const name = names[0];
        const path = name ? join(slot, name) : slot;
        let record;
        try {
          record = JSON.parse(readFileSync(path, 'utf8'));
        } catch {
          /* Grace period covers incomplete records. */
        }
        const validPid = (value) => Number.isSafeInteger(value) && value > 0;
        const valid = validPid(record?.pid) && (record.browserPid === undefined || validPid(record.browserPid));
        if (valid && [record.pid, record.browserPid].filter(validPid).some(alive)) {
          holders.push(`owner PID ${record.pid}${record.browserPid ? `, browser PID ${record.browserPid}` : ''}`);
          continue;
        }
        if (!valid && now() - statSync(path).mtimeMs < staleMs) {
          holders.push('PID pending (slot record being written)');
          continue;
        }
        removeRecord(slot, name);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }

      // Publish a populated directory atomically. A live slot is never empty, so
      // rename cannot overwrite it (on Windows or POSIX).
      const candidate = mkdtempSync(join(directory, '.claim-'));
      const name = `${randomUUID()}.json`;
      const record = { pid };
      try {
        writeFileSync(join(candidate, name), JSON.stringify(record));
        try {
          renameSync(candidate, slot);
        } catch (error) {
          if (['EEXIST', 'ENOTEMPTY', 'EPERM', 'EACCES'].includes(error.code)) continue;
          throw error;
        }
      } finally {
        removeRecord(candidate, name);
      }
      let released = false;
      return {
        release() {
          if (!released) {
            released = true;
            removeRecord(slot, name);
          }
        },
        setBrowserPid(browserPid) {
          if (!released && browserPid) {
            record.browserPid = browserPid;
            writeFileSync(join(slot, name), JSON.stringify(record));
          }
        },
      };
    }
    if (now() >= deadline)
      throw Error(
        `Timed out waiting for Chrome slot; held by ${holders.join('; ') || 'another PID'}. FLOCK_MAX_CHROME=${limit}`,
      );
    await sleep(pollMs);
  }
}
