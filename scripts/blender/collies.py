"""Pip and Buddy as clay sculpts, measured from their approved turnaround sheets.

Positions are read off the sheets in pixels (`art/references/dogs/`) and turned into
metres by `Sheet`, so a control row can be checked against the picture it came from.
Everything is in Blender space: +Z up, -Y forward, +X the dog's left.
"""

import numpy as np

import dog_bake
import dog_rig
import sdf
from sdf import Carve, Displace, Ellipsoid, Field, Tube, Union, fade, noise, unit, vector


def rgb(value):
    return np.array([int(value[i : i + 2], 16) for i in (1, 3, 5)], dtype=np.float32)


# The kennel's `black-white` and `buddy-original` coats, which saved alternate coats recolour from.
COAT, PATCH, CREAM = rgb('#35353b'), rgb('#49474a'), rgb('#f4ede1')
# Clay as the sheets show it: a touch darker than the coat colour and off the pure cream.
BLACK, WHITE = rgb('#2f2f32'), rgb('#ebe4dc')


class Sheet:
    """Converts turnaround pixels to metres for one dog."""

    def __init__(self, ground, height_scale, along, center, width_scale):
        self.ground, self.height_scale = ground, height_scale
        self.along = np.asarray(along, dtype=float)
        self.center, self.width_scale = center, width_scale

    def y(self, px):
        return float(np.interp(px, self.along[:, 0], self.along[:, 1]))

    def z(self, py):
        return (self.ground - py) * self.height_scale

    def at(self, px, py, x=0.0):
        """A point from the LEFT view, `x` metres off the centre line."""
        return [x, self.y(px), self.z(py)]

    def x(self, px):
        """Sideways metres from a FRONT view column."""
        return (px - self.center) * self.width_scale


def mirrored(build):
    return [part for side in (-1, 1) for part in build(side)]


def side_name(side):
    return 'Left' if side < 0 else 'Right'


