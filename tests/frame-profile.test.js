import test from 'node:test';
import assert from 'node:assert/strict';
import { splitFrame, createFrameProfile, createGpuTimer } from '../src/qa/frame-profile.js';

const sample = (simMs, gpuMs = null) => ({ simMs, sceneMs: 2, renderMs: 3, drawCalls: 10, triangles: 100, gpuMs });
test('splitFrame subtracts submission from scene update and clamps overlapping spans', () => {
  assert.deepEqual(splitFrame({ start: 0, simEnd: 2, updateEnd: 10, renderMs: 3 }), {
    simMs: 2,
    sceneMs: 5,
    renderMs: 3,
  });
  assert.deepEqual(splitFrame({ start: 0, simEnd: 2, updateEnd: 3, renderMs: 5 }), {
    simMs: 2,
    sceneMs: 0,
    renderMs: 5,
  });
});
test('splitFrame drops invalid inputs and backwards timestamps', () => {
  const good = { start: 0, simEnd: 2, updateEnd: 10, renderMs: 3 };
  for (const key of Object.keys(good))
    for (const bad of [NaN, Infinity, -1, undefined]) assert.equal(splitFrame({ ...good, [key]: bad }), null);
  assert.equal(splitFrame({ ...good, simEnd: 11 }), null);
  assert.equal(splitFrame({ ...good, start: 3 }), null);
  assert.equal(splitFrame(), null);
});
test('profile computes sample sums, means and nearest rank percentiles', () => {
  const p = createFrameProfile();
  for (let i = 1; i <= 5; i++) p.record(sample(i));
  assert.deepEqual(p.summary().fields.simMs, { mean: 3, p50: 3, p95: 5, max: 5, samples: 5 });
  assert.deepEqual(p.summary().fields.cpuMs, { mean: 8, p50: 8, p95: 10, max: 10, samples: 5 });
  p.reset();
  for (let i = 1; i <= 20; i++) p.record(sample(i));
  assert.equal(p.summary().fields.simMs.p50, 10);
  assert.equal(p.summary().fields.simMs.p95, 19);
});
test('ring buffer keeps only newest samples', () => {
  const p = createFrameProfile({ windowSize: 3 });
  for (const i of [99, 98, 1, 2, 3]) p.record(sample(i));
  assert.equal(p.summary().frames, 3);
  assert.deepEqual(p.summary().fields.simMs, { mean: 2, p50: 2, p95: 3, max: 3, samples: 3 });
});
test('invalid samples increment dropped without displacing valid frames', () => {
  const p = createFrameProfile();
  p.record(sample(1));
  let badCount = 0;
  for (const key of Object.keys(sample(1)))
    for (const bad of [NaN, Infinity, -1, undefined]) {
      p.record({ ...sample(1), [key]: bad });
      badCount++;
    }
  p.record(sample(3));
  assert.equal(p.summary().dropped, badCount);
  assert.equal(p.summary().frames, 2);
  assert.equal(p.summary().fields.simMs.mean, 2);
});
test('GPU nulls count as frames but are excluded from GPU statistics', () => {
  const p = createFrameProfile();
  p.record(sample(1));
  assert.deepEqual(p.summary().fields.gpuMs, { mean: null, p50: null, p95: null, max: null, samples: 0 });
  p.record(sample(1, 2));
  p.record(sample(1, 4));
  assert.equal(p.summary().frames, 3);
  assert.deepEqual(p.summary().fields.gpuMs, { mean: 3, p50: 2, p95: 4, max: 4, samples: 2 });
});
test('empty profile and reset have null statistics and no dropped frames', () => {
  const p = createFrameProfile();
  const empty = p.summary();
  assert.equal(empty.frames, 0);
  for (const f of Object.values(empty.fields))
    assert.deepEqual(f, { mean: null, p50: null, p95: null, max: null, samples: 0 });
  p.record(sample(1));
  p.record(sample(-1));
  p.reset();
  assert.deepEqual(p.summary(), empty);
});
test('one sample has identical statistics', () => {
  const p = createFrameProfile();
  p.record(sample(7, 9));
  for (const [key, f] of Object.entries(p.summary().fields)) {
    const expected = key === 'cpuMs' ? 12 : sample(7, 9)[key];
    assert.deepEqual(f, { mean: expected, p50: expected, p95: expected, max: expected, samples: 1 });
  }
});

