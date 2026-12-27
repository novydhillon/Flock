"""The clay cow, traced from its approved turnaround sheet.

Shapes are placed by sheet pixel, so every number can be checked against the picture: `at(px, py)` reads the
LEFT SIDE view and `off` is a sideways distance in pixels from the middle of the FRONT view. Everything is
built in Blender space: +Z up, -Y forward, +X the cow's left.
"""

import numpy as np

import sdf
from sdf import Carve, Displace, Ellipsoid, Field, Tube, Union, fade, unit, vector
from sheep import Ground, mirrored, rgb

# Metres per sheet pixel, the sheet column of the cow's origin and the row of the floor.
PIXEL, ORIGIN, FLOOR = 0.00535, 1122, 345


def at(px, py, off=0):
    return [off * PIXEL, (px - ORIGIN) * PIXEL, (FLOOR - py) * PIXEL]


def size(*pixels):
    return [value * PIXEL for value in pixels]


def rows(controls):
    """Tube rows from (px, py, off, width, depth) in sheet pixels."""
    return [[*at(px, py, off), *size(width, depth)] for px, py, off, width, depth in controls]


def sheet(points):
    """The sheet pixel (px, py, off) of each point."""
    return points[:, 1] / PIXEL + ORIGIN, FLOOR - points[:, 2] / PIXEL, points[:, 0] / PIXEL


CREAM, SLATE = '#efe4cd', '#4f5a61'
SHARED = {
    'muzzle': '#dc9c93', 'nostril': '#5b2c28', 'mouth': '#3b1714', 'tooth': '#efe3c6', 'udder': '#d3928a',
    'hoof': '#7b5744',
}
# One row per painted coat, in the order of the texture grid and of art/references/cow/cow-variants.png (A to D).
# `base` is the hide and `patch` the clay pressed on it.
COATS = {
    'patched': {**SHARED, 'base': CREAM, 'patch': SLATE, 'lid': '#e6d9bf', 'ear': SLATE, 'cup': '#363f45', 'tuft': '#454f56'},
    'charcoal': {**SHARED, 'base': '#474a4e', 'patch': CREAM, 'lid': '#565a5f', 'ear': '#45494d', 'cup': '#2a2c2f', 'tuft': '#303235'},
    'tan': {**SHARED, 'base': CREAM, 'patch': '#a5673c', 'lid': '#b87a4b', 'ear': '#b07043', 'cup': '#7c4726', 'tuft': '#7f4a2a', 'hoof': '#6b4d40'},
    'saddle': {**SHARED, 'base': CREAM, 'patch': '#4a555c', 'lid': '#e6d9bf', 'ear': SLATE, 'cup': '#363f45', 'tuft': '#3f484e'},
}
# Where the patches lie: balls on the hide. `s` rows are (px, py, radius) in the side view, `t` rows are
# (px, off, radius) seen from above. Both flanks get them; `only` rows are for the left (1) or right (-1).
PATCHES = {
    'patched': {
        's': [(1050, 184, 14), (1040, 203, 13), (1061, 206, 12), (1051, 220, 12),
              (1090, 142, 16), (1112, 150, 23), (1141, 146, 17), (1111, 178, 17), (1138, 166, 16),
              (1199, 146, 14), (1222, 152, 17), (1223, 176, 17), (1222, 194, 12), (1141, 215, 9), (1150, 208, 10)],
        't': [(1088, 24, 15), (1112, 36, 20), (1133, 24, 15), (1203, 42, 13), (1224, 38, 13)],
    },
    'charcoal': {
        's': [(1052, 140, 14), (1066, 152, 13), (1078, 170, 12), (1139, 188, 9), (1130, 203, 10), (1148, 201, 9),
              (1138, 217, 9), (1212, 169, 8), (1208, 182, 8), (1218, 184, 7), (1214, 196, 6)],
        't': [(1048, 12, 16), (1062, 34, 15)],
        'belly': [(1020, 8, 14), (1032, 14, 12), (1105, 20, 15), (1120, 10, 16), (1128, 28, 12)],
    },
    'tan': {
        's': [(992, 130, 30), (992, 165, 30), (1010, 150, 28), (1020, 180, 20), (1036, 176, 18), (1034, 205, 17), (1052, 200, 17),
              (1056, 222, 16), (1058, 238, 12), (1020, 222, 9),
              (1100, 140, 19), (1122, 150, 22), (1140, 165, 18), (1118, 180, 18), (1112, 205, 17), (1134, 200, 18), (1130, 226, 14),
              (1208, 142, 18), (1228, 152, 16), (1222, 172, 16), (1230, 196, 12)],
        't': [(990, 0, 40), (1088, 12, 14), (1108, 22, 20), (1128, 36, 20), (1200, 18, 15), (1222, 30, 17)],
    },
    'saddle': {
        's': [(1090, 135, 17), (1112, 145, 26), (1140, 150, 26), (1112, 172, 20), (1140, 178, 20), (1132, 196, 16), (1158, 160, 13)],
        't': [(1072, 0, 13), (1092, 0, 20), (1115, 0, 30), (1140, 0, 28), (1112, 34, 24), (1140, 34, 24)],
    },
}
EYE_WHITE, PUPIL, HORN, HORN_TIP = (rgb(c) for c in ('#f0eadf', '#141414', '#c29a70', '#8f6c4c'))

