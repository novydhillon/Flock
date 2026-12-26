"""Build Flock's starter dog sculptures as editable, independently replaceable GLBs.

Pip and Buddy have their own models (scripts/build-collie-models.py) and are refused here.
"""

import argparse
from io import BytesIO
import json
from pathlib import Path
import struct

import fast_simplification
import numpy as np
from PIL import Image
from scipy import ndimage, sparse
from skimage.measure import marching_cubes
import xatlas


ROOT = Path(__file__).resolve().parents[1]
RECIPES = ROOT / 'src/assets/actors'
RIG = json.loads((RECIPES / 'dog-rig.json').read_text())
REST_HEIGHT = json.loads((RECIPES / 'dog-motion.json').read_text())['rig']['height']
KENNEL = {dog['id']: dog for dog in json.loads((ROOT / 'src/config/kennel.json').read_text())['dogs']}

# Width, chest, haunch, head, snout, ear uprightness, tail length and tail plume.
# These describe the current kennel characters and can be replaced individually by artists.
PROPORTIONS = {
    'dog-3':  (0.94, 1.03, 1.07, 0.98, 0.94, 0.95, 1.08, 1.11),
    'dog-4':  (1.10, 1.07, 1.12, 1.10, 0.92, 0.18, 0.92, 0.92),
    'dog-5':  (0.92, 0.92, 0.97, 0.95, 1.11, 0.69, 1.11, 0.77),
    'dog-6':  (0.96, 1.00, 0.96, 1.06, 0.95, 0.75, 1.02, 0.82),
    'dog-7':  (1.11, 1.16, 1.06, 1.03, 0.88, 0.52, 0.89, 1.19),
    'dog-8':  (1.03, 0.99, 1.01, 1.01, 0.85, 0.34, 0.90, 1.08),
    'dog-9':  (1.01, 1.06, 1.01, 0.97, 1.10, 0.81, 1.10, 0.95),
    'dog-10': (1.13, 1.09, 1.06, 1.15, 0.88, 0.30, 0.85, 1.15),
}

# Modelled from approved turnaround sheets. This script must never write over them.
SCULPTED = ('buddy', 'pip')

BODY, TAIL, HEAD, EAR_LEFT, EAR_RIGHT, JAW = range(1, 7)


def skeleton():
    bones = []

    def add(name, parent, pivot):
        bones.append((name, parent, np.asarray(pivot, dtype=np.float32)))
        return len(bones) - 1

    add('Rig', None, [0, REST_HEIGHT, 0])
    add('Body', 0, RIG['body']['pivot'])
    add('Tail', 0, RIG['tail']['pivot'])
    add('Head', 0, RIG['head']['pivot'])
    ear_x, ear_y, ear_z = RIG['ear']['pivot']
    add('EarLeft', HEAD, [-ear_x, ear_y, ear_z])
    add('EarRight', HEAD, [ear_x, ear_y, ear_z])
    add('Jaw', HEAD, RIG['jaw']['pivot'])
    x, y, z = RIG['leg']['upper']['pivot']
    hind_z = RIG['leg']['upper']['hindZ']
    for end, leg_z in [('Fore', z), ('Hind', hind_z)]:
        for side, leg_x in [('Left', -x), ('Right', x)]:
            prefix = end + side
            upper = add(prefix + 'Upper', 0, [leg_x, y, leg_z])
            lower = add(prefix + 'Lower', upper, RIG['leg']['lower']['pivot'])
            add(prefix + 'Paw', lower, RIG['leg']['paw']['pivot'])
    return bones


BONES = skeleton()
BIND = []
for _, parent, pivot in BONES:
    BIND.append(pivot + (BIND[parent] if parent is not None else 0))
ORIGINS = np.asarray(BIND) - BIND[0]


def ellipsoid(center, radii, axes=None):
    return np.asarray(center), np.asarray(radii), np.eye(3) if axes is None else axes


def tapered_lobe(start, end, width, depth):
    start, end = np.asarray(start), np.asarray(end)
    length = np.linalg.norm(end - start)
    direction = (end - start) / length
    cross = np.cross(direction, [1, 0, 0])
    cross /= np.linalg.norm(cross)
    axes = np.column_stack((np.cross(direction, cross), direction, cross))
    return ellipsoid(start + (end - start) * 0.43, [width, length * 0.59, depth], axes)