function fakeGL(extension = true) {
  const deleted = [],
    begun = [],
    ended = [];
  const ext = { TIME_ELAPSED_EXT: 1, GPU_DISJOINT_EXT: 2 };
  const gl = {
    QUERY_RESULT_AVAILABLE: 3,
    QUERY_RESULT: 4,
    available: true,
    disjoint: false,
    getExtension(name) {
      assert.equal(name, 'EXT_disjoint_timer_query_webgl2');
      return extension ? ext : null;
    },
    createQuery() {
      return {};
    },
    beginQuery(target, query) {
      assert.equal(target, ext.TIME_ELAPSED_EXT);
      begun.push(query);
    },
    endQuery(target) {
      assert.equal(target, ext.TIME_ELAPSED_EXT);
      ended.push(target);
    },
    getQueryParameter(query, key) {
      assert.ok(begun.includes(query));
      return key === this.QUERY_RESULT_AVAILABLE ? this.available : 2_500_000;
    },
    getParameter(key) {
      assert.equal(key, ext.GPU_DISJOINT_EXT);
      return this.disjoint;
    },
    deleteQuery(query) {
      deleted.push(query);
    },
  };
  return { gl, deleted, begun, ended };
}
test('GPU extension absent disables timer', () => assert.equal(createGpuTimer(fakeGL(false).gl), null));
test('GPU result is read as milliseconds and deleted', () => {
  const { gl, deleted, begun } = fakeGL();
  const t = createGpuTimer(gl);
  t.begin();
  t.end();
  assert.equal(t.poll(), 2.5);
  assert.deepEqual(deleted, begun);
  assert.equal(t.poll(), null);
});
test('unavailable GPU result remains pending until a later poll', () => {
  const { gl, deleted } = fakeGL();
  const t = createGpuTimer(gl);
  gl.available = false;
  t.begin();
  t.end();
  assert.equal(t.poll(), null);
  assert.equal(deleted.length, 0);
  gl.available = true;
  assert.equal(t.poll(), 2.5);
  assert.equal(deleted.length, 1);
});
test('disjoint GPU results are discarded and deleted', () => {
  const { gl, deleted } = fakeGL();
  const t = createGpuTimer(gl);
  t.begin();
  t.end();
  gl.disjoint = true;
  assert.equal(t.poll(), null);
  assert.equal(deleted.length, 1);
  gl.disjoint = false;
  assert.equal(t.poll(), null);
});
test('GPU queries cannot nest and at most four remain in flight', () => {
  const { gl, begun, ended } = fakeGL();
  const t = createGpuTimer(gl);
  t.begin();
  t.begin();
  assert.equal(begun.length, 1);
  t.end();
  for (let i = 0; i < 5; i++) {
    t.begin();
    t.end();
  }
  assert.equal(begun.length, 4);
  assert.equal(ended.length, 4);
  assert.equal(t.poll(), 2.5);
  t.begin();
  t.end();
  assert.equal(begun.length, 5);
});
test('disposing the GPU timer ends the open query and deletes every query', () => {
  const { gl, deleted, begun, ended } = fakeGL();
  const t = createGpuTimer(gl);
  t.begin();
  t.end();
  t.begin();
  t.dispose();
  assert.equal(begun.length, 2);
  assert.equal(ended.length, 2);
  assert.deepEqual(deleted, [begun[1], begun[0]]);
  assert.equal(t.poll(), null);
});