class Collie:
    """Shared construction. A subclass supplies the measurements and paint."""

    def __init__(self):
        self.build()
        self.bones = dog_rig.skeleton(self.joints)

    # Parts -------------------------------------------------------------

    def tube(self, rows, mat='coat', bone='Body', x=0.0, side=(1, 0, 0)):
        """Rows are (side px, side py, width, depth) or with a leading x offset per row."""
        controls = []
        for row in rows:
            offset, (px, py, width, depth) = (row[0], row[1:]) if len(row) == 5 else (x, row)
            controls.append([*self.sheet.at(px, py, offset), width, depth])
        return Tube(controls, side=side, mat=mat, bone=bone)

    def torso(self, stations):
        """Rows are (px, top py, bottom py, half width)."""
        rows = []
        for px, top, bottom, width in stations:
            half = (bottom - top) / 2 * self.sheet.height_scale
            rows.append((px, (top + bottom) / 2, width, half))
        return self.tube(rows)

    def leg(self, side, end, x, upper, lower, paw):
        bone = end + side_name(side)
        inward = lambda rows: [(side * row[0], *row[1:]) for row in rows]
        parts = [
            self.tube(inward(upper), bone=bone + 'Upper'),
            self.tube(inward(lower), bone=bone + 'Lower', mat='leg'),
        ]
        px, length, width, height, reach = paw
        y, foot_x = self.sheet.y(px), side * x
        self.soles.append((foot_x, y - length * 0.15, width, length))
        toes = []
        for k, offset in enumerate((-0.66, 0.0, 0.66)):
            forward = reach * (1.0 if k == 1 else 0.86)
            toe = [foot_x + offset * width * 0.86, y - length * 0.36 - forward, height * 0.44]
            toes.append(Ellipsoid(toe, [width * 0.47, length * 0.46, height * 0.50], mat='paw', bone=bone + 'Paw'))
        heel = Ellipsoid([foot_x, y + length * 0.05, height * 0.52], [width * 0.92, length * 0.72, height * 0.60],
                         mat='paw', bone=bone + 'Paw')
        return parts, Union([heel, Union(toes, 0.014)], 0.045)

    def ear(self, rows, wall, bone):
        """A cupped leaf: rows are (x, y, z, width, depth, side vector, cup). A tight fold needs a shallow cup."""
        controls = [row[:5] for row in rows]
        shell = Tube(controls, mat='ear', bone=bone)
        samples = 4 * Tube.STRIDE
        shell.turn(sdf.spline([unit(row[5]) for row in rows], samples))
        cup = sdf.spline([[row[6]] for row in rows], samples)
        front = np.cross(shell.tangent, shell.side)
        front *= -np.sign(front[0, 1])  # The hollow starts facing forward and follows the fold.
        hollow = Tube(controls)
        hollow.centers = shell.centers + front * (shell.radii[:, 1:] * cup)
        hollow.radii = np.maximum(np.column_stack([shell.radii[:, 0] * 0.9 - wall, shell.radii[:, 1] * cup[:, 0]]), 0.004)
        # Stop short of the tip, which stays solid clay.
        end = int(len(hollow.centers) * 0.96)
        for name in ('centers', 'radii', 'tangent'):
            setattr(hollow, name, getattr(hollow, name)[:end])
        hollow.turn(shell.side[:end])
        self.inner_ears.append(hollow)
        # The hollow opens at the centre line, so the bones run through the wall behind it: from where the
        # ear leaves the skull, over the third row (the fold of a tipped ear), to the tip.
        wall_line = shell.centers - front * shell.radii[:, 1:] / 2
        self.joints[bone] = tuple(wall_line[int(row * samples)] for row in (0.75, 2, len(rows) - 1))
        self.ear_shells[bone] = (shell, len(rows) - 1)
        return Carve(shell, hollow, 0.018)

    def nose(self, center, radii):
        center, radii = np.asarray(center), np.asarray(radii)
        ball = Ellipsoid(center, radii, mat='nose', bone='Head')
        nostrils = mirrored(lambda e: [Ellipsoid(center + radii * [e * 0.56, -0.74, -0.36], radii * [0.20, 0.30, 0.15])])
        return Carve(ball, Union(nostrils), 0.008)

    def eye(self, side, center, radius, lids):
        """A ball in a round opening, with clay lids pressed over it. `lids` rows are (thickness, cut height, normal).

        The opening fits the ball: a gap round it would shade like a heavy lid.
        """
        center = vector([side * center[0], *center[1:]])
        self.eyes.append((side, center, radius))
        self.lid_cuts.append([(unit([side * normal[0], *normal[1:]]), cut * radius) for _, cut, normal in lids])
        ball = Ellipsoid(center, [radius] * 3, mat='eye', bone='Head')
        ahead = unit([side * 0.15, -1.0, 0.05])
        window = Tube([[*(center + ahead * radius * reach), radius * width, radius * width]
                       for reach, width in ((0.0, 0.97), (0.8, 1.0), (1.8, 1.15))])
        socket = Union([Ellipsoid(center, [radius + 0.002] * 3), window], 0.0)
        parts = [ball]
        for thickness, cut, normal in lids:
            normal = unit([side * normal[0], *normal[1:]])

            def lid(points, normal=normal, cut=cut, thickness=thickness):
                offset = points - center
                shell = np.linalg.norm(offset, axis=1) - radius - thickness
                return -sdf.smooth_min(-shell, offset @ normal - cut * radius, 0.010)

            part = Field(lid, center - radius - thickness, center + radius + thickness)
            part.mat, part.bone = 'lid', 'Head'
            parts.append(part)
        return socket, parts

    def ruff(self, base, origin, top, bottom, spacing, size):
        """Rows of overlapping clay petals between two curves round the neck and chest."""
        origin = vector(self.sheet.at(*origin))
        angles = np.array([0, 45, 90, 135, 180], dtype=float)
        curve = lambda rows: np.array([self.sheet.at(px, py, x) for x, px, py in rows])
        top, bottom = curve(top), curve(bottom)
        petals = []

        def point(angle, v):
            turn = np.abs((angle + 180) % 360 - 180)
            side = np.where((angle % 360) > 180, -1.0, 1.0)
            ends = [np.stack([np.interp(turn, angles, rows[:, i]) for i in range(3)], axis=-1) for rows in (top, bottom)]
            target = ends[0] + (ends[1] - ends[0]) * np.asarray(v)[..., None]
            target[..., 0] *= side
            return target

        def surface(targets):
            hits = sdf.raycast(base, np.broadcast_to(origin, targets.shape).astype(np.float32),
                               (targets - origin).astype(np.float32))
            return sdf.project(base, hits)

        # Pale bands under the petals, so no coat shows between them.
        ring = np.linspace(0, 360, 25)
        span = np.linalg.norm(point(ring, np.ones(25)) - point(ring, np.zeros(25)), axis=1)
        for v in (0.08, 0.24, 0.40):
            path = surface(point(ring, np.full(25, v)))
            below = surface(point(ring, np.full(25, v + 0.1)))
            band = Tube(np.column_stack([path, np.maximum(span * 0.15, 0.02), np.full(25, 0.016)]), mat='ruff', bone='Body')
            band.turn(sdf.spline(unit(below - path), 4 * Tube.STRIDE))
            petals.append(band)
        layers = [Union(petals, 0.02)]

        for row in range(8):
            petals = []
            # Row 0 is the lowest edge; higher rows lie on top of it.
            angle, start = 0.0, (row % 2) * 0.5
            ring = np.arange(0, 360, 3.0)
            depth = np.linalg.norm(point(ring, np.ones(120)) - point(ring, np.zeros(120)), axis=1)
            v = 1 - (row + 0.92) * spacing[1] / depth
            keep = v > -0.10
            if not keep.any():
                break
            path = point(ring, v)
            step = np.linalg.norm(np.roll(path, -1, axis=0) - path, axis=1)
            along = np.concatenate([[0], np.cumsum(step)])
            count = max(6, round(along[-1] / spacing[0]))
            marks = (np.arange(count) + start) / count * along[-1]
            angle = np.interp(marks, along, np.append(ring, 360.0))
            height = np.interp(marks, along, np.append(v, v[0]))
            chosen = height > -0.10
            angle, height = angle[chosen], height[chosen]
            depth_here = np.interp(angle, np.append(ring, 360.0), np.append(depth, depth[0]))
            jitter = sdf.hash_cells(np.stack([np.arange(len(angle)), np.full(len(angle), row), np.zeros(len(angle))], -1), 5)
            # The collar is narrow over the shoulders, where a full petal would stick out as a spike.
            reach = np.minimum(size[1] * (0.86 + 0.30 * jitter), depth_here * 0.6 + 0.03)
            head = surface(point(angle, height))
            tail = surface(point(angle, height + reach / depth_here))
            normal = sdf.gradient(base, head, 0.01)
            # Each petal starts sunk in the chest and lifts to a blunt point over the row below.
            for p, q, n, extra in zip(head, tail, normal, jitter):
                down = unit(q - p)
                width = size[0] * (0.92 + 0.16 * extra)
                middle = p + (q - p) * 0.55
                petals.append(Tube([
                    [*(p - n * 0.010), width * 0.80, size[2]],
                    [*(middle + n * 0.006), width, size[2]],
                    [*(q + n * 0.016), width * 0.48, size[2] * 0.80],
                ], side=np.cross(down, n), mat='ruff', bone='Body'))
            if petals:
                layers.append(Union(petals, 0.006))
        return Union(layers, 0.004)

    def brush(self, black, white, spikes):
        """The tail: a ridged black brush whose locks overlap a pale tip."""
        body = self.tube(black, mat='tail', bone='Tail')
        tip = self.tube(white, mat='tip', bone='Tail')
        end, before = body.centers[-1], body.centers[-9]
        axis = unit(end - before)
        across = body.side[-1]
        depth = np.cross(axis, across)
        locks = []
        for k in range(spikes):
            angle = 2 * np.pi * (k + 0.5) / spikes
            out = across * np.cos(angle) * body.radii[-1, 0] + depth * np.sin(angle) * body.radii[-1, 1]
            length = 0.075 + 0.045 * sdf.hash_cells([[k, 7, 1]])[0]
            root = end - axis * 0.05 + out * 0.80
            mid = end + axis * 0.03 + out * 0.86
            point = end + axis * length + out * 0.74
            locks.append(Tube([[*root, 0.045, 0.030], [*mid, 0.036, 0.024], [*point, 0.007, 0.007]],
                              side=np.cross(axis, unit(out)), mat='tail', bone='Tail'))
        ridged = Displace(Union([body, Union(locks, 0.012)], 0.020), lambda p: self.strands(body, p))
        return Union([tip, ridged], 0.0)

    @staticmethod
    def strands(body, points):
        _, along, across = body.frame(points)
        angle = np.arctan2(across[:, 1], across[:, 0])
        wave = np.sin(9 * angle + 5 * along + 1.6 * np.sin(4 * angle + 7 * along))
        return 0.0075 * wave * fade(along, 0.05, 0.35)

    def mouth(self, face, jaw, line, corner_px, gap=0.006):
        """Part the lips: trim the face and jaw to either side of the lip line, so the jaw bone can open them."""
        y = np.array([self.sheet.y(px) for px, _ in line])
        z = np.array([self.sheet.z(py) for _, py in line])
        order = np.argsort(y)
        y, z = y[order], z[order]
        back = self.mouth_back = self.sheet.y(corner_px)
        self.gap = gap
        # The line lifts towards the cheeks, which reads as the sheet's faint smile.
        self.lip = lambda p: np.interp(p[:, 1], y, z) + self.smile * np.maximum(np.abs(p[:, 0]) - 0.03, 0)
        low, high = [-0.30, y.min() - 0.10, z.min() - 0.20], [0.30, back, z.max() + 0.20]
        below = Field(lambda p: np.maximum(p[:, 2] - self.lip(p) - gap, p[:, 1] - back), low, high)
        above = Field(lambda p: np.maximum(self.lip(p) - gap - p[:, 2], p[:, 1] - back), low, high)
        self.closed = Union([face, jaw], 0.022)
        return Union([Carve(face, below, 0.010), Carve(jaw, above, 0.010)], 0.003)

    def dents(self, points):
        """Thumb-pressed clay unevenness. The eyes stay smooth."""
        amount = 0.0035 * noise(points * 9, 3) + 0.0014 * noise(points * 24, 4)
        for _, center, radius in self.eyes:
            amount *= fade(np.linalg.norm(points - center, axis=1), radius + 0.012, radius + 0.05)
        return amount

    # Regions -----------------------------------------------------------

    def regions(self, points, key, collar):
        """The label of the nearest shape, or `collar` where the ruff is outermost.

        Smooth unions swell the coat past its own shapes, so by distance alone a petal
        would also claim a band of the coat around it.
        """
        names, nearest = sdf.labels(self.bare, points, key)
        return np.where(sdf.sample(self.collar, points) < sdf.sample(self.bare, points), collar, np.array(names)[nearest])

    def part_lips(self, points, weights, head, jaw):
        """Give the roof of the mouth to the head and hang the floor from the throat.

        The floor follows the jaw more and more over its first 8 cm. If its back moved with the
        jaw at once, it would swing down through the throat and the coat would show in the tongue.
        """
        lip, ahead = points[:, 2] - self.lip(points), self.mouth_back - points[:, 1]
        near = fade(ahead, -0.02, 0.0) * (1 - fade(np.abs(lip), 0.02, 0.035))
        both = weights[:, head] + weights[:, jaw]
        weights[:, jaw] += near * (both * (lip < 0) * fade(ahead, 0.0, 0.08) - weights[:, jaw])
        weights[:, head] = both - weights[:, jaw]
        return weights

    def close_lips(self, points):
        """Bring the lips together. The sculpt needs an open slot, which the mesher would otherwise fuse."""
        lip = self.lip(points)
        off = points[:, 2] - lip
        amount = fade(self.mouth_back - points[:, 1], 0.0, 0.02) * (1 - fade(np.abs(off), 0.012, 0.040))
        closed = points.copy()
        closed[:, 2] -= np.sign(off) * np.clip(np.abs(off) - 0.001, 0, self.gap - 0.001) * amount
        return closed

    def ear_shares(self, points):
        """How far each surface point follows its ear: a column for the whole ear and one for its tip bone, per side.

        The base stays on the head. The first bone takes over on the way up and holds everything from
        there on; the tip bone has taken over by the time its joint, at the third row, is reached.
        """
        owner = self.regions(points, 'bone', 'Body')
        shares = np.zeros((len(points), 4))
        for side, bone in enumerate(('EarLeft', 'EarRight')):
            own = np.flatnonzero(owner == bone)
            if len(own):
                shell, rows = self.ear_shells[bone]
                row = shell.frame(points[own])[1] * rows
                shares[own, 2 * side] = fade(row, 0.8, 1.6)
                shares[own, 2 * side + 1] = fade(row, 1.6, 1.93)
        return shares

    def owners(self, points):
        """The bone index that owns each surface point before blending."""
        order = list(self.bones)
        owner = np.array([order.index(name) for name in self.regions(points, 'bone', 'Body')])
        head, body, jaw = order.index('Head'), order.index('Body'), order.index('Jaw')
        muzzle = (points[:, 1] < self.mouth_back + 0.015) & np.isin(owner, [head, jaw, body])
        owner[muzzle & (points[:, 2] < self.lip(points)) & (points[:, 2] > self.chin)] = jaw
        owner[(owner == jaw) & ~(muzzle & (points[:, 2] < self.lip(points)))] = head
        tip, end = self.joints['Tail']
        owner[(owner == order.index('Tail')) & ((points - tip) @ (np.array(end) - self.bones['Tail'][1]) > 0)] = order.index('TailTip')
        return owner

    # Paint -------------------------------------------------------------

    def paint(self, points, normals):
        """Colour (0..255 sRGB), coat weights (base, patch, cream) and roughness at surface points."""
        mat = self.regions(points, 'mat', 'ruff')
        # Lids and ball meet at a knife edge, so the ball's own radius decides who owns it.
        for _, center, radius in self.eyes:
            away = np.linalg.norm(points - center, axis=1)
            mat = np.where((away < radius + 0.004) & (mat != 'eye'), 'eye', np.where((away >= radius + 0.004) & (away < radius + 0.03) & (mat == 'eye'), 'lid', mat))
        part = lambda *kinds: np.isin(mat, kinds)
        rough = sdf.fade(noise(points * 60, 8), -1, 1)
        streak = noise(points * np.array([62, 62, 12], dtype=np.float32), 9)

        cream = np.zeros(len(points), dtype=np.float32)
        cream[part('ruff', 'tip', 'paw')] = 1
        for end, height, slope in self.socks:
            leg = part('leg', 'coat', 'paw') & (points[:, 2] < 0.55) & ((points[:, 1] < 0.08) == (end == 'Fore'))
            level = points[:, 2] + slope * points[:, 1] + 0.012 * streak + 0.007 * rough
            cream[leg] = 1 - fade(level[leg], height - 0.007, height + 0.007)
        cream = np.maximum(cream, self.underside(points, normals) * part('coat'))
        face = part('head', 'muzzle', 'jaw', 'brow', 'lid')
        grey, light = self.markings(points, normals, mat, streak)
        cream = np.where(face, grey, cream)
        patch = face * (1 - cream) * fade(np.abs(points[:, 0]), 0.16, 0.26) * fade(-points[:, 2], -self.eyes[0][1][2], -self.eyes[0][1][2] + 0.10)
        mask = np.column_stack([1 - cream - patch, patch, cream])

        color = BLACK + (WHITE - BLACK) * cream[:, None]
        color = color + patch[:, None] * (PATCH - COAT) * 0.35
        color = color + light[:, None] * (rgb('#d9d5cf') - color)
        # Fingers leave a faint warm and cool mottle in the clay.
        color = color * (1 + 0.045 * noise(points * 11, 21) + 0.020 * noise(points * 45, 22))[:, None]
        glossy = 0.60 + 0.22 * cream + 0.05 * noise(points * 14, 23)

        def cover(amount, value, gloss):
            nonlocal color, glossy, mask
            amount = np.clip(np.asarray(amount, dtype=np.float32), 0, 1)
            color = color + amount[:, None] * (np.asarray(value, dtype=np.float32) - color)
            glossy = glossy + amount * (gloss - glossy)
            mask = mask * (1 - amount[:, None])

        # The fold keeps the light out of the first ear.
        for hollow, tone in zip(self.inner_ears, ('#3c3132', '#74504c')):
            cover(part('ear') * (1 - fade(sdf.sample(hollow, points), 0.001, 0.010)), rgb(tone), 0.85)
        lip = points[:, 2] - self.lip(points)
        ahead = fade(self.mouth_back - points[:, 1], -0.004, 0.012)
        inside = fade(-sdf.sample(self.closed, points), 0.020, 0.034) * ahead * part('muzzle', 'jaw', 'head')
        inside *= 1 - fade(np.abs(lip), 0.05, 0.08)  # The eye sockets are as deep, but higher up.
        cover(ahead * part('muzzle', 'jaw', 'head') * (1 - fade(np.abs(lip), 0.004, 0.011)), rgb('#1b1718'), 0.8)
        cover(inside, rgb('#5d2a2b'), 0.5)
        cover(inside * (lip < 0) * (1 - fade(np.abs(points[:, 0]), 0.045, 0.065)), rgb('#b0615f'), 0.5)
        cover(part('nose'), rgb('#1a191b'), 0.38)
        for (side, center, radius), cuts in zip(self.eyes, self.lid_cuts):
            self.paint_eye(cover, part('eye'), points, side, center, radius)
            # The ball stays dark where a lid covers it, or white would show through the seam.
            for normal, cut in cuts:
                under = fade((points - center) @ normal, cut - 0.010, cut - 0.005)
                cover(under * part('eye') * (np.sign(points[:, 0]) == side), rgb('#1b1819'), 0.6)
        sole = fade(-normals[:, 2], 0.80, 0.95) * part('paw') * (points[:, 2] < 0.03)
        if sole.any():
            cover(sole * self.pads(points), rgb('#4a3a3a'), 0.7)
        return np.clip(color, 0, 255), mask, np.clip(glossy, 0.2, 1)

    def paint_eye(self, cover, on_eye, points, side, center, radius):
        look = self.gaze
        local = (points - center) / radius
        mine = on_eye & (np.sign(points[:, 0]) == side)
        across, up = local[:, 0] * side + look['inward'], local[:, 2] - look['up']
        iris = np.hypot(across, up) / look['iris']
        cover(mine, rgb('#efe9e0'), 0.28)
        cover(mine * (1 - fade(iris, 0.94, 1.04)), rgb('#231d1b'), 0.22)
        cover(mine * (1 - fade(np.abs(iris - 0.80), 0.06, 0.16)), look['ring'], 0.22)
        cover(mine * (1 - fade(iris, 0.60, 0.70)), rgb('#0f0d0e'), 0.20)
        # Painted catchlights, both on the same side as the sheet's key light.
        glint = np.hypot(local[:, 0] - side * -look['inward'] + look['glint'][0], up - look['glint'][1])
        cover(mine * (1 - fade(glint, look['glint'][2] * 0.6, look['glint'][2])) * look['glint'][3], rgb('#f6f4f0'), 0.22)

    def pads(self, points):
        amount = np.zeros(len(points), dtype=np.float32)
        for x, y, width, length in self.soles:
            dx, dy = points[:, 0] - x, points[:, 1] - y
            amount = np.maximum(amount, 1 - fade(np.hypot(dx / (width * 0.50), (dy - length * 0.10) / (length * 0.30)), 0.85, 1.05))
            for k in (-0.6, 0, 0.6):
                toe = np.hypot((dx - k * width) / (width * 0.24), (dy + length * (0.52 if k else 0.60)) / (length * 0.17))
                amount = np.maximum(amount, 1 - fade(toe, 0.85, 1.05))
        return amount

    def strokes(self, points, spacing, size, seed, keep):
        """Short brushed hairs that fan back from the nose. `keep` is how many cells hold one."""
        nose = np.array([0, self.sheet.y(self.nose_px[0]), self.sheet.z(self.nose_px[1])], dtype=np.float32)
        offset = points - nose
        away = np.linalg.norm(offset, axis=1)
        around = np.arctan2(offset[:, 0], offset[:, 2]) / spacing[1]
        around = around + 0.8 * noise(points * 18, seed)
        reach = away / spacing[0]
        amount = np.zeros(len(points), dtype=np.float32)
        for layer in range(2):
            u, v = reach + 0.5 * layer, around + 0.37 * layer
            cell = np.stack([np.floor(u), np.floor(v), np.full(len(u), layer)], axis=-1).astype(np.int64)
            random = [sdf.hash_cells(cell, seed + k) for k in range(4)]
            du = np.abs(u - cell[:, 0] - 0.3 - 0.4 * random[0]) / (size[0] * (0.5 + random[2]))
            dv = np.abs(v - cell[:, 1] - 0.3 - 0.4 * random[1]) / (size[1] * (0.6 + 0.6 * random[2]))
            stroke = (1 - fade(np.hypot(du, dv), 0.65, 1.0)) * (0.55 + 0.45 * random[3])
            amount = np.maximum(amount, stroke * (sdf.hash_cells(cell, seed + 9) < keep))
        return amount

    def distance(self, points):
        return sdf.sample(self.surface, points)

    def smooth_distance(self, points):
        """The sculpt before the thumb dents."""
        return sdf.sample(self.form, points)

    def bake(self, points, facing):
        """Albedo with soft contact shade, and the sculpt's normal, for texels near the surface."""
        place = sdf.project(self.surface, points, 2)
        # A texel that slid to another part of the dog keeps its own place.
        stray = np.linalg.norm(place - points, axis=1) > 0.03
        place[stray] = points[stray]
        # Trace in from just outside the mesh where there is room. The nearest surface to a thin
        # petal's tip can be the dark coat behind it, but the outermost one is always the petal.
        trace = points + facing * 0.010
        clear = self.distance(trace) > 0.002
        for _ in range(12):
            trace -= facing * np.maximum(self.distance(trace), 0)[:, None]
        met = clear & (self.distance(trace) < 0.0008) & (np.linalg.norm(trace - points, axis=1) < 0.03)
        place[met] = trace[met]
        points, normals = place, sdf.gradient(self.surface, place, 0.0015)
        away = (normals * facing).sum(axis=1) < 0.1
        normals[away] = facing[away]
        color, _, glossy = self.paint(points, normals)
        shade = dog_bake.occlusion(self.surface, points, normals)
        eye = np.min([np.linalg.norm(points - center, axis=1) - radius for _, center, radius in self.eyes], axis=0) < 0.004
        shade = np.where(eye, 0.75 + 0.25 * shade, 0.42 + 0.58 * shade)
        tint = np.column_stack([shade ** 0.92, shade, shade ** 1.04])
        return np.clip(color * tint, 0, 255), normals, glossy


