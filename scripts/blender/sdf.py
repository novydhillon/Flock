"""Signed-distance sculpting for Blender: shapes, blends, noise and meshing.

Runs in Blender's own Python (NumPy and OpenVDB are bundled). A sculpt is a tree of
shapes that evaluates at any set of points, so the same tree makes the mesh, the
texture colours, the normal map and the skin regions, and they always line up.
"""

import numpy as np

FAR = 1.0
REACH = 0.10


def vector(values):
    return np.asarray(values, dtype=np.float32)


def unit(values):
    values = np.asarray(values, dtype=np.float32)
    return values / np.maximum(np.linalg.norm(values, axis=-1, keepdims=True), 1e-9)


def fade(values, low, high):
    t = np.clip((values - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def smooth_min(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0)
    return np.minimum(a, b) - h * h / (4 * k)


# Noise ---------------------------------------------------------------------

def _hash(ix, iy, iz, seed):
    h = (ix * 374761393 + iy * 668265263 + iz * 2147483647 + seed * 1274126177) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFFFF).astype(np.float32) / 0xFFFFFF


def hash_cells(cells, seed=0):
    """A stable random value in 0..1 for each integer cell."""
    cells = np.asarray(cells, dtype=np.int64)
    return _hash(cells[..., 0], cells[..., 1], cells[..., 2], seed)


def noise(points, seed=0):
    """Smooth value noise in -1..1 with unit-sized features."""
    base = np.floor(points)
    f = (points - base).astype(np.float32)
    f = f * f * (3 - 2 * f)
    i = base.astype(np.int64)
    total = np.zeros(len(points), dtype=np.float32)
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                weight = (
                    (f[:, 0] if dx else 1 - f[:, 0])
                    * (f[:, 1] if dy else 1 - f[:, 1])
                    * (f[:, 2] if dz else 1 - f[:, 2])
                )
                total += weight * _hash(i[:, 0] + dx, i[:, 1] + dy, i[:, 2] + dz, seed)
    return total * 2 - 1


# Shapes --------------------------------------------------------------------

class Shape:
    """`low` and `high` bound the shape; `mat` and `bone` label its surface."""

    mat = None
    bone = None

    def leaves(self):
        yield self

    def prune(self, low, high):
        """The part of the shape that can matter inside a box, or None."""
        return self if np.all(self.low - REACH < high) and np.all(self.high + REACH > low) else None

    def eval(self, points, reach=REACH):
        """Distance at each point; points further than `reach` from the box read FAR."""
        near = np.all((points > self.low - reach) & (points < self.high + reach), axis=1)
        out = np.full(len(points), FAR, dtype=np.float32)
        if near.any():
            out[near] = self.distance(points[near])
        return out


class Ellipsoid(Shape):
    def __init__(self, center, radii, axes=None, mat=None, bone=None):
        self.center, self.radii = vector(center), vector(radii)
        self.axes = np.eye(3, dtype=np.float32) if axes is None else np.asarray(axes, dtype=np.float32)
        self.mat, self.bone = mat, bone
        extent = np.sqrt(((self.axes * self.radii) ** 2).sum(axis=1))
        self.low, self.high = self.center - extent, self.center + extent

    def local(self, points):
        return (points - self.center) @ self.axes

    def distance(self, points):
        p = self.local(points)
        k0 = np.linalg.norm(p / self.radii, axis=1)
        k1 = np.linalg.norm(p / self.radii**2, axis=1)
        return np.where(k0 < 1e-4, -self.radii.min(), k0 * (k0 - 1) / np.maximum(k1, 1e-6))


def spline(controls, count):
    """Catmull-Rom through the control rows, `count` samples per span."""
    c = np.asarray(controls, dtype=np.float32)
    padded = np.vstack([2 * c[0] - c[1], c, 2 * c[-1] - c[-2]])
    rows = []
    for i in range(1, len(padded) - 2):
        p0, p1, p2, p3 = padded[i - 1 : i + 3]
        for t in np.arange(count, dtype=np.float32) / count:
            rows.append(
                0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t**2 + (3 * p1 - p0 - 3 * p2 + p3) * t**3)
            )
    rows.append(c[-1])
    return np.asarray(rows, dtype=np.float32)