def distance(points, sculpt):
    center, radii, axes = sculpt
    delta = (points - center) @ axes
    return (np.sqrt(np.sum((delta / radii) ** 2, axis=-1)) - 1) * min(radii)


def union(field, other, width):
    blend = np.maximum(width - np.abs(field - other), 0) / width
    return np.minimum(field, other) - blend**2 * width / 4


class DogSculpt:
    def __init__(self, dog_id, preview):
        width, chest, rear, head, snout, ears, length, plume = PROPORTIONS[dog_id]
        self.dog_id = dog_id
        self.preview = preview
        self.head = head
        self.snout = snout
        self.parts = [[] for _ in BONES]
        self.eyes = []
        self.paws = []
        self.nose = None
        self.tail_end = -0.59 - 0.70 * length

        self.add(BODY, [0, 0.035, -0.08], [0.263 * width, 0.253, 0.58])
        self.add(BODY, [0, 0.019, -0.416], [0.235 * rear, 0.235 * rear, 0.228])
        self.add(BODY, [0, 0.049, 0.299], [0.267 * chest, 0.284 * chest, 0.302])
        self.add_lobe(BODY, [0, -0.09, 0.35], [0, 0.438, 0.50], 0.224 * chest, 0.178)
        if preview:
            for sign in [-1, 1]:
                self.add_lobe(BODY, [sign * 0.19, 0.27, 0.46], [sign * 0.29, 0.065, 0.29], 0.077, 0.087)
                self.add_lobe(BODY, [sign * 0.18, 0.31, 0.52], [sign * 0.27, 0.17, 0.57], 0.069, 0.065)

        self.add(HEAD, [0, 0.428, 0.511], [0.274 * head, 0.229 * head, 0.252 * head])
        self.add(HEAD, [0, 0.324, 0.653], [0.224 * head, 0.159 * head, 0.189])
        self.add(HEAD, [0, 0.338, 0.680 + 0.108 * snout], [0.144 * head, 0.099, 0.182 * snout])
        nose_center = [0, 0.374, 0.680 + 0.260 * snout]
        self.nose = self.add(HEAD, nose_center, [0.094 * head, 0.061, 0.063])
        self.add(JAW, [0, 0.269, 0.666 + 0.080 * snout], [0.128 * head, 0.054, 0.169 * snout])

        for side, ear in [(-1, EAR_LEFT), (1, EAR_RIGHT)]:
            eye = np.array([side * 0.152 * head, 0.464, 0.701 + 0.017 * head])
            outward = np.array([side * 0.43, 0.10, 0.897])
            outward /= np.linalg.norm(outward)
            tangent = np.cross([0, 1, 0], outward)
            tangent /= np.linalg.norm(tangent)
            axes = np.column_stack((tangent, np.cross(outward, tangent), outward))
            self.eyes.append((eye, axes))
            self.add(HEAD, eye, [0.077, 0.078, 0.048], axes)
            cheek_start = [side * 0.153 * head, 0.365, 0.638]
            cheek_end = [side * 0.265 * head, 0.280, 0.536]
            self.add_lobe(HEAD, cheek_start, cheek_end, 0.092, 0.094)
            ear_start = [side * 0.175 * head, 0.563, 0.507]
            ear_mid = [side * (0.235 + 0.068 * (1 - ears)) * head, 0.645 + 0.082 * ears, 0.485]
            fold = 0.23 if side == 1 else 0
            ear_tip = [
                side * (0.335 - 0.065 * ears) * head,
                0.548 + 0.355 * ears - fold * 0.32,
                0.557 - 0.086 * ears + fold * 0.40,
            ]
            self.add_lobe(ear, ear_start, ear_mid, 0.090 * head, 0.052)
            self.add_lobe(ear, ear_start, ear_tip, 0.073 * head, 0.044)
            self.add_lobe(ear, ear_mid, ear_tip, 0.052 * head, 0.042)

        for i in range(7, len(BONES), 3):
            leg = ORIGINS[i]
            hind = leg[2] < 0
            signal = rear if hind else chest
            flank = [leg[0] * 0.88, -0.095, leg[2] - 0.029]
            self.add(i, flank, [0.128 * signal, 0.191, 0.166 if hind else 0.127])
            self.add_lobe(i, leg + [0, -0.09, -0.012], ORIGINS[i + 1] + [0, -0.045, 0.006], 0.090, 0.087)
            self.add_lobe(i + 1, ORIGINS[i + 1] + [0, 0.066, 0], ORIGINS[i + 2] + [0, 0.04, 0], 0.070, 0.076)
            paw = ORIGINS[i + 2] + [0, 0.004, 0.041]
            radius = 0.099 * (0.9 + 0.1 * signal)
            self.add(i + 2, paw, [radius, 0.078, 0.134])
            self.paws.append(paw)

        self.add_lobe(TAIL, [0, 0.082, -0.49], [0, 0.037, -0.82], 0.091, 0.093)
        self.add_lobe(TAIL, [0, 0.038, -0.64], [0, -0.118, -0.66 - 0.46 * length], 0.127 * plume, 0.113 * plume)
        self.add_lobe(TAIL, [0, -0.092, -0.67 - 0.27 * length], [0.045, -0.046, self.tail_end], 0.107 * plume, 0.094)
        if preview:
            self.sculpt_tail_feathers(length, plume)

    def add(self, joint, center, radii, axes=None):
        shape = ellipsoid(center, radii, axes)
        self.parts[joint].append(shape)
        return shape

    def add_lobe(self, joint, start, end, width, depth):
        self.parts[joint].append(tapered_lobe(start, end, width, depth))

    def sculpt_tail_feathers(self, length, plume):
        # Overlapping teardrops union into the brush, retaining a scalloped outer edge.
        for side in [-1, 1]:
            for k in range(4):
                z = -0.68 - 0.123 * k * length
                self.add_lobe(
                    TAIL, [side * 0.048, -0.018 - 0.022 * k, z + 0.038],
                    [side * (0.178 - 0.013 * k) * plume, -0.218 - 0.018 * k, z - 0.149 * length],
                    (0.067 - 0.007 * k) * plume, 0.062,
                )
        self.add_lobe(TAIL, [0, -0.072, -0.92], [0.018, -0.255, self.tail_end + 0.024], 0.072 * plume, 0.062)

    def mesh(self):
        step = 0.016 if self.preview else 0.022
        axes = [np.arange(a, b, step, dtype=np.float32) for a, b in [
            (-0.52, 0.55), (-0.94, 1.01), (-1.52, 1.11),
        ]]
        grid = np.stack(np.meshgrid(*axes, indexing='ij'), axis=-1)
        field = np.ones(grid.shape[:-1], dtype=np.float32)
        # Restrict each lobe's evaluation to its influence box on the sampling grid.
        for shapes in self.parts:
            for shape in shapes:
                center, radii, axes_matrix = shape
                extent = np.abs(axes_matrix) @ radii + 0.16
                region = tuple(
                    slice(np.searchsorted(samples, c - e), np.searchsorted(samples, c + e))
                    for samples, c, e in zip(axes, center, extent)
                )
                field[region] = union(field[region], distance(grid[region], shape), 0.042)
        field = ndimage.gaussian_filter(field, 0.42)
        vertices, faces, _, _ = marching_cubes(field, 0, spacing=(step,) * 3, allow_degenerate=False)
        vertices += [samples[0] for samples in axes]
        vertices, faces = fast_simplification.simplify(
            np.asarray(vertices, dtype=np.float64), np.ascontiguousarray(faces),
            target_count=6400 if self.preview else 1790,
        )
        edges = np.sort(faces[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), axis=1)
        edges, edge_uses = np.unique(edges, axis=0, return_counts=True)
        graph = sparse.coo_matrix((np.ones(len(edges)), edges.T), shape=(len(vertices), len(vertices)))
        if np.any(edge_uses != 2) or sparse.csgraph.connected_components(graph, directed=False)[0] != 1:
            raise ValueError(f'{self.dog_id} dog sculpture must be one watertight surface')
        triangles = vertices[faces]
        if np.einsum('ij,ij->', triangles[:, 0], np.cross(triangles[:, 1], triangles[:, 2])) < 0:
            faces = faces[:, ::-1].copy()
        normals = np.zeros_like(vertices)
        tri = vertices[faces]
        normals_of_faces = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
        for column in range(3):
            np.add.at(normals, faces[:, column], normals_of_faces)
        normals /= np.linalg.norm(normals, axis=1, keepdims=True)
        return vertices.astype('f4'), faces.astype('u4'), normals.astype('f4')

    def skin(self, points):
        # Soft partitions across the shared surface let neck, haunches and feet bend
        # without seams while the tips of ears and tail remain anchored to their joints.
        fields = [
            np.minimum.reduce([distance(points, shape) for shape in parts])
            if parts else np.full(len(points), 4)
            for parts in self.parts
        ]
        fields = np.stack(fields, axis=-1)
        joints = np.argsort(fields, axis=1, stable=True)[:, :4]
        closest = np.take_along_axis(fields, joints, axis=1)
        relative = closest - closest[:, :1]
        weights = np.maximum(1 - relative / 0.104, 0) ** 2
        weights /= weights.sum(axis=1, keepdims=True)
        weights = np.round(255 * weights).astype(int)
        weights[:, 0] += 255 - weights.sum(axis=1)
        joints[weights == 0] = 0
        return joints.astype('u1'), weights.astype('u1')

    def coat(self, points):
        x, y, z = points.T
        ripples = np.sin(35 * x + 17 * y - 23 * z) * np.sin(25 * z + 20 * y)
        white = np.zeros_like(x)
        patch = np.zeros_like(x)
        head = z > 0.43
        neck = z - 0.32 - 0.25 * y - 0.14 * np.abs(x) + 0.015 * ripples
        white = np.maximum(white, fade(neck, -0.037, 0.035) * fade(-y, -0.47, -0.31))
        blaze = 0.085 - 0.072 * np.clip((y - 0.34) / 0.34, 0, 1)
        center = abs(x + 0.017 * np.sin(9 * y + 4 * z))
        white = np.maximum(white, fade(blaze - center + 0.014 * ripples, -0.014, 0.014)
                           * fade(z, 0.595, 0.71) * fade(-y, -0.69, -0.64))
        white = np.maximum(white, fade(z, 0.684, 0.765) * fade(-y, -0.408, -0.350))
        white = np.maximum(white, fade(-y + 0.03 * ripples, 0.46, 0.54))
        white = np.maximum(white, fade(-z + 0.018 * ripples, -self.tail_end - 0.175, -self.tail_end - 0.115))
        patch = np.maximum(patch, head * fade(abs(x), 0.10, 0.225) * fade(-y, -0.44, -0.32))
        patch = np.maximum(patch, fade(abs(x), 0.056, 0.275) * fade(-z, 0.05, 0.38) * fade(-y, -0.18, 0.05))
        if self.dog_id in ['dog-3', 'dog-5', 'dog-8']:
            white *= np.where((z > 0.44) & ((y > 0.40) | (abs(x) > 0.16)), 0.55, 0.93)
        patch *= 1 - white
        return np.column_stack((1 - white - patch, patch, white))

    def paint(self, points, normals):
        x, y, z = points.T
        mask = self.coat(points)
        fur = fur_grain(points)
        base = mask @ palette(self.dog_id)
        color = base * (0.99 + 0.043 * fur[:, None])
        detail = np.zeros(len(points))
        height = fur

        def shade(coverage, value):
            nonlocal color, detail, height
            value = np.asarray(value)
            color = mix(color, value, coverage[:, None])
            detail = np.maximum(coverage, detail)
            height = height * (1 - coverage)

        for eye, axes in self.eyes:
            horizontal, vertical, front = ((points - eye) @ axes).T
            radial = np.hypot(horizontal / 0.062, vertical / 0.064)
            visible = fade(front, 0.009, 0.028)
            shade(visible * (1 - fade(radial, 0.85, 1.10)), [38, 28, 26])
            iris = np.hypot((horizontal - 0.002) / 0.047, (vertical + 0.005) / 0.052)
            iris_ray = np.sin(29 * np.arctan2(vertical, horizontal) + 4 * iris)
            iris_color = np.column_stack((103 + 13 * iris_ray, 65 + 8 * iris_ray, 38 + 5 * iris_ray))
            shade(visible * (1 - fade(iris, 0.83, 1.01)), iris_color)
            pupil = np.hypot((horizontal - 0.004) / 0.026, (vertical + 0.002) / 0.033)
            shade(visible * (1 - fade(pupil, 0.75, 1.04)), [29, 20, 22])
            glint = np.hypot((horizontal + 0.015) / 0.012, (vertical - 0.020) / 0.010)
            shade(visible * (1 - fade(glint, 0.56, 1.18)), [242, 232, 216])
            small_glint = np.hypot((horizontal - 0.014) / 0.006, (vertical + 0.016) / 0.006)
            shade(visible * (1 - fade(small_glint, 0.4, 1.18)), [190, 178, 166])

        nose = (1 - fade(distance(points, self.nose), 0.005, 0.027)) * fade(z, self.nose[0][2] - 0.040, self.nose[0][2] - 0.006)
        leather = 2.4 * np.sin(341 * x + 19 * z) * np.sin(302 * y - 29 * z)
        nostrils = np.hypot((abs(x) - 0.049) / 0.023, (y - 0.358) / 0.015)
        darkness = 12 * (1 - fade(nostrils, 0.46, 1.05))
        shade(nose, np.column_stack((51 + leather - darkness, 43 + leather - darkness, 42 + leather - darkness)))
        smile = 0.300 - 0.036 * np.clip((z - 0.65) / 0.30, 0, 1) + 0.009 * np.cos((z - 0.64) * 17)
        mouth = (1 - fade(abs(y - smile), 0.003, 0.014)) * fade(z, 0.674, 0.735) * fade(-z, -0.962, -0.923)
        shade(mouth * (1 - nose), [65, 41, 38])
        inner = fade(y, 0.612, 0.660) * fade(abs(x), 0.142, 0.201) * fade(normals[:, 2], 0.24, 0.68)
        inner *= (1 - fade(abs(x), 0.292, 0.36)) * (1 - fade(y, 0.762, 0.842))
        shade(inner, [155, 98, 90])

        for paw in self.paws:
            dx, dy, dz = (points - paw).T
            underside = fade(-normals[:, 1], 0.35, 0.64) * fade(-dy, 0.041, 0.062)
            pad = 1 - fade(np.hypot(dx / 0.050, (dz + 0.022) / 0.041), 0.84, 1.07)
            for toe_x in [-0.052, -0.017, 0.017, 0.052]:
                toe_z = 0.069 - 0.28 * abs(toe_x)
                toe = np.hypot((dx - toe_x) / 0.016, (dz - toe_z) / 0.021)
                pad = np.maximum(pad, 1 - fade(toe, 0.79, 1.08))
            shade(underside * pad, [103, 69, 68])
        return np.clip(color, 0, 255).astype('u1'), height, detail