class Pip(Collie):
    id = 'pip'
    coat = 'black-white'
    socks = (('Fore', 0.272, 0.15), ('Hind', 0.205, 0.10))
    gaze = {'inward': -0.04, 'up': 0.0, 'iris': 0.70, 'ring': rgb('#3f322c'), 'glint': (0.02, 0.28, 0.17, 0.95)}
    nose_px = (874, 944)
    smile = 0.08

    def build(self):
        s = self.sheet = Sheet(1345, 1.624 / 599, [(90, 1.215), (320, 0.508), (640, -0.375), (896, -1.068)], 381, 0.0027)
        self.eyes, self.lid_cuts, self.inner_ears, self.soles, self.joints, self.ear_shells = [], [], [], [], {}, {}
        self.chin = 0.84
        torso = self.torso([
            (376, 978, 1128, 0.235), (415, 974, 1150, 0.262), (465, 975, 1166, 0.250), (520, 974, 1184, 0.250),
            (580, 967, 1194, 0.262), (625, 966, 1196, 0.268), (660, 985, 1180, 0.235),
        ])
        fore = [((0.150, 612, 1040, 0.115, 0.150), (0.170, 616, 1120, 0.125, 0.140), (0.182, 624, 1185, 0.106, 0.110)),
                ((0.184, 626, 1190, 0.102, 0.103), (0.186, 630, 1240, 0.093, 0.094), (0.187, 634, 1300, 0.090, 0.088))]
        hind = [((0.150, 368, 1050, 0.140, 0.200), (0.165, 374, 1110, 0.148, 0.200), (0.172, 376, 1160, 0.140, 0.180),
                 (0.178, 366, 1200, 0.124, 0.150)),
                ((0.178, 362, 1205, 0.120, 0.140), (0.180, 338, 1240, 0.104, 0.100), (0.182, 330, 1272, 0.097, 0.088),
                 (0.183, 332, 1300, 0.095, 0.086))]
        limbs, paws = [], []
        for side in (-1, 1):
            for end, (upper, lower), paw in (('Fore', fore, (638, 0.150, 0.124, 0.165, 0.035)),
                                             ('Hind', hind, (343, 0.140, 0.122, 0.155, 0.030))):
                parts, foot = self.leg(side, end, 0.190, upper, lower, paw)
                limbs += parts
                paws.append(foot)
        neck = self.tube([(610, 1050, 0.24, 0.22), (668, 1000, 0.215, 0.205), (700, 950, 0.200, 0.190)])
        chest = Ellipsoid(s.at(690, 1075), [0.225, 0.165, 0.235], mat='coat', bone='Body')
        trunk = Union([torso, neck, chest], 0.10)
        body = Union([trunk, *limbs], 0.055)

        skull = Ellipsoid(s.at(716, 902), [0.252, 0.212, 0.212], mat='head', bone='Head')
        jowl = Ellipsoid(s.at(722, 955), [0.232, 0.180, 0.170], mat='head', bone='Head')
        muzzle = self.tube([(750, 928, 0.200, 0.140), (795, 938, 0.172, 0.112), (830, 950, 0.140, 0.096), (852, 953, 0.122, 0.088), (858, 953, 0.116, 0.084)],
                           mat='muzzle', bone='Head')
        lips = mirrored(lambda e: [Ellipsoid(s.at(834, 957, e * 0.050), [0.086, 0.088, 0.092], mat='muzzle', bone='Head')])
        jaw = self.tube([(752, 972, 0.150, 0.085), (795, 980, 0.118, 0.070), (824, 984, 0.088, 0.060)], mat='jaw', bone='Jaw')
        forehead = mirrored(lambda e: [Ellipsoid(s.at(766, 858, e * 0.108), [0.090, 0.060, 0.062], mat='head', bone='Head')])
        nose = self.nose(s.at(873, 944), [0.088, 0.058, 0.073])
        tufts = mirrored(lambda e: [
            Tube([[*s.at(738, 898, e * 0.205), 0.060, 0.050], [*s.at(720, 930, e * 0.272), 0.054, 0.048],
                  [*s.at(707, 950, e * 0.328), 0.022, 0.022]], side=(0, 1, 0), mat='head', bone='Head'),
            Tube([[*s.at(736, 940, e * 0.200), 0.060, 0.050], [*s.at(724, 966, e * 0.272), 0.052, 0.046],
                  [*s.at(714, 986, e * 0.322), 0.022, 0.022]], side=(0, 1, 0), mat='head', bone='Head'),
            Tube([[*s.at(738, 975, e * 0.170), 0.058, 0.050], [*s.at(728, 1000, e * 0.222), 0.044, 0.040],
                  [*s.at(720, 1018, e * 0.254), 0.020, 0.020]], side=(0, 1, 0), mat='head', bone='Head'),
        ])
        eye_center = [0.105, s.y(778), s.z(897)]
        self.eye_radius = 0.066
        sockets, eyes = zip(*[self.eye(e, eye_center, self.eye_radius, [
            (0.004, 0.86, (0.0, 0.0, 1.0)),
        ]) for e in (-1, 1)])
        brows = mirrored(lambda e: [Tube([
            [e * 0.058, s.y(783), s.z(841), 0.021, 0.018], [e * 0.098, s.y(783), s.z(841), 0.027, 0.022],
            [e * 0.140, s.y(777), s.z(849), 0.024, 0.020], [e * 0.172, s.y(770), s.z(861), 0.014, 0.014],
        ], side=(0, 0, 1), mat='brow', bone='Head')])
        upright = [
            (0.165, s.y(692), 1.27, 0.135, 0.062, (1, 0.40, -0.10), 0.9),
            (0.205, s.y(694), 1.37, 0.135, 0.058, (1, 0.45, -0.18), 0.9),
            (0.252, s.y(702), 1.48, 0.108, 0.046, (1, 0.50, -0.22), 0.9),
            (0.272, s.y(710), 1.542, 0.080, 0.036, (1, 0.50, -0.24), 0.8),
            (0.287, s.y(716), 1.596, 0.040, 0.024, (1, 0.50, -0.25), 0.25),
        ]
        folded = [
            (-0.165, s.y(695), 1.27, 0.135, 0.062, (-1, 0.25, 0.0), 0.9),
            (-0.210, s.y(698), 1.38, 0.130, 0.054, (-1, 0.35, 0.0), 0.8),
            (-0.252, s.y(711), 1.445, 0.116, 0.044, (-1, 0.55, 0.05), 0.5),
            (-0.296, s.y(734), 1.435, 0.106, 0.038, (-0.9, 0.65, 0.25), 0.5),
            (-0.332, s.y(753), 1.375, 0.086, 0.034, (-0.75, 0.6, 0.45), 0.6),
            (-0.356, s.y(765), 1.310, 0.040, 0.024, (-0.7, 0.6, 0.5), 0.5),
        ]
        ears = [self.ear(folded, 0.018, 'EarLeft'), self.ear(upright, 0.018, 'EarRight')]
        # The tail's centre line, and the middle of cross-sections through the finished legs.
        self.joints |= {
            'Tail': ((0, 0.900, 0.421), (0, 1.203, 0.428)),
            'Fore': (0.185, -0.395, -0.336), 'Hind': (0.185, 0.450, 0.372),
        }
        face = self.mouth(Union([skull, jowl, muzzle, *lips, *forehead], 0.075), jaw,
                          [(760, 940), (797, 968), (815, 981), (835, 989), (852, 990), (870, 986), (900, 984)], 797)
        head = Union([Union([Union([face, *tufts], 0.030), *brows], 0.012), nose], 0.008)
        # The lids press into the face; the ball sits in the opening they leave.
        for socket, parts in zip(sockets, eyes):
            head = Union([Carve(head, socket, 0.012), *parts], 0.004)
        head = Union([head, *ears], 0.030)

        base = Union([trunk, *limbs[:1], *limbs[4:5]], 0.05)
        ruff = self.ruff(base, (655, 1050),
                         [(0, 752, 1004), (0.17, 735, 1010), (0.24, 690, 1000), (0.2, 650, 968), (0, 628, 945)],
                         [(0, 700, 1185), (0.145, 712, 1128), (0.265, 672, 1058), (0.22, 626, 1008), (0, 600, 965)],
                         (0.110, 0.092), (0.063, 0.140, 0.027))
        tail = self.brush([(326, 1020, 0.055, 0.050), (302, 1055, 0.088, 0.080), (272, 1105, 0.118, 0.122),
                           (238, 1152, 0.122, 0.132), (212, 1178, 0.112, 0.118)],
                          [(232, 1160, 0.095, 0.100), (185, 1194, 0.098, 0.098), (140, 1204, 0.072, 0.074),
                           (108, 1194, 0.034, 0.036), (94, 1187, 0.010, 0.010)], 11)
        whole = Union([Union([body, head], 0.045), tail], 0.035)
        whole = Union([whole, *paws], 0.035)
        self.bare, self.collar = whole, ruff
        self.form = Union([whole, ruff], 0.0)
        self.surface = Displace(self.form, self.dents)

    def underside(self, points, normals):
        return np.zeros(len(points), dtype=np.float32)

    def markings(self, points, normals, mat, streak):
        """Pip's speckled grey muzzle, blaze, chin and brows: (cream weight, white hair strokes)."""
        s, (x, y, z) = self.sheet, points.T
        across = np.abs(x)
        hair = self.strokes(points, (0.060, 0.085), (0.42, 0.30), 31, 0.62)
        wander = 0.030 * streak + 0.045 * (hair - 0.35)
        front = fade(-(y + wander), -s.y(742), -s.y(792))
        low = 1 - fade(z + 0.6 * wander + 0.25 * across, 1.185, 1.265)
        muzzle = front * low
        blaze = (1 - fade(across + 0.4 * wander, 0.030, 0.062)) * fade(z, 1.10, 1.16) * (1 - fade(z, 1.36, 1.42)) * fade(-y, 0.66, 0.72)
        throat = fade(-y, 0.52, 0.66) * (1 - fade(z + wander, 0.90, 0.97)) * 0.8
        grey = np.maximum.reduce([muzzle, blaze * 0.95, throat])
        for _, center, radius in self.eyes:
            away = np.linalg.norm((points - center) * np.array([1.0, 0.7, 1.0]), axis=1)
            grey = grey * fade(away, radius * 1.05, radius * 1.75)
        brow = np.isin(mat, ['brow'])
        grey = np.where(brow, 1.22, grey)
        grey = np.where(np.isin(mat, ['lid']), 0.03, grey)
        cream = 0.50 * grey * (1 + 0.16 * noise(points * 30, 41))
        flecks = self.strokes(points, (0.040, 0.120), (0.24, 0.20), 51, 0.48)
        light = np.clip(grey, 0, 1) * (0.70 * flecks * (~brow) + 0.10 * hair)
        light = np.maximum(light, 0.22 * hair * fade(-y, 0.60, 0.70) * (z < 1.12) * (z > 0.9))
        return np.clip(cream, 0, 1), np.clip(light, 0, 1)


