"""The shared Flock dog skeleton: bind pivots, the runtime standing pose and skin weights.

The game never shows the bind pose. `applyDogPose` stands the dog with bent legs, so a
sculpt is authored in that standing pose and `unpose` carries it back to the bind pose.
The runtime then reproduces the sculpt exactly when the dog stands.
"""

import json
import math
from pathlib import Path

import numpy as np

from sdf import fade

ROOT = Path(__file__).resolve().parents[2]
ACTORS = ROOT / 'src/assets/actors'
RIG = json.loads((ACTORS / 'dog-rig.json').read_text())
MOTION = json.loads((ACTORS / 'dog-motion.json').read_text())


# Where the spine bends when the dog looks far to one side, and the stretch of back that
# shares the bend, in metres ahead of the middle of the body.
CHEST_JOINT = 0.08
CHEST_BLEND = (-0.18, 0.32)


def blender(pivot):
    """glTF (+Y up, +Z forward) to Blender (+Z up, -Y forward)."""
    x, y, z = pivot
    return np.array([x, -z, y], dtype=float)


def skeleton(joints):
    """Ordered {name: (parent, bind head)} for a sculpt's own joints, given where the dog stands.

    `joints['Fore']` and `joints['Hind']` are (x, y of hip and paw, y of elbow or knee) of the +X leg.
    `joints['Tail']` is (tip joint, end); `joints['EarLeft']` and `['EarRight']` are (root, tip joint, end).
    """
    bones = {}

    def add(name, parent, offset):
        origin = bones[parent][1] if parent else np.zeros(3)
        bones[name] = (parent, origin + blender(offset))

    add('Rig', None, [0, MOTION['rig']['height'], 0])
    for part in ('Body', 'Tail', 'Head'):
        add(part, 'Rig', RIG[part.lower()]['pivot'])
    add('Chest', 'Body', [0, 0, CHEST_JOINT])
    tail = bones['Tail'][1]
    bones['TailTip'] = ('Tail', tail + turn_x(-MOTION['rig']['tailPitch']) @ (np.asarray(joints['Tail'][0]) - tail))
    for ear in ('EarLeft', 'EarRight'):
        root, tip, _ = joints[ear]
        bones[ear] = ('Head', np.asarray(root, dtype=float))
        bones[ear + 'Tip'] = (ear, np.asarray(tip, dtype=float))
    add('Jaw', 'Head', RIG['jaw']['pivot'])
    height = MOTION['rig']['height'] - MOTION['rig']['footHeight']
    for end in ('Fore', 'Hind'):
        x, y, middle = joints[end]
        # The runtime bends two equal links, so they are as long as it takes to reach the middle joint.
        link = math.hypot(height / 2, middle - y)
        for side, leg_x in (('Left', -x), ('Right', x)):
            name = end + side
            add(name + 'Upper', 'Rig', [leg_x, 0, -y])
            add(name + 'Lower', name + 'Upper', [0, -link, 0])
            add(name + 'Paw', name + 'Lower', [0, -link, 0])
    return bones


def bone_ends(joints):
    """{name: end relative to the joint, in the bind pose} of the bones at the tips of the tail and ears."""
    tip, end = (np.asarray(point, dtype=float) for point in joints['Tail'])
    ends = {'TailTip': turn_x(-MOTION['rig']['tailPitch']) @ (end - tip)}
    for ear in ('EarLeft', 'EarRight'):
        ends[ear + 'Tip'] = np.subtract(joints[ear][2], joints[ear][1])
    return ends


def turn_x(angle):
    c, s = math.cos(angle), math.sin(angle)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def standing_pose(bones):
    """{name: 4x4} moving bind-pose points to where the runtime puts them in a still stand."""
    rest = MOTION['rig']
    angles = {'Tail': rest['tailPitch'], 'Jaw': rest['jawPitch']}
    for name in bones:
        if name.endswith('Upper'):
            link = bones[name][1][2] - bones[name.replace('Upper', 'Lower')][1][2]
            bend = math.acos((rest['height'] - rest['footHeight']) / (2 * link))
            bend *= 1 if name.startswith('Fore') else -1
            angles[name] = angles[name.replace('Upper', 'Paw')] = bend
            angles[name.replace('Upper', 'Lower')] = -2 * bend
    world, skin = {}, {}
    for name, (parent, head) in bones.items():
        local = np.eye(4)
        local[:3, :3] = turn_x(angles.get(name, 0.0))
        local[:3, 3] = head - (bones[parent][1] if parent else 0)
        world[name] = world[parent] @ local if parent else local
        inverse = np.eye(4)
        inverse[:3, 3] = -head
        skin[name] = world[name] @ inverse
    return skin