def fade(values, minimum, maximum):
    factor = np.clip((values - minimum) / (maximum - minimum), 0, 1)
    return factor * factor * (3 - 2 * factor)


def mix(first, second, factor):
    return first + (second - first) * factor


def fur_grain(points):
    x, y, z = points.T
    scatter = np.sin(82 * z + 23 * y) * np.sin(61 * y - 18 * z)
    fringes = np.sin(173 * x + 77 * y + 28 * z + 3 * scatter)
    flow = np.sin(105 * y - 56 * z + 13 * x + 0.8 * fringes)
    return 0.54 * fringes + 0.39 * flow + 0.38 * scatter


def palette(dog_id):
    textures = RIG['material']['palette']
    options = RIG['coats'].get(KENNEL[dog_id]['coat'], [])
    colors = [
        options[0] if options else textures['coat'],
        options[1] if options else textures['cheek'],
        options[2] if len(options) > 2 else textures['cream'],
    ]
    return np.array([[int(color[i:i + 2], 16) for i in [1, 3, 5]] for color in colors])


def uv_atlas(vertices, faces, normals, size):
    atlas = xatlas.Atlas()
    atlas.add_mesh(vertices, faces, normals)
    pack_options = xatlas.PackOptions()
    pack_options.resolution = size
    pack_options.padding = 3
    atlas.generate(pack_options=pack_options)
    indices, triangles, uv = atlas[0]
    return indices, triangles, uv


