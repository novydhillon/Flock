"""Build a herd animal's Blender file, texture maps and gameplay GLB from its clay sculpt.

    blender --background --python-exit-code 1 --python scripts/build-livestock-models.py -- sheep

Add --hide-guides FOLDER to write the patch layouts for the coat pictures and stop.

Writes art/blender/<species>.blend (rig, reduced skin and the hidden full sculpt with its shader
materials), art/textures/<species>/ and art/models/actors/<species>/gameplay.glb.
"""

import argparse
import importlib.util
from pathlib import Path
import sys
import tempfile
import time

import bpy
import numpy as np

SCRIPTS = Path(__file__).resolve().parent
ROOT = SCRIPTS.parent
sys.path.insert(0, str(SCRIPTS / 'blender'))

import dog_bake  # noqa: E402
import herd_rig  # noqa: E402
import sdf  # noqa: E402
from cow import Cow  # noqa: E402
from sheep import Sheep, rgb  # noqa: E402

spec = importlib.util.spec_from_file_location('export_gltf', SCRIPTS / 'export-gltf.py')
export_gltf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(export_gltf)

BAKE, SIZE = 1024, 512
# The base color map holds the painted coats in a grid; the other maps cover the whole UV square once.
GRID = 2
HORN_SIDES = 6
SPECIES = {'sheep': Sheep, 'cow': Cow}


def log(message, start=time.time()):
    print(f'[{time.time() - start:6.1f}s] {message}', flush=True)


# Sculpt ---------------------------------------------------------------------

def surface(shape, step):
    """The outer skin of a sculpt as points and outward-facing triangles."""
    points, triangles, quads = sdf.mesh(shape, step)
    faces = np.concatenate([triangles, quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]]).astype(np.int64)
    parent = np.arange(len(points))
    edges = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]]])
    while True:  # Spread the lowest index through each connected piece, then keep the largest piece.
        after = parent.copy()
        low = np.minimum(parent[edges[:, 0]], parent[edges[:, 1]])
        np.minimum.at(after, edges[:, 0], low)
        np.minimum.at(after, edges[:, 1], low)
        after = after[after]
        if np.array_equal(after, parent):
            break
        parent = after
    roots, counts = np.unique(parent, return_counts=True)
    keep = parent == roots[np.argmax(counts)]
    faces = (np.cumsum(keep) - 1)[faces[keep[faces[:, 0]]]]
    points = points[keep].astype(np.float32)
    a, b, c = (points[faces[:, k]] for k in range(3))
    if np.einsum('ij,ij->', a, np.cross(b, c)) < 0:
        faces = faces[:, ::-1]
    return points, faces


def material_at(animal, points):
    names, nearest = sdf.labels(animal.surface, points, 'mat')
    return np.array(names, dtype=object)[nearest]


def add_curls(animal, points, faces, normals):
    """Raise rolled wool curls on the sculpt. Returns the new points and the groove depth per point."""
    wool = material_at(animal, points) == 'wool'
    edges = herd_rig.edge_list(faces)
    hairline = np.zeros(len(points), dtype=bool)
    crossing = edges[wool[edges[:, 0]] != wool[edges[:, 1]]]
    hairline[crossing.ravel()] = True
    for _ in range(5):  # Curls sit a little behind the hairline itself.
        inner = hairline.copy()
        touched = edges[hairline[edges].any(axis=1)]
        hairline[touched.ravel()] = True
    edge = hairline & ~inner & wool
    index = np.flatnonzero(wool)
    chosen, sizes = herd_rig.scatter_curls(points[index], normals[index], edge[index], animal.curl_radius)
    centers = index[chosen]
    rise, deep = herd_rig.curl_relief(points[index], normals[index], points[centers], normals[centers], sizes)
    moved, grooves = points.copy(), np.zeros(len(points))
    moved[index] += normals[index] * rise[:, None]
    grooves[index] = deep
    log(f'{len(centers)} curls')
    return moved, grooves


# Meshes ---------------------------------------------------------------------

