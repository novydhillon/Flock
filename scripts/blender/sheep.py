"""The clay sheep, measured from its approved turnaround sheet.

Heights and widths come from the sheet's side and front views at one scale. The body is longer than
in the side view, as in the sheet's top view, because the game's sheep must stay as long as the model
it replaced. Everything is in Blender space: +Z up, -Y forward, +X the sheep's left.
"""

import numpy as np

import sdf
from sdf import Carve, Ellipsoid, Field, Tube, Union, fade, unit, vector


def rgb(value):
    return np.array([int(value[i : i + 2], 16) for i in (1, 3, 5)], dtype=np.float32) / 255


# One row per painted coat, in the order of the texture grid. Variants A and D of
# art/references/sheep/sheep-variants.png share the first.
CREAM = {'wool': '#f5ead3', 'groove': '#dbc7a4'}
COATS = {
    'brown-face': {**CREAM, 'skin': '#694638', 'lid': '#7b5648', 'hoof': '#372a25', 'nose': '#c4837a', 'ear': '#b56f66', 'line': '#3a241d'},
    'black': {
        'wool': '#37312c', 'groove': '#1c1815', 'skin': '#313234', 'lid': '#434446', 'hoof': '#232222',
        'nose': '#b27670', 'ear': '#6e4541', 'line': '#141415', 'blaze': '#f1ebe0',
    },
    'black-face': {**CREAM, 'skin': '#313234', 'lid': '#434446', 'hoof': '#232222', 'nose': '#47403f', 'ear': '#5b4341', 'line': '#141415'},
    'cream': {**CREAM, 'skin': '#f4e8d5', 'lid': '#e6d2bb', 'hoof': '#6a4e3c', 'nose': '#d08f86', 'ear': '#dc9f95', 'line': '#a5796a'},
}
EYE_WHITE, IRIS, PUPIL, HORN, HORN_RING = (rgb(c) for c in ('#f2ebdf', '#9a5520', '#111314', '#b98a5e', '#80593a'))

EYE = (0.033, unit([0.50, -0.86, 0.04]))
LEG_X = 0.105
NOSE = vector([0, -0.60, 0.705])


def smile(points):
    """Height of the mouth line at each point's sideways position."""
    return 0.650 + 0.030 * (np.abs(points[:, 0]) / 0.078) ** 2


def mirrored(build):
    return [part for side in (1, -1) for part in build(side)]