class Tube(Shape):
    """A curved, tapered limb. Each control row is (x, y, z, width, depth).

    `side` is the direction the width is measured along; depth is across it.
    """

    STRIDE = 8

    def __init__(self, controls, side=(1, 0, 0), mat=None, bone=None):
        rows = spline(controls, 4 * self.STRIDE)
        self.centers = rows[:, :3]
        self.radii = np.maximum(rows[:, 3:5], 0.004)
        self.mat, self.bone = mat, bone
        self.tangent = unit(np.gradient(self.centers, axis=0))
        self.turn(np.broadcast_to(vector(side), self.tangent.shape))

    def turn(self, side):
        """Set the width direction at each sample and refresh the derived values."""
        self.side = unit(side - (side * self.tangent).sum(axis=1, keepdims=True) * self.tangent)
        extent = self.radii.max(axis=1, keepdims=True)
        self.low, self.high = (self.centers - extent).min(axis=0), (self.centers + extent).max(axis=0)
        return self

    def frame(self, points):
        """Distance, position along the tube (0..1) and the across/depth offsets, scaled by the radii."""
        knots = np.arange(0, len(self.centers), self.STRIDE)
        best = np.full(len(points), np.inf, dtype=np.float32)
        at = np.zeros(len(points), dtype=np.float32)
        for first, last in zip(knots[:-1], knots[1:]):
            axis = self.centers[last] - self.centers[first]
            offset = points - self.centers[first]
            t = np.clip(offset @ axis / max(float(axis @ axis), 1e-9), 0, 1)
            gap = ((offset - t[:, None] * axis) ** 2).sum(axis=1)
            closer = gap < best
            best = np.where(closer, gap, best)
            at = np.where(closer, first + t * (last - first), at)
        # Slide along the fine samples, so a bend has no visible facets.
        top = len(self.centers) - 1
        spacing = np.maximum(np.linalg.norm(np.gradient(self.centers, axis=0), axis=1), 1e-6)

        def sample(values):
            low = np.minimum(at.astype(np.int64), top - 1)
            part = (at - low)[:, None] if values.ndim > 1 else at - low
            return values[low] + (values[low + 1] - values[low]) * part

        for _ in range(3):
            slide = ((points - sample(self.centers)) * sample(self.tangent)).sum(axis=1) / sample(spacing)
            at = np.clip(at + np.clip(slide, -self.STRIDE, self.STRIDE), 0, top).astype(np.float32)
        offset = points - sample(self.centers)
        axis, side, radii = unit(sample(self.tangent)), sample(self.side), sample(self.radii)
        side = unit(side - (side * axis).sum(axis=1, keepdims=True) * axis)
        end = radii.min(axis=1)
        x = (offset * side).sum(axis=1) / radii[:, 0]
        y = (offset * np.cross(axis, side)).sum(axis=1) / radii[:, 1]
        w = np.where((at <= 0) | (at >= top), (offset * axis).sum(axis=1), 0) / end
        k0 = np.sqrt(x**2 + y**2 + w**2)
        k1 = np.sqrt((x / radii[:, 0]) ** 2 + (y / radii[:, 1]) ** 2 + (w / end) ** 2)
        distance = np.where(k0 < 1e-3, -end, k0 * (k0 - 1) / np.maximum(k1, 1e-6))
        return distance, at / top, np.column_stack([x, y])

    def distance(self, points):
        return self.frame(points)[0]


class Union(Shape):
    """Blend shapes in order with a smooth radius `k`; k=0 leaves a pressed-on crease."""

    def __init__(self, shapes, k=0.0):
        self.shapes, self.k = list(shapes), k
        self.low = np.min([s.low for s in self.shapes], axis=0)
        self.high = np.max([s.high for s in self.shapes], axis=0)

    def leaves(self):
        for shape in self.shapes:
            yield from shape.leaves()

    def prune(self, low, high):
        kept = [s for s in (shape.prune(low, high) for shape in self.shapes) if s is not None]
        return Union(kept, self.k) if kept else None

    def distance(self, points):
        out = self.shapes[0].eval(points)
        for shape in self.shapes[1:]:
            out = smooth_min(out, shape.eval(points), self.k)
        return out


class Carve(Shape):
    """Remove `cutter` from `shape`, rounding the lip by `k`."""

    def __init__(self, shape, cutter, k=0.01):
        self.shape, self.cutter, self.k = shape, cutter, k
        self.low, self.high = shape.low, shape.high

    def prune(self, low, high):
        shape, cutter = self.shape.prune(low, high), self.cutter.prune(low, high)
        return Carve(shape, cutter, self.k) if shape and cutter else shape

    def leaves(self):
        yield from self.shape.leaves()

    def distance(self, points):
        return -smooth_min(-self.shape.eval(points), self.cutter.eval(points), self.k)


class Displace(Shape):
    """Push the surface out by `offset(points)` metres (negative pushes in)."""

    def __init__(self, shape, offset, margin=0.02):
        self.shape, self.offset = shape, offset
        self.low, self.high = shape.low - margin, shape.high + margin

    def prune(self, low, high):
        shape = self.shape.prune(low, high)
        return Displace(shape, self.offset) if shape else None

    def leaves(self):
        yield from self.shape.leaves()

    def distance(self, points):
        d = self.shape.eval(points)
        near = np.abs(d) < 0.05
        if near.any():
            d[near] -= self.offset(points[near])
        return d