def make_object(name, points, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(np.asarray(points).tolist(), [], np.asarray(faces).tolist())
    mesh.shade_smooth()
    result = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(result)
    return result


def vertex_normals(mesh):
    normals = np.empty(len(mesh.vertices) * 3, dtype=np.float32)
    mesh.vertex_normals.foreach_get('vector', normals)
    return normals.reshape(-1, 3)


def mesh_arrays(mesh):
    mesh.calc_loop_triangles()
    points = np.empty(len(mesh.vertices) * 3, dtype=np.float32)
    mesh.vertices.foreach_get('co', points)
    faces = np.empty(len(mesh.loop_triangles) * 3, dtype=np.int64)
    mesh.loop_triangles.foreach_get('vertices', faces)
    return points.reshape(-1, 3), faces.reshape(-1, 3)


def simplify(points, faces, triangles, keep, factor):
    """Quadric decimation. `keep` (0..1 per point) marks what should stay denser."""
    source = make_object('reduce', points, faces)
    group = source.vertex_groups.new(name='density')
    for level in range(11):
        # Weight 0 would lock a vertex, so everything keeps a small one.
        group.add(np.flatnonzero(np.round((1 - keep) * 10) == level).tolist(), 0.02 + 0.098 * level, 'REPLACE')
    modifier = source.modifiers.new('Decimate', 'DECIMATE')
    modifier.ratio = triangles / len(faces)
    modifier.vertex_group, modifier.vertex_group_factor = group.name, factor
    bpy.context.view_layer.update()
    evaluated = source.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    reduced = mesh_arrays(evaluated)
    bpy.data.objects.remove(source)
    return reduced


def tube(centers, radii, sides, rings=None):
    """A capped tube of `sides` corners; `rings` (0..1) presses grooves round it."""
    tangent = sdf.unit(np.gradient(centers, axis=0))
    across = sdf.unit(np.cross(tangent, np.roll(tangent, 1, axis=0) + [0.3, 0.2, 0.1]))
    for k in range(1, len(across)):  # Carry one frame along, so the tube doesn't twist.
        across[k] = across[k - 1] - tangent[k] * (across[k - 1] @ tangent[k])
        across[k] /= np.linalg.norm(across[k])
    out = np.cross(tangent, across)
    angles = np.arange(sides) * 2 * np.pi / sides
    reach = radii if rings is None else radii - rings
    ring = centers[:, None] + reach[:, None, None] * (np.cos(angles)[None, :, None] * across[:, None] + np.sin(angles)[None, :, None] * out[:, None])
    points = np.concatenate([ring.reshape(-1, 3), centers[[-1]] + tangent[[-1]] * radii[-1]])
    faces = []
    for a in range(len(centers) - 1):
        for b in range(sides):
            i, j = a * sides + b, a * sides + (b + 1) % sides
            faces += [[i, j, j + sides], [i, j + sides, i + sides]]
    faces += [[(len(centers) - 1) * sides + b, (len(centers) - 1) * sides + (b + 1) % sides, len(points) - 1] for b in range(sides)]
    return points, np.array(faces)


# Shader materials -----------------------------------------------------------

def tile(name):
    image = bpy.data.images.load(str(ROOT / f'art/textures/{name}-base-color.png'), check_existing=True)
    image.name = Path(name).name + '-tile'
    return image


def picture(species, coat):
    """The sRGB pixels of a coat's hide picture, top row first."""
    image = bpy.data.images.load(str(ROOT / f'art/textures/{species}/{species}-hide-{coat}-base-color.png'))
    pixels = np.empty(len(image.pixels), dtype=np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(image.size[1], image.size[0], 4)[::-1, :, :3]
    bpy.data.images.remove(image)
    return pixels


def write_hide_guides(animal, folder):
    """The flat patch layout of each coat, as the input image for Antigravity."""
    folder.mkdir(parents=True, exist_ok=True)
    for coat in animal.coat_pictures:
        deep = animal.patch_layout(coat, 96, 168)
        rows, columns = (np.clip((np.arange(count * 8) + 0.5) / 8 - 0.5, 0, count - 1.001) for count in deep.shape)
        r, c = rows.astype(int), columns.astype(int)
        y, x = (rows - r)[:, None], (columns - c)[None]
        fine = (deep[r][:, c] * (1 - x) + deep[r][:, c + 1] * x) * (1 - y) + (deep[r + 1][:, c] * (1 - x) + deep[r + 1][:, c + 1] * x) * y
        tones = [rgb(animal.coats[coat][name]) for name in ('base', 'patch')]
        (folder / f'{coat}.png').write_bytes(dog_bake.palette_png(np.where(fine[..., None] < 0, tones[1], tones[0]) * 255))


def shader_material(name, image, metres):
    """Clay: the image tile, box projected at one repeat per `metres`, tinted by the painted coat."""
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shader = nodes['Principled BSDF']
    where = nodes.new('ShaderNodeTexCoord')
    scale = nodes.new('ShaderNodeMapping')
    scale.inputs['Scale'].default_value = [1 / metres] * 3
    texture = nodes.new('ShaderNodeTexImage')
    texture.image, texture.projection, texture.projection_blend = image, 'BOX', 0.35
    # Divided by its own average, the tile only adds variation and leaves the coat's color alone.
    pixels = np.empty(len(image.pixels), dtype=np.float32)
    image.pixels.foreach_get(pixels)
    even = nodes.new('ShaderNodeMix')
    even.data_type, even.blend_type = 'RGBA', 'DIVIDE'
    linear = pixels.reshape(-1, 4)[::7, :3]
    linear = np.where(linear <= 0.04045, linear / 12.92, ((linear + 0.055) / 1.055) ** 2.4)
    even.inputs[0].default_value, even.inputs[7].default_value = 1, [*linear.mean(axis=0), 1]
    coat = nodes.new('ShaderNodeAttribute')
    coat.name = coat.label = 'Coat'
    tint = nodes.new('ShaderNodeMix')
    tint.data_type, tint.blend_type = 'RGBA', 'MULTIPLY'
    tint.inputs[0].default_value = 1
    rough = nodes.new('ShaderNodeAttribute')
    rough.attribute_name = 'Roughness'
    links.new(where.outputs['Object'], scale.inputs['Vector'])
    links.new(scale.outputs['Vector'], texture.inputs['Vector'])
    links.new(texture.outputs['Color'], even.inputs[6])
    links.new(even.outputs[2], tint.inputs[6])
    links.new(coat.outputs['Color'], tint.inputs[7])
    links.new(tint.outputs[2], shader.inputs['Base Color'])
    links.new(rough.outputs['Fac'], shader.inputs['Roughness'])
    for index, node in enumerate((where, scale, texture, even, coat, rough, tint)):
        node.location = (-1400 + 200 * index, 300)
    return material


def paint_sculpt(sculpt, coats, rough, wool, materials):
    """Store the painted coats as color attributes and give wool and skin their own material."""
    mesh = sculpt.data
    for name, color in coats.items():
        layer = mesh.color_attributes.new(name, 'BYTE_COLOR', 'POINT')
        layer.data.foreach_set('color_srgb', np.column_stack([np.clip(color, 0, 1), np.ones(len(color))]).astype(np.float32).ravel())
    mesh.attributes.new('Roughness', 'FLOAT', 'POINT').data.foreach_set('value', np.asarray(rough, dtype=np.float32))
    for material in materials:
        mesh.materials.append(material)
    _, faces = mesh_arrays(mesh)
    mesh.polygons.foreach_set('material_index', (wool[faces].sum(axis=1) < 2).astype(np.int32))


# Atlas ----------------------------------------------------------------------

def unwrap(skin, charts, keep, factor):
    """Unwrap along the edges between `charts`, split islands that fold over themselves, enlarge or shrink what `keep` marks (1 or below 0), and pack."""
    mesh = skin.data
    bpy.context.view_layer.objects.active = skin
    skin.select_set(True)
    mesh.uv_layers.new(name='Atlas')
    points, faces = mesh_arrays(mesh)
    beside = {}
    for face, corners in enumerate(faces.tolist()):
        for k in range(3):
            beside.setdefault(tuple(sorted((corners[k - 1], corners[k]))), []).append(face)
    for line in mesh.edges:
        sides = beside.get(tuple(sorted(line.vertices)), ())
        line.use_seam = bool(len(sides) != 2 or charts[sides[0]] != charts[sides[1]])
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.unwrap(method='MINIMUM_STRETCH', iterations=60, margin=0.004)
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.empty(len(mesh.loops) * 2, dtype=np.float32)
    layer = mesh.uv_layers['Atlas']
    layer.data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 3, 2).astype(np.float64)
    keys = np.column_stack([faces.reshape(-1), np.round(uv.reshape(-1, 2) * 1e5).astype(np.int64)])
    _, corner = np.unique(keys, axis=0, return_inverse=True)
    island = dog_bake.flat_islands(uv, corner.reshape(-1, 3))
    share = np.bincount(island, keep[faces].mean(axis=1)) / np.bincount(island)
    uv *= (1 + (factor - 1) * share)[island][:, None, None]
    # Setting the parts of a split island apart lets the packer move each on its own.
    uv += 2 * np.column_stack([island % 32, island // 32])[:, None]
    layer.data.foreach_set('uv', uv.astype(np.float32).ravel())
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=0.007)
    bpy.ops.object.mode_set(mode='OBJECT')
    skin.select_set(False)


def bake(pairs, coats):
    """Bake each (sculpt, reduced part) pair into shared maps. Returns {map name: linear or sRGB pixels}."""
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device, scene.cycles.samples = 'CPU', 4
    settings = scene.render.bake
    settings.use_selected_to_active = True
    settings.use_clear = False
    settings.margin, settings.margin_type = 5, 'EXTEND'
    settings.use_pass_direct = settings.use_pass_indirect = False
    settings.use_pass_color = True
    target = bpy.data.materials.new('bake-target')
    target.use_nodes = True
    node = target.node_tree.nodes.new('ShaderNodeTexImage')
    target.node_tree.nodes.active = node
    passes = [('normal', 'NORMAL', None), ('roughness', 'ROUGHNESS', None)] + [(coat, 'DIFFUSE', coat) for coat in coats]
    images = {}
    for name, kind, coat in passes:
        image = bpy.data.images.new('bake-' + name, BAKE, BAKE, alpha=True, float_buffer=False)
        image.colorspace_settings.name = 'sRGB' if coat else 'Non-Color'
        blank = {'normal': [0.5, 0.5, 1, 0], 'roughness': [0.9, 0.9, 0.9, 0]}.get(name, [0.3, 0.3, 0.3, 0])
        image.pixels.foreach_set(np.tile(np.array(blank, dtype=np.float32), BAKE * BAKE))
        node.image = image
        for sculpt, part, reach in pairs:
            for slot in sculpt.material_slots:
                slot.material.node_tree.nodes['Coat'].attribute_name = coat or next(iter(coats))
            part.data.materials.clear()
            part.data.materials.append(target)
            settings.cage_extrusion, settings.max_ray_distance = reach, reach * 2.6
            for other in bpy.context.scene.objects:
                other.hide_render = other not in (sculpt, part)
                other.select_set(other in (sculpt, part))
            bpy.context.view_layer.objects.active = part
            bpy.ops.object.bake(type=kind)
        pixels = np.empty(BAKE * BAKE * 4, dtype=np.float32)
        image.pixels.foreach_get(pixels)
        pixels = pixels.reshape(BAKE, BAKE, 4)[::-1]
        # Fill the gaps from the islands' edges, so distant mipmaps never pull in a background color.
        images[name] = dog_bake.spread(pixels[..., :3], pixels[..., 3] > 0.5, 48)
    return images


def shrink(pixels, size):
    ratio = len(pixels) // size
    return pixels.reshape(size, ratio, size, ratio, 3).mean(axis=(1, 3))


def finish_maps(images, coats):
    """The three PNG payloads: coat grid, normal map and glTF roughness."""
    cell = SIZE // GRID
    grid = np.zeros((SIZE, SIZE, 3), dtype=np.float32)
    for index, coat in enumerate(coats):
        row, column = divmod(index, GRID)
        grid[row * cell : (row + 1) * cell, column * cell : (column + 1) * cell] = shrink(images[coat], cell)
    normal = shrink(images['normal'], SIZE) * 2 - 1
    normal /= np.maximum(np.linalg.norm(normal, axis=2, keepdims=True), 1e-6)
    rough = shrink(images['roughness'], SIZE)[..., :1]
    packed = np.concatenate([np.ones_like(rough), np.round(rough * 32) / 32, np.zeros_like(rough)], axis=2)
    return {
        'coats-base-color': dog_bake.palette_png(grid * 255),
        'normal': dog_bake.palette_png((normal + 1) * 127.5),
        'roughness': dog_bake.palette_png(packed * 255, 32),
    }


def game_material(species, folder):
    material = bpy.data.materials.new(species.capitalize() + 'Coat')
    material.use_nodes = True
    # The sculpt is closed, so its inside never needs drawing. Blender exports `doubleSided` without this.
    material.use_backface_culling = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shader = nodes['Principled BSDF']
    shader.inputs['Metallic'].default_value = 0
    textures = {}
    for index, name in enumerate(('coats-base-color', 'normal', 'roughness')):
        image = bpy.data.images.load(str(folder / f'{species}-{name}.png'), check_existing=False)
        image.name = f'{species}-{name}'
        image.colorspace_settings.name = 'sRGB' if index == 0 else 'Non-Color'
        image.pack()
        node = nodes.new('ShaderNodeTexImage')
        node.image, node.location = image, (-700, 300 - 350 * index)
        textures[name] = node
    # Blender shows the first coat; the game picks a grid cell per animal.
    place, first = nodes.new('ShaderNodeUVMap'), nodes.new('ShaderNodeMapping')
    place.uv_map, place.location, first.location = 'Atlas', (-1150, 300), (-930, 300)
    first.name = 'First coat'
    first.inputs['Scale'].default_value = [1 / GRID, 1 / GRID, 1]
    first.inputs['Location'].default_value = [0, 1 - 1 / GRID, 0]
    links.new(place.outputs['UV'], first.inputs['Vector'])
    links.new(first.outputs['Vector'], textures['coats-base-color'].inputs['Vector'])
    links.new(textures['coats-base-color'].outputs['Color'], shader.inputs['Base Color'])
    bump = nodes.new('ShaderNodeNormalMap')
    bump.uv_map, bump.location = 'Atlas', (-350, -50)
    links.new(textures['normal'].outputs['Color'], bump.inputs['Color'])
    links.new(bump.outputs['Normal'], shader.inputs['Normal'])
    channels = nodes.new('ShaderNodeSeparateColor')
    channels.location = (-350, -400)
    links.new(textures['roughness'].outputs['Color'], channels.inputs['Color'])
    links.new(channels.outputs['Green'], shader.inputs['Roughness'])
    links.new(channels.outputs['Blue'], shader.inputs['Metallic'])
    return material


# Build ----------------------------------------------------------------------

def horn_ridges(animal, along):
    """How deep in a growth ring each place along a horn lies, 0..1."""
    return np.exp(-(((along * animal.horn_rings) % 1 - 0.5) / 0.16) ** 2) if animal.horn_rings else np.zeros(len(along))


def shells(animal):
    """The lids and horns: [(name, bone, sculpt arrays, reduced arrays)]. A horn's name ends in the number of its set."""
    found = []
    for side, letter in ((1, 'L'), (-1, 'R')):
        outward = lambda points, faces: (points, faces if side > 0 else faces[:, ::-1])
        found.append(('Lid' + letter, 'Lid' + letter, outward(*animal.lid(side, 16, 40)), outward(*animal.lid(side))))
        for kind in range(animal.horn_sets):
            centers, radii, along = animal.horn_line(side, 260, kind)
            rings = 0.0032 * horn_ridges(animal, along) * (1 - along)
            found.append((f'Horn{letter}{kind + 1}', 'Head', tube(centers, radii, 40, rings), tube(*animal.horn_line(side, animal.horn_rows, kind)[:2], HORN_SIDES)))
    return found


def shell_paint(animal, name, points):
    count = len(points)
    if name.startswith('Lid'):
        return {coat: np.tile(rgb(tones['lid']), (count, 1)) for coat, tones in animal.coats.items()}, np.full(count, 0.9)
    along = np.repeat(np.linspace(0, 1, 260), 40)
    along = np.append(along, 1)[:count]
    ring = horn_ridges(animal, along)[:, None]
    color = animal.horn + (animal.horn_ring - animal.horn) * np.clip(0.75 * ring + 0.25 * along[:, None], 0, 1)
    return {coat: color for coat in animal.coats}, np.full(count, 0.8)


def part_seam(part):
    """Charts of a lid (one piece) or a horn (an inner and an outer strip)."""
    name, _, _, faces = part[:4]
    if not name.startswith('Horn'):
        return np.zeros(len(faces), dtype=int)
    column = np.arange(len(faces)) // 2 % HORN_SIDES
    column[-HORN_SIDES:] = np.arange(HORN_SIDES)
    return column // (HORN_SIDES // 2)


def build(species, triangles, step):
    animal = SPECIES[species]()
    coats = list(animal.coats)
    triangles, step = triangles or animal.triangles, step or animal.step
    bpy.ops.wm.read_factory_settings(use_empty=True)
    base, faces = surface(animal.surface, step)
    smooth = sdf.gradient(animal.surface, base)
    log(f'{species}: sculpt has {len(faces):,} triangles')
    animal.pictures = {coat: picture(species, coat) for coat in animal.coat_pictures}
    points, grooves = add_curls(animal, base, faces, smooth) if animal.curl_radius else (base, np.zeros(len(base)))
    painted, rough = animal.paint(base, smooth, grooves)
    wool = material_at(animal, base) == 'wool'
    clay = [shader_material(Path(name).name, tile(name), metres) for name, metres in animal.tiles]
    sculpt = make_object(animal.name + 'Sculpt', points, faces)
    paint_sculpt(sculpt, painted, rough, wool, clay)

    # The reduced skin sits at the middle of the curls and leaves them to the normal map.
    plain, plain_faces = surface(animal.plain, step)
    owners, wool = animal.owners(plain), material_at(animal, plain) == 'wool'
    face_part = np.isin(owners, ['Head', 'Jaw', 'EarL', 'EarR']) & ~wool
    lower = np.array([str(name).endswith('Lower') for name in owners])
    keep = np.where(face_part, 1.0, np.where(lower, 0.55, np.where(np.isin(owners, ['Head', 'Tail1', 'Tail2']), 0.25, 0.0)))
    body_points, body_faces = simplify(plain + sdf.gradient(animal.plain, plain) * np.where(wool, 0.006, 0)[:, None], plain_faces, triangles, keep, 0.35)
    log(f'{species}: reduced to {len(body_faces):,} triangles')

    mid_points, mid_faces = surface(animal.surface, 0.008)
    mid = herd_rig.branch_weights(mid_points, herd_rig.edge_list(mid_faces), animal.owners(mid_points), animal.bones, animal.softness)
    parts = [('Body', None, body_points, body_faces, herd_rig.read_weights(mid_points, mid_faces, mid, body_points), None)]
    log(f'{species}: skinned')
    order = list(animal.bones)
    sculpts = [sculpt]
    for name, bone, (fine_points, fine_faces), (low_points, low_faces) in shells(animal):
        fine = make_object(name + 'Sculpt', fine_points, fine_faces)
        paint_sculpt(fine, *shell_paint(animal, name, fine_points), np.zeros(len(fine_points), dtype=bool), [clay[-1], clay[-1]])
        sculpts.append(fine)
        weights = np.zeros((len(low_points), len(order)))
        weights[:, order.index(bone)] = 1
        parts.append((name, bone, low_points, low_faces, weights, fine))

    # One mesh, unwrapped together so that every part has its own place in the atlas.
    offsets = np.cumsum([0] + [len(part[2]) for part in parts])
    all_points = np.concatenate([part[2] for part in parts])
    all_faces = np.concatenate([part[3] + offset for part, offset in zip(parts, offsets)])
    weights = herd_rig.limit_weights(np.concatenate([part[4] for part in parts]))
    skin = make_object(animal.name + 'Mesh', all_points, all_faces)
    names, nearest = sdf.labels(animal.surface, body_points, 'mat')
    material = np.array(names, dtype=object)[nearest]
    facial = np.concatenate([(np.isin(animal.owners(body_points), ['Head', 'Jaw']) & (material != 'wool')).astype(float),
                             *(np.full(len(part[2]), -0.45 if part[0].startswith('Horn') else 0.0) for part in parts[1:])])
    # Horns are tubes: a seam along each keeps them in one strip.
    charts = [animal.charts(body_points, body_faces)]
    for index, part in enumerate(parts[1:]):
        charts.append(1000 + index * 10 + part_seam(part))
    unwrap(skin, np.concatenate(charts), facial, animal.face_share)

    # Each part is baked from its own sculpt, or the hood would pick up the horns lying over it.
    pairs = []
    for index, part in enumerate(parts):
        piece = make_object('bake-' + part[0], part[2], part[3])
        count = sum(len(other[3]) for other in parts[:index])
        uv = np.empty(len(skin.data.loops) * 2, dtype=np.float32)
        skin.data.uv_layers['Atlas'].data.foreach_get('uv', uv)
        piece.data.uv_layers.new(name='Atlas').data.foreach_set('uv', uv.reshape(-1, 6)[count : count + len(part[3])].ravel())
        pairs.append((part[5] or sculpt, piece, {'Body': 0.022, 'Lid': 0.008, 'Horn': 0.030}[part[0].rstrip('LR123')]))
    images = bake(pairs, coats)
    for _, piece, _ in pairs:
        bpy.data.objects.remove(piece)
    log(f'{species}: baked')

    textures = ROOT / f'art/textures/{species}'
    maps = finish_maps(images, coats)
    for name, data in maps.items():
        (textures / f'{species}-{name}.png').write_bytes(data)
    skin.data.materials.append(game_material(species, textures))

    # How far wool swells and which set of horns a vertex belongs to, for the variants (second UV map).
    # The hood and the tail swell less, and wool thins towards bare skin, so it never opens a ledge there.
    fleece = (material == 'wool').astype(float)
    puff = fleece * np.where(np.isin(animal.owners(body_points), ['Head', 'Tail1', 'Tail2']), 0.55, 1.0)
    a, b = herd_rig.edge_list(body_faces).T
    total, count = puff.copy(), np.ones(len(puff))
    for one, other in ((a, b), (b, a)):
        np.add.at(total, one, puff[other])
        np.add.at(count, one, 1)
    swell = np.concatenate([fleece * total / count, np.zeros(len(all_points) - len(body_points))])
    horn = np.concatenate([np.full(len(part[2]), float(part[0][-1]) if part[0].startswith('Horn') else 0.0) for part in parts])
    loops = np.empty(len(skin.data.loops), dtype=np.int64)
    skin.data.loops.foreach_get('vertex_index', loops)
    # The glTF exporter flips V, so store it flipped.
    skin.data.uv_layers.new(name='Variant').data.foreach_set('uv', np.column_stack([swell, 1 - horn])[loops].astype(np.float32).ravel())
    skin.data.uv_layers.active_index = 0
    rig = herd_rig.make_rig(animal.name, animal.bones, animal.ends, animal.axes)
    herd_rig.bind(skin, rig, animal.bones, weights)
    skin['flockCoatGrid'] = [GRID, GRID]

    detail = bpy.data.collections.new('Full sculpt')
    bpy.context.scene.collection.children.link(detail)
    for item in sculpts:
        for slot in item.material_slots:
            slot.material.node_tree.nodes['Coat'].attribute_name = coats[0]
        bpy.context.scene.collection.objects.unlink(item)
        detail.objects.link(item)
    skin.hide_render = rig.hide_render = False
    for item in bpy.context.scene.objects:
        item.hide_render = False
    detail.hide_render = True
    bpy.context.view_layer.layer_collection.children['Full sculpt'].exclude = True
    for image in [image for image in bpy.data.images if image.name.startswith('bake-')]:
        bpy.data.images.remove(image)
    bpy.data.materials.remove(bpy.data.materials['bake-target'])
    blend = ROOT / f'art/blender/{species}.blend'
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(blend), compress=True, relative_remap=True)
    # The game reads the whole grid, so the preview's crop must not reach the GLB as a texture transform.
    nodes = skin.data.materials[0].node_tree
    nodes.links.remove(nodes.nodes['First coat'].outputs['Vector'].links[0])
    glb = ROOT / f'art/models/actors/{species}/gameplay.glb'
    export_gltf.export_scene(glb, animations=False, compact=True, meshes=[skin])
    sizes = ', '.join(f'{name} {len(data):,}' for name, data in maps.items())
    log(f'{species}: {len(all_faces):,} triangles, {len(all_points):,} vertices; {sizes}; blend {blend.stat().st_size:,}, glb {glb.stat().st_size:,} bytes')


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('species', nargs='*', default=list(SPECIES), choices=[*SPECIES, []])
    parser.add_argument('--triangles', type=int, help='Triangles of the body, without lids and horns (default: the species\' own)')
    parser.add_argument('--step', type=float, help='Sculpt resolution in metres (default: the species\' own)')
    parser.add_argument('--hide-guides', type=Path, help='Only write the patch layout of each coat picture to this folder')
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1 :] if '--' in sys.argv else [])
    for species in args.species:
        if args.hide_guides:
            write_hide_guides(SPECIES[species](), args.hide_guides)
        else:
            build(species, args.triangles, args.step)


if __name__ == '__main__':
    main()