def raster(vertices, triangles, uv, normals, size):
    # UV islands are packed with padding. Interpolate the model-space position and
    # normal per covered texel to paint features that line up across UV seams.
    points = np.zeros((size, size, 3), dtype='f4')
    directions = np.zeros_like(points)
    covered = np.zeros((size, size), dtype=bool)
    uv = uv * size - 0.5
    for triangle in triangles:
        a, b, c = uv[triangle]
        lo = np.maximum(np.ceil(np.min([a, b, c], axis=0)).astype(int), 0)
        hi = np.minimum(np.floor(np.max([a, b, c], axis=0)).astype(int), size - 1)
        if np.any(hi < lo):
            continue
        tx, ty = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1))
        ab, ac = b - a, c - a
        determinant = ab[0] * ac[1] - ab[1] * ac[0]
        if abs(determinant) < 1e-8:
            continue
        b_weight = ((tx - a[0]) * ac[1] - (ty - a[1]) * ac[0]) / determinant
        c_weight = (ab[0] * (ty - a[1]) - ab[1] * (tx - a[0])) / determinant
        a_weight = 1 - b_weight - c_weight
        inside = (a_weight >= -1e-5) & (b_weight >= -1e-5) & (c_weight >= -1e-5)
        x, y = tx[inside], ty[inside]
        weights = np.column_stack((a_weight[inside], b_weight[inside], c_weight[inside]))
        points[y, x] = weights @ vertices[triangle]
        directions[y, x] = weights @ normals[triangle]
        covered[y, x] = True
    return points, directions, covered