def unpose(points, weights, bones):
    """Undo linear blend skinning: bind-pose points that stand exactly at `points`."""
    pose = standing_pose(bones)
    matrices = np.tensordot(weights, np.stack([pose[name] for name in bones]), axes=1)
    homogeneous = np.column_stack([points, np.ones(len(points))])
    return np.linalg.solve(matrices, homogeneous[..., None])[:, :3, 0]


# Blend width (metres along the surface) at each bone's joint with its parent.
SOFTNESS = {
    'Tail': 0.060, 'TailTip': 0.090, 'Head': 0.120, 'Jaw': 0.030,
    'Ear': 0.010,
    # The idle poses fold the thick legs by up to 150 degrees, which tears a narrow blend.
    'Upper': 0.150, 'Lower': 0.130, 'Paw': 0.060,
}


def diffuse_weights(points, edges, owners, ears, bones, limit=4):
    """Skin weights from one owner bone per vertex, and from the `ears` shares of a sculpt's `ear_shares`.

    Each bone's branch is blurred over the mesh edges, so a blend follows the surface and
    never jumps between parts that only hang close together, such as the tail and rump.
    """
    names = list(bones)
    lengths = np.linalg.norm(points[edges[:, 0]] - points[edges[:, 1]], axis=1)
    spacing = float(np.mean(lengths))
    degree = np.bincount(edges.ravel(), minlength=len(points)).astype(float)
    a, b = edges.T

    def blur(values, width):
        for _ in range(max(1, round(2 * (width / spacing) ** 2))):
            spread = np.bincount(a, values[b], len(points)) + np.bincount(b, values[a], len(points))
            values = 0.5 * values + 0.5 * spread / degree
        return values

    children = {name: [n for n in names if bones[n][0] == name] for name in names}
    branch = {}

    def visit(name):
        mask = owners == names.index(name)
        for child in children[name]:
            mask = mask | visit(child)
        if name.startswith('Ear'):
            share = ears[:, 2 * name.startswith('EarRight') + name.endswith('Tip')]
            # Soften the side of the ear against the skull, but keep its base and far end exact.
            own = owners == names.index(name.removesuffix('Tip'))
            exact = (share == 1) | (own & (share == 0))
            branch[name] = np.where(exact, share, blur(share, SOFTNESS['Ear']))
        elif name not in ('Rig', 'Body', 'Chest'):
            kind = next(k for k in SOFTNESS if name == k or name.endswith(k))
            branch[name] = blur(mask.astype(float), SOFTNESS[kind])
        return mask

    visit('Rig')
    weights = np.zeros((len(points), len(names)))
    for name in branch:
        own = branch[name] - sum((branch[c] for c in children[name]), np.zeros(len(points)))
        weights[:, names.index(name)] = np.maximum(own, 0)
    weights[:, names.index('Body')] = np.maximum(1 - weights.sum(axis=1), 0)
    return limit_weights(weights, limit)


def part_ears(weights, bones):
    """Hand the smaller share to the first ear bone where the head and a tip bone meet at one vertex.

    Reading weights from the skin blends its corners, and at the fold of a tipped ear the two ends lie close together.
    """
    names, head = list(bones), list(bones).index('Head')
    for ear in ('EarLeft', 'EarRight'):
        first, tip = names.index(ear), names.index(ear + 'Tip')
        for lesser, greater in ((head, tip), (tip, head)):
            moved = np.where(weights[:, lesser] <= weights[:, greater], weights[:, lesser], 0) * (weights[:, tip] > 0)
            weights[:, first] += moved
            weights[:, lesser] -= moved
    return weights


def split_chest(points, weights, bones):
    """Give the front of the body to the chest bone, gradually along the back."""
    body, chest = list(bones).index('Body'), list(bones).index('Chest')
    share = weights[:, body] * fade(-points[:, 1], *CHEST_BLEND)
    weights[:, chest] += share
    weights[:, body] -= share
    return weights


# Leg pitches in degrees (upper, lower, paw) at the tightest moments of the runtime poses.
FOLDS = {
    'Fore': [(27, -21, 24), (50, -132, 82), (17, -129, 85), (90, -137, 34), (73, -127, 52), (85, -114, 26), (27, -67, 43)],
    'Hind': [(-67, 137, -40), (-91, 129, -38), (-19, 3, -12), (-102, 131, 34), (-108, 152, -41), (-13, 138, -121),
             (-43, 48, -7), (-80, 2, 81)],
}


