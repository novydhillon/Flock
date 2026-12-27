"""Skin weights, armature and wool curls for herd animals, whatever the species.

A species gives `bones` ({name: (parent, joint)}), `softness` ({name: metres}) and an owner bone
for every point. The bind pose is the standing pose, so nothing has to be un-posed.
"""

import math

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
import numpy as np

from sdf import fade


def edge_list(faces):
    edges = np.sort(np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]]), axis=1)
    return np.unique(edges, axis=0)


def limit_weights(weights, limit=4):
    """Keep the strongest influences and round to the 8-bit steps the export stores."""
    weak = np.argsort(-weights, axis=1)[:, limit:]
    weights = weights.copy()
    np.put_along_axis(weights, weak, 0, axis=1)
    weights /= weights.sum(axis=1, keepdims=True)
    steps = np.round(weights * 255)
    strongest = np.argmax(steps, axis=1)
    steps[np.arange(len(steps)), strongest] += 255 - steps.sum(axis=1)
    return steps / 255


def branch_weights(points, edges, owners, bones, softness):
    """Blend one owner bone per vertex into smooth weights.

    Each bone's branch (itself and everything below it) is blurred along the mesh edges, so a blend
    follows the skin and never jumps between parts that only hang close together.
    """
    names = list(bones)
    lengths = np.linalg.norm(points[edges[:, 0]] - points[edges[:, 1]], axis=1)
    spacing = float(lengths.mean())
    degree = np.bincount(edges.ravel(), minlength=len(points)).astype(float)
    a, b = edges.T

    def blur(values, width):
        for _ in range(max(1, round(2 * (width / spacing) ** 2))):
            spread = np.bincount(a, values[b], len(points)) + np.bincount(b, values[a], len(points))
            values = 0.5 * values + 0.5 * spread / degree
        return values

    children = {name: [n for n in names if bones[n][0] == name] for name in names}
    masks, branch = {}, {}

    def visit(name):
        mask = owners == name
        for child in children[name]:
            mask = mask | visit(child)
        masks[name] = mask
        return mask

    visit(names[0])
    for name in names[2:]:
        if masks[name].any():
            branch[name] = blur(masks[name].astype(float), softness[name])
    weights = np.zeros((len(points), len(names)))
    for name, share in branch.items():
        below = sum((branch[child] for child in children[name] if child in branch), np.zeros(len(points)))
        weights[:, names.index(name)] = np.maximum(share - below, 0)
    # Whatever no branch claims belongs to the body, the second bone.
    weights[:, 1] = np.maximum(1 - weights.sum(axis=1), 0)
    return weights


def read_weights(skin_points, skin_faces, weights, points):
    """The weights at the nearest place on the skin."""
    tree = BVHTree.FromPolygons(skin_points.tolist(), skin_faces.tolist())
    out = np.zeros((len(points), weights.shape[1]))
    for index, point in enumerate(points):
        near, _, face, _ = tree.find_nearest(Vector(point))
        corners = skin_faces[face]
        share = 1 / np.maximum(np.linalg.norm(skin_points[corners] - np.array(near), axis=1), 1e-6)
        out[index] = share @ weights[corners] / share.sum()
    return out


def make_rig(name, bones, ends, axes):
    """An armature whose bones all export with neutral glTF axes."""
    data = bpy.data.armatures.new(name + 'Rig')
    rig = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    neutral = Matrix.Rotation(math.pi / 2, 4, 'X')
    for bone_name, (parent, head) in bones.items():
        bone = data.edit_bones.new(bone_name)
        bone.head, bone.tail = (0, 0, 0), (0, 0.05, 0)
        bone.matrix = Matrix.Translation(Vector(head)) @ neutral
        bone.parent = data.edit_bones[parent] if parent else None
    bpy.ops.object.mode_set(mode='OBJECT')
    gltf = lambda v: [round(float(value), 5) for value in (v[0], v[2], -v[1])]
    # A glTF bone has neither a length nor a hinge, so the runtime reads both from custom properties.
    for bone_name, end in ends.items():
        data.bones[bone_name]['flockBoneEnd'] = gltf(end - bones[bone_name][1])
    for bone_name, axis in axes.items():
        data.bones[bone_name]['flockBoneAxis'] = gltf(axis)
    data.display_type = 'STICK'
    return rig