class Buddy(Collie):
    id = 'buddy'
    coat = 'buddy-original'
    socks = (('Fore', 0.245, 0.0), ('Hind', 0.150, 0.10))
    gaze = {'inward': -0.05, 'up': 0.0, 'iris': 0.74, 'ring': rgb('#443832'), 'glint': (-0.16, 0.28, 0.20, 0.80)}
    nose_px = (454, 502)
    smile = 0.35

    def build(self):
        s = self.sheet = Sheet(704, 1.497 / 304, [(60, 1.100), (160, 0.555), (325, -0.335), (463, -1.025)], 198, 0.0050)
        self.eyes, self.lid_cuts, self.inner_ears, self.soles, self.joints, self.ear_shells = [], [], [], [], {}, {}
        self.chin = 0.765
        torso = self.torso([
            (191, 517, 600, 0.235), (212, 512, 615, 0.262), (240, 512, 622, 0.252), (270, 512, 629, 0.256),
            (300, 510, 633, 0.268), (322, 512, 632, 0.272), (342, 522, 624, 0.235),
        ])
        fore = [((0.150, 318, 560, 0.115, 0.150), (0.168, 320, 590, 0.124, 0.138), (0.178, 323, 625, 0.106, 0.112)),
                ((0.180, 324, 628, 0.104, 0.106), (0.182, 324.5, 650, 0.095, 0.098), (0.183, 325, 680, 0.092, 0.092))]
        hind = [((0.150, 191, 560, 0.140, 0.200), (0.162, 194, 590, 0.146, 0.205), (0.170, 192, 616, 0.138, 0.185),
                 (0.176, 185, 636, 0.122, 0.150)),
                ((0.176, 184, 638, 0.120, 0.142), (0.179, 170, 654, 0.106, 0.112), (0.181, 167, 668, 0.099, 0.097),
                 (0.182, 169, 682, 0.097, 0.092))]
        limbs, paws = [], []
        for side in (-1, 1):
            for end, (upper, lower), paw in (('Fore', fore, (330, 0.155, 0.130, 0.160, 0.034)),
                                             ('Hind', hind, (175, 0.142, 0.126, 0.150, 0.030))):
                parts, foot = self.leg(side, end, 0.186, upper, lower, paw)
                limbs += parts
                paws.append(foot)
        neck = self.tube([(312, 562, 0.24, 0.22), (344, 530, 0.215, 0.205), (362, 505, 0.200, 0.190)])
        chest = Ellipsoid(s.at(356, 575), [0.225, 0.165, 0.225], mat='coat', bone='Body')
        trunk = Union([torso, neck, chest], 0.10)
        body = Union([trunk, *limbs], 0.055)

        skull = Ellipsoid(s.at(372, 474), [0.274, 0.238, 0.240], mat='head', bone='Head')
        jowl = Ellipsoid(s.at(378, 508), [0.258, 0.195, 0.180], mat='head', bone='Head')
        muzzle = self.tube([(396, 500, 0.190, 0.130), (420, 507, 0.156, 0.106), (436, 511, 0.130, 0.092), (447, 512, 0.114, 0.084)],
                           mat='muzzle', bone='Head')
        lips = mirrored(lambda e: [Ellipsoid(s.at(437, 515, e * 0.044), [0.078, 0.082, 0.070], mat='muzzle', bone='Head')])
        jaw = self.tube([(392, 520, 0.165, 0.080), (417, 526, 0.130, 0.064), (436, 528, 0.098, 0.056)], mat='jaw', bone='Jaw')
        forehead = mirrored(lambda e: [Ellipsoid(s.at(396, 460, e * 0.105), [0.104, 0.074, 0.076], mat='head', bone='Head')])
        nose = self.nose(s.at(454, 502), [0.078, 0.050, 0.058])
        tufts = mirrored(lambda e: [
            Tube([[*s.at(382, 478, e * 0.216), 0.062, 0.052], [*s.at(368, 494, e * 0.282), 0.056, 0.048],
                  [*s.at(360, 506, e * 0.334), 0.020, 0.020]], side=(0, 1, 0), mat='head', bone='Head'),
            Tube([[*s.at(382, 496, e * 0.216), 0.062, 0.052], [*s.at(370, 510, e * 0.282), 0.056, 0.048],
                  [*s.at(362, 522, e * 0.334), 0.022, 0.022]], side=(0, 1, 0), mat='head', bone='Head'),
            Tube([[*s.at(384, 513, e * 0.194), 0.060, 0.050], [*s.at(375, 526, e * 0.250), 0.050, 0.044],
                  [*s.at(368, 536, e * 0.290), 0.022, 0.022]], side=(0, 1, 0), mat='head', bone='Head'),
        ])
        eye_center = [0.134, s.y(408), s.z(482)]
        self.eye_radius = 0.075
        sockets, eyes = zip(*[self.eye(e, eye_center, self.eye_radius, []) for e in (-1, 1)])
        brows = mirrored(lambda e: [Tube([
            [e * 0.075, s.y(410), s.z(453), 0.020, 0.019], [e * 0.112, s.y(409), s.z(450), 0.027, 0.022],
            [e * 0.155, s.y(403), s.z(453), 0.023, 0.019], [e * 0.186, s.y(396), s.z(460), 0.012, 0.010],
        ], side=(0, 0, 1), mat='head', bone='Head')])
        upright = [
            (0.180, s.y(355), 1.200, 0.140, 0.062, (1, 0.40, -0.10), 0.9),
            (0.222, s.y(356), 1.290, 0.138, 0.058, (1, 0.45, -0.18), 0.9),
            (0.268, s.y(361), 1.380, 0.108, 0.046, (1, 0.50, -0.22), 0.9),
            (0.288, s.y(365), 1.420, 0.080, 0.036, (1, 0.50, -0.24), 0.8),
            (0.303, s.y(368.5), 1.470, 0.040, 0.024, (1, 0.50, -0.25), 0.25),
        ]
        folded = [
            (-0.180, s.y(356), 1.205, 0.135, 0.062, (-1, 0.25, 0.0), 0.9),
            (-0.222, s.y(357), 1.290, 0.130, 0.054, (-1, 0.35, 0.0), 0.8),
            (-0.262, s.y(364), 1.350, 0.116, 0.044, (-1, 0.55, 0.05), 0.5),
            (-0.310, s.y(377), 1.335, 0.106, 0.038, (-0.9, 0.65, 0.25), 0.5),
            (-0.348, s.y(388), 1.280, 0.086, 0.034, (-0.75, 0.6, 0.45), 0.6),
            (-0.374, s.y(395), 1.222, 0.040, 0.024, (-0.7, 0.6, 0.5), 0.5),
        ]
        ears = [self.ear(folded, 0.018, 'EarLeft'), self.ear(upright, 0.018, 'EarRight')]
        tuft = [Tube([[x, s.y(374), z, 0.022, 0.018], [x + 0.022, s.y(379), z + 0.030, 0.016, 0.014],
                      [x + 0.034, s.y(379), z + 0.062, 0.005, 0.005]], mat='ear', bone='EarRight')
                for x, z in ((0.165, 1.270), (0.203, 1.225))]
        self.joints |= {
            'Tail': ((0, 0.860, 0.406), (0, 1.089, 0.428)),
            'Fore': (0.185, -0.378, -0.329), 'Hind': (0.184, 0.468, 0.386),
        }
        face = self.mouth(Union([skull, jowl, muzzle, *lips, *forehead], 0.075), jaw,
                          [(396, 511), (412, 520), (424, 526), (437, 530), (448, 529), (463, 527)], 412)
        head = Union([Union([Union([face, *tufts], 0.030), *brows], 0.016), nose], 0.008)
        for socket, parts in zip(sockets, eyes):
            head = Union([Carve(head, socket, 0.010), *parts], 0.004)
        head = Union([Union([head, *ears], 0.030), *tuft], 0.008)

        base = Union([trunk, *limbs[:1], *limbs[4:5]], 0.05)
        ruff = self.ruff(base, (336, 562),
                         [(0, 392, 540), (0.17, 384, 541), (0.24, 360, 530), (0.2, 338, 512), (0, 322, 499)],
                         [(0, 358, 624), (0.145, 368, 600), (0.265, 346, 562), (0.22, 322, 532), (0, 303, 509)],
                         (0.110, 0.092), (0.063, 0.140, 0.027))
        tail = self.brush([(164, 535, 0.055, 0.050), (150, 556, 0.084, 0.078), (136, 580, 0.108, 0.112),
                           (124, 602, 0.114, 0.122), (114, 614, 0.106, 0.112)],
                          [(122, 604, 0.090, 0.095), (102, 623, 0.094, 0.094), (82, 629, 0.068, 0.068),
                           (68, 622, 0.032, 0.034), (62, 617, 0.010, 0.010)], 11)
        whole = Union([Union([body, head], 0.045), tail], 0.035)
        whole = Union([whole, *paws], 0.035)
        self.bare, self.collar = whole, ruff
        self.form = Union([whole, ruff], 0.0)
        self.surface = Displace(self.form, self.dents)

    def underside(self, points, normals):
        """A pale belly. From the side the sheet shows only a thin line of it under the flank."""
        middle = fade(-np.abs(points[:, 1] - 0.02), -0.30, -0.24)
        edge = normals[:, 2] + 0.05 * noise(points * np.array([40, 12, 40], dtype=np.float32), 9)
        return middle * fade(-edge, 0.88, 0.94) * (points[:, 2] < 0.45)

    def markings(self, points, normals, mat, streak):
        """Buddy's face is all black, a little lighter on the muzzle and between the eyes."""
        s, (x, y, z) = self.sheet, points.T
        muzzle = fade(-y, -s.y(405), -s.y(436)) * (1 - fade(z, 1.12, 1.20))
        between = (1 - fade(np.abs(x), 0.02, 0.06)) * fade(z, 1.08, 1.14) * (1 - fade(z, 1.20, 1.30)) * fade(-y, 0.66, 0.74)
        cream = 0.035 * np.maximum(muzzle, between) + 0.02 * np.isin(mat, ['lid'])
        return cream, np.zeros(len(points), dtype=np.float32)


DOGS = {'pip': Pip, 'buddy': Buddy}