def fold_matrices(chain, bones, angles):
    """4x4 matrices that move standing points with the body, then with each bone of a folded leg."""
    standing = standing_pose(bones)
    matrices, parent, world = [np.eye(4)], 'Rig', np.eye(4)
    world[:3, 3] = bones['Rig'][1]
    for name, angle in zip(chain, angles):
        local, inverse = np.eye(4), np.eye(4)
        # glTF and Blender share the X axis, so a runtime pitch keeps its sign.
        local[:3, :3] = turn_x(math.radians(angle))
        local[:3, 3] = bones[name][1] - bones[parent][1]
        world, parent = world @ local, name
        inverse[:3, 3] = -bones[name][1]
        matrices.append(world @ inverse @ np.linalg.inv(standing[name]))
    return np.stack(matrices)


def onto_simplex(values, total):
    """The nearest non-negative rows that sum to `total`."""
    ordered = -np.sort(-values, axis=1)
    excess = np.cumsum(ordered, axis=1) - total[:, None]
    count = ((ordered - excess / np.arange(1, values.shape[1] + 1)) > 0).sum(axis=1)
    return np.maximum(values - (excess[np.arange(len(values)), count - 1] / count)[:, None], 0)


def relax_folds(points, edges, weights, bones, width=0.09, reach=0.25, rounds=1200):
    """Refit the leg weights so that knees and elbows fold into round shapes.

    The idle poses fold the thick legs by up to 150 degrees, where a plain blend of two bones
    comes to a point on the outside and pinches on the inside. This smooths the folded poses by `width` metres and finds the body, upper, lower
    and paw weights that come closest in all of them. The stand itself doesn't depend on weights.
    """
    names = list(bones)
    weights = weights.copy()
    lengths = np.linalg.norm(points[edges[:, 0]] - points[edges[:, 1]], axis=1)
    homogeneous = np.column_stack([points, np.ones(len(points))])
    for leg in ('ForeLeft', 'ForeRight', 'HindLeft', 'HindRight'):
        chain = [leg + part for part in ('Upper', 'Lower', 'Paw')]
        columns = [names.index(name) for name in ['Body', *chain]]
        owned = weights[:, columns[1:]].sum(axis=1)
        area = np.flatnonzero(owned > 0.02)
        local = np.full(len(points), -1)
        local[area] = np.arange(len(area))
        links = local[edges]
        inside, crossing = (links >= 0).all(axis=1), (links >= 0).sum(axis=1) == 1
        a, b = links[inside].T
        size = len(area)
        degree = np.maximum(np.bincount(np.concatenate([a, b]), minlength=size), 1)

        def average(values):
            sums = [np.bincount(a, v[b], size) + np.bincount(b, v[a], size) for v in values.T]
            return np.stack(sums, axis=1) / degree[:, None]

        pivot = (standing_pose(bones)[chain[1]] @ np.append(bones[chain[1]][1], 1))[:3]
        near = np.exp(-((points[area] - pivot)[:, 1:] ** 2).sum(axis=1) / reach ** 2) * np.clip((owned[area] - 0.02) / 0.3, 0, 1)
        near[links[crossing].max(axis=1)] = 0
        near = near[:, None]
        spacing = lengths[inside].mean()
        first = weights[area][:, columns]
        moves, targets = [], []
        for angles in FOLDS[leg[:4]]:
            move = np.einsum('bij,nj->nbi', fold_matrices(chain, bones, angles), homogeneous[area])[..., :3] - points[area][:, None]
            target = np.einsum('nbi,nb->ni', move, first) + points[area]
            for _ in range(round(2 * (width / spacing) ** 2)):
                target = target + 0.5 * near * (average(target) - target)
            moves.append(move)
            targets.append(target - points[area])
        scale = 0.15 ** 2 * len(moves)
        square = sum(np.einsum('nbi,nci->nbc', move, move) for move in moves) / scale
        goal = sum(np.einsum('nbi,ni->nb', move, target) for move, target in zip(moves, targets)) / scale
        # Neighbours on a finer mesh differ less, so the pull towards them grows to match.
        even, keep = 0.3 * (0.012 / spacing) ** 2, 0.02
        step = near ** 0.5 / (np.trace(square, axis1=1, axis2=2) + even + keep)[:, None]
        fitted, total = first, first.sum(axis=1)
        for _ in range(rounds):
            slope = np.einsum('nbc,nc->nb', square, fitted) - goal + even * (fitted - average(fitted)) + keep * (fitted - first)
            fitted = onto_simplex(fitted - step * slope, total)
        weights[np.ix_(area, columns)] = fitted
    return weights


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