def png(values, colors=None):
    image = Image.fromarray(values)
    if colors:
        image = image.quantize(colors=colors, dither=Image.Dither.NONE)
    output = BytesIO()
    image.save(output, format='PNG', optimize=True)
    return output.getvalue()


def bake_textures(sculpt, vertices, faces, uv, normals, size):
    points, directions, covered = raster(vertices, faces, uv, normals, size)
    color, bump, detail = sculpt.paint(points[covered], directions[covered])
    distance_to_uv, (y, x) = ndimage.distance_transform_edt(~covered, return_indices=True)
    canvas = np.zeros_like(points, dtype='u1')
    canvas[covered] = color
    canvas = canvas[y, x]
    # Clear deep padding while retaining several texels of colour around each island.
    canvas[distance_to_uv > 9] = palette(sculpt.dog_id)[0]
    images = [('Dog Albedo', png(canvas, 128 if sculpt.preview else 64))]
    if sculpt.preview:
        height = np.zeros(covered.shape, dtype='f4')
        height[covered] = bump
        dy, dx = np.gradient(height[y, x])
        # Atlas rows follow glTF V (down); undo the V derivative for tangent +Y.
        amount = 0.22
        tangent = np.stack((-dx * amount, dy * amount, np.ones_like(dx)), axis=-1)
        tangent /= np.linalg.norm(tangent, axis=-1, keepdims=True)
        tangent = np.round((tangent + 1) * 127.5).astype('u1')
        tangent[distance_to_uv > 3] = [128, 128, 255]
        flat_detail = np.zeros(covered.shape, dtype=bool)
        flat_detail[covered] = detail > 0.70
        tangent[flat_detail[y, x]] = [128, 128, 255]
        images.append(('Dog Fur Normal', png(tangent, 64)))
    return images