EYE = (14 * PIXEL, at(956.5, 120.5, 21.5))
FRONT, BACK = 45, 48.5
# The hide pictures cover the body from the throat to the rump, and all the way round this line.
HIDE, AXIS = (985, 1250), 190


def lips(points):
    """The upper and lower edge of the open mouth in sheet rows at each point's sideways position."""
    off = np.abs(points[:, 0]) / PIXEL
    return (np.interp(off, [0, 22, 32, 40, 47, 52], [196.5, 196, 194, 189, 182, 177]),
            np.interp(off, [0, 20, 32, 40, 47, 52], [212.5, 210, 203, 194, 185, 178]))


class Cow:
    name = 'Cow'
    # The sheep's clay tile, with the metres it covers. The first one is for wool, which a cow has none of.
    tiles = (('sheep/sheep-clay', 0.55),) * 2
    triangles, face_share, step = 2600, 1.6, 0.007
    # Metres either side of a bone's boundary over which it hands over to its parent.
    softness = {
        'Chest': 0.26, 'Neck': 0.17, 'Head': 0.12, 'Jaw': 0.022, 'EarL': 0.03, 'EarR': 0.03, 'Tail1': 0.05, 'Tail2': 0.07,
        **{leg + 'Upper': 0.10 for leg in ('FL', 'FR', 'BL', 'BR')}, **{leg + 'Lower': 0.06 for leg in ('FL', 'FR', 'BL', 'BR')},
    }
    curl_radius = None
    coats = COATS
    # Each coat's hide is painted from a picture: see `body_patches`.
    coat_pictures = tuple(COATS)
    horn, horn_ring, horn_rings, horn_rows, horn_sets = HORN, HORN_TIP, 0, 7, 3
    # Short curved horns (A), long wide ones (B) and stubs (D), as (px, py, off, radius).
    horns = (
        ((991, 98, 28, 9.5), (990, 91, 40, 9.5), (988, 80, 51, 8.5), (986, 68, 54.5, 6.0), (985, 57, 51.5, 2.6)),
        ((991, 97, 28, 9.5), (991, 92, 42, 9.5), (990, 87, 57, 8.5), (988, 75, 70, 6.0), (986, 58, 75, 2.6)),
        ((991, 95, 28, 9.0), (990, 89, 38, 8.8), (987, 81, 45, 6.6), (984, 73, 47, 3.0)),
    )

    def __init__(self):
        self.pictures = {}
        self.eyes = {side: np.array(EYE[1]) * [side, 1, 1] for side in (1, -1)}
        self.ears = {}
        self.body = Union([self.torso(), self.neck()], 0.08)
        head = self.head()
        self.lips = head
        balls = [Ellipsoid(center, [EYE[0]] * 3, mat='eye', bone='Head') for center in self.eyes.values()]
        rest = [self.legs(), self.udder(), *self.tail()]
        ears = mirrored(lambda side: [self.ear(side)])
        body = Union([self.body, head], 0.055)

        def build(mouth, detail):
            face = Union([Carve(body, mouth, 0.004), *ears], 0.012)
            whole = Union([face, rest[0]], 0.075)
            solid = Union([Union([whole, rest[1]], 0.012), Union(rest[2:], 0.004)], 0.014)
            if detail:
                solid = Displace(solid, self.dents, 0.01)
            return Union([solid, *balls, *(self.teeth() if detail else [])], 0.0)

        # The reduced skin has a shallow mouth. The teeth, nostrils and dents come from the normal map.
        self.plain = build(Field(self.opening(3.0), at(890, 230, -60), at(965, 170, 60)), False)
        self.surface = build(Union([Field(self.opening(9.0), at(890, 230, -60), at(965, 170, 60)), *self.nostrils()], 0.0), True)
        self.bones, self.ends, self.axes = self.skeleton()

    # Shapes -------------------------------------------------------------

    def torso(self):
        barrel = Tube(rows([(1044, 190, 0, 57, 60), (1093, 195, 0, 71, 71), (1142, 194, 0, 71, 69), (1191, 186, 0, 60, 58)]),
                      mat='hide', bone='Body')
        back = Tube(rows([(1010, 176, 0, 16, 14), (1058, 154, 0, 40, 27), (1115, 152, 0, 50, 26), (1165, 149, 0, 50, 26), (1206, 153, 0, 47, 27), (1224, 164, 0, 24, 16)]), mat='hide', bone='Body')
        hips = [Ellipsoid(at(1207, 178, side * 26), size(37, 31, 46), mat='hide', bone='Body') for side in (1, -1)]
        brisket = Ellipsoid(at(1033, 215, 0), size(43, 32, 42), mat='hide', bone='Body')
        return Union([barrel, back, *hips, brisket], 0.07)

    def neck(self):
        return Tube(rows([(1100, 186, 0, 22, 22), (1055, 171, 0, 43, 46), (1020, 158, 0, 38, 46), (988, 146, 0, 34, 42)]), mat='hide', bone='Neck')

    def head(self):
        """The skull and the pink muzzle, without its mouth."""
        skull = Union([
            Ellipsoid(at(979, 113, 0), size(41, 29, 36), mat='hide', bone='Head'),
            Ellipsoid(at(972, 152, 0), size(45, 37, 46), mat='hide', bone='Head'),
            Tube(rows([(966, 140, 0, 38, 22), (934, 163, 0, 39, 20)]), mat='hide', bone='Head'),
            Tube(rows([(950, 184, 0, 37, 19), (985, 176, 0, 37, 23)]), mat='hide', bone='Head'),
        ], 0.05)
        folds = []
        for side in (1, -1):
            # A heavy brow and the bag under the eye, both round the ball.
            folds += [
                Tube(rows([(959, 109, side * 34, 3, 3), (952.5, 102, side * 26, 5, 5), (950.5, 100, side * 15, 5, 5), (952, 101, side * 9, 3, 3)]), mat='hide', bone='Head'),
                Tube(rows([(956, 131, side * 35, 2.5, 2.5), (948.5, 138, side * 27, 3.5, 3.5), (945.5, 138, side * 17, 3.5, 3.5), (946, 131, side * 9, 2, 2)]), mat='hide', bone='Head'),
            ]
        # Locks of clay hair, combed from the crown down the forehead.
        brow = lambda py, off: 980 - 29 * np.sqrt(1 - ((py - 113) / 36) ** 2 - (off / 41) ** 2)
        locks = [Tube(rows([(brow(py, off), py, off, w, d) for py, off, w, d in
                            ((79.5, root, 5, 3), (83, root + bend * 0.2, 7, 4.5), (83 + reach * 0.5, root + bend * 0.6, 5.5, 4.2), (83 + reach, root + bend, 1.2, 1.5))]), mat='hide', bone='Head')
                 for root, bend, reach in ((-6, -15, 10), (1, -4, 13), (9, 13, 10), (-14, -13, 5))]
        skull = Union([Union([skull, Union(folds, 0.012)], 0.020), Union(locks, 0.002)], 0.005)
        muzzle = Union([
            Tube(rows([(922, 164, -23, 23, 23), (921, 165, 0, 23, 22), (922, 164, 23, 23, 23)]), side=(0, 0, 1), mat='muzzle', bone='Head'),
            Ellipsoid(at(937, 183, 0), size(56, 25, 21), mat='muzzle', bone='Head'),
            Ellipsoid(at(941, 200, 0), size(47, 22, 20), mat='muzzle', bone='Head'),
        ], 0.045)
        return Union([skull, muzzle], 0.014)

    def opening(self, depth):
        """A cutter `depth` pixels deep between the lips, which follows the front of the muzzle round to its corners."""
        def cut(points):
            upper, lower = lips(points)
            px, py, off = sheet(points)
            gap = np.abs(py - (upper + lower) / 2) - (lower - upper) / 2
            back = np.interp(np.abs(off), [0, 20, 32, 40, 47, 52], [919, 921, 926, 932, 939, 947]) + depth
            return np.maximum(gap, px - back) * PIXEL
        return cut

    def on_face(self, points):
        """Where rays from the front meet the muzzle, for (off, py) in the front view."""
        points = np.asarray(points, dtype=np.float32)
        inside = np.array([at(945, py, off) for off, py in points], dtype=np.float32)
        return sdf.raycast(self.lips, inside, np.tile(vector([[0, -1, 0]]), (len(points), 1)), reach=0.34, steps=500)

    def teeth(self):
        found = []
        for bone, spots in (('Head', ((-22, 197, 6.6, 4), (-7.8, 198, 7.6, 5.2), (7.8, 198, 7.6, 5.2), (22, 197, 6.6, 4))),
                            ('Jaw', ((-18.5, 208.5, 6, 3), (-6.4, 210.5, 6.2, 3.6), (6.4, 210.5, 6.2, 3.6), (18.5, 208.5, 6, 3)))):
            hits = self.on_face([(off, py) for off, py, _, _ in spots])
            found += [Ellipsoid(hit + [0, 6.5 * PIXEL, 0], size(wide, 4.5, high), mat='tooth', bone=bone) for hit, (_, _, wide, high) in zip(hits, spots)]
        self.bites = found
        return found

    def nostrils(self):
        """Slanted ovals pressed into the nose."""
        found = []
        for side, hit in zip((1, -1), self.on_face([(27.5, 164), (-27.5, 164)])):
            slant = np.radians(30) * side
            axes = np.array([[np.cos(slant), 0, -np.sin(slant)], [0, 1, 0], [np.sin(slant), 0, np.cos(slant)]])
            found.append(Ellipsoid(hit, size(8, 8, 6), axes=axes))
        self.holes = found
        return found

    def ear(self, side):
        bone = 'EarL' if side > 0 else 'EarR'
        shape = [(1000, 109, 34, 8, 7), (1001, 110, 47, 11, 8), (1001, 111.5, 63, 16.5, 11), (1001, 112.5, 78, 14, 8.5), (1000, 112, 90, 6.5, 4.5), (999.5, 112, 95, 2, 2)]
        shell = Tube(rows([(px, py, side * off, w, d) for px, py, off, w, d in shape]), side=(0, 0, 1), mat='ear', bone=bone)
        front = unit([side * 0.25, -0.96, -0.10])
        shell.turn(np.cross(shell.tangent, front))
        self.ears[bone] = (shell, front)
        cup = Tube([[*(vector(at(px, py, side * off)) + front * 9.5 * PIXEL), *size(w, d)] for px, py, off, w, d in
                    ((1001, 111, 48, 5, 6), (1001, 111.5, 62, 12, 11), (1001, 112.5, 76, 9, 9), (1000, 112, 86, 3, 5))])
        cup.turn(np.cross(cup.tangent, front))
        return Carve(shell, cup, 0.008)

    def legs(self):
        def leg(side):
            name, built = ('L' if side > 0 else 'R'), []
            for end, off, top, low, foot in (
                ('F', FRONT, [(1052, 212, -2, 23, 27), (1053, 248, -1, 21, 23), (1052, 284, -1, 17, 17.5)],
                 [(1052, 284, -1, 17, 17.5), (1053, 302, 0, 16, 15.5), (1052, 316, 0, 19, 18)], 1046),
                ('B', BACK, [(1213, 205, -3, 25, 30), (1214, 246, -1, 22, 24), (1222, 272, 0, 17, 18)],
                 [(1222, 272, 0, 17, 18), (1219, 300, 0, 16, 15.5), (1215, 316, 0, 19, 19)], 1208),
            ):
                place = lambda part: rows([(px, py, side * (off + shift), w, d) for px, py, shift, w, d in part])
                upper = Tube(place(top), mat='hide', bone=end + name + 'Upper')
                lower = Tube(place(low), mat='hide', bone=end + name + 'Lower')
                # A skirt of clay petals hangs over the hoof.
                petals = []
                for angle in np.arange(9) * 2 * np.pi / 9 + 0.2:
                    ahead, across = np.sin(angle), np.cos(angle)
                    down = [(foot + 6 + reach * ahead, py + 1.5 * ahead, side * off + reach * across, w, 4.5) for py, reach, w in ((300, 12, 6), (313, 16.5, 7), (322, 20, 5.5))]
                    petals.append(Tube(rows(down), side=(across, ahead, 0), mat='hide', bone=end + name + 'Lower'))
                    petals[-1].turn(np.cross(petals[-1].tangent, vector([across, ahead, 0])))
                # Each toe slopes down to its tip.
                slope = np.radians(13)
                axes = np.array([[1, 0, 0], [0, np.cos(slope), -np.sin(slope)], [0, np.sin(slope), np.cos(slope)]])
                toes = [Ellipsoid(at(foot + 1, 337, side * off + toe * 11.2), size(12.0, 26, 18), axes=axes, mat='hoof', bone=end + name + 'Lower') for toe in (-1, 1)]
                shape = Union([Union([upper, lower], 0.03), Union(petals, 0.004)], 0.012)
                built.append(Carve(Union([shape, Union(toes, 0.006)], 0.004), Ground(), 0.008))
            return built
        return Union(mirrored(leg), 0.0)

    def udder(self):
        bag = Union([Ellipsoid(at(1172, 256, 0), size(29, 28, 26), mat='udder', bone='Body'), Ellipsoid(at(1158, 262, 0), size(24, 20, 16), mat='udder', bone='Body')], 0.03)
        teats = [Tube(rows([(px, 272, off, 6, 6), (px + 1, 284, off * 1.05, 5, 5), (px + 1, 289, off * 1.05, 4.5, 4.5)]), mat='udder', bone='Body')
                 for px in (1157, 1186) for off in (-15, 15)]
        return Union([bag, *teats], 0.022)

    def tail(self):
        return [
            Tube(rows([(1222, 139, 0, 12, 10), (1238, 141, 0, 10, 8), (1249, 154, 0, 8, 6.5), (1254, 176, 0, 7.5, 6)]), mat='hide', bone='Tail1'),
            Tube(rows([(1254, 176, 0, 7.5, 6), (1255.5, 205, 0, 7, 5.5), (1254, 240, 0, 6, 5)]), mat='hide', bone='Tail2'),
            Tube(rows([(1254, 236, 0, 6.5, 5.5), (1257, 250, 0, 12.5, 11), (1261, 264, 0, 9, 8), (1268, 277, 0, 2, 2)]), mat='tuft', bone='Tail2'),
        ]

    def dents(self, points):
        """Broad presses of a thumb and a few fine tool marks. The face stays smooth."""
        broad = np.abs(sdf.noise(points / 0.15, 3)) - 0.35
        fine = sdf.noise(points / 0.028, 5)
        px, _, _ = sheet(points)
        return (0.0065 * broad + 0.0010 * fine) * (0.35 + 0.65 * fade(px, 965, 1010))

    # Rig ----------------------------------------------------------------

    def skeleton(self):
        """{name: (parent, joint)}, the far ends of the last bones and the turning axes of the lids."""
        bones = {
            'Root': (None, [0, 0, 0]), 'Body': ('Root', at(1126, 190)), 'Chest': ('Body', at(1080, 188)),
            'Neck': ('Chest', at(1030, 172)), 'Head': ('Neck', at(988, 146)), 'Jaw': ('Head', at(962, 182)),
        }
        ends = {'Head': at(900, 165), 'Tail2': at(1270, 278)}
        axes = {}
        for side, name in ((1, 'L'), (-1, 'R')):
            bones['Ear' + name] = ('Head', at(1000, 110, side * 42))
            ends['Ear' + name] = at(1000, 112, side * 95)
            bones['Lid' + name] = ('Head', self.eyes[side])
            axes['Lid' + name] = self.lid_axis(side)
        bones['Tail1'] = ('Body', at(1232, 140))
        bones['Tail2'] = ('Tail1', at(1254, 178))
        for name, side in (('L', 1), ('R', -1)):
            for end, parent, off, hip, knee, foot in (('F', 'Chest', FRONT, (1053, 232), (1049, 289), 1051), ('B', 'Body', BACK, (1212, 230), (1222, 284), 1213)):
                bones[end + name + 'Upper'] = (parent, at(*hip, side * (off - 1)))
                bones[end + name + 'Lower'] = (end + name + 'Upper', at(*knee, side * off))
                ends[end + name + 'Lower'] = at(foot, FLOOR, side * off)
        order = ['Root', 'Body', 'Chest', 'Neck', 'Head', 'Jaw', 'EarL', 'EarR', 'LidL', 'LidR', 'Tail1', 'Tail2',
                 *(leg + part for leg in ('FL', 'FR', 'BL', 'BR') for part in ('Upper', 'Lower'))]
        return ({name: (bones[name][0], np.asarray(bones[name][1], dtype=float)) for name in order},
                {name: np.asarray(end, dtype=float) for name, end in ends.items()},
                {name: axis / np.linalg.norm(axis) for name, axis in axes.items()})

    def owners(self, points):
        """The bone that moves each point before blending."""
        names, nearest = sdf.labels(self.surface, points, 'bone')
        owner = np.array(names, dtype=object)[nearest]
        px, py, off = sheet(points)
        owner[(owner == 'Body') & (px < 1090)] = 'Chest'
        upper, lower = lips(points)
        owner[(owner == 'Head') & (px < 962) & (py > (upper + lower) / 2)] = 'Jaw'
        # The root of an ear stays on the head.
        owner[np.isin(owner, ['EarL', 'EarR']) & (np.abs(off) < 43)] = 'Head'
        return owner

    def charts(self, points, faces):
        """A chart number per triangle: a few large pieces that open flat, cut where a seam hides best."""
        middle = points[faces].mean(axis=1)
        a, b, c = (points[faces[:, k]] for k in range(3))
        normal = unit(np.cross(b - a, c - a))
        names, nearest = sdf.labels(self.plain, middle, 'bone')
        bone = np.array(names, dtype=object)[nearest]
        names, nearest = sdf.labels(self.plain, middle, 'mat')
        mat = np.array(names, dtype=object)[nearest]
        px, py, off = sheet(middle)
        half = (off > 0).astype(int)
        chart = 20 + half
        chart[(bone == 'Head') & ((px < 973) | (mat == 'eye'))] = 30  # The face stays whole.
        chart[mat == 'udder'] = 40
        chart[np.isin(bone, ['Tail1', 'Tail2'])] = 50 + half[np.isin(bone, ['Tail1', 'Tail2'])]
        for index, (name, (_, front)) in enumerate(self.ears.items()):
            chart[bone == name] = 60 + index * 2 + (normal[bone == name] @ front > 0)
        for index, leg in enumerate(('FL', 'FR', 'BL', 'BR')):
            here = np.array([str(name).startswith(leg) for name in bone])
            side = 1 if leg[1] == 'L' else -1
            inner = here & ((normal[:, 0] * side < -0.1) | (py > 268))
            chart[inner] = 200 + index * 2 + (normal[inner][:, 0] > 0)
        return chart

    # Separate shells ----------------------------------------------------

    def lid(self, side, rings=5, sectors=9):
        """The upper eyelid: a cap over the ball's top that hangs half closed."""
        radius, look = EYE[0] + 0.009, vector([0, -1, 0])
        across = self.lid_axis(side)
        up = np.cross(look, across)
        points = []
        for around in np.linspace(0, np.pi, sectors):
            for lift in np.radians(np.linspace(9, 135, rings)):
                turned = np.cos(lift) * look + np.sin(lift) * up
                points.append(self.eyes[side] + radius * (np.cos(around) * across * side + np.sin(around) * turned))
        faces = []
        for a in range(sectors - 1):
            for b in range(rings - 1):
                i = a * rings + b
                faces += [[i, i + 1, i + rings + 1], [i, i + rings + 1, i + rings]]
        return np.asarray(points), np.asarray(faces)

    def lid_axis(self, side):
        """The hinge of an eyelid, rolled so that the outer corner hangs lower."""
        roll = np.radians(5) * side
        return np.array([np.cos(roll), 0, -np.sin(roll)])

    def horn_line(self, side, count, kind=0):
        """Centres, radii and the place along the horn (0..1)."""
        controls = [[*at(px, py, side * off), radius * PIXEL, radius * PIXEL] for px, py, off, radius in self.horns[kind]]
        fine = sdf.spline(controls, 40)
        t = np.linspace(0, 1, count)
        where = t * (len(fine) - 1)
        return (np.column_stack([np.interp(where, np.arange(len(fine)), fine[:, k]) for k in range(3)]),
                np.interp(where, np.arange(len(fine)), fine[:, 3]), t)

    # Paint --------------------------------------------------------------

    def patch_layout(self, coat, width, height):
        """How deep each cell of a hide picture lies in a patch, in metres (negative inside).

        Column 0 is the throat and the last column the rump. The spine runs along the middle row, the cow's
        left flank is above it, and the first and last rows meet under the belly.
        """
        down, along = np.meshgrid(np.pi * (1 - 2 * (np.arange(height) + 0.5) / height), HIDE[0] + (HIDE[1] - HIDE[0]) * (np.arange(width) + 0.5) / width, indexing='ij')
        column = np.clip(along.ravel(), 1000, 1225)
        inside = np.array([at(px, AXIS) for px in column], dtype=np.float32)
        rays = np.column_stack([np.sin(down.ravel()), np.zeros(down.size), np.cos(down.ravel())]).astype(np.float32)
        cells = sdf.raycast(self.body, inside, rays, reach=0.62, steps=120)
        cells[:, 1] = (along.ravel() - ORIGIN) * PIXEL
        balls = []
        for kind, spots in PATCHES[coat].items():
            for px, place, radius in spots:
                for side in (1, -1):
                    if kind == 's':
                        origin, ray = at(px, place), [side, 0, 0]
                    else:
                        origin, ray = at(px, AXIS, side * place), [0, 0, -1 if kind == 'belly' else 1]
                    hit = sdf.raycast(self.body, vector([origin]), vector([ray]), reach=0.62, steps=250)[0]
                    # The two flanks are not exact mirrors.
                    balls.append((hit + [0, 0.012 * np.sin(px + side), 0.010 * np.cos(place + 2 * side)], radius * PIXEL * (1 + 0.06 * np.sin(px * 1.7 + side))))
        deep = np.full(len(cells), 9.0)
        for center, radius in balls:
            deep = sdf.smooth_min(deep, np.linalg.norm(cells - center, axis=1) - radius, 0.02)
        return deep.reshape(height, width)

    def body_patches(self, coat, points):
        """(share of patch colour, clay mottling) on the body, read from the coat's hide picture."""
        picture = self.pictures[coat]
        light = picture @ vector([0.3, 0.6, 0.1])
        dark, pale = (light < light.mean()), (light >= light.mean())
        low, high = np.median(light[dark]), np.median(light[pale])
        # Dark clay on pale, or the other way round. Only the mottling of the picture's clay is kept, not its shade,
        # so the body matches the head and the legs.
        tones = [sum(rgb(self.coats[coat][name]) * [0.3, 0.6, 0.1]) for name in ('base', 'patch')]
        share = fade((light - low) / (high - low), 0.35, 0.65)
        mottle = np.clip(light / (low + (high - low) * share), 0.86, 1.14)
        share = share if tones[1] > tones[0] else 1 - share
        height, width = light.shape
        px, py, _ = sheet(points)
        around = np.arctan2(points[:, 0], points[:, 2] - (FLOOR - AXIS) * PIXEL)
        column = np.clip((px - HIDE[0]) / (HIDE[1] - HIDE[0]) * width - 0.5, 0, width - 1.001)
        row = ((1 - around / np.pi) / 2 * height - 0.5) % height
        c, r = column.astype(int), row.astype(int) % height
        x, y = column - c, row - np.floor(row)
        read = lambda grid: ((grid[r, c] * (1 - x) + grid[r, c + 1] * x) * (1 - y) + (grid[(r + 1) % height, c] * (1 - x) + grid[(r + 1) % height, c + 1] * x) * y)
        return read(share), read(mottle)

    def head_patches(self, coat, points):
        """Share of patch colour on the head: a pale blaze on the charcoal and the tan cow, plain on the others."""
        px, py, off = sheet(points)
        if coat == 'charcoal':
            width = np.interp(py, [84, 92, 104, 120, 134, 146], [9, 13, 8.5, 8, 14, 27])
            return (1 - fade(np.abs(off), width - 0.6, width + 0.6)) * (1 - fade(px, 966, 968)) * fade(py, 82, 84) * (1 - fade(py, 160, 165))
        if coat == 'tan':
            width = np.interp(py, [74, 88, 98, 108, 124, 136, 146], [27, 25, 14, 8.5, 9, 16, 29])
            pale = (1 - fade(np.abs(off), width - 0.6, width + 0.6)) * (1 - fade(px, 986, 988))
            return 1 - pale
        return np.zeros(len(points))

    def paint(self, points, normals, curls):
        """{coat: rgb} and roughness per sculpt vertex. A cow has no wool, so `curls` is unused."""
        names, nearest = sdf.labels(self.surface, points, 'mat')
        mat = np.array(names, dtype=object)[nearest]
        names, nearest = sdf.labels(self.surface, points, 'bone')
        bone = np.array(names, dtype=object)[nearest]
        px, py, off = sheet(points)
        # A tooth stands in the carved mouth, where the nearest label is still the muzzle.
        mat[np.min([tooth.eval(points) for tooth in self.bites], axis=0) < 0.002] = 'tooth'
        # The pink runs into the hide over a pixel, so its edge doesn't follow the mesh.
        nearest = lambda *kinds: np.min([leaf.eval(points) for leaf in self.lips.leaves() if leaf.mat in kinds], axis=0)
        pink = np.where(np.isin(mat, ['muzzle', 'hide']) & (bone == 'Head'), fade(nearest('hide') - nearest('muzzle'), -0.6 * PIXEL, 0.6 * PIXEL), 0)
        # Skin beside an eyeball is still nearest to it, but only the ball itself is white.
        balls = np.min([np.linalg.norm(points - center, axis=1) for center in self.eyes.values()], axis=0)
        mat[(mat == 'eye') & (balls > EYE[0] + 0.0015)] = 'hide'
        rough = np.full(len(points), 0.9, dtype=np.float32)
        rough = np.where(pink > 0.5, 0.7, rough)
        rough[mat == 'tooth'] = 0.55
        rough[mat == 'eye'] = 0.35
        cups = np.zeros(len(points), dtype=np.float32)
        for shell, front in self.ears.values():
            distance, along, offset = shell.frame(points)
            inner = fade((normals * front).sum(axis=1), 0.1, 0.5) * (1 - fade(np.abs(offset[:, 0]), 0.60, 0.78)) * fade(along, 0.12, 0.25) * (1 - fade(along, 0.78, 0.90))
            cups = np.maximum(cups, np.where(mat == 'ear', inner, 0))
        # Deeper than the lips, between them: the inside of the mouth.
        upper, lower = lips(points)
        deep = -sdf.sample(self.lips, points)
        near = (px < 962) & np.isin(mat, ['muzzle', 'hide'])
        mouth = near * fade(deep, 1.6 * PIXEL, 3.4 * PIXEL) * (py > upper - 4) * (py < lower + 4)
        holes = np.min([np.linalg.norm(hole.local(points) / hole.radii, axis=1) for hole in self.holes], axis=0)
        nostril = near * (1 - fade(holes, 1.0, 1.12))
        eyes = np.zeros((len(points), 3), dtype=np.float32) + EYE_WHITE
        for side, center in self.eyes.items():
            here = (mat == 'eye') & (np.sign(off) == side)
            gaze = unit([-side * 0.10, -0.98, -0.10])
            angle = np.degrees(np.arccos(np.clip(unit(points[here] - center) @ gaze, -1, 1)))
            eyes[here] = EYE_WHITE + (PUPIL - EYE_WHITE) * (1 - fade(angle, 20, 23))[:, None]
        limbs = np.array([str(name)[-5:] == 'Lower' for name in bone])
        body = ~np.isin(bone, ['Head', 'Tail1', 'Tail2']) & ~limbs
        # The hide pictures end above the knees; the belly at the same height keeps its patches.
        thighs = np.array([str(name)[-5:] == 'Upper' for name in bone])
        covered = body * (1 - thighs * fade(py, 258, 270))
        coats = {}
        for coat, tones in self.coats.items():
            tone = {name: rgb(value) for name, value in tones.items()}
            share, mottle = self.body_patches(coat, points)
            share = share * covered
            share = np.where(bone == 'Head', self.head_patches(coat, points), share)
            mottle = np.where(body, mottle, 1)
            color = (tone['base'] + (tone['patch'] - tone['base']) * share[:, None]) * mottle[:, None]
            color += (tone['muzzle'] - color) * pink[:, None]
            for name in ('ear', 'udder', 'tuft', 'hoof', 'tooth'):
                color[mat == name] = tone[name]
            layer = lambda shade, amount: color + (shade - color) * np.asarray(amount, dtype=np.float32)[:, None]
            color = layer(tone['cup'], cups)
            color = layer(tone['nostril'], nostril)
            color = layer(tone['mouth'], mouth)
            coats[coat] = np.where((mat == 'eye')[:, None], eyes, color)
        return coats, rough