def bind(skin, rig, bones, weights):
    for index, name in enumerate(bones):
        group = skin.vertex_groups.new(name=name)
        for vertex in np.flatnonzero(weights[:, index]):
            group.add([int(vertex)], float(weights[vertex, index]), 'REPLACE')
    skin.parent = rig
    skin.modifiers.new('Armature', 'ARMATURE').object = rig


# Wool -----------------------------------------------------------------------

def scatter_curls(points, normals, edge, radius, seed=7):
    """Curl centres (index into `points`) and sizes, packed so that neighbours touch.

    `edge` marks the points along a hairline, which are filled first so a neat row of curls frames the face.
    Each new curl goes where it just touches the ones already there; smaller ones then fill the gaps.
    """
    rng = np.random.default_rng(seed)
    room = np.full(len(points), 9.0)
    chosen, sizes = [], []

    def place(size, allowed):
        fits = np.flatnonzero(allowed & (room >= size * 0.90))
        if not len(fits):
            return False
        index = fits[np.argmin(room[fits] + rng.uniform(0, 0.002, len(fits)))]
        chosen.append(index)
        sizes.append(size)
        gap = np.linalg.norm(points - points[index], axis=1) - size
        # Leave the other side of a thin fold alone.
        gap[(normals @ normals[index]) < -0.2] = 9
        np.minimum(room, gap, out=room)
        return True

    while place(radius * 0.74, edge):
        pass
    everywhere = np.ones(len(points), dtype=bool)
    for low, high in ((0.95, 1.20), (0.74, 0.92), (0.52, 0.66)):
        while place(radius * rng.uniform(low, high), everywhere):
            pass
    return np.array(chosen), np.array(sizes)


def curl_relief(points, normals, centers, directions, sizes, height=0.014, groove=0.0055, seed=11):
    """How far each wool point rises (metres) and how deep in a groove it lies (0..1): rolled clay spirals."""
    rng = np.random.default_rng(seed)
    turn, hand = rng.uniform(0, 1, len(centers)), rng.choice([-1, 1], len(centers))
    helper = np.where(np.abs(directions[:, 2:3]) < 0.8, [[0.0, 0.0, 1.0]], [[1.0, 0.0, 0.0]])
    u = np.cross(helper, directions)
    u /= np.linalg.norm(u, axis=1, keepdims=True)
    v = np.cross(directions, u)
    rise, deep = np.zeros(len(points)), np.zeros(len(points))
    for part in np.array_split(np.arange(len(points)), max(1, len(points) // 4000)):
        offset = points[part][:, None] - centers[None]
        gap = np.linalg.norm(offset, axis=2) / sizes[None]
        gap[(normals[part] @ directions.T) < -0.2] = 9
        near = gap.argmin(axis=1)
        q = gap[np.arange(len(part)), near]
        second = np.partition(gap, 1, axis=1)[:, 1]
        local = offset[np.arange(len(part)), near]
        angle = np.arctan2((local * v[near]).sum(axis=1), (local * u[near]).sum(axis=1)) / (2 * np.pi)
        coil = q * 1.9 - hand[near] * angle + turn[near]
        line = np.abs(coil - np.round(coil)) / 1.9
        spiral = np.exp(-((line / 0.062) ** 2)) * fade(q, 0.10, 0.22) * (1 - fade(q, 0.78, 0.92))
        # Round discs: each falls away at its own rim, and only touching discs press a straight seam.
        rim, seam = fade(q, 0.86, 1.06), 1 - fade(second - q, 0.0, 0.10)
        rise[part] = height * np.sqrt(np.clip(1 - (0.93 * np.clip(q, 0, 1)) ** 4, 0, 1)) - height * 0.35 * seam - groove * spiral
        deep[part] = np.clip(np.maximum(np.maximum(0.9 * rim, 0.7 * seam), 0.8 * spiral), 0, 1)
    return rise, deep