class Glb:
    def __init__(self):
        self.binary = bytearray()
        self.views = []
        self.accessors = []

    def view(self, data, target=None):
        self.binary.extend(b'\0' * (-len(self.binary) % 4))
        view = {'buffer': 0, 'byteOffset': len(self.binary), 'byteLength': len(data)}
        if target is not None:
            view['target'] = target
        self.binary.extend(data)
        self.views.append(view)
        return len(self.views) - 1

    def accessor(self, values, kind, component, *, target=34962, normalized=False, bounds=False):
        view = self.view(values.tobytes(), target)
        accessor = {'bufferView': view, 'componentType': component, 'count': len(values), 'type': kind}
        if normalized:
            accessor['normalized'] = True
        if bounds:
            accessor['min'] = np.min(values, axis=0).tolist()
            accessor['max'] = np.max(values, axis=0).tolist()
        self.accessors.append(accessor)
        return len(self.accessors) - 1

    def write(self, path, model):
        model.update(asset={'version': '2.0', 'generator': 'Flock dog sculpt'},
                     buffers=[{'byteLength': len(self.binary)}],
                     bufferViews=self.views, accessors=self.accessors)
        scene = json.dumps(model, separators=(',', ':')).encode()
        scene += b' ' * (-len(scene) % 4)
        self.binary.extend(b'\0' * (-len(self.binary) % 4))
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open('wb') as output:
            output.write(struct.pack('<4sII', b'glTF', 2, 28 + len(scene) + len(self.binary)))
            output.write(struct.pack('<I4s', len(scene), b'JSON'))
            output.write(scene)
            output.write(struct.pack('<I4s', len(self.binary), b'BIN\0'))
            output.write(self.binary)


