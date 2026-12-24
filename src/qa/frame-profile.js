const valid = (value) => Number.isFinite(value) && value >= 0;
const names = ['simMs', 'sceneMs', 'renderMs', 'cpuMs', 'drawCalls', 'triangles', 'gpuMs'];

export function splitFrame({ start, simEnd, updateEnd, renderMs } = {}) {
  if (![start, simEnd, updateEnd, renderMs].every(valid) || simEnd < start || updateEnd < simEnd) return null;
  return { simMs: simEnd - start, sceneMs: Math.max(0, updateEnd - simEnd - renderMs), renderMs };
}

export function createFrameProfile({ windowSize = 600 } = {}) {
  if (!Number.isSafeInteger(windowSize) || windowSize < 1)
    throw new RangeError('windowSize must be a positive integer');
  const buffer = new Array(windowSize);
  let count = 0,
    cursor = 0,
    dropped = 0;
  return {
    record(sample) {
      if (
        !sample ||
        !names.filter((name) => name !== 'cpuMs' && name !== 'gpuMs').every((name) => valid(sample[name])) ||
        !(sample.gpuMs === null || valid(sample.gpuMs)) ||
        !valid(sample.simMs + sample.sceneMs + sample.renderMs)
      ) {
        dropped++;
        return;
      }
      buffer[cursor] = { ...sample, cpuMs: sample.simMs + sample.sceneMs + sample.renderMs };
      cursor = (cursor + 1) % windowSize;
      count = Math.min(count + 1, windowSize);
    },
    summary() {
      const fields = Object.fromEntries(
        names.map((name) => {
          const values = buffer
            .slice(0, count)
            .map((sample) => sample[name])
            .filter(valid)
            .sort((a, b) => a - b);
          const n = values.length;
          return [
            name,
            {
              mean: n ? values.reduce((sum, v) => sum + v, 0) / n : null,
              p50: n ? values[Math.ceil(0.5 * n) - 1] : null,
              p95: n ? values[Math.ceil(0.95 * n) - 1] : null,
              max: n ? values[n - 1] : null,
              samples: n,
            },
          ];
        }),
      );
      return { frames: count, dropped, fields };
    },
    reset() {
      buffer.fill(undefined);
      count = cursor = dropped = 0;
    },
  };
}

export function createGpuTimer(gl) {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if (!ext) return null;
  let open = null;
  const pending = [];
  return {
    begin() {
      if (open || pending.length >= 4) return;
      open = gl.createQuery();
      if (open) gl.beginQuery(ext.TIME_ELAPSED_EXT, open);
    },
    end() {
      if (!open) return;
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      pending.push(open);
      open = null;
    },
    dispose() {
      if (open) gl.endQuery(ext.TIME_ELAPSED_EXT);
      for (const query of [...(open ? [open] : []), ...pending]) gl.deleteQuery(query);
      open = null;
      pending.length = 0;
    },
    poll() {
      if (gl.getParameter(ext.GPU_DISJOINT_EXT)) {
        if (open) {
          gl.endQuery(ext.TIME_ELAPSED_EXT);
          pending.push(open);
          open = null;
        }
        for (const query of pending) gl.deleteQuery(query);
        pending.length = 0;
        return null;
      }
      const query = pending[0];
      if (!query || !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return null;
      const ns = gl.getQueryParameter(query, gl.QUERY_RESULT);
      gl.deleteQuery(pending.shift());
      return valid(ns) ? ns / 1e6 : null;
    },
  };
}