class Field(Shape):
    """A cutter or region given as a plain function."""

    def __init__(self, function, low, high):
        self.function, self.low, self.high = function, vector(low), vector(high)

    def distance(self, points):
        return self.function(points)


# Queries -------------------------------------------------------------------

def blocks(points, size=0.16):
    """Index arrays that group nearby points, so each block only meets the shapes around it."""
    if len(points) < 200:
        return [np.arange(len(points))]
    cells = np.floor(points / size).astype(np.int64)
    cells -= cells.min(axis=0)
    span = cells.max(axis=0) + 1
    key = (cells[:, 0] * span[1] + cells[:, 1]) * span[2] + cells[:, 2]
    order = np.argsort(key, kind='stable')
    return np.split(order, np.flatnonzero(np.diff(key[order])) + 1)


def sample(shape, points):
    """`shape.eval` for many points: pruned per block, so far shapes cost nothing."""
    points = np.asarray(points, dtype=np.float32)
    out = np.full(len(points), FAR, dtype=np.float32)

    def run(index):
        local = points[index]
        near = shape.prune(local.min(axis=0), local.max(axis=0))
        if near is not None:
            out[index] = near.eval(local)

    for index in blocks(points) if len(points) else ():
        run(index)
    return out


def gradient(shape, points, step=0.002):
    corners = np.array([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]], dtype=np.float32)
    return unit(sum(corner * sample(shape, points + corner * step)[:, None] for corner in corners))


def project(shape, points, rounds=3):
    """Move points onto the surface along the gradient."""
    points = points.copy()
    for _ in range(rounds):
        d = sample(shape, points)
        points -= np.clip(d, -0.02, 0.02)[:, None] * gradient(shape, points)
    return points


def raycast(shape, origins, directions, reach=0.8, steps=160):
    """The outermost surface point along each ray, searched from outside in."""
    directions = unit(directions)
    hit = np.full(len(origins), np.nan, dtype=np.float32)
    for t in np.linspace(reach, 0, steps):
        todo = np.isnan(hit)
        if not todo.any():
            break
        inside = sample(shape, origins[todo] + directions[todo] * t) < 0
        hit[np.flatnonzero(todo)[inside]] = t
    if np.isnan(hit).any():
        raise ValueError('a ray missed the sculpt')
    return origins + directions * hit[:, None]


def labels(shape, points, key):
    """Label names and the index of the nearest labelled leaf at each point."""
    names = sorted({getattr(leaf, key) for leaf in shape.leaves()} - {None})
    points = np.asarray(points, dtype=np.float32)
    nearest = np.zeros(len(points), dtype=np.int64)

    def run(index):
        local = points[index]
        near = shape.prune(local.min(axis=0), local.max(axis=0))
        best = np.full(len(index), np.inf, dtype=np.float32)
        for leaf in near.leaves() if near else ():
            name = getattr(leaf, key)
            if name is None:
                continue
            d = leaf.eval(local)
            nearest[index] = np.where(d < best, names.index(name), nearest[index])
            best = np.minimum(best, d)

    for index in blocks(points) if len(points) else ():
        run(index)
    return names, nearest


def mesh(shape, step, evaluate=None):
    """Quad/triangle arrays for the zero surface. Only cells near the surface are evaluated finely."""
    import openvdb

    evaluate = evaluate or (lambda points: sample(shape, points))
    ratio = 5
    coarse = step * ratio
    low = np.floor((shape.low - 0.05) / coarse).astype(int)
    high = np.ceil((shape.high + 0.05) / coarse).astype(int)
    size = high - low
    corners = np.stack(np.meshgrid(*[np.arange(n) for n in size], indexing='ij'), axis=-1).reshape(-1, 3)
    centers = ((corners + low + 0.5) * coarse).astype(np.float32)
    d = evaluate(centers)
    near = np.abs(d) < coarse * 1.6
    fine = np.repeat(np.repeat(np.repeat(np.sign(d).reshape(size), ratio, 0), ratio, 1), ratio, 2)
    fine = (fine * step * 3).astype(np.float32)
    cells = corners[near]
    inner = np.stack(np.meshgrid(*[np.arange(ratio)] * 3, indexing='ij'), axis=-1).reshape(-1, 3)
    for block in np.array_split(cells, max(1, len(cells) // 16000)):
        index = (block[:, None, :] * ratio + inner[None]).reshape(-1, 3)
        points = ((index + low * ratio) * step).astype(np.float32)
        fine[index[:, 0], index[:, 1], index[:, 2]] = np.clip(evaluate(points), -3 * step, 3 * step)
    grid = openvdb.FloatGrid(step * 3)
    grid.copyFromArray(fine)
    grid.transform = openvdb.createLinearTransform(voxelSize=step)
    points, triangles, quads = grid.convertToPolygons(isovalue=0.0, adaptivity=0.0)
    return points + (low * ratio * step).astype(np.float32), triangles, quads
