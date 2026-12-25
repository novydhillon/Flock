"""The shared Flock dog skeleton: bind pivots, the runtime standing pose and skin weights.

The game never shows the bind pose. `applyDogPose` stands the dog with bent legs, so a
sculpt is authored in that standing pose and `unpose` carries it back to the bind pose.
The runtime then reproduces the sculpt exactly when the dog stands.
"""

import json
import math
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
ACTORS = ROOT / 'src/assets/actors'
RIG = json.loads((ACTORS / 'dog-rig.json').read_text())
MOTION = json.loads((ACTORS / 'dog-motion.json').read_text())


def blender(pivot):
    """glTF (+Y up, +Z forward) to Blender (+Z up, -Y forward)."""
    x, y, z = pivot
    return np.array([x, -z, y], dtype=float)


def skeleton(ears=None):
    """Ordered {name: (parent, bind head)}. `ears` may move the two ear pivots."""
    bones = {}

    def add(name, parent, offset):
        origin = bones[parent][1] if parent else np.zeros(3)
        bones[name] = (parent, origin + blender(offset))

    add('Rig', None, [0, MOTION['rig']['height'], 0])
    for part in ('Body', 'Tail', 'Head'):
        add(part, 'Rig', RIG[part.lower()]['pivot'])
    ear_x, ear_y, ear_z = RIG['ear']['pivot']
    add('EarLeft', 'Head', [-ear_x, ear_y, ear_z])
    add('EarRight', 'Head', [ear_x, ear_y, ear_z])
    for name, position in (ears or {}).items():
        bones[name] = ('Head', np.asarray(position, dtype=float))
    add('Jaw', 'Head', RIG['jaw']['pivot'])
    x, y, z = RIG['leg']['upper']['pivot']
    for end, leg_z in (('Fore', z), ('Hind', RIG['leg']['upper']['hindZ'])):
        for side, leg_x in (('Left', -x), ('Right', x)):
            name = end + side
            add(name + 'Upper', 'Rig', [leg_x, y, leg_z])
            add(name + 'Lower', name + 'Upper', RIG['leg']['lower']['pivot'])
            add(name + 'Paw', name + 'Lower', RIG['leg']['paw']['pivot'])
    return bones


def turn_x(angle):
    c, s = math.cos(angle), math.sin(angle)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def standing_pose(bones):
    """{name: 4x4} moving bind-pose points to where the runtime puts them in a still stand."""
    rest = MOTION['rig']
    link = -RIG['leg']['lower']['pivot'][1]
    bend = math.acos((rest['height'] - rest['footHeight']) / (2 * link))
    angles = {'Tail': rest['tailPitch'], 'Jaw': rest['jawPitch']}
    for name in bones:
        fore = 1 if name.startswith('Fore') else -1
        if name.endswith('Upper'):
            angles[name] = fore * bend
        elif name.endswith('Lower'):
            angles[name] = -2 * fore * bend
        elif name.endswith('Paw'):
            angles[name] = fore * bend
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
    'Tail': 0.035, 'Head': 0.120, 'EarLeft': 0.028, 'EarRight': 0.028, 'Jaw': 0.030,
    # The idle poses fold the thick legs by up to 150 degrees, which tears a narrow blend.
    'Upper': 0.150, 'Lower': 0.130, 'Paw': 0.060,
}


def diffuse_weights(points, edges, owners, bones, limit=4):
    """Skin weights from one owner bone per vertex.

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
        if name not in ('Rig', 'Body'):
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


# Leg pitches in degrees (upper, lower, paw) at the tightest moments of the runtime poses.
FOLDS = {
    'Fore': [(49, -65, 46), (53, -138, 85), (20, -130, 83), (93, -143, 34), (82, -133, 49), (31, -85, 57), (54, -88, 37)],
    'Hind': [(-67, 139, -42), (-94, 135, -41), (-45, 54, -37), (-105, 137, 34), (-119, 151, -29), (-2, 132, -126),
             (-58, 65, -9), (-105, 52, 57)],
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

    The motion bends the skeleton 61 degrees in a stand while the sculpted legs are nearly
    straight, so each pivot lies on or outside the skin and any blend of two bones comes to a
    point there. This smooths the folded poses by `width` metres and finds the body, upper, lower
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