def export(dog_id, variant, destination):
    sculpt = DogSculpt(dog_id, variant == 'preview')
    vertices, faces, normals = sculpt.mesh()
    size = 384 if sculpt.preview else 128
    remap, triangles, uv = uv_atlas(vertices, faces, normals, size)
    vertices, normals = vertices[remap], normals[remap]
    texture_images = bake_textures(sculpt, vertices, triangles, uv, normals, size)
    joints, weights = sculpt.skin(vertices)
    _, _, detail = sculpt.paint(vertices, normals)
    coat = np.round(65535 * sculpt.coat(vertices) * (1 - detail[:, None])).astype('<u2')
    cream = np.column_stack((coat[:, 2], np.zeros(len(vertices), dtype='<u2')))
    indices = np.asarray(triangles, dtype='<u2').ravel()

    glb = Glb()
    attributes = {
        'POSITION': glb.accessor(vertices + BIND[0], 'VEC3', 5126, bounds=True),
        'NORMAL': glb.accessor(normals, 'VEC3', 5126),
        'TEXCOORD_0': glb.accessor(np.round(uv * 65535).astype('<u2'), 'VEC2', 5123, normalized=True),
        'JOINTS_0': glb.accessor(joints, 'VEC4', 5121),
        'WEIGHTS_0': glb.accessor(weights, 'VEC4', 5121, normalized=True),
        'TEXCOORD_1': glb.accessor(coat[:, :2], 'VEC2', 5123, normalized=True),
        'TEXCOORD_2': glb.accessor(cream, 'VEC2', 5123, normalized=True),
    }
    faces_accessor = glb.accessor(indices, 'SCALAR', 5123, target=34963)
    inverse_bind = np.repeat(np.eye(4, dtype='<f4')[None, :, :], len(BONES), axis=0)
    inverse_bind[:, 3, :3] = -np.asarray(BIND)
    inverse_accessor = glb.accessor(inverse_bind, 'MAT4', 5126, target=None)
    image_specs = [
        {'name': name, 'bufferView': glb.view(content), 'mimeType': 'image/png'}
        for name, content in texture_images
    ]
    material = {'name': 'DogCoat', 'pbrMetallicRoughness': {
        'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 0.91,
    }}
    if sculpt.preview:
        material['normalTexture'] = {'index': 1, 'scale': 0.6}

    nodes = [
        {'name': 'Dog', 'children': [1, 2]},
        {'name': 'DogMesh', 'mesh': 0, 'skin': 0, 'extras': {'flockCoatMask': True}},
    ]
    for name, parent, translation in BONES:
        if parent is not None:
            nodes[parent + 2].setdefault('children', []).append(len(nodes))
        nodes.append({'name': name, 'translation': translation.tolist()})
    path = destination / dog_id / f'{variant}.glb'
    glb.write(path, {
        'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': nodes,
        'meshes': [{'name': KENNEL[dog_id]['name'] + ' ' + variant, 'primitives': [
            {'attributes': attributes, 'indices': faces_accessor, 'material': 0},
        ]}],
        'skins': [{'name': 'DogRig', 'skeleton': 2, 'inverseBindMatrices': inverse_accessor,
                   'joints': list(range(2, len(nodes)))}],
        'materials': [material], 'images': image_specs,
        'textures': [{'source': i, 'sampler': 0} for i in range(len(image_specs))],
        'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
    })
    print(f'{path.relative_to(ROOT)}  {len(triangles):,} triangles  {path.stat().st_size:,} bytes')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dogs', choices=KENNEL, nargs='*', metavar='DOG')
    parser.add_argument('--variant', choices=['gameplay', 'preview'])
    args = parser.parse_args()
    refused = [dog_id for dog_id in args.dogs if dog_id in SCULPTED]
    if refused:
        parser.error(f'{", ".join(refused)}: hand-modelled; use scripts/build-collie-models.py instead')
    for dog_id in args.dogs or PROPORTIONS:
        for variant in [args.variant] if args.variant else ['gameplay', 'preview']:
            export(dog_id, variant, ROOT / 'art/models/actors/dogs')


if __name__ == '__main__':
    main()
