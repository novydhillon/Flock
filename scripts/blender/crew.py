"""Spread a dog's sculpt queries over the CPU cores.

NumPy work on many small arrays holds Python's lock, so threads don't help. Each helper
is a plain Python process that builds the same dog and answers one block of points at a time.
"""

from concurrent.futures import ThreadPoolExecutor
import os
from pathlib import Path
import pickle
import struct
import subprocess
import sys

import numpy as np

import sdf


def _read(stream):
    size = struct.unpack('<Q', stream.read(8))[0]
    return pickle.loads(stream.read(size))


def _write(stream, value):
    data = pickle.dumps(value, protocol=5)
    stream.write(struct.pack('<Q', len(data)))
    stream.write(data)
    stream.flush()


def _python():
    """Blender's bundled interpreter; `sys.executable` can be Blender itself."""
    name = 'python.exe' if os.name == 'nt' else f'python{sys.version_info[0]}.{sys.version_info[1]}'
    return str(Path(sys.prefix) / 'bin' / name)


class Crew:
    """Calls `dog.<method>(points, ...)` in parallel. Close it, or use it in a `with` block."""

    def __init__(self, dog_id, size=None):
        size = size or max(1, min(16, (os.cpu_count() or 2) - 2))
        self.helpers = [
            subprocess.Popen([_python(), __file__, dog_id], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
            for _ in range(size)
        ]
        self.threads = ThreadPoolExecutor(size)

    def __enter__(self):
        return self

    def __exit__(self, *_):
        for helper in self.helpers:
            helper.stdin.close()
            helper.wait()
        self.threads.shutdown()

    def call(self, method, *arrays, block=12000):
        """Every array is per point. Returns the method's result, or a list for a tuple result."""
        count = len(arrays[0])
        order = np.concatenate(sdf.blocks(arrays[0]))
        parts = np.array_split(order, max(1, count // block))
        idle = list(self.helpers)

        def ask(part):
            helper = idle.pop()
            try:
                _write(helper.stdin, (method, [array[part] for array in arrays]))
                return _read(helper.stdout)
            finally:
                idle.append(helper)

        answers = list(self.threads.map(ask, parts))
        for answer in answers:
            if isinstance(answer, str):
                raise RuntimeError(answer)
        several = isinstance(answers[0], tuple)
        results = []
        for k in range(len(answers[0]) if several else 1):
            pieces = [answer[k] if several else answer for answer in answers]
            out = np.empty((count, *pieces[0].shape[1:]), dtype=pieces[0].dtype)
            out[order] = np.concatenate(pieces)
            results.append(out)
        return results if several else results[0]


def main():
    import collies

    dog = collies.DOGS[sys.argv[1]]()
    requests, answers = sys.stdin.buffer, sys.stdout.buffer
    while requests.peek(1):
        method, arrays = _read(requests)
        try:
            answer = getattr(dog, method)(*arrays)
        except Exception as error:  # Reported by the caller, which stops the build.
            answer = f'{method} failed: {error!r}'
        _write(answers, answer)


if __name__ == '__main__':
    main()