class Sheep:
    name = 'Sheep'
    # Metres either side of a bone's boundary over which it hands over to its parent.
    softness = {
        'Chest': 0.16, 'Neck': 0.11, 'Head': 0.075, 'Jaw': 0.016, 'EarL': 0.018, 'EarR': 0.018, 'Tail1': 0.035, 'Tail2': 0.03,
        **{leg + 'Upper': 0.07 for leg in ('FL', 'FR', 'BL', 'BR')}, **{leg + 'Lower': 0.035 for leg in ('FL', 'FR', 'BL', 'BR')},
    }
    curl_radius = 0.034
    coats = COATS
    coat_pictures = ()
    # The image tiles of wool and of skin, each with the metres it covers.
    tiles = (('sheep/sheep-wool', 0.42), ('sheep/sheep-clay', 0.55))
    triangles, face_share, step = 2050, 2.0, 0.005
    # A horn turns from the first colour to the second towards its tip and in its rings.
    horn, horn_ring, horn_rings, horn_rows, horn_sets = HORN, HORN_RING, 17, 11, 1

    def __init__(self):
        self.ears = {}
        wool, skin = self.wool(), self.skin()
        face = Union(skin, 0.0)
        solid = Union([Union(wool, 0.014), face], 0.0)
        self.eyes = {side: self.place_eye(face, side) for side in (1, -1)}
        balls = [Ellipsoid(center, [EYE[0]] * 3, mat='eye', bone='Head') for center in self.eyes.values()]
        # The reduced skin leaves the mouth line and nostrils to the normal map.
        self.plain = Union([solid, *balls], 0.0)
        self.surface = Union([Carve(solid, self.grooves(), 0.004), *balls], 0.0)
        self.bones, self.ends, self.axes = self.skeleton()

    # Shapes -------------------------------------------------------------

    def wool(self):
        torso = Tube(
            [
                [0, -0.240, 0.500, 0.166, 0.170], [0, -0.15, 0.485, 0.208, 0.196], [0, 0.0, 0.476, 0.222, 0.198],
                [0, 0.12, 0.472, 0.216, 0.196], [0, 0.185, 0.468, 0.178, 0.174],
            ],
            mat='wool', bone='Body',
        )
        neck = Tube([[0, -0.205, 0.575, 0.146, 0.135], [0, -0.272, 0.675, 0.134, 0.128]], mat='wool', bone='Neck')
        hood = Ellipsoid([0, -0.312, 0.805], [0.146, 0.136, 0.148], mat='wool', bone='Head')
        fringe = Ellipsoid([0, -0.405, 0.878], [0.085, 0.060, 0.045], mat='wool', bone='Head')

        def trousers(side):
            name = 'L' if side > 0 else 'R'
            x = side * LEG_X
            return [
                Tube([[x, -0.195, 0.37, 0.080, 0.095], [x, -0.205, 0.285, 0.066, 0.076]], mat='wool', bone='F' + name + 'Upper'),
                Tube([[x, 0.205, 0.37, 0.088, 0.110], [x, 0.238, 0.285, 0.068, 0.080]], mat='wool', bone='B' + name + 'Upper'),
            ]

        body = Union([torso, *mirrored(trousers)], 0.045)
        # The hood and the tail sit on the body as their own rolls of clay, with a crease round them.
        return [Union([Union([body, neck], 0.030), Union([hood, fringe], 0.030)], 0.014), *self.tail()]

    def tail(self):
        return [
            Ellipsoid([0, 0.355, 0.540], [0.040, 0.040, 0.044], mat='wool', bone='Tail1'),
            Ellipsoid([0, 0.394, 0.520], [0.058, 0.056, 0.066], mat='wool', bone='Tail2'),
        ]

    def skin(self):
        head = Tube(
            [
                [0, -0.36, 0.800, 0.116, 0.118], [0, -0.435, 0.786, 0.118, 0.110],
                [0, -0.500, 0.746, 0.094, 0.086], [0, -0.546, 0.709, 0.075, 0.062],
            ],
            mat='skin', bone='Head',
        )
        muzzle = Ellipsoid([0, -0.535, 0.685], [0.080, 0.066, 0.046], mat='skin', bone='Head')
        chin = Ellipsoid([0, -0.500, 0.668], [0.066, 0.080, 0.042], mat='skin', bone='Head')
        parts = [Union([head, muzzle, chin], 0.030)]
        parts += mirrored(lambda side: [self.ear(side)])

        def leg(side):
            name, x = ('L' if side > 0 else 'R'), side * LEG_X
            built = []
            for end, rows, foot in (
                ('F', [(-0.198, 0.34, 0.040, 0.044), (-0.213, 0.205, 0.036, 0.039), (-0.207, 0.110, 0.031, 0.032), (-0.212, 0.052, 0.036, 0.038)], -0.226),
                ('B', [(0.215, 0.34, 0.044, 0.052), (0.258, 0.210, 0.037, 0.042), (0.238, 0.110, 0.031, 0.033), (0.230, 0.052, 0.036, 0.038)], 0.214),
            ):
                top = [[x, *rows[0]], [x, *rows[1]]]
                low = [[x, *row] for row in rows[1:]]
                hoof = [
                    Ellipsoid([x + toe * 0.0185, foot - 0.004, 0.021], [0.0215, 0.047, 0.034], mat='hoof', bone=end + name + 'Lower')
                    for toe in (-1, 1)
                ]
                shape = Union([Union([Tube(top, mat='skin', bone=end + name + 'Upper'), Tube(low, mat='skin', bone=end + name + 'Lower')], 0.012),
                               Union(hoof, 0.003)], 0.004)
                built.append(Carve(shape, Ground(), 0.004))
            return built

        return parts + mirrored(leg)

    def ear(self, side):
        bone = 'EarL' if side > 0 else 'EarR'
        rows = [[0.100, -0.330, 0.838, 0.022, 0.016], [0.150, -0.322, 0.842, 0.041, 0.015], [0.205, -0.298, 0.812, 0.047, 0.013],
                [0.250, -0.274, 0.774, 0.030, 0.011], [0.268, -0.262, 0.752, 0.008, 0.008]]
        shell = Tube([[side * x, *rest] for x, *rest in rows], mat='skin', bone=bone)
        # The hollow faces forward and a little down, as in the sheet's front view.
        front = unit([side * 0.55, -0.64, -0.53])
        shell.turn(np.cross(shell.tangent, front))
        self.ears[bone] = (shell, front)
        cup = Tube([[*(vector([side * x, y, z]) + front * 0.014), w * 0.66, 0.009] for x, y, z, w, _ in rows[1:4]])
        cup.turn(np.cross(cup.tangent, front))
        return Carve(shell, cup, 0.006)

    def grooves(self):
        """The mouth line, the split of the upper lip and the nostrils."""
        def cut(points):
            mouth = np.abs(points[:, 2] - smile(points)) - 0.0026 * (1 - fade(np.abs(points[:, 0]), 0.050, 0.078))
            lip = np.maximum(np.abs(points[:, 0]) - 0.0022, np.maximum(points[:, 2] - 0.692, 0.648 - points[:, 2]))
            side = np.stack([np.abs(points[:, 0]) - 0.026, points[:, 1] + 0.603, points[:, 2] - 0.700], axis=1)
            nostril = (np.linalg.norm(side / [0.009, 0.012, 0.005], axis=1) - 1) * 0.005
            # Only the outer few millimetres open; the rest of the head stays solid.
            return np.maximum(np.minimum(np.minimum(mouth, lip), nostril), np.maximum(np.abs(points[:, 0]) - 0.078, points[:, 1] + 0.530))
        return Field(cut, [-0.079, -0.66, 0.62], [0.079, -0.50, 0.74])

    def place_eye(self, face, side):
        radius, look = EYE
        direction = look * [side, 1, 1]
        inside = vector([[side * 0.040, -0.420, 0.800]])
        hit = sdf.raycast(face, inside, direction[None], reach=0.16, steps=400)[0]
        return hit - direction * (radius - 0.013)

    # Rig ----------------------------------------------------------------

    def skeleton(self):
        """{name: (parent, joint)}, the far ends of the last bones and the turning axes of the lids."""
        bones = {
            'Root': (None, [0, 0, 0]), 'Body': ('Root', [0, 0.02, 0.46]), 'Chest': ('Body', [0, -0.12, 0.47]),
            'Neck': ('Chest', [0, -0.195, 0.57]), 'Head': ('Neck', [0, -0.315, 0.725]), 'Jaw': ('Head', [0, -0.415, 0.672]),
        }
        ends = {'Head': NOSE, 'Tail2': [0, 0.452, 0.505]}
        axes = {}
        for side, name in ((1, 'L'), (-1, 'R')):
            shell, _ = self.ears['Ear' + name]
            bones['Ear' + name] = ('Head', shell.centers[Tube.STRIDE * 4])
            ends['Ear' + name] = shell.centers[-1]
        for side, name in ((1, 'L'), (-1, 'R')):
            bones['Lid' + name] = ('Head', self.eyes[side])
            axes['Lid' + name] = self.lid_axis(side)
        bones['Tail1'] = ('Body', [0, 0.330, 0.545])
        bones['Tail2'] = ('Tail1', [0, 0.378, 0.538])
        for name, x in (('L', LEG_X), ('R', -LEG_X)):
            bones['F' + name + 'Upper'] = ('Chest', [x, -0.194, 0.405])
            bones['F' + name + 'Lower'] = ('F' + name + 'Upper', [x, -0.216, 0.202])
            ends['F' + name + 'Lower'] = [x, -0.205, 0]
        for name, x in (('L', LEG_X), ('R', -LEG_X)):
            bones['B' + name + 'Upper'] = ('Body', [x, 0.205, 0.405])
            bones['B' + name + 'Lower'] = ('B' + name + 'Upper', [x, 0.258, 0.208])
            ends['B' + name + 'Lower'] = [x, 0.230, 0]
        order = ['Root', 'Body', 'Chest', 'Neck', 'Head', 'Jaw', 'EarL', 'EarR', 'LidL', 'LidR', 'Tail1', 'Tail2',
                 *(leg + part for leg in ('FL', 'FR', 'BL', 'BR') for part in ('Upper', 'Lower'))]
        return ({name: (bones[name][0], np.asarray(bones[name][1], dtype=float)) for name in order},
                {name: np.asarray(end, dtype=float) for name, end in ends.items()},
                {name: axis / np.linalg.norm(axis) for name, axis in axes.items()})

    def owners(self, points):
        """The bone that moves each point before blending."""
        names, nearest = sdf.labels(self.surface, points, 'bone')
        names = np.array(names, dtype=object)
        owner = names[nearest]
        owner[(owner == 'Body') & (points[:, 1] < -0.10)] = 'Chest'
        jaw = (owner == 'Head') & (points[:, 1] < -0.455) & (points[:, 2] < smile(points)) & (points[:, 2] < 0.69)
        owner[jaw] = 'Jaw'
        return owner

    def charts(self, points, faces):
        """A chart number per triangle: a few large pieces that open flat, cut where a seam hides best."""
        middle = points[faces].mean(axis=1)
        a, b, c = (points[faces[:, k]] for k in range(3))
        normal = unit(np.cross(b - a, c - a))
        names, nearest = sdf.labels(self.plain, middle, 'bone')
        bone = np.array(names, dtype=object)[nearest]
        names, nearest = sdf.labels(self.plain, middle, 'mat')
        wool = np.array(names, dtype=object)[nearest] == 'wool'
        half = (middle[:, 0] > 0).astype(int)
        part = {'Head': 1, 'Neck': 2, 'Body': 2, 'Tail1': 3, 'Tail2': 3, 'EarL': 4, 'EarR': 5}
        chart = np.array([part.get(name, 0) for name in bone]) * 20 + half
        chart[~wool & (bone == 'Head')] = 30  # The face stays whole.
        for name, (_, front) in self.ears.items():
            chart[bone == name] = part[name] * 20 + (normal[bone == name] @ front > 0)
        for index, leg in enumerate(('FL', 'FR', 'BL', 'BR')):
            here = np.array([str(name).startswith(leg) for name in bone])
            # A trouser goes with its flank; a leg opens along its front and back.
            chart[here & wool] = part['Body'] * 20 + half[here & wool]
            chart[here & ~wool] = 200 + index * 2 + (normal[here & ~wool][:, 0] > 0)
        return chart

    # Separate shells ----------------------------------------------------

    def lid(self, side, rings=4, sectors=9):
        """The upper eyelid: a cap over the ball's top that turns down over the pupil."""
        radius, look = EYE[0] + 0.0035, EYE[1] * [side, 1, 1]
        across = self.lid_axis(side)
        up = np.cross(look, across)
        points = []
        for around in np.linspace(0, np.pi, sectors):
            for lift in np.radians(np.linspace(50, 150, rings)):
                turned = np.cos(lift) * look + np.sin(lift) * up
                points.append(self.eyes[side] + radius * (np.cos(around) * across * side + np.sin(around) * turned))
        faces = []
        for a in range(sectors - 1):
            for b in range(rings - 1):
                i = a * rings + b
                faces += [[i, i + 1, i + rings + 1], [i, i + rings + 1, i + rings]]
        return np.asarray(points), np.asarray(faces)

    def lid_axis(self, side):
        """The hinge of an eyelid: level, then rolled so that the outer corner hangs lower."""
        look, roll = EYE[1] * [side, 1, 1], np.radians(14) * side
        level = np.cross([0, 0, 1], look)
        level /= np.linalg.norm(level)
        return np.cos(roll) * level + np.sin(roll) * np.cross(look, level)

    def horn_line(self, side, count, _kind=0):
        """Centres, radii and rings (0..1 along the horn) of a ram's horn curled round the ear."""
        t = np.linspace(0, 1, count)
        turn = np.radians(48 + 335 * t)
        # The root starts inside the hood, so its open end never shows.
        reach = (0.112 - 0.042 * t) * (0.45 + 0.55 * fade(t, -0.12, 0.13))
        centers = np.column_stack([
            side * (0.050 + 0.180 * t**0.70), -0.290 - reach * np.cos(turn), 0.846 + reach * np.sin(turn) - 0.02 * t,
        ])
        return centers, 0.047 * (1 - t) ** 0.65 + 0.006, t

    # Paint --------------------------------------------------------------

    def paint(self, points, normals, curls):
        """{coat: rgb} and roughness per sculpt vertex. `curls` is how deep in a wool groove each lies, 0..1."""
        names, nearest = sdf.labels(self.surface, points, 'mat')
        mat = np.array(names, dtype=object)[nearest]
        x, y, z = points.T
        rough = np.full(len(points), 0.9, dtype=np.float32)
        rough[mat == 'wool'] = 0.95
        ears = np.zeros(len(points), dtype=np.float32)
        for shell, front in self.ears.values():
            distance, along, offset = shell.frame(points)
            facing = fade((normals * front).sum(axis=1), 0.25, 0.65)
            inner = facing * (1 - fade(np.abs(offset[:, 0]), 0.55, 0.75)) * fade(along, 0.18, 0.3) * (1 - fade(along, 0.80, 0.92))
            ears = np.maximum(ears, np.where(distance < 0.01, inner, 0))
        muzzle = (mat == 'skin') & (y < -0.50) & (np.abs(x) < 0.09)
        # A soft T: broad across the top, narrowing down to the split lip.
        width = np.interp(z, [0.678, 0.690, 0.708, 0.722], [0.004, 0.016, 0.040, 0.034])
        nose = np.where(muzzle, (1 - fade(np.abs(x), width - 0.004, width + 0.003)) * fade(z, 0.677, 0.682) * (1 - fade(z, 0.720, 0.727)) * fade(-y, 0.565, 0.575), 0)
        lines = np.exp(-(((z - smile(points)) / 0.0040) ** 2)) * (1 - fade(np.abs(x), 0.060, 0.080)) * fade(-y, 0.50, 0.515)
        lines = np.maximum(lines, np.exp(-((x / 0.0028) ** 2)) * (z < 0.690) * (z > 0.648) * fade(-y, 0.54, 0.56))
        lines = np.where(muzzle, lines, 0)
        blaze_width = np.interp(z, [0.70, 0.74, 0.80, 0.87], [0.030, 0.022, 0.019, 0.026])
        blaze = np.where(mat == 'skin', (1 - fade(np.abs(x), blaze_width - 0.003, blaze_width + 0.004)) * fade(z, 0.705, 0.718) * fade(-y, 0.38, 0.40), 0)
        rough = np.where(nose > 0.5, 0.55, rough)
        eye = mat == 'eye'
        iris = np.zeros((len(points), 3), dtype=np.float32) + EYE_WHITE
        for side, center in self.eyes.items():
            here = eye & (np.sign(x) == side)
            gaze = unit([side * 0.36, -0.93, 0.0])
            angle = np.degrees(np.arccos(np.clip(unit(points[here] - center) @ gaze, -1, 1)))
            color = EYE_WHITE + (IRIS - EYE_WHITE) * (1 - fade(angle, 47, 52))[:, None]
            color = color * (0.75 + 0.25 * (1 - fade(angle, 38, 47)) + 0.25 * fade(angle, 47, 52))[:, None]
            iris[here] = color + (PUPIL - color) * (1 - fade(angle, 25, 29))[:, None]
        rough[eye] = 0.35
        coats = {}
        for coat, tones in self.coats.items():
            tone = {name: rgb(value) for name, value in tones.items()}
            color = np.zeros((len(points), 3), dtype=np.float32) + tone['skin']
            layer = lambda shade, amount: color + (shade - color) * np.asarray(amount, dtype=np.float32)[:, None]
            if 'blaze' in tone:
                color = layer(tone['blaze'], blaze)
            color = layer(tone['ear'], ears)
            color = layer(tone['nose'], nose)
            color = layer(tone['line'], 0.95 * lines)
            color[mat == 'hoof'] = tone['hoof']
            wool = tone['wool'] + (tone['groove'] - tone['wool']) * curls[:, None]
            color = np.where((mat == 'wool')[:, None], wool, color)
            coats[coat] = np.where(eye[:, None], iris, color)
        return coats, rough


class Ground(sdf.Shape):
    """Everything below the floor, to cut the hooves flat."""

    def __init__(self):
        self.low, self.high = vector([-1, -1, -1]), vector([1, 1, 0.02])

    def distance(self, points):
        return points[:, 2].copy()
